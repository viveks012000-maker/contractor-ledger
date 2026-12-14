import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export interface FlooringRoomInput {
  id: string;
  name: string;
  lengthFt: number;
  widthFt: number;
}

export type FlooringLaborMode = 'per-sqft' | 'lump-sum';

export interface FlooringInstallationInput {
  rooms: FlooringRoomInput[];
  coveragePerBoxSqFt: number;
  wasteAllowancePct: number;
  costPerBox: number;
  includeUnderlayment: boolean;
  underlaymentCoveragePerRollSqFt: number;
  costPerUnderlaymentRoll: number;
  removalAndDisposalCost: number;
  laborMode: FlooringLaborMode;
  laborRatePerSqFt: number;
  laborLumpSum: number;
  additionalExpenses: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface FlooringInstallationResult {
  netFloorAreaSqFt: number;
  wasteAdjustedAreaSqFt: number;
  boxesRequired: number;
  purchasedFlooringSqFt: number;
  underlaymentRollsRequired: number;
  flooringMaterialCost: number;
  underlaymentCost: number;
  totalMaterialCost: number;
  removalAndDisposalCost: number;
  laborCost: number;
  additionalExpenses: number;
  directCost: number;
  allocatedOverhead: number;
  totalProjectCost: number;
  recommendedSellingPrice: number;
  expectedProfit: number;
  actualMarginPct: number;
  pricePerSqFt: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidFlooringResult(errorMessage: string): FlooringInstallationResult {
  return {
    netFloorAreaSqFt: 0,
    wasteAdjustedAreaSqFt: 0,
    boxesRequired: 0,
    purchasedFlooringSqFt: 0,
    underlaymentRollsRequired: 0,
    flooringMaterialCost: 0,
    underlaymentCost: 0,
    totalMaterialCost: 0,
    removalAndDisposalCost: 0,
    laborCost: 0,
    additionalExpenses: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalProjectCost: 0,
    recommendedSellingPrice: 0,
    expectedProfit: 0,
    actualMarginPct: 0,
    pricePerSqFt: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 17: Flooring Installation Cost Calculator
 * Sums multiple rooms, rounds required purchasable boxes upward after waste, and computes total project selling price.
 */
export function calculateFlooringInstallationCost(input: FlooringInstallationInput): FlooringInstallationResult {
  const rooms = input.rooms || [];
  if (rooms.length === 0) {
    return invalidFlooringResult('Add at least one room to estimate flooring.');
  }

  const values = [
    input.coveragePerBoxSqFt,
    input.wasteAllowancePct,
    input.costPerBox,
    input.underlaymentCoveragePerRollSqFt,
    input.costPerUnderlaymentRoll,
    input.removalAndDisposalCost,
    input.laborRatePerSqFt,
    input.laborLumpSum,
    input.additionalExpenses,
    input.overheadValue,
    input.targetMarginPct,
    ...rooms.flatMap(r => [r.lengthFt, r.widthFt]),
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidFlooringResult('One or more inputs exceed the supported calculation range.');
  }
  if (rooms.some(r => r.lengthFt < 0 || r.widthFt < 0)) {
    return invalidFlooringResult('Room dimensions cannot be negative.');
  }
  if (input.coveragePerBoxSqFt <= 0) {
    return invalidFlooringResult('Material coverage per box must be greater than zero.');
  }
  if (input.includeUnderlayment && input.underlaymentCoveragePerRollSqFt <= 0) {
    return invalidFlooringResult('Underlayment coverage per roll must be greater than zero when included.');
  }
  if (
    input.wasteAllowancePct < 0 ||
    input.costPerBox < 0 ||
    input.costPerUnderlaymentRoll < 0 ||
    input.removalAndDisposalCost < 0 ||
    input.laborRatePerSqFt < 0 ||
    input.laborLumpSum < 0 ||
    input.additionalExpenses < 0
  ) {
    return invalidFlooringResult('Waste allowance and costs cannot be negative.');
  }

  const netFloorAreaSqFtRaw = rooms.reduce((sum, r) => sum + (r.lengthFt * r.widthFt), 0);
  if (netFloorAreaSqFtRaw <= 0) {
    return invalidFlooringResult('Total room floor area must be greater than zero.');
  }

  const wasteAdjustedAreaRaw = netFloorAreaSqFtRaw * (1 + input.wasteAllowancePct / 100);
  const boxesRequired = Math.ceil(wasteAdjustedAreaRaw / input.coveragePerBoxSqFt);
  const purchasedFlooringSqFtRaw = boxesRequired * input.coveragePerBoxSqFt;

  const underlaymentRollsRequired = input.includeUnderlayment
    ? Math.ceil(netFloorAreaSqFtRaw / input.underlaymentCoveragePerRollSqFt)
    : 0;

  const flooringMaterialCost = roundCurrency(boxesRequired * input.costPerBox);
  const underlaymentCost = roundCurrency(underlaymentRollsRequired * input.costPerUnderlaymentRoll);
  const totalMaterialCost = roundCurrency(flooringMaterialCost + underlaymentCost);

  const removalAndDisposalCost = roundCurrency(input.removalAndDisposalCost);
  const laborCost = input.laborMode === 'per-sqft'
    ? roundCurrency(netFloorAreaSqFtRaw * input.laborRatePerSqFt)
    : roundCurrency(input.laborLumpSum);
  const additionalExpenses = roundCurrency(input.additionalExpenses);
  const directCost = roundCurrency(totalMaterialCost + removalAndDisposalCost + laborCost + additionalExpenses);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidFlooringResult(pricing.errorMessage ?? 'Unable to compute flooring pricing.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({ id: 'materials', label: 'Flooring & Underlayment', amount: totalMaterialCost, percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (laborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Installation Labor', amount: laborCost, percentageOfTotal: roundCurrency((laborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (removalAndDisposalCost + additionalExpenses > 0) {
    const otherAmt = roundCurrency(removalAndDisposalCost + additionalExpenses);
    breakdown.push({ id: 'other', label: 'Removal, Prep & Trim', amount: otherAmt, percentageOfTotal: roundCurrency((otherAmt / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    netFloorAreaSqFt: roundPrecision(netFloorAreaSqFtRaw, 2),
    wasteAdjustedAreaSqFt: roundPrecision(wasteAdjustedAreaRaw, 2),
    boxesRequired,
    purchasedFlooringSqFt: roundPrecision(purchasedFlooringSqFtRaw, 2),
    underlaymentRollsRequired,
    flooringMaterialCost,
    underlaymentCost,
    totalMaterialCost,
    removalAndDisposalCost,
    laborCost,
    additionalExpenses,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalProjectCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    pricePerSqFt: roundCurrency(pricing.sellingPrice / netFloorAreaSqFtRaw),
    breakdown,
    isValid: true,
  };
}
