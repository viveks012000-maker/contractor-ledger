import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type PaintAreaInputMode = 'room-dimensions' | 'direct-area';
export type PrimerScope = 'none' | 'walls-only' | 'walls-and-ceiling' | 'spot-custom';

export interface PaintingEstimateInput {
  areaMode: PaintAreaInputMode;
  roomLengthFt: number;
  roomWidthFt: number;
  wallHeightFt: number;
  includeCeiling: boolean;
  directWallAreaSqFt: number;
  directCeilingAreaSqFt: number;
  doorsCount: number;
  areaPerDoorSqFt: number;
  windowsCount: number;
  areaPerWindowSqFt: number;
  wallCoats: number;
  ceilingCoats: number;
  paintCoverageSqFtPerGallon: number;
  paintCostPerGallon: number;
  primerScope: PrimerScope;
  customPrimerSqFt: number;
  primerCoats: number;
  primerCoverageSqFtPerGallon: number;
  primerCostPerGallon: number;
  wasteAllowancePct: number;
  surfacePrepHours: number;
  paintingHoursTotal: number; // Total hours across ALL coats (never multiplied again by coat count)
  hourlyLaborRate: number;
  additionalMaterialsCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface PaintingEstimateResult {
  grossWallAreaSqFt: number;
  openingsDeductedSqFt: number;
  netWallAreaSqFt: number;
  paintableCeilingAreaSqFt: number;
  netPaintableAreaSqFt: number;
  totalPaintApplicationSqFt: number;
  totalPrimerApplicationSqFt: number;
  paintGallonsExact: number;
  paintGallonsToBuy: number;
  primerGallonsExact: number;
  primerGallonsToBuy: number;
  paintCost: number;
  primerCost: number;
  totalMaterialCost: number;
  prepLaborCost: number;
  paintingLaborCost: number;
  totalLaborCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalCost: number;
  recommendedSellingPrice: number;
  expectedProfit: number;
  actualMarginPct: number;
  openingsCappedWarning: boolean;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidPaintingResult(errorMessage: string): PaintingEstimateResult {
  return {
    grossWallAreaSqFt: 0,
    openingsDeductedSqFt: 0,
    netWallAreaSqFt: 0,
    paintableCeilingAreaSqFt: 0,
    netPaintableAreaSqFt: 0,
    totalPaintApplicationSqFt: 0,
    totalPrimerApplicationSqFt: 0,
    paintGallonsExact: 0,
    paintGallonsToBuy: 0,
    primerGallonsExact: 0,
    primerGallonsToBuy: 0,
    paintCost: 0,
    primerCost: 0,
    totalMaterialCost: 0,
    prepLaborCost: 0,
    paintingLaborCost: 0,
    totalLaborCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalCost: 0,
    recommendedSellingPrice: 0,
    expectedProfit: 0,
    actualMarginPct: 0,
    openingsCappedWarning: false,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 9: Painting Estimate Calculator
 * Prevents double-counting openings, coat multipliers on labor, or ceiling coats when ceiling is excluded.
 */
export function calculatePaintingEstimate(input: PaintingEstimateInput): PaintingEstimateResult {
  const values = [
    input.roomLengthFt,
    input.roomWidthFt,
    input.wallHeightFt,
    input.directWallAreaSqFt,
    input.directCeilingAreaSqFt,
    input.doorsCount,
    input.areaPerDoorSqFt,
    input.windowsCount,
    input.areaPerWindowSqFt,
    input.wallCoats,
    input.ceilingCoats,
    input.paintCoverageSqFtPerGallon,
    input.paintCostPerGallon,
    input.customPrimerSqFt,
    input.primerCoats,
    input.primerCoverageSqFtPerGallon,
    input.primerCostPerGallon,
    input.wasteAllowancePct,
    input.surfacePrepHours,
    input.paintingHoursTotal,
    input.hourlyLaborRate,
    input.additionalMaterialsCost,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidPaintingResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.paintCoverageSqFtPerGallon <= 0) {
    return invalidPaintingResult('Paint coverage per gallon must be greater than zero.');
  }
  if (input.primerScope !== 'none' && input.primerCoats > 0 && input.primerCoverageSqFtPerGallon <= 0) {
    return invalidPaintingResult('Primer coverage per gallon must be greater than zero when primer is required.');
  }
  if (
    input.doorsCount < 0 ||
    input.windowsCount < 0 ||
    input.areaPerDoorSqFt < 0 ||
    input.areaPerWindowSqFt < 0 ||
    input.wallCoats < 0 ||
    input.ceilingCoats < 0 ||
    input.primerCoats < 0 ||
    input.wasteAllowancePct < 0 ||
    input.surfacePrepHours < 0 ||
    input.paintingHoursTotal < 0 ||
    input.hourlyLaborRate < 0 ||
    input.additionalMaterialsCost < 0
  ) {
    return invalidPaintingResult('Dimensions, quantities, hours, and rates cannot be negative.');
  }

  let grossWallAreaSqFt = 0;
  let rawCeilingAreaSqFt = 0;
  if (input.areaMode === 'room-dimensions') {
    if (input.roomLengthFt < 0 || input.roomWidthFt < 0 || input.wallHeightFt < 0) {
      return invalidPaintingResult('Room dimensions cannot be negative.');
    }
    const perimeter = 2 * (input.roomLengthFt + input.roomWidthFt);
    grossWallAreaSqFt = perimeter * input.wallHeightFt;
    rawCeilingAreaSqFt = input.roomLengthFt * input.roomWidthFt;
  } else {
    if (input.directWallAreaSqFt < 0 || input.directCeilingAreaSqFt < 0) {
      return invalidPaintingResult('Direct wall and ceiling areas cannot be negative.');
    }
    grossWallAreaSqFt = input.directWallAreaSqFt;
    rawCeilingAreaSqFt = input.directCeilingAreaSqFt;
  }

  const rawOpeningsArea = (input.doorsCount * input.areaPerDoorSqFt) + (input.windowsCount * input.areaPerWindowSqFt);
  const openingsCappedWarning = rawOpeningsArea > grossWallAreaSqFt;
  const openingsDeductedSqFt = Math.min(grossWallAreaSqFt, rawOpeningsArea);
  const netWallAreaSqFt = Math.max(0, grossWallAreaSqFt - openingsDeductedSqFt);
  const paintableCeilingAreaSqFt = input.includeCeiling ? rawCeilingAreaSqFt : 0;
  const netPaintableAreaSqFt = netWallAreaSqFt + paintableCeilingAreaSqFt;

  if (netPaintableAreaSqFt <= 0) {
    return invalidPaintingResult('Net paintable area must be greater than zero.');
  }

  const totalPaintApplicationSqFt = (netWallAreaSqFt * input.wallCoats) + (paintableCeilingAreaSqFt * input.ceilingCoats);
  const wasteFactor = 1 + input.wasteAllowancePct / 100;
  const paintGallonsExactRaw = (totalPaintApplicationSqFt / input.paintCoverageSqFtPerGallon) * wasteFactor;
  const paintGallonsToBuy = totalPaintApplicationSqFt > 0 ? Math.ceil(paintGallonsExactRaw) : 0;

  let primerBaseSqFt = 0;
  if (input.primerScope === 'walls-only') {
    primerBaseSqFt = netWallAreaSqFt;
  } else if (input.primerScope === 'walls-and-ceiling') {
    primerBaseSqFt = netPaintableAreaSqFt;
  } else if (input.primerScope === 'spot-custom') {
    primerBaseSqFt = Math.max(0, input.customPrimerSqFt);
  }
  const totalPrimerApplicationSqFt = input.primerScope === 'none' ? 0 : primerBaseSqFt * input.primerCoats;
  const primerGallonsExactRaw = totalPrimerApplicationSqFt > 0
    ? (totalPrimerApplicationSqFt / input.primerCoverageSqFtPerGallon) * wasteFactor
    : 0;
  const primerGallonsToBuy = totalPrimerApplicationSqFt > 0 ? Math.ceil(primerGallonsExactRaw) : 0;

  const paintCost = roundCurrency(paintGallonsToBuy * Math.max(0, input.paintCostPerGallon));
  const primerCost = roundCurrency(primerGallonsToBuy * Math.max(0, input.primerCostPerGallon));
  const extraMaterials = roundCurrency(Math.max(0, input.additionalMaterialsCost));
  const totalMaterialCost = roundCurrency(paintCost + primerCost + extraMaterials);

  const prepLaborCost = roundCurrency(input.surfacePrepHours * input.hourlyLaborRate);
  const paintingLaborCost = roundCurrency(input.paintingHoursTotal * input.hourlyLaborRate);
  const totalLaborCost = roundCurrency(prepLaborCost + paintingLaborCost);
  const directCost = roundCurrency(totalMaterialCost + totalLaborCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });

  if (!pricing.isValid) {
    return invalidPaintingResult(pricing.errorMessage ?? 'Unable to compute painting estimate.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({ id: 'materials', label: 'Paint, Primer & Sundries', amount: totalMaterialCost, percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (totalLaborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Prep & Painting Labor', amount: totalLaborCost, percentageOfTotal: roundCurrency((totalLaborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    grossWallAreaSqFt: roundPrecision(grossWallAreaSqFt, 2),
    openingsDeductedSqFt: roundPrecision(openingsDeductedSqFt, 2),
    netWallAreaSqFt: roundPrecision(netWallAreaSqFt, 2),
    paintableCeilingAreaSqFt: roundPrecision(paintableCeilingAreaSqFt, 2),
    netPaintableAreaSqFt: roundPrecision(netPaintableAreaSqFt, 2),
    totalPaintApplicationSqFt: roundPrecision(totalPaintApplicationSqFt, 2),
    totalPrimerApplicationSqFt: roundPrecision(totalPrimerApplicationSqFt, 2),
    paintGallonsExact: roundPrecision(paintGallonsExactRaw, 2),
    paintGallonsToBuy,
    primerGallonsExact: roundPrecision(primerGallonsExactRaw, 2),
    primerGallonsToBuy,
    paintCost,
    primerCost,
    totalMaterialCost,
    prepLaborCost,
    paintingLaborCost,
    totalLaborCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    openingsCappedWarning,
    breakdown,
    isValid: true,
  };
}
