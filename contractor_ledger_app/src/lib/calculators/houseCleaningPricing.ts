import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision, safeDivide } from '../financial/formatters';
import type { CurrencyBreakdownItem } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type CleaningServiceType = 'standard' | 'deep' | 'move-in-out';
export type CleaningFrequency = 'one-time' | 'weekly' | 'biweekly' | 'monthly';

export interface HouseCleaningInput {
  propertyAreaSqFt: number;
  bedrooms: number;
  bathrooms: number;
  serviceType: CleaningServiceType;
  estimatedOnSiteHours: number; // User-entered expected duration on site (hours)
  numberOfCleaners: number;
  hourlyLaborRatePerCleaner: number;
  suppliesCostPerVisit: number;
  travelCostPerVisit: number;
  serviceFrequency: CleaningFrequency;
  targetMarginPct: number;
}

export interface HouseCleaningResult {
  totalPersonHours: number;
  laborCostPerVisit: number;
  totalServiceCost: number;
  suggestedCustomerPrice: number;
  expectedProfitPerVisit: number;
  actualMarginPct: number;
  pricePerPersonHour: number;
  pricePerSqFt: number;
  annualVisits: number;
  projectedAnnualRevenue: number;
  projectedAnnualProfit: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidCleaningResult(errorMessage: string): HouseCleaningResult {
  return {
    totalPersonHours: 0,
    laborCostPerVisit: 0,
    totalServiceCost: 0,
    suggestedCustomerPrice: 0,
    expectedProfitPerVisit: 0,
    actualMarginPct: 0,
    pricePerPersonHour: 0,
    pricePerSqFt: 0,
    annualVisits: 1,
    projectedAnnualRevenue: 0,
    projectedAnnualProfit: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 18: House Cleaning Pricing Calculator
 * Calculates person-hours, cost per cleaning, margin-based price, and recurring annual totals from user-entered durations.
 */
export function calculateHouseCleaningPricing(input: HouseCleaningInput): HouseCleaningResult {
  const values = [
    input.propertyAreaSqFt,
    input.bedrooms,
    input.bathrooms,
    input.estimatedOnSiteHours,
    input.numberOfCleaners,
    input.hourlyLaborRatePerCleaner,
    input.suppliesCostPerVisit,
    input.travelCostPerVisit,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidCleaningResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.estimatedOnSiteHours <= 0) {
    return invalidCleaningResult('Estimated work duration on site must be greater than zero.');
  }
  if (input.numberOfCleaners < 1) {
    return invalidCleaningResult('Number of cleaners must be at least 1.');
  }
  if (
    input.propertyAreaSqFt < 0 ||
    input.bedrooms < 0 ||
    input.bathrooms < 0 ||
    input.hourlyLaborRatePerCleaner < 0 ||
    input.suppliesCostPerVisit < 0 ||
    input.travelCostPerVisit < 0
  ) {
    return invalidCleaningResult('Property figures, rates, supplies, and travel costs cannot be negative.');
  }

  const totalPersonHoursRaw = input.estimatedOnSiteHours * input.numberOfCleaners;
  const laborCostPerVisit = roundCurrency(totalPersonHoursRaw * input.hourlyLaborRatePerCleaner);
  const supplies = roundCurrency(input.suppliesCostPerVisit);
  const travel = roundCurrency(input.travelCostPerVisit);
  const totalServiceCost = roundCurrency(laborCostPerVisit + supplies + travel);

  const pricing = computeOverheadAndPrice({
    directCost: totalServiceCost,
    overheadMode: 'fixed',
    overheadValue: 0,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidCleaningResult(pricing.errorMessage ?? 'Unable to calculate cleaning price.');
  }

  const annualVisitsMap: Record<CleaningFrequency, number> = {
    'one-time': 1,
    weekly: 52,
    biweekly: 26,
    monthly: 12,
  };
  const annualVisits = annualVisitsMap[input.serviceFrequency];
  const projectedAnnualRevenue = roundCurrency(pricing.sellingPrice * annualVisits);
  const projectedAnnualProfit = roundCurrency(pricing.profit * annualVisits);

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(totalServiceCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (laborCostPerVisit > 0) {
    breakdown.push({ id: 'labor', label: 'Cleaner Labor', amount: laborCostPerVisit, percentageOfTotal: roundCurrency((laborCostPerVisit / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (supplies > 0) {
    breakdown.push({ id: 'supplies', label: 'Cleaning Supplies', amount: supplies, percentageOfTotal: roundCurrency((supplies / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (travel > 0) {
    breakdown.push({ id: 'travel', label: 'Travel', amount: travel, percentageOfTotal: roundCurrency((travel / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    totalPersonHours: roundPrecision(totalPersonHoursRaw, 2),
    laborCostPerVisit,
    totalServiceCost,
    suggestedCustomerPrice: pricing.sellingPrice,
    expectedProfitPerVisit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    pricePerPersonHour: roundCurrency(safeDivide(pricing.sellingPrice, totalPersonHoursRaw, 0)),
    pricePerSqFt: input.propertyAreaSqFt > 0 ? roundPrecision(pricing.sellingPrice / input.propertyAreaSqFt, 4) : 0,
    annualVisits,
    projectedAnnualRevenue,
    projectedAnnualProfit,
    breakdown,
    isValid: true,
  };
}
