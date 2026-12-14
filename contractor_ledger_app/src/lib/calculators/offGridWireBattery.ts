import { MAX_SAFE_CURRENCY, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type ConductorMaterial = 'copper-uncoated' | 'copper-coated' | 'aluminum';
export type AwgSize = '14' | '12' | '10' | '8' | '6' | '4' | '3' | '2' | '1' | '1/0' | '2/0' | '3/0' | '4/0';
export type DailyLoadEntryMode = 'watts-hours' | 'direct-wh';
export type CircuitCurrentMode = 'from-watts' | 'direct-amps';

/**
 * Authoritative NEC Chapter 9, Table 8 — Conductor Properties
 * Direct-Current Resistance at 75°C (167°F) in Ohms per 1,000 feet (Ω/kFT).
 */
export const NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT: Record<ConductorMaterial, Record<AwgSize, number>> = {
  'copper-uncoated': {
    '14': 3.14,
    '12': 1.98,
    '10': 1.24,
    '8': 0.778,
    '6': 0.491,
    '4': 0.308,
    '3': 0.245,
    '2': 0.194,
    '1': 0.154,
    '1/0': 0.122,
    '2/0': 0.0967,
    '3/0': 0.0766,
    '4/0': 0.0608,
  },
  'copper-coated': {
    '14': 3.26,
    '12': 2.05,
    '10': 1.29,
    '8': 0.809,
    '6': 0.510,
    '4': 0.321,
    '3': 0.254,
    '2': 0.201,
    '1': 0.160,
    '1/0': 0.127,
    '2/0': 0.101,
    '3/0': 0.0797,
    '4/0': 0.0626,
  },
  aluminum: {
    '14': 5.17,
    '12': 3.25,
    '10': 2.04,
    '8': 1.28,
    '6': 0.808,
    '4': 0.508,
    '3': 0.403,
    '2': 0.319,
    '1': 0.253,
    '1/0': 0.201,
    '2/0': 0.159,
    '3/0': 0.126,
    '4/0': 0.100,
  },
};

export const AWG_SIZES_ORDERED: AwgSize[] = ['14', '12', '10', '8', '6', '4', '3', '2', '1', '1/0', '2/0', '3/0', '4/0'];

export interface OffGridWireBatteryInput {
  systemVoltage: 12 | 24 | 48;
  dailyLoadMode: DailyLoadEntryMode;
  averageLoadWatts: number;
  dailyHoursOfUse: number;
  directDailyLoadWh: number;
  inverterEfficiencyPct: number; // e.g., 88% (or 100% if pure DC)
  backupDays: number;
  usableBatteryCapacityPct: number; // User-entered DoD (e.g., 80% LiFePO4, 50% Lead-Acid)
  reserveMarginPct: number; // Additional safety reserve %
  // Wire voltage drop planning section
  circuitCurrentMode: CircuitCurrentMode;
  circuitLoadWatts: number; // Design DC/AC power carried by this cable run
  circuitDirectAmps: number;
  oneWayCableLengthFt: number; // One-way distance; multiplied by 2 internally for total round-trip circuit length
  conductorMaterial: ConductorMaterial;
  wireGaugeAwg: AwgSize;
  targetMaxVoltageDropPct: number;
}

export interface OffGridWireBatteryResult {
  dailyLoadWh: number;
  grossDailyBatteryWh: number;
  requiredUsableBankWh: number;
  requiredGrossBankWh: number;
  requiredGrossBankAh: number;
  estimatedCircuitAmps: number;
  oneWayCableLengthFt: number;
  totalCircuitLengthFt: number;
  resistanceOhmsPer1000Ft: number;
  totalCircuitResistanceOhms: number;
  voltageDropVolts: number;
  voltageDropPct: number;
  deliveredVoltage: number;
  conductorPowerLossWatts: number;
  meetsTargetVoltageDrop: boolean;
  isValid: boolean;
  errorMessage?: string;
}

function invalidOffGridResult(errorMessage: string): OffGridWireBatteryResult {
  return {
    dailyLoadWh: 0,
    grossDailyBatteryWh: 0,
    requiredUsableBankWh: 0,
    requiredGrossBankWh: 0,
    requiredGrossBankAh: 0,
    estimatedCircuitAmps: 0,
    oneWayCableLengthFt: 0,
    totalCircuitLengthFt: 0,
    resistanceOhmsPer1000Ft: 0,
    totalCircuitResistanceOhms: 0,
    voltageDropVolts: 0,
    voltageDropPct: 0,
    deliveredVoltage: 0,
    conductorPowerLossWatts: 0,
    meetsTargetVoltageDrop: false,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 31: 12V/24V/48V Off-Grid & RV Wire/Battery Planning Calculator
 * Uses verified NEC Chapter 9 Table 8 75°C DC resistances and explicitly distinguishes one-way length from 2x round-trip circuit length.
 * Voltage drop alone never determines safe conductor ampacity or overcurrent protection.
 */
export function calculateOffGridWireBattery(input: OffGridWireBatteryInput): OffGridWireBatteryResult {
  const values = [
    input.averageLoadWatts,
    input.dailyHoursOfUse,
    input.directDailyLoadWh,
    input.inverterEfficiencyPct,
    input.backupDays,
    input.usableBatteryCapacityPct,
    input.reserveMarginPct,
    input.circuitLoadWatts,
    input.circuitDirectAmps,
    input.oneWayCableLengthFt,
    input.targetMaxVoltageDropPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidOffGridResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.inverterEfficiencyPct <= 0 || input.inverterEfficiencyPct > 100) {
    return invalidOffGridResult('Inverter efficiency must be between 1% and 100%.');
  }
  if (input.usableBatteryCapacityPct <= 0 || input.usableBatteryCapacityPct > 100) {
    return invalidOffGridResult('Usable battery capacity (DoD) must be between 1% and 100%.');
  }
  if (input.backupDays < 0 || input.reserveMarginPct < 0 || input.oneWayCableLengthFt < 0 || input.targetMaxVoltageDropPct <= 0) {
    return invalidOffGridResult('Autonomy days, cable length, and reserve cannot be negative, and voltage-drop target must be > 0%.');
  }
  if (input.dailyHoursOfUse < 0 || input.dailyHoursOfUse > 24) {
    return invalidOffGridResult('Daily hours of use must be between 0 and 24 hours.');
  }

  const dailyLoadWh = input.dailyLoadMode === 'watts-hours'
    ? Math.max(0, input.averageLoadWatts) * input.dailyHoursOfUse
    : Math.max(0, input.directDailyLoadWh);

  const grossDailyBatteryWh = dailyLoadWh / (input.inverterEfficiencyPct / 100);
  const requiredUsableBankWh = grossDailyBatteryWh * input.backupDays * (1 + input.reserveMarginPct / 100);
  const requiredGrossBankWh = requiredUsableBankWh / (input.usableBatteryCapacityPct / 100);
  const requiredGrossBankAh = requiredGrossBankWh / input.systemVoltage;

  const estimatedCircuitAmps = input.circuitCurrentMode === 'from-watts'
    ? (Math.max(0, input.circuitLoadWatts) / (input.systemVoltage * (input.inverterEfficiencyPct / 100)))
    : Math.max(0, input.circuitDirectAmps);

  const totalCircuitLengthFt = input.oneWayCableLengthFt * 2;
  const resistanceOhmsPer1000Ft = NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT[input.conductorMaterial][input.wireGaugeAwg];
  const totalCircuitResistanceOhms = (totalCircuitLengthFt * resistanceOhmsPer1000Ft) / 1000;

  const voltageDropVolts = (estimatedCircuitAmps * totalCircuitLengthFt * resistanceOhmsPer1000Ft) / 1000;
  const voltageDropPct = (voltageDropVolts / input.systemVoltage) * 100;
  const deliveredVoltage = Math.max(0, input.systemVoltage - voltageDropVolts);
  const conductorPowerLossWatts = estimatedCircuitAmps * estimatedCircuitAmps * totalCircuitResistanceOhms;

  return {
    dailyLoadWh: roundPrecision(dailyLoadWh, 1),
    grossDailyBatteryWh: roundPrecision(grossDailyBatteryWh, 1),
    requiredUsableBankWh: roundPrecision(requiredUsableBankWh, 1),
    requiredGrossBankWh: roundPrecision(requiredGrossBankWh, 1),
    requiredGrossBankAh: roundPrecision(requiredGrossBankAh, 1),
    estimatedCircuitAmps: roundPrecision(estimatedCircuitAmps, 2),
    oneWayCableLengthFt: roundPrecision(input.oneWayCableLengthFt, 1),
    totalCircuitLengthFt: roundPrecision(totalCircuitLengthFt, 1),
    resistanceOhmsPer1000Ft,
    totalCircuitResistanceOhms: roundPrecision(totalCircuitResistanceOhms, 5),
    voltageDropVolts: roundPrecision(voltageDropVolts, 3),
    voltageDropPct: roundPrecision(voltageDropPct, 2),
    deliveredVoltage: roundPrecision(deliveredVoltage, 2),
    conductorPowerLossWatts: roundPrecision(conductorPowerLossWatts, 2),
    meetsTargetVoltageDrop: voltageDropPct <= input.targetMaxVoltageDropPct,
    isValid: true,
  };
}
