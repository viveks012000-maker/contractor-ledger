import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type ConcreteShape = 'rectangular-slab' | 'rectangular-footing' | 'cylindrical-column';
export type ConcreteSupplyMode = 'ready-mix' | 'bagged';

export interface ConcreteQuantityInput {
  shape: ConcreteShape;
  sectionCount: number;
  lengthFt: number;
  widthFt: number; // Used for slab (ft) or footing (ft)
  thicknessIn: number; // Used for slab thickness or footing depth (inches)
  columnDiameterIn: number; // Used for cylindrical column (inches)
  columnHeightFt: number; // Used for cylindrical column (feet)
  wastePct: number;
  supplyMode: ConcreteSupplyMode;
  bagYieldCuFt: number; // User-entered yield per bag (e.g., 0.60 cu ft)
  costPerBag: number;
  readyMixPricePerCuYd: number;
  deliveryFee: number;
  laborAndEquipmentCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface ConcreteQuantityResult {
  singleSectionCuFt: number;
  netCubicFeet: number;
  netCubicYards: number;
  wasteAdjustedCubicFeet: number;
  wasteAdjustedCubicYards: number;
  estimatedBagsNeeded: number;
  concreteMaterialCost: number;
  deliveryFee: number;
  laborAndEquipmentCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalProjectCost: number;
  recommendedSellingPrice: number;
  expectedProfit: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

const CUBIC_FEET_PER_CUBIC_YARD = 27;

function invalidConcreteResult(errorMessage: string): ConcreteQuantityResult {
  return {
    singleSectionCuFt: 0,
    netCubicFeet: 0,
    netCubicYards: 0,
    wasteAdjustedCubicFeet: 0,
    wasteAdjustedCubicYards: 0,
    estimatedBagsNeeded: 0,
    concreteMaterialCost: 0,
    deliveryFee: 0,
    laborAndEquipmentCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalProjectCost: 0,
    recommendedSellingPrice: 0,
    expectedProfit: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 12: Concrete Quantity & Cost Calculator
 * Geometric volume conversion only (1 cu yd = 27 cu ft). Does not perform structural concrete or reinforcement design.
 */
export function calculateConcreteQuantityCost(input: ConcreteQuantityInput): ConcreteQuantityResult {
  const values = [
    input.sectionCount,
    input.lengthFt,
    input.widthFt,
    input.thicknessIn,
    input.columnDiameterIn,
    input.columnHeightFt,
    input.wastePct,
    input.bagYieldCuFt,
    input.costPerBag,
    input.readyMixPricePerCuYd,
    input.deliveryFee,
    input.laborAndEquipmentCost,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidConcreteResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.sectionCount < 1 || !Number.isInteger(input.sectionCount)) {
    return invalidConcreteResult('Number of identical sections must be a whole number of at least 1.');
  }
  if (input.wastePct < 0) {
    return invalidConcreteResult('Waste percentage cannot be negative.');
  }
  if (input.bagYieldCuFt <= 0) {
    return invalidConcreteResult('Concrete bag yield (cu ft) must be greater than zero.');
  }

  let singleSectionCuFtRaw = 0;
  if (input.shape === 'cylindrical-column') {
    if (input.columnDiameterIn <= 0 || input.columnHeightFt <= 0) {
      return invalidConcreteResult('Column diameter and height must be greater than zero.');
    }
    const radiusFt = (input.columnDiameterIn / 12) / 2;
    singleSectionCuFtRaw = Math.PI * radiusFt * radiusFt * input.columnHeightFt;
  } else {
    if (input.lengthFt <= 0 || input.widthFt <= 0 || input.thicknessIn <= 0) {
      return invalidConcreteResult('Length, width, and thickness/depth must be greater than zero.');
    }
    singleSectionCuFtRaw = input.lengthFt * input.widthFt * (input.thicknessIn / 12);
  }

  const netCuFtRaw = singleSectionCuFtRaw * input.sectionCount;
  const netCuYdRaw = netCuFtRaw / CUBIC_FEET_PER_CUBIC_YARD;
  const wasteAdjustedCuFtRaw = netCuFtRaw * (1 + input.wastePct / 100);
  const wasteAdjustedCuYdRaw = wasteAdjustedCuFtRaw / CUBIC_FEET_PER_CUBIC_YARD;

  const estimatedBagsNeeded = Math.ceil(wasteAdjustedCuFtRaw / input.bagYieldCuFt);
  const concreteMaterialCost = input.supplyMode === 'ready-mix'
    ? roundCurrency(wasteAdjustedCuYdRaw * Math.max(0, input.readyMixPricePerCuYd))
    : roundCurrency(estimatedBagsNeeded * Math.max(0, input.costPerBag));

  const deliveryFee = roundCurrency(Math.max(0, input.deliveryFee));
  const laborAndEquipmentCost = roundCurrency(Math.max(0, input.laborAndEquipmentCost));
  const directCost = roundCurrency(concreteMaterialCost + deliveryFee + laborAndEquipmentCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidConcreteResult(pricing.errorMessage ?? 'Unable to compute concrete pricing.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (concreteMaterialCost > 0) {
    breakdown.push({ id: 'concrete', label: 'Concrete Material', amount: concreteMaterialCost, percentageOfTotal: roundCurrency((concreteMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (deliveryFee > 0) {
    breakdown.push({ id: 'delivery', label: 'Delivery / Short-Load Fee', amount: deliveryFee, percentageOfTotal: roundCurrency((deliveryFee / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (laborAndEquipmentCost > 0) {
    breakdown.push({ id: 'labor', label: 'Labor & Equipment', amount: laborAndEquipmentCost, percentageOfTotal: roundCurrency((laborAndEquipmentCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    singleSectionCuFt: roundPrecision(singleSectionCuFtRaw, 2),
    netCubicFeet: roundPrecision(netCuFtRaw, 2),
    netCubicYards: roundPrecision(netCuYdRaw, 2),
    wasteAdjustedCubicFeet: roundPrecision(wasteAdjustedCuFtRaw, 2),
    wasteAdjustedCubicYards: roundPrecision(wasteAdjustedCuYdRaw, 2),
    estimatedBagsNeeded,
    concreteMaterialCost,
    deliveryFee,
    laborAndEquipmentCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalProjectCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    breakdown,
    isValid: true,
  };
}
