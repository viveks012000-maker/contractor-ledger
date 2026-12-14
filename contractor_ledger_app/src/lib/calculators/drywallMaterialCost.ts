import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type DrywallSheetSize = '4x8' | '4x10' | '4x12' | 'custom';

export interface DrywallMaterialInput {
  wallAreaSqFt: number;
  ceilingAreaSqFt: number;
  doorsCount: number;
  doorAreaSqFt: number;
  windowsCount: number;
  windowAreaSqFt: number;
  layers: number;
  sheetSize: DrywallSheetSize;
  customSheetWidthFt: number;
  customSheetLengthFt: number;
  wasteAllowancePct: number;
  screwsPerSheet: number;
  screwsPerBox: number;
  compoundSqFtPerGallon: number;
  tapeSqFtPerRoll: number;
  costPerSheet: number;
  costPerScrewBox: number;
  costPerGallonCompound: number;
  costPerTapeRoll: number;
  hangingLaborCost: number;
  finishingLaborCost: number;
  additionalMaterialsCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface DrywallMaterialResult {
  openingsDeductedSqFt: number;
  netWallAreaSqFt: number;
  singleLayerSurfaceSqFt: number;
  totalDrywallAreaSqFt: number;
  sheetAreaSqFt: number;
  wasteAdjustedAreaSqFt: number;
  sheetsNeeded: number;
  estimatedScrews: number;
  screwBoxesNeeded: number;
  compoundGallonsNeeded: number;
  tapeRollsNeeded: number;
  totalMaterialCost: number;
  totalLaborAndFinishingCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalJobCost: number;
  recommendedSellingPrice: number;
  expectedProfit: number;
  openingsCappedWarning: boolean;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidDrywallResult(errorMessage: string): DrywallMaterialResult {
  return {
    openingsDeductedSqFt: 0,
    netWallAreaSqFt: 0,
    singleLayerSurfaceSqFt: 0,
    totalDrywallAreaSqFt: 0,
    sheetAreaSqFt: 0,
    wasteAdjustedAreaSqFt: 0,
    sheetsNeeded: 0,
    estimatedScrews: 0,
    screwBoxesNeeded: 0,
    compoundGallonsNeeded: 0,
    tapeRollsNeeded: 0,
    totalMaterialCost: 0,
    totalLaborAndFinishingCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalJobCost: 0,
    recommendedSellingPrice: 0,
    expectedProfit: 0,
    openingsCappedWarning: false,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 16: Drywall Material & Cost Calculator
 * Area-based sheet estimate; compound & tape cover the exposed face once rather than multiplying by inner fireboard layers.
 */
export function calculateDrywallMaterialCost(input: DrywallMaterialInput): DrywallMaterialResult {
  const values = [
    input.wallAreaSqFt,
    input.ceilingAreaSqFt,
    input.doorsCount,
    input.doorAreaSqFt,
    input.windowsCount,
    input.windowAreaSqFt,
    input.layers,
    input.customSheetWidthFt,
    input.customSheetLengthFt,
    input.wasteAllowancePct,
    input.screwsPerSheet,
    input.screwsPerBox,
    input.compoundSqFtPerGallon,
    input.tapeSqFtPerRoll,
    input.costPerSheet,
    input.costPerScrewBox,
    input.costPerGallonCompound,
    input.costPerTapeRoll,
    input.hangingLaborCost,
    input.finishingLaborCost,
    input.additionalMaterialsCost,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidDrywallResult('One or more inputs exceed the supported calculation range.');
  }
  if (
    input.wallAreaSqFt < 0 ||
    input.ceilingAreaSqFt < 0 ||
    input.doorsCount < 0 ||
    input.doorAreaSqFt < 0 ||
    input.windowsCount < 0 ||
    input.windowAreaSqFt < 0 ||
    input.wasteAllowancePct < 0 ||
    input.screwsPerSheet < 0 ||
    input.screwsPerBox < 0 ||
    input.compoundSqFtPerGallon < 0 ||
    input.tapeSqFtPerRoll < 0 ||
    input.hangingLaborCost < 0 ||
    input.finishingLaborCost < 0 ||
    input.additionalMaterialsCost < 0
  ) {
    return invalidDrywallResult('Areas, counts, coverages, and costs cannot be negative.');
  }
  if (input.layers < 1 || !Number.isInteger(input.layers)) {
    return invalidDrywallResult('Number of drywall layers must be a whole number of at least 1.');
  }

  let sheetAreaSqFt = 32;
  if (input.sheetSize === '4x8') sheetAreaSqFt = 32;
  else if (input.sheetSize === '4x10') sheetAreaSqFt = 40;
  else if (input.sheetSize === '4x12') sheetAreaSqFt = 48;
  else {
    if (input.customSheetWidthFt <= 0 || input.customSheetLengthFt <= 0) {
      return invalidDrywallResult('Custom sheet width and length must be greater than zero.');
    }
    sheetAreaSqFt = input.customSheetWidthFt * input.customSheetLengthFt;
  }

  const rawOpeningsArea = (input.doorsCount * input.doorAreaSqFt) + (input.windowsCount * input.windowAreaSqFt);
  const openingsCappedWarning = rawOpeningsArea > input.wallAreaSqFt;
  const openingsDeductedSqFt = Math.min(input.wallAreaSqFt, rawOpeningsArea);
  const netWallAreaSqFt = Math.max(0, input.wallAreaSqFt - openingsDeductedSqFt);
  const singleLayerSurfaceSqFt = netWallAreaSqFt + input.ceilingAreaSqFt;

  if (singleLayerSurfaceSqFt <= 0) {
    return invalidDrywallResult('Net drywall surface area must be greater than zero.');
  }

  const totalDrywallAreaSqFt = singleLayerSurfaceSqFt * input.layers;
  const wasteAdjustedAreaSqFt = totalDrywallAreaSqFt * (1 + input.wasteAllowancePct / 100);
  const sheetsNeeded = Math.ceil(wasteAdjustedAreaSqFt / sheetAreaSqFt);

  const estimatedScrews = Math.ceil(sheetsNeeded * input.screwsPerSheet);
  const screwBoxesNeeded = input.screwsPerBox > 0 && estimatedScrews > 0
    ? Math.ceil(estimatedScrews / input.screwsPerBox)
    : 0;

  // Joint compound and tape apply to the finished exposed surface
  const compoundGallonsNeeded = input.compoundSqFtPerGallon > 0
    ? Math.ceil(singleLayerSurfaceSqFt / input.compoundSqFtPerGallon)
    : 0;
  const tapeRollsNeeded = input.tapeSqFtPerRoll > 0
    ? Math.ceil(singleLayerSurfaceSqFt / input.tapeSqFtPerRoll)
    : 0;

  const sheetsCost = roundCurrency(sheetsNeeded * Math.max(0, input.costPerSheet));
  const screwsCost = roundCurrency(screwBoxesNeeded * Math.max(0, input.costPerScrewBox));
  const compoundCost = roundCurrency(compoundGallonsNeeded * Math.max(0, input.costPerGallonCompound));
  const tapeCost = roundCurrency(tapeRollsNeeded * Math.max(0, input.costPerTapeRoll));
  const extraMaterials = roundCurrency(Math.max(0, input.additionalMaterialsCost));
  const totalMaterialCost = roundCurrency(sheetsCost + screwsCost + compoundCost + tapeCost + extraMaterials);

  const totalLaborAndFinishingCost = roundCurrency(input.hangingLaborCost + input.finishingLaborCost);
  const directCost = roundCurrency(totalMaterialCost + totalLaborAndFinishingCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidDrywallResult(pricing.errorMessage ?? 'Unable to compute drywall estimate.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({ id: 'materials', label: 'Drywall, Mud, Tape & Screws', amount: totalMaterialCost, percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (totalLaborAndFinishingCost > 0) {
    breakdown.push({ id: 'labor', label: 'Hanging & Finishing Labor', amount: totalLaborAndFinishingCost, percentageOfTotal: roundCurrency((totalLaborAndFinishingCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    openingsDeductedSqFt: roundPrecision(openingsDeductedSqFt, 2),
    netWallAreaSqFt: roundPrecision(netWallAreaSqFt, 2),
    singleLayerSurfaceSqFt: roundPrecision(singleLayerSurfaceSqFt, 2),
    totalDrywallAreaSqFt: roundPrecision(totalDrywallAreaSqFt, 2),
    sheetAreaSqFt: roundPrecision(sheetAreaSqFt, 2),
    wasteAdjustedAreaSqFt: roundPrecision(wasteAdjustedAreaSqFt, 2),
    sheetsNeeded,
    estimatedScrews,
    screwBoxesNeeded,
    compoundGallonsNeeded,
    tapeRollsNeeded,
    totalMaterialCost,
    totalLaborAndFinishingCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalJobCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    openingsCappedWarning,
    breakdown,
    isValid: true,
  };
}
