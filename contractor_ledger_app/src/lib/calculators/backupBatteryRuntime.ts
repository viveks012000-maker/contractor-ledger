import { MAX_SAFE_CURRENCY, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type BatteryCapacityMode = 'wh' | 'ah-volts';
export type DeviceCategory = 'medical' | 'refrigeration' | 'communications' | 'lighting' | 'pump' | 'other';
export type WattageMeasurementBasis = 'measured' | 'nameplate-max';

export interface BackupDeviceInput {
  id: string;
  name: string;
  category: DeviceCategory;
  runningWatts: number;
  startingWatts: number;
  dutyCyclePct: number; // Average % of time device actively draws runningWatts (1-100)
  quantity: number;
  isDcDirect: boolean;
  measurementBasis: WattageMeasurementBasis;
}

export interface BackupBatteryRuntimeInput {
  capacityMode: BatteryCapacityMode;
  batteryCapacityWh: number;
  batteryCapacityAh: number;
  batteryVoltageV: number;
  usableCapacityPct: number; // Depth of discharge / usable % (e.g., 80-90% LiFePO4, 50% Lead-Acid)
  reserveBufferPct: number; // User-entered emergency reserve % kept unused
  inverterContinuousWatts: number;
  inverterSurgeWatts: number;
  acInverterEfficiencyPct: number; // e.g., 85%
  dcConverterEfficiencyPct: number; // e.g., 95%
  devices: BackupDeviceInput[];
}

export interface BackupDeviceBreakdown {
  id: string;
  name: string;
  category: DeviceCategory;
  measurementBasis: WattageMeasurementBasis;
  averageOutputWatts: number;
  batteryDrawWatts: number;
  peakRunningWatts: number;
  startupSurgeWatts: number;
  shareOfDrawPct: number;
}

export interface BackupBatteryRuntimeResult {
  grossBatteryWh: number;
  usableBatteryWh: number;
  netAvailableWh: number;
  totalAverageOutputWatts: number;
  totalBatteryDrawWatts: number;
  totalPeakSimultaneousRunningWatts: number;
  worstCaseSingleStartupWatts: number;
  estimatedRuntimeHours: number;
  estimatedRuntimeDays: number;
  continuousCapacityExceeded: boolean;
  surgeCapacityExceeded: boolean;
  hasMedicalDevices: boolean;
  hasUnmeasuredNameplateEstimate: boolean;
  deviceBreakdowns: BackupDeviceBreakdown[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidBatteryResult(errorMessage: string): BackupBatteryRuntimeResult {
  return {
    grossBatteryWh: 0,
    usableBatteryWh: 0,
    netAvailableWh: 0,
    totalAverageOutputWatts: 0,
    totalBatteryDrawWatts: 0,
    totalPeakSimultaneousRunningWatts: 0,
    worstCaseSingleStartupWatts: 0,
    estimatedRuntimeHours: 0,
    estimatedRuntimeDays: 0,
    continuousCapacityExceeded: false,
    surgeCapacityExceeded: false,
    hasMedicalDevices: false,
    hasUnmeasuredNameplateEstimate: false,
    deviceBreakdowns: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 28: Outage & Medical Equipment Battery Runtime Estimator
 * Distinguishes usable Wh, continuous inverter rating, startup surge, and measured vs nameplate wattage.
 * Never fabricates medical device wattage specs or guarantees uninterrupted life-support runtime.
 */
export function calculateBackupBatteryRuntime(input: BackupBatteryRuntimeInput): BackupBatteryRuntimeResult {
  const devices = input.devices || [];
  if (devices.length === 0) {
    return invalidBatteryResult('Add at least one device with an actual or manufacturer-specified wattage.');
  }

  const values = [
    input.batteryCapacityWh,
    input.batteryCapacityAh,
    input.batteryVoltageV,
    input.usableCapacityPct,
    input.reserveBufferPct,
    input.inverterContinuousWatts,
    input.inverterSurgeWatts,
    input.acInverterEfficiencyPct,
    input.dcConverterEfficiencyPct,
    ...devices.flatMap(d => [d.runningWatts, d.startingWatts, d.dutyCyclePct, d.quantity]),
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidBatteryResult('One or more inputs exceed the supported calculation range.');
  }

  const grossBatteryWh = input.capacityMode === 'wh'
    ? input.batteryCapacityWh
    : input.batteryCapacityAh * input.batteryVoltageV;

  if (grossBatteryWh <= 0) {
    return invalidBatteryResult('Battery capacity must be greater than zero.');
  }
  if (input.usableCapacityPct <= 0 || input.usableCapacityPct > 100) {
    return invalidBatteryResult('Usable battery capacity percentage must be between 1% and 100%.');
  }
  if (input.reserveBufferPct < 0 || input.reserveBufferPct >= 100) {
    return invalidBatteryResult('Safety reserve percentage must be between 0% and less than 100%.');
  }
  if (input.acInverterEfficiencyPct <= 0 || input.acInverterEfficiencyPct > 100 || input.dcConverterEfficiencyPct <= 0 || input.dcConverterEfficiencyPct > 100) {
    return invalidBatteryResult('Conversion efficiency percentages must be between 1% and 100%.');
  }
  if (input.inverterContinuousWatts < 0 || input.inverterSurgeWatts < 0) {
    return invalidBatteryResult('Inverter continuous and surge ratings cannot be negative.');
  }

  for (const d of devices) {
    if (d.runningWatts < 0 || d.startingWatts < 0 || d.quantity < 1) {
      return invalidBatteryResult('Device wattages cannot be negative and quantity must be at least 1.');
    }
    if (d.dutyCyclePct < 0 || d.dutyCyclePct > 100) {
      return invalidBatteryResult('Device duty cycle must be between 0% and 100%.');
    }
    if (d.startingWatts > 0 && d.startingWatts < d.runningWatts) {
      return invalidBatteryResult(`Starting watts for "${d.name || 'device'}" cannot be less than its running watts.`);
    }
  }

  const usableBatteryWh = grossBatteryWh * (input.usableCapacityPct / 100);
  const netAvailableWh = usableBatteryWh * (1 - input.reserveBufferPct / 100);

  let totalAverageOutputWatts = 0;
  let totalBatteryDrawWatts = 0;
  let totalPeakSimultaneousRunningWatts = 0;
  let maxAdditionalSurgeDelta = 0;
  let hasMedicalDevices = false;
  let hasUnmeasuredNameplateEstimate = false;

  const rawBreakdowns = devices.map(d => {
    if (d.category === 'medical') hasMedicalDevices = true;
    if (d.measurementBasis === 'nameplate-max') hasUnmeasuredNameplateEstimate = true;

    const effRatio = (d.isDcDirect ? input.dcConverterEfficiencyPct : input.acInverterEfficiencyPct) / 100;
    const peakRunningWatts = d.runningWatts * d.quantity;
    const averageOutputWatts = peakRunningWatts * (d.dutyCyclePct / 100);
    const batteryDrawWatts = averageOutputWatts / effRatio;
    const effectiveStartWatts = Math.max(d.startingWatts, d.runningWatts);
    const surgeDelta = effectiveStartWatts - d.runningWatts;

    totalAverageOutputWatts += averageOutputWatts;
    totalBatteryDrawWatts += batteryDrawWatts;
    totalPeakSimultaneousRunningWatts += peakRunningWatts;
    if (surgeDelta > maxAdditionalSurgeDelta) {
      maxAdditionalSurgeDelta = surgeDelta;
    }

    return {
      id: d.id,
      name: d.name || 'Unnamed Load',
      category: d.category,
      measurementBasis: d.measurementBasis,
      averageOutputWatts,
      batteryDrawWatts,
      peakRunningWatts,
      startupSurgeWatts: effectiveStartWatts,
    };
  });

  if (totalBatteryDrawWatts <= 0) {
    return invalidBatteryResult('Total active battery draw must be greater than zero watts.');
  }

  const worstCaseSingleStartupWatts = totalPeakSimultaneousRunningWatts + maxAdditionalSurgeDelta;
  const estimatedRuntimeHours = netAvailableWh / totalBatteryDrawWatts;
  const estimatedRuntimeDays = estimatedRuntimeHours / 24;

  const continuousCapacityExceeded = input.inverterContinuousWatts > 0 && totalPeakSimultaneousRunningWatts > input.inverterContinuousWatts;
  const surgeCapacityExceeded = input.inverterSurgeWatts > 0 && worstCaseSingleStartupWatts > input.inverterSurgeWatts;

  const deviceBreakdowns: BackupDeviceBreakdown[] = rawBreakdowns.map(item => ({
    ...item,
    averageOutputWatts: roundPrecision(item.averageOutputWatts, 1),
    batteryDrawWatts: roundPrecision(item.batteryDrawWatts, 1),
    peakRunningWatts: roundPrecision(item.peakRunningWatts, 1),
    startupSurgeWatts: roundPrecision(item.startupSurgeWatts, 1),
    shareOfDrawPct: roundPrecision((item.batteryDrawWatts / totalBatteryDrawWatts) * 100, 1),
  }));

  return {
    grossBatteryWh: roundPrecision(grossBatteryWh, 1),
    usableBatteryWh: roundPrecision(usableBatteryWh, 1),
    netAvailableWh: roundPrecision(netAvailableWh, 1),
    totalAverageOutputWatts: roundPrecision(totalAverageOutputWatts, 1),
    totalBatteryDrawWatts: roundPrecision(totalBatteryDrawWatts, 1),
    totalPeakSimultaneousRunningWatts: roundPrecision(totalPeakSimultaneousRunningWatts, 1),
    worstCaseSingleStartupWatts: roundPrecision(worstCaseSingleStartupWatts, 1),
    estimatedRuntimeHours: roundPrecision(estimatedRuntimeHours, 2),
    estimatedRuntimeDays: roundPrecision(estimatedRuntimeDays, 2),
    continuousCapacityExceeded,
    surgeCapacityExceeded,
    hasMedicalDevices,
    hasUnmeasuredNameplateEstimate,
    deviceBreakdowns,
    isValid: true,
  };
}
