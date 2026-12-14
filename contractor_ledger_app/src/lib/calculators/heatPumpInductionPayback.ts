import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export const BTU_PER_THERM = 100_000;
export const BTU_PER_KWH = 3_412.14;

export interface HeatPumpPaybackInput {
  electricityRatePerKwh: number;
  gasRatePerTherm: number;
  annualElectricityEscalationPct: number;
  annualGasEscalationPct: number;
  analysisHorizonYears: number;

  // Segment 1: Space Heating (Heat Pump COP vs Gas Furnace AFUE)
  includeSpaceHeating: boolean;
  spaceHeatingGasThermsPerYear: number;
  gasFurnaceAfuePct: number; // e.g., 80% or 95%
  heatPumpSeasonalCop: number; // Seasonal COP (note: HSPF2 / 3.41214)
  spaceHeatingInstallCost: number;
  spaceHeatingBaselineGasReplaceCost: number;

  // Segment 2: Water Heating (HPWH UEF vs Gas UEF)
  includeWaterHeating: boolean;
  waterHeatingGasThermsPerYear: number;
  gasWaterHeaterUef: number; // e.g., 0.62
  heatPumpWaterHeaterUef: number; // e.g., 3.30
  waterHeaterInstallCost: number;
  waterHeaterBaselineGasReplaceCost: number;

  // Segment 3: Cooking (Induction thermal efficiency vs Gas burner thermal efficiency)
  includeCooking: boolean;
  cookingGasThermsPerYear: number;
  gasCooktopEfficiencyPct: number; // DOE typical ~32-40%
  inductionCooktopEfficiencyPct: number; // DOE typical ~84-90% (NOT heat pump COP)
  cookingInstallCost: number;
  cookingBaselineGasReplaceCost: number;

  annualMaintenanceDifference: number; // Positive => electric system costs more per year to maintain; negative => saves
  userConfirmedRebates: number; // Must be explicitly verified & entered by user (25C ended Dec 31, 2025)
}

export interface ElectrificationSegmentBreakdown {
  id: 'space' | 'water' | 'cooking';
  label: string;
  deliveredAnnualBtu: number;
  baselineGasTherms: number;
  newElectricKwh: number;
  year1GasCost: number;
  year1ElectricCost: number;
  year1OperatingSavings: number;
}

export interface PaybackYearPoint {
  year: number;
  gasCost: number;
  electricCost: number;
  annualSavings: number;
  cumulativeNetCashFlow: number;
}

