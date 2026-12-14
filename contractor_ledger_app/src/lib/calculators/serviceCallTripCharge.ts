import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export interface ServiceCallTripChargeInput {
  roundTripMiles: number;
  vehicleExpensePerMile: number;
  travelTimeMinutes: number;
  setupTimeMinutes: number;
  minimumBillableLaborMinutes: number;
  loadedHourlyLaborCost: number;
  administrativeCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface ServiceCallTripChargeResult {
  travelVehicleExpense: number;
  totalMinutesCommitted: number;
  totalHoursCommitted: number;
  laborExpense: number;
  administrativeCost: number;
  directServiceCost: number;
  allocatedOverhead: number;
  minimumServiceBreakEvenCost: number;
  recommendedMinimumCharge: number;
  expectedProfit: number;
  actualMarginPct: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidTripResult(errorMessage: string): ServiceCallTripChargeResult {
  return {
    travelVehicleExpense: 0,
    totalMinutesCommitted: 0,
    totalHoursCommitted: 0,
    laborExpense: 0,
    administrativeCost: 0,
    directServiceCost: 0,
    allocatedOverhead: 0,
    minimumServiceBreakEvenCost: 0,
    recommendedMinimumCharge: 0,
    expectedProfit: 0,
    actualMarginPct: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 24: Minimum Service Call & Trip Charge Calculator
 * Explicitly separates vehicle mileage cost from overhead so shared vehicle settings are never counted twice.
 */
export function calculateServiceCallTripCharge(input: ServiceCallTripChargeInput): ServiceCallTripChargeResult {
  const values = [
    input.roundTripMiles,
    input.vehicleExpensePerMile,
    input.travelTimeMinutes,
    input.setupTimeMinutes,
    input.minimumBillableLaborMinutes,
    input.loadedHourlyLaborCost,
    input.administrativeCost,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidTripResult('One or more inputs exceed the supported calculation range.');
  }
  if (
    input.roundTripMiles < 0 ||
    input.vehicleExpensePerMile < 0 ||
    input.travelTimeMinutes < 0 ||
    input.setupTimeMinutes < 0 ||
    input.minimumBillableLaborMinutes < 0 ||
    input.loadedHourlyLaborCost < 0 ||
    input.administrativeCost < 0
  ) {
    return invalidTripResult('Distance, time, and cost inputs cannot be negative.');
  }

  const travelVehicleExpense = roundCurrency(input.roundTripMiles * input.vehicleExpensePerMile);
  const totalMinutesCommitted = input.travelTimeMinutes + input.setupTimeMinutes + input.minimumBillableLaborMinutes;
  const totalHoursCommittedRaw = totalMinutesCommitted / 60;
  const laborExpense = roundCurrency(totalHoursCommittedRaw * input.loadedHourlyLaborCost);
  const administrativeCost = roundCurrency(input.administrativeCost);
  const directServiceCost = roundCurrency(travelVehicleExpense + laborExpense + administrativeCost);

  const pricing = computeOverheadAndPrice({
    directCost: directServiceCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidTripResult(pricing.errorMessage ?? 'Unable to compute service call charge.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (laborExpense > 0) {
    breakdown.push({ id: 'labor', label: 'Travel, Setup & Min Labor', amount: laborExpense, percentageOfTotal: roundCurrency((laborExpense / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (travelVehicleExpense > 0) {
    breakdown.push({ id: 'vehicle', label: 'Vehicle Mileage Expense', amount: travelVehicleExpense, percentageOfTotal: roundCurrency((travelVehicleExpense / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (administrativeCost > 0) {
    breakdown.push({ id: 'admin', label: 'Dispatch / Admin', amount: administrativeCost, percentageOfTotal: roundCurrency((administrativeCost / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    travelVehicleExpense,
    totalMinutesCommitted: roundPrecision(totalMinutesCommitted, 1),
    totalHoursCommitted: roundPrecision(totalHoursCommittedRaw, 2),
    laborExpense,
    administrativeCost,
    directServiceCost,
    allocatedOverhead: pricing.allocatedOverhead,
    minimumServiceBreakEvenCost: pricing.totalCost,
    recommendedMinimumCharge: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    breakdown,
    isValid: true,
  };
}
