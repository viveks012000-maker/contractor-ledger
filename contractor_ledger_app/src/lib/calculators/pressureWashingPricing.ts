import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision, safeDivide } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type PressureWashSurface =
  | 'concrete-driveway'
  | 'wood-deck'
  | 'vinyl-siding'
  | 'brick-paver'
  | 'roof-softwash'
  | 'custom';

export interface PressureWashingInput {
  cleaningAreaSqFt: number;
  surfaceCategory: PressureWashSurface;
  productionRateSqFtPerHr: number;
  crewCount: number;
  hourlyLaborRatePerWorker: number;
  chemicalGallons: number;
  chemicalPricePerGallon: number;
  equipmentHourlyCost: number;
  setupAndCleanupMinutes: number;
  roundTripMiles: number;
  vehicleCostPerMile: number;
  minimumServiceCharge: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface PressureWashingResult {
  washingHours: number;
  setupHours: number;
  totalOnSiteHours: number;
  totalPersonHours: number;
  laborCost: number;
  chemicalCost: number;
  equipmentCost: number;
  travelCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalJobCost: number;
  calculatedMarginPrice: number;
  suggestedQuote: number;
  minimumChargeApplied: boolean;
  pricePerSqFt: number;
  expectedProfit: number;
  actualMarginPct: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidResult(errorMessage: string): PressureWashingResult {
  return {
    washingHours: 0,
    setupHours: 0,
    totalOnSiteHours: 0,
    totalPersonHours: 0,
    laborCost: 0,
    chemicalCost: 0,
    equipmentCost: 0,
    travelCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalJobCost: 0,
    calculatedMarginPrice: 0,
    suggestedQuote: 0,
    minimumChargeApplied: false,
    pricePerSqFt: 0,
    expectedProfit: 0,
    actualMarginPct: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 8: Pressure Washing Pricing Calculator
 */
export function calculatePressureWashingPricing(input: PressureWashingInput): PressureWashingResult {
  const values = [
    input.cleaningAreaSqFt,
    input.productionRateSqFtPerHr,
    input.crewCount,
    input.hourlyLaborRatePerWorker,
    input.chemicalGallons,
    input.chemicalPricePerGallon,
    input.equipmentHourlyCost,
    input.setupAndCleanupMinutes,
    input.roundTripMiles,
    input.vehicleCostPerMile,
    input.minimumServiceCharge,
    input.overheadValue,
    input.targetMarginPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidResult('One or more inputs exceed the supported range.');
  }
  if (input.cleaningAreaSqFt <= 0 || input.productionRateSqFtPerHr <= 0) {
    return invalidResult('Cleaning area and production speed must be greater than zero.');
  }
  if (input.crewCount < 1) {
    return invalidResult('Crew size must be at least 1.');
  }
  if (
    input.hourlyLaborRatePerWorker < 0 ||
    input.chemicalGallons < 0 ||
    input.chemicalPricePerGallon < 0 ||
    input.equipmentHourlyCost < 0 ||
    input.setupAndCleanupMinutes < 0 ||
    input.roundTripMiles < 0 ||
    input.vehicleCostPerMile < 0 ||
    input.minimumServiceCharge < 0
  ) {
    return invalidResult('Costs, quantities, times, and mileage cannot be negative.');
  }

  const washingHoursRaw = input.cleaningAreaSqFt / input.productionRateSqFtPerHr;
  const setupHoursRaw = input.setupAndCleanupMinutes / 60;
  const totalOnSiteHoursRaw = washingHoursRaw + setupHoursRaw;
  const totalPersonHoursRaw = totalOnSiteHoursRaw * input.crewCount;

  const laborCost = roundCurrency(totalPersonHoursRaw * input.hourlyLaborRatePerWorker);
  const chemicalCost = roundCurrency(input.chemicalGallons * input.chemicalPricePerGallon);
  const equipmentCost = roundCurrency(washingHoursRaw * input.equipmentHourlyCost);
  const travelCost = roundCurrency(input.roundTripMiles * input.vehicleCostPerMile);
  const directCost = roundCurrency(laborCost + chemicalCost + equipmentCost + travelCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });

  if (!pricing.isValid) {
    return invalidResult(pricing.errorMessage ?? 'Unable to compute service pricing.');
  }

  const minCharge = roundCurrency(input.minimumServiceCharge);
  const minimumChargeApplied = minCharge > pricing.sellingPrice;
  const suggestedQuote = minimumChargeApplied ? minCharge : pricing.sellingPrice;
  const expectedProfit = roundCurrency(suggestedQuote - pricing.totalCost);
  const actualMarginPct = suggestedQuote > 0
    ? roundCurrency(safeDivide(expectedProfit, suggestedQuote, 0) * 100)
    : 0;
  const pricePerSqFt = roundPrecision(suggestedQuote / input.cleaningAreaSqFt, 4);

  const denominator = suggestedQuote > 0 ? suggestedQuote : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (laborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Crew Labor', amount: laborCost, percentageOfTotal: roundCurrency((laborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (chemicalCost > 0) {
    breakdown.push({ id: 'chemicals', label: 'Chemicals & Detergents', amount: chemicalCost, percentageOfTotal: roundCurrency((chemicalCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (equipmentCost > 0) {
    breakdown.push({ id: 'equipment', label: 'Equipment & Fuel', amount: equipmentCost, percentageOfTotal: roundCurrency((equipmentCost / denominator) * 100), color: 'var(--color-chart-equipment)' });
  }
  if (travelCost > 0) {
    breakdown.push({ id: 'travel', label: 'Travel Expense', amount: travelCost, percentageOfTotal: roundCurrency((travelCost / denominator) * 100), color: 'var(--color-chart-other)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (expectedProfit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: expectedProfit, percentageOfTotal: roundCurrency((expectedProfit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    washingHours: roundPrecision(washingHoursRaw, 2),
    setupHours: roundPrecision(setupHoursRaw, 2),
    totalOnSiteHours: roundPrecision(totalOnSiteHoursRaw, 2),
    totalPersonHours: roundPrecision(totalPersonHoursRaw, 2),
    laborCost,
    chemicalCost,
    equipmentCost,
    travelCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalJobCost: pricing.totalCost,
    calculatedMarginPrice: pricing.sellingPrice,
    suggestedQuote,
    minimumChargeApplied,
    pricePerSqFt,
    expectedProfit,
    actualMarginPct,
    breakdown,
    isValid: true,
  };
}