export interface HeatPumpPaybackResult {
  segments: ElectrificationSegmentBreakdown[];
  totalAnnualGasThermsDisplaced: number;
  totalNewAnnualElectricKwh: number;
  year1BaselineGasCost: number;
  year1NewElectricCost: number;
  year1AnnualOperatingSavings: number;
  grossProjectInstallCost: number;
  avoidedGasReplacementCost: number;
  userConfirmedRebates: number;
  netIncrementalInvestment: number;
  hasPositivePayback: boolean;
  simplePaybackYears: number | null;
  horizonCumulativeNetSavings: number;
  yearlyProjection: PaybackYearPoint[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidPaybackResult(errorMessage: string): HeatPumpPaybackResult {
  return {
    segments: [],
    totalAnnualGasThermsDisplaced: 0,
    totalNewAnnualElectricKwh: 0,
    year1BaselineGasCost: 0,
    year1NewElectricCost: 0,
    year1AnnualOperatingSavings: 0,
    grossProjectInstallCost: 0,
    avoidedGasReplacementCost: 0,
    userConfirmedRebates: 0,
    netIncrementalInvestment: 0,
    hasPositivePayback: false,
    simplePaybackYears: null,
    horizonCumulativeNetSavings: 0,
    yearlyProjection: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 29: Gas-to-Heat-Pump & Induction Payback Calculator
 * Strictly separates space heating COP, water heating UEF, and induction cooking thermal efficiency.
 * Uses exact US conversions (1 therm = 100,000 BTU, 1 kWh = 3,412.14 BTU) and zero auto-applied expired tax credits.
 */
export function calculateHeatPumpInductionPayback(input: HeatPumpPaybackInput): HeatPumpPaybackResult {
  const values = [
    input.electricityRatePerKwh,
    input.gasRatePerTherm,
    input.annualElectricityEscalationPct,
    input.annualGasEscalationPct,
    input.analysisHorizonYears,
    input.spaceHeatingGasThermsPerYear,
    input.gasFurnaceAfuePct,
    input.heatPumpSeasonalCop,
    input.spaceHeatingInstallCost,
    input.spaceHeatingBaselineGasReplaceCost,
    input.waterHeatingGasThermsPerYear,
    input.gasWaterHeaterUef,
    input.heatPumpWaterHeaterUef,
    input.waterHeaterInstallCost,
    input.waterHeaterBaselineGasReplaceCost,
    input.cookingGasThermsPerYear,
    input.gasCooktopEfficiencyPct,
    input.inductionCooktopEfficiencyPct,
    input.cookingInstallCost,
    input.cookingBaselineGasReplaceCost,
    input.annualMaintenanceDifference,
    input.userConfirmedRebates,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidPaybackResult('One or more inputs exceed the supported calculation range.');
  }
  if (!input.includeSpaceHeating && !input.includeWaterHeating && !input.includeCooking) {
    return invalidPaybackResult('Enable at least one conversion segment (Space Heating, Water Heating, or Cooking).');
  }
  if (input.electricityRatePerKwh < 0 || input.gasRatePerTherm < 0 || input.userConfirmedRebates < 0) {
    return invalidPaybackResult('Utility rates and rebates cannot be negative.');
  }
  if (input.analysisHorizonYears < 1 || input.analysisHorizonYears > 40 || !Number.isInteger(input.analysisHorizonYears)) {
    return invalidPaybackResult('Analysis horizon must be a whole number between 1 and 40 years.');
  }

  const segments: ElectrificationSegmentBreakdown[] = [];
  let grossProjectInstallCost = 0;
  let avoidedGasReplacementCost = 0;

  if (input.includeSpaceHeating) {
    if (input.gasFurnaceAfuePct <= 0 || input.gasFurnaceAfuePct > 100 || input.heatPumpSeasonalCop <= 0) {
      return invalidPaybackResult('Furnace AFUE (1–100%) and heat pump seasonal COP (> 0) must be valid.');
    }
    if (input.spaceHeatingGasThermsPerYear < 0 || input.spaceHeatingInstallCost < 0 || input.spaceHeatingBaselineGasReplaceCost < 0) {
      return invalidPaybackResult('Space heating therms and costs cannot be negative.');
    }
    const deliveredBtu = input.spaceHeatingGasThermsPerYear * BTU_PER_THERM * (input.gasFurnaceAfuePct / 100);
    const kwh = deliveredBtu / (BTU_PER_KWH * input.heatPumpSeasonalCop);
    const gasCost = roundCurrency(input.spaceHeatingGasThermsPerYear * input.gasRatePerTherm);
    const elecCost = roundCurrency(kwh * input.electricityRatePerKwh);
    segments.push({
      id: 'space',
      label: 'Space Heating (Heat Pump)',
      deliveredAnnualBtu: Math.round(deliveredBtu),
      baselineGasTherms: roundPrecision(input.spaceHeatingGasThermsPerYear, 1),
      newElectricKwh: roundPrecision(kwh, 1),
      year1GasCost: gasCost,
      year1ElectricCost: elecCost,
      year1OperatingSavings: roundCurrency(gasCost - elecCost),
    });
    grossProjectInstallCost += input.spaceHeatingInstallCost;
    avoidedGasReplacementCost += input.spaceHeatingBaselineGasReplaceCost;
  }

  if (input.includeWaterHeating) {
    if (input.gasWaterHeaterUef <= 0 || input.gasWaterHeaterUef > 1.5 || input.heatPumpWaterHeaterUef <= 0) {
      return invalidPaybackResult('Water heater UEF values must be greater than zero.');
    }
    if (input.waterHeatingGasThermsPerYear < 0 || input.waterHeaterInstallCost < 0 || input.waterHeaterBaselineGasReplaceCost < 0) {
      return invalidPaybackResult('Water heating therms and costs cannot be negative.');
    }
    const deliveredBtu = input.waterHeatingGasThermsPerYear * BTU_PER_THERM * input.gasWaterHeaterUef;
    const kwh = deliveredBtu / (BTU_PER_KWH * input.heatPumpWaterHeaterUef);
    const gasCost = roundCurrency(input.waterHeatingGasThermsPerYear * input.gasRatePerTherm);
    const elecCost = roundCurrency(kwh * input.electricityRatePerKwh);
    segments.push({
      id: 'water',
      label: 'Water Heating (Heat Pump WH)',
      deliveredAnnualBtu: Math.round(deliveredBtu),
      baselineGasTherms: roundPrecision(input.waterHeatingGasThermsPerYear, 1),
      newElectricKwh: roundPrecision(kwh, 1),
      year1GasCost: gasCost,
      year1ElectricCost: elecCost,
      year1OperatingSavings: roundCurrency(gasCost - elecCost),
    });
    grossProjectInstallCost += input.waterHeaterInstallCost;
    avoidedGasReplacementCost += input.waterHeaterBaselineGasReplaceCost;
  }

  if (input.includeCooking) {
    if (
      input.gasCooktopEfficiencyPct <= 0 || input.gasCooktopEfficiencyPct > 100 ||
      input.inductionCooktopEfficiencyPct <= 0 || input.inductionCooktopEfficiencyPct > 100
    ) {
      return invalidPaybackResult('Cooktop thermal efficiencies must be between 1% and 100%.');
    }
    if (input.cookingGasThermsPerYear < 0 || input.cookingInstallCost < 0 || input.cookingBaselineGasReplaceCost < 0) {
      return invalidPaybackResult('Cooking therms and costs cannot be negative.');
    }
    const deliveredBtu = input.cookingGasThermsPerYear * BTU_PER_THERM * (input.gasCooktopEfficiencyPct / 100);
    const kwh = deliveredBtu / (BTU_PER_KWH * (input.inductionCooktopEfficiencyPct / 100));
    const gasCost = roundCurrency(input.cookingGasThermsPerYear * input.gasRatePerTherm);
    const elecCost = roundCurrency(kwh * input.electricityRatePerKwh);
    segments.push({
      id: 'cooking',
      label: 'Cooking (Induction Range/Cooktop)',
      deliveredAnnualBtu: Math.round(deliveredBtu),
      baselineGasTherms: roundPrecision(input.cookingGasThermsPerYear, 1),
      newElectricKwh: roundPrecision(kwh, 1),
      year1GasCost: gasCost,
      year1ElectricCost: elecCost,
      year1OperatingSavings: roundCurrency(gasCost - elecCost),
    });
    grossProjectInstallCost += input.cookingInstallCost;
    avoidedGasReplacementCost += input.cookingBaselineGasReplaceCost;
  }

  const totalAnnualGasThermsDisplaced = roundPrecision(segments.reduce((s, x) => s + x.baselineGasTherms, 0), 1);
  const totalNewAnnualElectricKwh = roundPrecision(segments.reduce((s, x) => s + x.newElectricKwh, 0), 1);
  const year1BaselineGasCost = roundCurrency(segments.reduce((s, x) => s + x.year1GasCost, 0));
  const year1NewElectricCost = roundCurrency(segments.reduce((s, x) => s + x.year1ElectricCost, 0));
  const year1AnnualOperatingSavings = roundCurrency(year1BaselineGasCost - year1NewElectricCost - input.annualMaintenanceDifference);

  grossProjectInstallCost = roundCurrency(grossProjectInstallCost);
  avoidedGasReplacementCost = roundCurrency(avoidedGasReplacementCost);
  const userConfirmedRebates = roundCurrency(input.userConfirmedRebates);
  const netIncrementalInvestment = roundCurrency(
    Math.max(0, grossProjectInstallCost - avoidedGasReplacementCost - userConfirmedRebates)
  );

  const hasPositivePayback = year1AnnualOperatingSavings > 0;
  const simplePaybackYears = hasPositivePayback
    ? (netIncrementalInvestment <= 0 ? 0 : roundPrecision(netIncrementalInvestment / year1AnnualOperatingSavings, 1))
    : null;

  const yearlyProjection: PaybackYearPoint[] = [];
  let cumulative = -netIncrementalInvestment;
  const gasEsc = input.annualGasEscalationPct / 100;
  const elecEsc = input.annualElectricityEscalationPct / 100;

  for (let year = 1; year <= input.analysisHorizonYears; year += 1) {
    const gasCostY = roundCurrency(year1BaselineGasCost * Math.pow(1 + gasEsc, year - 1));
    const elecCostY = roundCurrency(year1NewElectricCost * Math.pow(1 + elecEsc, year - 1));
    const annualSavingsY = roundCurrency(gasCostY - elecCostY - input.annualMaintenanceDifference);
    cumulative = roundCurrency(cumulative + annualSavingsY);
    yearlyProjection.push({
      year,
      gasCost: gasCostY,
      electricCost: elecCostY,
      annualSavings: annualSavingsY,
      cumulativeNetCashFlow: cumulative,
    });
  }

  return {
    segments,
    totalAnnualGasThermsDisplaced,
    totalNewAnnualElectricKwh,
    year1BaselineGasCost,
    year1NewElectricCost,
    year1AnnualOperatingSavings,
    grossProjectInstallCost,
    avoidedGasReplacementCost,
    userConfirmedRebates,
    netIncrementalInvestment,
    hasPositivePayback,
    simplePaybackYears,
    horizonCumulativeNetSavings: cumulative,
    yearlyProjection,
    isValid: true,
  };
}
