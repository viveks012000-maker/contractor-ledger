import { MAX_SAFE_CURRENCY, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type RunningPowerInputMode = 'watts' | 'amps';
export type StartupInputMode = 'none' | 'watts' | 'lra-amps' | 'soft-start-watts';

export interface GeneratorLoadItemInput {
  id: string;
  name: string;
  quantity: number;
  runningMode: RunningPowerInputMode;
  runningWatts: number;
  runningAmps: number;
  runningPowerFactor: number; // 0.1 to 1.0 (e.g., 1.0 resistive, 0.85 motor)
  powerFactorConfirmed: boolean;
  startupMode: StartupInputMode;
  startupWatts: number; // Manufacturer starting watts or documented soft-start watts
  lockedRotorAmps: number; // Manufacturer nameplate LRA
  startingPowerFactor: number; // Typical LRA PF is low unless soft-start or specified
  startingPowerFactorConfirmed: boolean;
}

export interface GeneratorSurgeSizingInput {
  generatorContinuousWatts: number;
  generatorSurgeWatts: number;
  generatorVoltage: 120 | 240;
  surgeDurationSeconds: number; // 0 if unspecified by manufacturer
  loads: GeneratorLoadItemInput[];
}

export interface EvaluatedGeneratorLoad {
  id: string;
  name: string;
  quantity: number;
  runningWattsTotal: number;
  runningVaTotal: number;
  runningAmpsAtGenVolts: number;
  singleUnitStartupWatts: number;
  singleUnitStartupVa: number;
  surgeIncrementWatts: number;
  surgeIncrementVa: number;
}

export interface GeneratorSurgeSizingResult {
  evaluatedLoads: EvaluatedGeneratorLoad[];
  totalRunningWatts: number;
  totalRunningVa: number;
  totalRunningAmps: number;
  largestSurgeIncrementWatts: number;
  largestSurgeIncrementVa: number;
  peakStagedStartupWatts: number;
  peakStagedStartupVa: number;
  peakStagedStartupAmps: number;
  simultaneousAllSurgeWatts: number;
  continuousUtilizationPct: number;
  surgeUtilizationPct: number;
  exceedsContinuousRating: boolean;
  exceedsSurgeRating: boolean;
  missingInfoFlags: string[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidGeneratorResult(errorMessage: string): GeneratorSurgeSizingResult {
  return {
    evaluatedLoads: [],
    totalRunningWatts: 0,
    totalRunningVa: 0,
    totalRunningAmps: 0,
    largestSurgeIncrementWatts: 0,
    largestSurgeIncrementVa: 0,
    peakStagedStartupWatts: 0,
    peakStagedStartupVa: 0,
    peakStagedStartupAmps: 0,
    simultaneousAllSurgeWatts: 0,
    continuousUtilizationPct: 0,
    surgeUtilizationPct: 0,
    exceedsContinuousRating: false,
    exceedsSurgeRating: false,
    missingInfoFlags: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 30: Generator Inrush Surge & Soft-Start Estimator
 * Explicitly distinguishes Watts, Volt-Amperes (VA), and Amperes without fabricating motor multipliers or fixed soft-start percentages.
 */
export function calculateGeneratorSurgeSizing(input: GeneratorSurgeSizingInput): GeneratorSurgeSizingResult {
  const loads = input.loads || [];
  if (loads.length === 0) {
    return invalidGeneratorResult('Add at least one equipment load to evaluate generator capacity.');
  }

  const values = [
    input.generatorContinuousWatts,
    input.generatorSurgeWatts,
    input.surgeDurationSeconds,
    ...loads.flatMap(l => [
      l.quantity,
      l.runningWatts,
      l.runningAmps,
      l.runningPowerFactor,
      l.startupWatts,
      l.lockedRotorAmps,
      l.startingPowerFactor,
    ]),
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidGeneratorResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.generatorContinuousWatts <= 0 || input.generatorSurgeWatts < input.generatorContinuousWatts) {
    return invalidGeneratorResult('Generator continuous capacity must be > 0 and surge capacity must be ≥ continuous capacity.');
  }
  if (input.surgeDurationSeconds < 0) {
    return invalidGeneratorResult('Surge duration cannot be negative.');
  }

  const missingInfoFlags: string[] = [];
  if (input.surgeDurationSeconds === 0) {
    missingInfoFlags.push('Generator surge rating duration (seconds) is not specified; verify how long the unit sustains peak starting output.');
  }

  for (const load of loads) {
    if (load.quantity < 1 || !Number.isInteger(load.quantity)) {
      return invalidGeneratorResult(`Quantity for "${load.name || 'load'}" must be a whole number of at least 1.`);
    }
    if (load.runningPowerFactor <= 0 || load.runningPowerFactor > 1 || load.startingPowerFactor <= 0 || load.startingPowerFactor > 1) {
      return invalidGeneratorResult('Power factor must be strictly greater than 0 and at most 1.0.');
    }
    if (load.runningWatts < 0 || load.runningAmps < 0 || load.startupWatts < 0 || load.lockedRotorAmps < 0) {
      return invalidGeneratorResult('Watts and Amps cannot be negative.');
    }
  }

  let totalRunningWatts = 0;
  let totalRunningVa = 0;
  let largestSurgeIncrementWatts = 0;
  let largestSurgeIncrementVa = 0;
  let totalAllSurgeIncrementsWatts = 0;

  const evaluatedLoads: EvaluatedGeneratorLoad[] = loads.map(load => {
    const pf = load.runningPowerFactor;
    if (!load.powerFactorConfirmed && pf < 1) {
      missingInfoFlags.push(`Running power factor (${pf}) for "${load.name || 'load'}" is marked unconfirmed; verify nameplate kVA/VA vs Watts.`);
    }

    const singleRunningWatts = load.runningMode === 'watts'
      ? load.runningWatts
      : load.runningAmps * input.generatorVoltage * pf;
    const singleRunningVa = load.runningMode === 'watts'
      ? singleRunningWatts / pf
      : load.runningAmps * input.generatorVoltage;

    let singleStartupWatts = singleRunningWatts;
    let singleStartupVa = singleRunningVa;

    if (load.startupMode === 'watts' || load.startupMode === 'soft-start-watts') {
      singleStartupWatts = Math.max(singleRunningWatts, load.startupWatts);
      singleStartupVa = singleStartupWatts / load.startingPowerFactor;
      if (load.startupMode === 'soft-start-watts' && !load.startingPowerFactorConfirmed) {
        missingInfoFlags.push(`Confirm manufacturer-documented soft-start current and starting power factor for "${load.name || 'load'}".`);
      }
    } else if (load.startupMode === 'lra-amps') {
      if (!load.startingPowerFactorConfirmed) {
        missingInfoFlags.push(`Starting power factor (${load.startingPowerFactor}) for LRA load "${load.name || 'load'}" is marked unconfirmed; inductive locked-rotor PF affects real Watts vs VA.`);
      }
      singleStartupVa = Math.max(singleRunningVa, load.lockedRotorAmps * input.generatorVoltage);
      singleStartupWatts = Math.max(singleRunningWatts, singleStartupVa * load.startingPowerFactor);
    }

    const runningWattsTotal = singleRunningWatts * load.quantity;
    const runningVaTotal = singleRunningVa * load.quantity;
    const surgeIncrementWatts = Math.max(0, singleStartupWatts - singleRunningWatts);
    const surgeIncrementVa = Math.max(0, singleStartupVa - singleRunningVa);

    totalRunningWatts += runningWattsTotal;
    totalRunningVa += runningVaTotal;
    totalAllSurgeIncrementsWatts += surgeIncrementWatts * load.quantity;

    if (surgeIncrementWatts > largestSurgeIncrementWatts) largestSurgeIncrementWatts = surgeIncrementWatts;
    if (surgeIncrementVa > largestSurgeIncrementVa) largestSurgeIncrementVa = surgeIncrementVa;

    return {
      id: load.id,
      name: load.name || 'Equipment Load',
      quantity: load.quantity,
      runningWattsTotal: Math.round(runningWattsTotal),
      runningVaTotal: Math.round(runningVaTotal),
      runningAmpsAtGenVolts: roundPrecision(runningVaTotal / input.generatorVoltage, 1),
      singleUnitStartupWatts: Math.round(singleStartupWatts),
      singleUnitStartupVa: Math.round(singleStartupVa),
      surgeIncrementWatts: Math.round(surgeIncrementWatts),
      surgeIncrementVa: Math.round(surgeIncrementVa),
    };
  });

  const peakStagedStartupWatts = totalRunningWatts + largestSurgeIncrementWatts;
  const peakStagedStartupVa = totalRunningVa + largestSurgeIncrementVa;
  const simultaneousAllSurgeWatts = totalRunningWatts + totalAllSurgeIncrementsWatts;

  const totalRunningAmps = totalRunningVa / input.generatorVoltage;
  const peakStagedStartupAmps = peakStagedStartupVa / input.generatorVoltage;

  const continuousUtilizationPct = (totalRunningWatts / input.generatorContinuousWatts) * 100;
  const surgeUtilizationPct = (peakStagedStartupWatts / input.generatorSurgeWatts) * 100;

  return {
    evaluatedLoads,
    totalRunningWatts: Math.round(totalRunningWatts),
    totalRunningVa: Math.round(totalRunningVa),
    totalRunningAmps: roundPrecision(totalRunningAmps, 1),
    largestSurgeIncrementWatts: Math.round(largestSurgeIncrementWatts),
    largestSurgeIncrementVa: Math.round(largestSurgeIncrementVa),
    peakStagedStartupWatts: Math.round(peakStagedStartupWatts),
    peakStagedStartupVa: Math.round(peakStagedStartupVa),
    peakStagedStartupAmps: roundPrecision(peakStagedStartupAmps, 1),
    simultaneousAllSurgeWatts: Math.round(simultaneousAllSurgeWatts),
    continuousUtilizationPct: roundPrecision(continuousUtilizationPct, 1),
    surgeUtilizationPct: roundPrecision(surgeUtilizationPct, 1),
    exceedsContinuousRating: totalRunningWatts > input.generatorContinuousWatts || totalRunningVa > input.generatorContinuousWatts,
    exceedsSurgeRating: peakStagedStartupWatts > input.generatorSurgeWatts || peakStagedStartupVa > input.generatorSurgeWatts,
    missingInfoFlags: [...new Set(missingInfoFlags)],
    isValid: true,
  };
}
