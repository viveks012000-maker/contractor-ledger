import { MAX_SAFE_CURRENCY, roundCurrency } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export interface HvacFlatRateInput {
  technicianHours: number;
  baseHourlyWage: number;
  laborBurdenPct: number;
  partsCost: number;
  diagnosticExpense: number;
  travelExpense: number;
  consumablesCost: number;
  warrantyReservePct: number; // % of direct labor + parts reserved for warranty callbacks
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface HvacFlatRateResult {
  loadedHourlyRate: number;
  loadedLaborCost: number;
  partsCost: number;
  diagnosticAndTravelCost: number;
  consumablesCost: number;
  warrantyReserveAmount: number;
  directServiceCost: number;
  allocatedOverhead: number;
  breakEvenPrice: number;
  recommendedFlatRatePrice: number;
  expectedProfit: number;
  actualMarginPct: number;
  markupEquivalentPct: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidHvacResult(errorMessage: string): HvacFlatRateResult {
  return {
    loadedHourlyRate: 0,
    loadedLaborCost: 0,
    partsCost: 0,
    diagnosticAndTravelCost: 0,
    consumablesCost: 0,
    warrantyReserveAmount: 0,
    directServiceCost: 0,
    allocatedOverhead: 0,
    breakEvenPrice: 0,
    recommendedFlatRatePrice: 0,
    expectedProfit: 0,
    actualMarginPct: 0,
    markupEquivalentPct: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 25: HVAC Flat Rate Pricing Calculator
 * Financial flat-rate pricing utility only; provides no mechanical, refrigerant, or repair instructions.
 */
export function calculateHvacFlatRatePricing(input: HvacFlatRateInput): HvacFlatRateResult {
  const values = [
    input.technicianHours,
    input.baseHourlyWage,
    input.laborBurdenPct,
    input.partsCost,
    input.diagnosticExpense,
    input.travelExpense,
    input.consumablesCost,
    input.warrantyReservePct,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidHvacResult('One or more inputs exceed the supported calculation range.');
  }
  if (
    input.technicianHours < 0 ||
    input.baseHourlyWage < 0 ||
    input.laborBurdenPct < 0 ||
    input.partsCost < 0 ||
    input.diagnosticExpense < 0 ||
    input.travelExpense < 0 ||
    input.consumablesCost < 0 ||
    input.warrantyReservePct < 0
  ) {
    return invalidHvacResult('Hours, wages, parts, and reserve percentages cannot be negative.');
  }

  const loadedHourlyRateRaw = input.baseHourlyWage * (1 + input.laborBurdenPct / 100);
  const loadedLaborCost = roundCurrency(input.technicianHours * loadedHourlyRateRaw);
  const partsCost = roundCurrency(input.partsCost);
  const diagnosticAndTravelCost = roundCurrency(input.diagnosticExpense + input.travelExpense);
  const consumablesCost = roundCurrency(input.consumablesCost);
  const warrantyReserveAmount = roundCurrency((loadedLaborCost + partsCost) * (input.warrantyReservePct / 100));

  const directServiceCost = roundCurrency(
    loadedLaborCost + partsCost + diagnosticAndTravelCost + consumablesCost + warrantyReserveAmount
  );

  const pricing = computeOverheadAndPrice({
    directCost: directServiceCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidHvacResult(pricing.errorMessage ?? 'Unable to compute HVAC flat-rate price.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (loadedLaborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Burdened Technician Labor', amount: loadedLaborCost, percentageOfTotal: roundCurrency((loadedLaborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (partsCost + consumablesCost > 0) {
    const partsTotal = roundCurrency(partsCost + consumablesCost);
    breakdown.push({ id: 'parts', label: 'Parts & Consumables', amount: partsTotal, percentageOfTotal: roundCurrency((partsTotal / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (diagnosticAndTravelCost + warrantyReserveAmount > 0) {
    const otherAmt = roundCurrency(diagnosticAndTravelCost + warrantyReserveAmount);
    breakdown.push({ id: 'other', label: 'Trip, Diagnostic & Warranty', amount: otherAmt, percentageOfTotal: roundCurrency((otherAmt / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    loadedHourlyRate: roundCurrency(loadedHourlyRateRaw),
    loadedLaborCost,
    partsCost,
    diagnosticAndTravelCost,
    consumablesCost,
    warrantyReserveAmount,
    directServiceCost,
    allocatedOverhead: pricing.allocatedOverhead,
    breakEvenPrice: pricing.totalCost,
    recommendedFlatRatePrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    markupEquivalentPct: pricing.markupEquivalentPct,
    breakdown,
    isValid: true,
  };
}
