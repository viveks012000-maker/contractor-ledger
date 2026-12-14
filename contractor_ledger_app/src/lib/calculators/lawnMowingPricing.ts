import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision, safeDivide } from '../financial/formatters';
import type { CurrencyBreakdownItem } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type LawnAreaUnit = 'sqft' | 'acres';
export type MowingFrequency = 'one-time' | 'weekly' | 'biweekly' | 'monthly';

export interface LawnMowingInput {
  areaUnit: LawnAreaUnit;
  lawnAreaValue: number;
  mowerWidthIn: number;
  operatingSpeedMph: number;
  fieldEfficiencyPct: number; // Accounts for turns, overlap, obstacles (10-100%)
  trimmingAndEdgingMinutes: number;
  travelMinutes: number;
  crewCount: number;
  hourlyLaborRatePerWorker: number;
  fuelCostPerVisit: number;
  equipmentCostPerVisit: number;
  minimumJobCharge: number;
  serviceFrequency: MowingFrequency;
  visitsPerSeason: number;
  targetMarginPct: number;
}

export interface LawnMowingResult {
  lawnAreaSqFt: number;
  lawnAreaAcres: number;
  effectiveCapacitySqFtPerHr: number;
  mowingMinutes: number;
  totalOnSiteMinutes: number;
  totalRouteMinutes: number;
  totalPersonHours: number;
  laborCostPerVisit: number;
  totalCostPerVisit: number;
  calculatedMarginPrice: number;
  suggestedPricePerVisit: number;
  minimumChargeApplied: boolean;
  expectedProfitPerVisit: number;
  actualMarginPct: number;
  projectedSeasonalRevenue: number;
  projectedSeasonalProfit: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

const SQ_FT_PER_ACRE = 43560;

function invalidLawnResult(errorMessage: string): LawnMowingResult {
  return {
    lawnAreaSqFt: 0,
    lawnAreaAcres: 0,
    effectiveCapacitySqFtPerHr: 0,
    mowingMinutes: 0,
    totalOnSiteMinutes: 0,
    totalRouteMinutes: 0,
    totalPersonHours: 0,
    laborCostPerVisit: 0,
    totalCostPerVisit: 0,
    calculatedMarginPrice: 0,
    suggestedPricePerVisit: 0,
    minimumChargeApplied: false,
    expectedProfitPerVisit: 0,
    actualMarginPct: 0,
    projectedSeasonalRevenue: 0,
    projectedSeasonalProfit: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 14: Lawn Mowing Pricing Calculator
 * Models effective field capacity = (width_in / 12) * (speed_mph * 5280) * (efficiency / 100) to avoid unrealistic uninterrupted mowing assumptions.
 */
export function calculateLawnMowingPricing(input: LawnMowingInput): LawnMowingResult {
  const values = [
    input.lawnAreaValue,
    input.mowerWidthIn,
    input.operatingSpeedMph,
    input.fieldEfficiencyPct,
    input.trimmingAndEdgingMinutes,
    input.travelMinutes,
    input.crewCount,
    input.hourlyLaborRatePerWorker,
    input.fuelCostPerVisit,
    input.equipmentCostPerVisit,
    input.minimumJobCharge,
    input.visitsPerSeason,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidLawnResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.lawnAreaValue <= 0) {
    return invalidLawnResult('Lawn area must be greater than zero.');
  }
  if (input.mowerWidthIn <= 0 || input.operatingSpeedMph <= 0) {
    return invalidLawnResult('Mower deck width and operating speed must be greater than zero.');
  }
  if (input.fieldEfficiencyPct <= 0 || input.fieldEfficiencyPct > 100) {
    return invalidLawnResult('Field efficiency must be between 1% and 100%.');
  }
  if (input.crewCount < 1) {
    return invalidLawnResult('Crew count must be at least 1.');
  }
  if (
    input.trimmingAndEdgingMinutes < 0 ||
    input.travelMinutes < 0 ||
    input.hourlyLaborRatePerWorker < 0 ||
    input.fuelCostPerVisit < 0 ||
    input.equipmentCostPerVisit < 0 ||
    input.minimumJobCharge < 0 ||
    input.visitsPerSeason < 0
  ) {
    return invalidLawnResult('Times, rates, fuel, equipment, and visit counts cannot be negative.');
  }

  const lawnAreaSqFt = input.areaUnit === 'acres'
    ? input.lawnAreaValue * SQ_FT_PER_ACRE
    : input.lawnAreaValue;
  const lawnAreaAcres = lawnAreaSqFt / SQ_FT_PER_ACRE;

  const theoreticalSqFtPerHr = (input.mowerWidthIn / 12) * (input.operatingSpeedMph * 5280);
  const effectiveCapacitySqFtPerHr = theoreticalSqFtPerHr * (input.fieldEfficiencyPct / 100);
  const mowingHoursRaw = lawnAreaSqFt / effectiveCapacitySqFtPerHr;
  const mowingMinutesRaw = mowingHoursRaw * 60;
  const totalOnSiteMinutesRaw = mowingMinutesRaw + input.trimmingAndEdgingMinutes;
  const totalRouteMinutesRaw = totalOnSiteMinutesRaw + input.travelMinutes;
  const totalPersonHoursRaw = (totalRouteMinutesRaw / 60) * input.crewCount;

  const laborCostPerVisit = roundCurrency(totalPersonHoursRaw * input.hourlyLaborRatePerWorker);
  const fuelCost = roundCurrency(input.fuelCostPerVisit);
  const equipmentCost = roundCurrency(input.equipmentCostPerVisit);
  const totalCostPerVisit = roundCurrency(laborCostPerVisit + fuelCost + equipmentCost);

  const pricing = computeOverheadAndPrice({
    directCost: totalCostPerVisit,
    overheadMode: 'fixed',
    overheadValue: 0,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidLawnResult(pricing.errorMessage ?? 'Unable to compute lawn mowing price.');
  }

  const minCharge = roundCurrency(input.minimumJobCharge);
  const minimumChargeApplied = minCharge > pricing.sellingPrice;
  const suggestedPricePerVisit = minimumChargeApplied ? minCharge : pricing.sellingPrice;
  const expectedProfitPerVisit = roundCurrency(suggestedPricePerVisit - totalCostPerVisit);
  const actualMarginPct = suggestedPricePerVisit > 0
    ? roundCurrency(safeDivide(expectedProfitPerVisit, suggestedPricePerVisit, 0) * 100)
    : 0;

  const effectiveVisits = input.serviceFrequency === 'one-time' ? 1 : input.visitsPerSeason;
  const projectedSeasonalRevenue = roundCurrency(suggestedPricePerVisit * effectiveVisits);
  const projectedSeasonalProfit = roundCurrency(expectedProfitPerVisit * effectiveVisits);

  const denominator = suggestedPricePerVisit > 0 ? suggestedPricePerVisit : Math.max(totalCostPerVisit, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (laborCostPerVisit > 0) {
    breakdown.push({ id: 'labor', label: 'Crew Labor (Mow + Trim + Travel)', amount: laborCostPerVisit, percentageOfTotal: roundCurrency((laborCostPerVisit / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (fuelCost > 0) {
    breakdown.push({ id: 'fuel', label: 'Fuel', amount: fuelCost, percentageOfTotal: roundCurrency((fuelCost / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (equipmentCost > 0) {
    breakdown.push({ id: 'equipment', label: 'Equipment Allocation', amount: equipmentCost, percentageOfTotal: roundCurrency((equipmentCost / denominator) * 100), color: 'var(--color-chart-equipment)' });
  }
  if (expectedProfitPerVisit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: expectedProfitPerVisit, percentageOfTotal: roundCurrency((expectedProfitPerVisit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    lawnAreaSqFt: roundPrecision(lawnAreaSqFt, 0),
    lawnAreaAcres: roundPrecision(lawnAreaAcres, 3),
    effectiveCapacitySqFtPerHr: roundPrecision(effectiveCapacitySqFtPerHr, 0),
    mowingMinutes: roundPrecision(mowingMinutesRaw, 1),
    totalOnSiteMinutes: roundPrecision(totalOnSiteMinutesRaw, 1),
    totalRouteMinutes: roundPrecision(totalRouteMinutesRaw, 1),
    totalPersonHours: roundPrecision(totalPersonHoursRaw, 2),
    laborCostPerVisit,
    totalCostPerVisit,
    calculatedMarginPrice: pricing.sellingPrice,
    suggestedPricePerVisit,
    minimumChargeApplied,
    expectedProfitPerVisit,
    actualMarginPct,
    projectedSeasonalRevenue,
    projectedSeasonalProfit,
    breakdown,
    isValid: true,
  };
}
