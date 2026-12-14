import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type RoofAreaMode = 'footprint-pitch' | 'direct-roof-area';
export type RoofMaterialType = 'asphalt-shingle' | 'metal-panel' | 'tile' | 'flat-membrane' | 'other';
export type RoofLaborMode = 'lump-sum' | 'per-square';

export interface RoofingEstimateInput {
  areaMode: RoofAreaMode;
  footprintAreaSqFt: number;
  roofPitchRise: number; // Rise per 12 run (e.g., 6 for 6/12 pitch)
  directRoofAreaSqFt: number;
  materialType: RoofMaterialType;
  coveragePerUnitSqFt: number; // Manufacturer-specified sq ft per bundle/panel/roll
  materialCostPerUnit: number;
  wasteAllowancePct: number;
  underlaymentCoveragePerRollSqFt: number;
  underlaymentCostPerRoll: number;
  tearOffCost: number;
  disposalCost: number;
  additionalMaterialsCost: number;
  laborMode: RoofLaborMode;
  laborLumpSum: number;
  laborCostPerSquare: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface RoofingEstimateResult {
  pitchFactor: number;
  roofSurfaceAreaSqFt: number;
  roofingSquaresNet: number;
  wasteAdjustedAreaSqFt: number;
  roofingSquaresWithWaste: number;
  materialUnitsNeeded: number;
  underlaymentRollsNeeded: number;
  primaryMaterialCost: number;
  underlaymentCost: number;
  totalMaterialCost: number;
  laborCost: number;
  tearOffAndDisposalCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalJobCost: number;
  recommendedSellingPrice: number;
  expectedGrossProfit: number;
  actualMarginPct: number;
  pricePerSquare: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidRoofResult(errorMessage: string): RoofingEstimateResult {
  return {
    pitchFactor: 1,
    roofSurfaceAreaSqFt: 0,
    roofingSquaresNet: 0,
    wasteAdjustedAreaSqFt: 0,
    roofingSquaresWithWaste: 0,
    materialUnitsNeeded: 0,
    underlaymentRollsNeeded: 0,
    primaryMaterialCost: 0,
    underlaymentCost: 0,
    totalMaterialCost: 0,
    laborCost: 0,
    tearOffAndDisposalCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalJobCost: 0,
    recommendedSellingPrice: 0,
    expectedGrossProfit: 0,
    actualMarginPct: 0,
    pricePerSquare: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 11: Roofing Estimate Calculator
 * Uses exact geometric pitch multiplier sqrt(1 + (rise/12)^2) ONLY in footprint-pitch mode so pitch is never applied twice.
 */
export function calculateRoofingEstimate(input: RoofingEstimateInput): RoofingEstimateResult {
  const values = [
    input.footprintAreaSqFt,
    input.roofPitchRise,
    input.directRoofAreaSqFt,
    input.coveragePerUnitSqFt,
    input.materialCostPerUnit,
    input.wasteAllowancePct,
    input.underlaymentCoveragePerRollSqFt,
    input.underlaymentCostPerRoll,
    input.tearOffCost,
    input.disposalCost,
    input.additionalMaterialsCost,
    input.laborLumpSum,
    input.laborCostPerSquare,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidRoofResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.coveragePerUnitSqFt <= 0) {
    return invalidRoofResult('Manufacturer coverage per material unit must be greater than zero.');
  }
  if (input.wasteAllowancePct < 0) {
    return invalidRoofResult('Waste allowance cannot be negative.');
  }
  if (input.roofPitchRise < 0 || input.roofPitchRise > 36) {
    return invalidRoofResult('Roof pitch rise per 12 inches must be between 0 and 36.');
  }

  let pitchFactor = 1;
  let roofSurfaceAreaSqFtRaw = 0;

  if (input.areaMode === 'footprint-pitch') {
    if (input.footprintAreaSqFt <= 0) {
      return invalidRoofResult('Roof footprint area must be greater than zero.');
    }
    pitchFactor = Math.sqrt(1 + Math.pow(input.roofPitchRise / 12, 2));
    roofSurfaceAreaSqFtRaw = input.footprintAreaSqFt * pitchFactor;
  } else {
    if (input.directRoofAreaSqFt <= 0) {
      return invalidRoofResult('Direct measured roof area must be greater than zero.');
    }
    pitchFactor = 1;
    roofSurfaceAreaSqFtRaw = input.directRoofAreaSqFt;
  }

  const roofingSquaresNetRaw = roofSurfaceAreaSqFtRaw / 100;
  const wasteAdjustedAreaRaw = roofSurfaceAreaSqFtRaw * (1 + input.wasteAllowancePct / 100);
  const roofingSquaresWithWasteRaw = wasteAdjustedAreaRaw / 100;

  const materialUnitsNeeded = Math.ceil(wasteAdjustedAreaRaw / input.coveragePerUnitSqFt);
  const underlaymentRollsNeeded = input.underlaymentCoveragePerRollSqFt > 0
    ? Math.ceil(wasteAdjustedAreaRaw / input.underlaymentCoveragePerRollSqFt)
    : 0;

  const primaryMaterialCost = roundCurrency(materialUnitsNeeded * Math.max(0, input.materialCostPerUnit));
  const underlaymentCost = roundCurrency(underlaymentRollsNeeded * Math.max(0, input.underlaymentCostPerRoll));
  const additionalMaterials = roundCurrency(Math.max(0, input.additionalMaterialsCost));
  const totalMaterialCost = roundCurrency(primaryMaterialCost + underlaymentCost + additionalMaterials);

  const laborCost = input.laborMode === 'per-square'
    ? roundCurrency(roofingSquaresNetRaw * Math.max(0, input.laborCostPerSquare))
    : roundCurrency(Math.max(0, input.laborLumpSum));

  const tearOffAndDisposalCost = roundCurrency(Math.max(0, input.tearOffCost) + Math.max(0, input.disposalCost));
  const directCost = roundCurrency(totalMaterialCost + laborCost + tearOffAndDisposalCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidRoofResult(pricing.errorMessage ?? 'Unable to compute roofing estimate.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({ id: 'materials', label: 'Roofing & Underlayment Materials', amount: totalMaterialCost, percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (laborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Installation Labor', amount: laborCost, percentageOfTotal: roundCurrency((laborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (tearOffAndDisposalCost > 0) {
    breakdown.push({ id: 'tearoff', label: 'Tear-Off & Disposal', amount: tearOffAndDisposalCost, percentageOfTotal: roundCurrency((tearOffAndDisposalCost / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    pitchFactor: roundPrecision(pitchFactor, 4),
    roofSurfaceAreaSqFt: roundPrecision(roofSurfaceAreaSqFtRaw, 2),
    roofingSquaresNet: roundPrecision(roofingSquaresNetRaw, 2),
    wasteAdjustedAreaSqFt: roundPrecision(wasteAdjustedAreaRaw, 2),
    roofingSquaresWithWaste: roundPrecision(roofingSquaresWithWasteRaw, 2),
    materialUnitsNeeded,
    underlaymentRollsNeeded,
    primaryMaterialCost,
    underlaymentCost,
    totalMaterialCost,
    laborCost,
    tearOffAndDisposalCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalJobCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedGrossProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    pricePerSquare: roundCurrency(pricing.sellingPrice / roofingSquaresNetRaw),
    breakdown,
    isValid: true,
  };
}
