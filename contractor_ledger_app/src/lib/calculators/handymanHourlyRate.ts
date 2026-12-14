import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision, safeDivide } from '../financial/formatters';
import type { CurrencyBreakdownItem } from '../financial/types';
import { hasInvalidFiniteNumbers } from './shared';

export interface HandymanHourlyRateInput {
  desiredAnnualOwnerPay: number;
  workingWeeksPerYear: number;
  workingHoursPerWeek: number;
  billableUtilizationPct: number; // % of total working hours that are billable (1-100)
  insuranceAnnual: number;
  vehicleAnnual: number;
  toolsAnnual: number;
  licensingAnnual: number;
  adminAnnual: number;
  otherOverheadAnnual: number;
  targetProfitMarginPct: number; // Business profit margin on revenue (0-99)
}

export interface HandymanHourlyRateResult {
  totalAnnualWorkingHours: number;
  realisticBillableHours: number;
  nonBillableHours: number;
  totalAnnualOverhead: number;
  totalAnnualOperatingCost: number;
  requiredAnnualRevenue: number;
  annualBusinessProfit: number;
  breakEvenHourlyRate: number;
  profitableHourlyRate: number;
  ownerPayPerBillableHour: number;
  overheadPerBillableHour: number;
  profitPerBillableHour: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidHandymanResult(errorMessage: string): HandymanHourlyRateResult {
  return {
    totalAnnualWorkingHours: 0,
    realisticBillableHours: 0,
    nonBillableHours: 0,
    totalAnnualOverhead: 0,
    totalAnnualOperatingCost: 0,
    requiredAnnualRevenue: 0,
    annualBusinessProfit: 0,
    breakEvenHourlyRate: 0,
    profitableHourlyRate: 0,
    ownerPayPerBillableHour: 0,
    overheadPerBillableHour: 0,
    profitPerBillableHour: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 10: Handyman Hourly Rate Calculator
 * Solo / owner-operator annual revenue target & billable utilization rate builder (distinct from employee Labor Cost Calculator).
 */
export function calculateHandymanHourlyRate(input: HandymanHourlyRateInput): HandymanHourlyRateResult {
  const values = [
    input.desiredAnnualOwnerPay,
    input.workingWeeksPerYear,
    input.workingHoursPerWeek,
    input.billableUtilizationPct,
    input.insuranceAnnual,
    input.vehicleAnnual,
    input.toolsAnnual,
    input.licensingAnnual,
    input.adminAnnual,
    input.otherOverheadAnnual,
    input.targetProfitMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidHandymanResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.workingWeeksPerYear <= 0 || input.workingWeeksPerYear > 52) {
    return invalidHandymanResult('Annual working weeks must be between 1 and 52.');
  }
  if (input.workingHoursPerWeek <= 0 || input.workingHoursPerWeek > 168) {
    return invalidHandymanResult('Working hours per week must be greater than zero and at most 168.');
  }
  if (input.billableUtilizationPct <= 0 || input.billableUtilizationPct > 100) {
    return invalidHandymanResult('Billable utilization must be greater than 0% and at most 100%.');
  }
  if (input.targetProfitMarginPct < 0 || input.targetProfitMarginPct >= 100) {
    return invalidHandymanResult('Target profit margin must be between 0% and less than 100%.');
  }
  if (
    input.desiredAnnualOwnerPay < 0 ||
    input.insuranceAnnual < 0 ||
    input.vehicleAnnual < 0 ||
    input.toolsAnnual < 0 ||
    input.licensingAnnual < 0 ||
    input.adminAnnual < 0 ||
    input.otherOverheadAnnual < 0
  ) {
    return invalidHandymanResult('Compensation and overhead amounts cannot be negative.');
  }

  const totalAnnualWorkingHoursRaw = input.workingWeeksPerYear * input.workingHoursPerWeek;
  const realisticBillableHoursRaw = totalAnnualWorkingHoursRaw * (input.billableUtilizationPct / 100);
  if (realisticBillableHoursRaw <= 0) {
    return invalidHandymanResult('Realistic billable hours must be greater than zero.');
  }

  const ownerPay = roundCurrency(input.desiredAnnualOwnerPay);
  const totalAnnualOverhead = roundCurrency(
    input.insuranceAnnual +
    input.vehicleAnnual +
    input.toolsAnnual +
    input.licensingAnnual +
    input.adminAnnual +
    input.otherOverheadAnnual
  );
  const totalAnnualOperatingCost = roundCurrency(ownerPay + totalAnnualOverhead);

  const rawRequiredRevenue = totalAnnualOperatingCost > 0
    ? totalAnnualOperatingCost / (1 - input.targetProfitMarginPct / 100)
    : 0;
  if (!Number.isFinite(rawRequiredRevenue) || rawRequiredRevenue > MAX_SAFE_CURRENCY) {
    return invalidHandymanResult('Required annual revenue exceeds the safe currency range.');
  }

  const requiredAnnualRevenue = roundCurrency(rawRequiredRevenue);
  const annualBusinessProfit = roundCurrency(requiredAnnualRevenue - totalAnnualOperatingCost);
  const breakEvenHourlyRate = roundCurrency(safeDivide(totalAnnualOperatingCost, realisticBillableHoursRaw, 0));
  const profitableHourlyRate = roundCurrency(safeDivide(requiredAnnualRevenue, realisticBillableHoursRaw, 0));
  const ownerPayPerBillableHour = roundCurrency(safeDivide(ownerPay, realisticBillableHoursRaw, 0));
  const overheadPerBillableHour = roundCurrency(safeDivide(totalAnnualOverhead, realisticBillableHoursRaw, 0));
  const profitPerBillableHour = roundCurrency(safeDivide(annualBusinessProfit, realisticBillableHoursRaw, 0));

  const denominator = requiredAnnualRevenue > 0 ? requiredAnnualRevenue : Math.max(totalAnnualOperatingCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (ownerPay > 0) {
    breakdown.push({ id: 'owner-pay', label: 'Owner Compensation', amount: ownerPay, percentageOfTotal: roundCurrency((ownerPay / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (totalAnnualOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Annual Business Overhead', amount: totalAnnualOverhead, percentageOfTotal: roundCurrency((totalAnnualOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (annualBusinessProfit > 0) {
    breakdown.push({ id: 'profit', label: 'Business Net Profit Reserve', amount: annualBusinessProfit, percentageOfTotal: roundCurrency((annualBusinessProfit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    totalAnnualWorkingHours: roundPrecision(totalAnnualWorkingHoursRaw, 1),
    realisticBillableHours: roundPrecision(realisticBillableHoursRaw, 1),
    nonBillableHours: roundPrecision(totalAnnualWorkingHoursRaw - realisticBillableHoursRaw, 1),
    totalAnnualOverhead,
    totalAnnualOperatingCost,
    requiredAnnualRevenue,
    annualBusinessProfit,
    breakEvenHourlyRate,
    profitableHourlyRate,
    ownerPayPerBillableHour,
    overheadPerBillableHour,
    profitPerBillableHour,
    breakdown,
    isValid: true,
  };
}
