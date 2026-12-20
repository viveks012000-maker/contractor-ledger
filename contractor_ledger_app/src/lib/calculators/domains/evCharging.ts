import { roundCurrency, roundPrecision, safeDivide } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 1. EV Load-Shedding Device vs. 200A Panel Upgrade ROI
export function calcEvLoadShedVsPanelUpgrade(input: {
  loadShedDeviceCost: number;
  loadShedInstallCost: number;
  panelUpgradeCost: number;
  utilityServiceUpgradeCost: number;
  annualMaintenanceDiff: number;
  discountRatePct: number;
  horizonYears: number;
  evFutureAddOnsAvoidedValue: number;
}) {
  if (!allFinite(Object.values(input)) || input.horizonYears < 1 || input.discountRatePct < 0) {
    return { isValid: false as const, errorMessage: 'Enter finite non-negative costs and horizon >= 1 year.' };
  }
  const loadShedUpfront = roundCurrency(input.loadShedDeviceCost + input.loadShedInstallCost);
  const panelUpfront = roundCurrency(input.panelUpgradeCost + input.utilityServiceUpgradeCost);
  const grossCapexSavings = roundCurrency(panelUpfront - loadShedUpfront);
  const maintTotal = roundCurrency(input.annualMaintenanceDiff * input.horizonYears);
  const netBenefitVsPanel = roundCurrency(grossCapexSavings - maintTotal - input.evFutureAddOnsAvoidedValue);
  const r = input.discountRatePct / 100;
  const pvSavings = r === 0
    ? roundCurrency(grossCapexSavings - maintTotal - input.evFutureAddOnsAvoidedValue)
    : roundCurrency(grossCapexSavings - input.annualMaintenanceDiff * ((1 - Math.pow(1 + r, -input.horizonYears)) / r) - input.evFutureAddOnsAvoidedValue);
  const simpleAnnualizedRoiPct = loadShedUpfront > 0
    ? roundPrecision((netBenefitVsPanel / loadShedUpfront / input.horizonYears) * 100, 1)
    : 0;
  return {
    isValid: true as const,
    loadShedUpfront,
    panelUpfront,
    grossCapexSavings,
    netBenefitVsPanel,
    pvSavings,
    simpleAnnualizedRoiPct,
    recommendation: netBenefitVsPanel >= 0 ? 'Load-shedding saves capital' : '200A upgrade adds net value',
  };
}

// 2. Cold-Weather EV Charging & Battery Preconditioning Loss
export function calcColdWeatherEvLoss(input: {
  batteryCapacityKwh: number;
  startSocPct: number;
  targetSocPct: number;
  chargerPowerKw: number;
  baseEfficiencyPct: number;
  ambientTempF: number;
  preconditionMinutes: number;
  preconditionPowerKw: number;
  rangeLossPct: number;
  baseMilesPerKwh: number;
  electricityRatePerKwh: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.batteryCapacityKwh <= 0 ||
    input.chargerPowerKw <= 0 ||
    input.baseEfficiencyPct <= 0 ||
    input.baseEfficiencyPct > 100 ||
    input.targetSocPct < input.startSocPct ||
    input.rangeLossPct >= 100 ||
    input.rangeLossPct < 0
  ) {
    return { isValid: false as const, errorMessage: 'Check battery size, target SOC >= start SOC, and efficiency (1–100%).' };
  }
  const energyToPackKwh = input.batteryCapacityKwh * ((input.targetSocPct - input.startSocPct) / 100);
  // Cold-weather extra charging inefficiency below 50F (user-transparent estimate: 0.25% per deg F below 50F, capped at 25%)
  const coldPenaltyPct = Math.min(25, Math.max(0, (50 - input.ambientTempF) * 0.25));
  const effectiveEffPct = Math.max(50, input.baseEfficiencyPct - coldPenaltyPct);
  const packAndConversionWallKwh = energyToPackKwh / (effectiveEffPct / 100);
  const preconditionWallKwh = (input.preconditionPowerKw * (input.preconditionMinutes / 60)) / (input.baseEfficiencyPct / 100);
  const totalWallKwh = packAndConversionWallKwh + preconditionWallKwh;
  const totalLossKwh = totalWallKwh - energyToPackKwh;
  const coldRangeMiles = energyToPackKwh * input.baseMilesPerKwh * (1 - input.rangeLossPct / 100);
  const sessionCost = roundCurrency(totalWallKwh * input.electricityRatePerKwh);
  const chargeHours = safeDivide(packAndConversionWallKwh, input.chargerPowerKw, 0) + input.preconditionMinutes / 60;
  return {
    isValid: true as const,
    energyToPackKwh: roundPrecision(energyToPackKwh, 2),
    coldPenaltyPct: roundPrecision(coldPenaltyPct, 1),
    effectiveEffPct: roundPrecision(effectiveEffPct, 1),
    preconditionWallKwh: roundPrecision(preconditionWallKwh, 2),
    totalWallKwh: roundPrecision(totalWallKwh, 2),
    totalLossKwh: roundPrecision(totalLossKwh, 2),
    coldRangeMiles: roundPrecision(coldRangeMiles, 1),
    costPer100ColdMiles: coldRangeMiles > 0 ? roundCurrency((sessionCost / coldRangeMiles) * 100) : 0,
    sessionCost,
    chargeHours: roundPrecision(chargeHours, 2),
  };
}

// 3. Level 1 (120V) Daily Commute Recovery
export function calcLevel1CommuteRecovery(input: {
  dailyCommuteMiles: number;
  milesPerKwh: number;
  circuitAmps: number;
  voltageV: number;
  chargingEfficiencyPct: number;
  overnightPlugHours: number;
  electricityRatePerKwh: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.milesPerKwh <= 0 ||
    input.circuitAmps <= 0 ||
    input.voltageV <= 0 ||
    input.chargingEfficiencyPct <= 0 ||
    input.chargingEfficiencyPct > 100
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive miles/kWh, volts, amps, and efficiency (1–100%).' };
  }
  const kwWall = (input.voltageV * input.circuitAmps) / 1000;
  const kwToBattery = kwWall * (input.chargingEfficiencyPct / 100);
  const milesPerHour = kwToBattery * input.milesPerKwh;
  const neededBatteryKwh = input.dailyCommuteMiles / input.milesPerKwh;
  const neededWallKwh = neededBatteryKwh / (input.chargingEfficiencyPct / 100);
  const hoursNeeded = safeDivide(neededWallKwh, kwWall, 0);
  const recoveredMiles = milesPerHour * input.overnightPlugHours;
  const dailySurplusMiles = recoveredMiles - input.dailyCommuteMiles;
  const monthlyCost = roundCurrency(neededWallKwh * input.electricityRatePerKwh * 22);
  return {
    isValid: true as const,
    kwWall: roundPrecision(kwWall, 2),
    milesPerHour: roundPrecision(milesPerHour, 1),
    neededWallKwh: roundPrecision(neededWallKwh, 2),
    hoursNeeded: roundPrecision(hoursNeeded, 1),
    recoveredMiles: roundPrecision(recoveredMiles, 1),
    dailySurplusMiles: roundPrecision(dailySurplusMiles, 1),
    coversDailyCommute: dailySurplusMiles >= 0,
    monthlyCost,
  };
}

// 4. Time-of-Use (TOU) Super-Off-Peak EV Charging Window
export function calcTouEvWindow(input: {
  dailyEnergyNeededKwh: number;
  chargerPowerKw: number;
  chargingEfficiencyPct: number;
  windowHours: number;
  superOffPeakRate: number;
  peakRate: number;
  drivingDaysPerYear: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.chargerPowerKw <= 0 ||
    input.chargingEfficiencyPct <= 0 ||
    input.chargingEfficiencyPct > 100 ||
    input.windowHours < 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive charger kW and charging efficiency (1–100%).' };
  }
  const wallKwhNeeded = input.dailyEnergyNeededKwh / (input.chargingEfficiencyPct / 100);
  const maxWindowWallKwh = input.chargerPowerKw * input.windowHours;
  const offPeakKwh = Math.min(wallKwhNeeded, maxWindowWallKwh);
  const spilloverPeakKwh = Math.max(0, wallKwhNeeded - offPeakKwh);
  const dailyTouCost = offPeakKwh * input.superOffPeakRate + spilloverPeakKwh * input.peakRate;
  const dailyAllPeakCost = wallKwhNeeded * input.peakRate;
  const dailySavings = dailyAllPeakCost - dailyTouCost;
  const annualSavings = roundCurrency(dailySavings * input.drivingDaysPerYear);
  const annualTouCost = roundCurrency(dailyTouCost * input.drivingDaysPerYear);
  const minKwToFit = input.windowHours > 0 ? safeDivide(wallKwhNeeded, input.windowHours, 0) : 0;
  return {
    isValid: true as const,
    wallKwhNeeded: roundPrecision(wallKwhNeeded, 2),
    offPeakKwh: roundPrecision(offPeakKwh, 2),
    spilloverPeakKwh: roundPrecision(spilloverPeakKwh, 2),
    windowFits100Pct: spilloverPeakKwh <= 0.001,
    minKwToFit: roundPrecision(minKwToFit, 1),
    dailyTouCost: roundCurrency(dailyTouCost),
    dailySavings: roundCurrency(dailySavings),
    annualTouCost,
    annualSavings,
  };
}

// 5. Dual-EV Charger Circuit Splitter & Queue Time
export function calcDualEvSplitter(input: {
  ev1KwhNeeded: number;
  ev2KwhNeeded: number;
  circuitAmps: number;
  voltageV: number;
  efficiencyPct: number;
  mode: 'dynamic-split' | 'sequential-queue';
  availableWindowHours: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.circuitAmps <= 0 ||
    input.voltageV <= 0 ||
    input.efficiencyPct <= 0 ||
    input.efficiencyPct > 100
  ) {
    return { isValid: false as const, errorMessage: 'Enter valid circuit amps, voltage, and efficiency.' };
  }
  const continuousAmps = input.circuitAmps * 0.8;
  const fullKw = (continuousAmps * input.voltageV) / 1000;
  const eff = input.efficiencyPct / 100;
  const ev1Wall = input.ev1KwhNeeded / eff;
  const ev2Wall = input.ev2KwhNeeded / eff;
  const totalWall = ev1Wall + ev2Wall;
  const totalHours = safeDivide(totalWall, fullKw, 0);
  const ev1FinishHrs = input.mode === 'sequential-queue'
    ? safeDivide(ev1Wall, fullKw, 0)
    : safeDivide(Math.min(ev1Wall, ev2Wall) * 2 + Math.max(0, ev1Wall - ev2Wall), fullKw, 0);
  const ev2FinishHrs = input.mode === 'sequential-queue'
    ? totalHours
    : safeDivide(Math.min(ev1Wall, ev2Wall) * 2 + Math.max(0, ev2Wall - ev1Wall), fullKw, 0);
  const bothCompleteInWindow = totalHours <= input.availableWindowHours;
  const shortfallKwh = Math.max(0, totalWall - fullKw * input.availableWindowHours);
  return {
    isValid: true as const,
    continuousAmps: roundPrecision(continuousAmps, 1),
    fullKw: roundPrecision(fullKw, 2),
    sharedPerCarKw: roundPrecision(fullKw / 2, 2),
    ev1FinishHrs: roundPrecision(ev1FinishHrs, 2),
    ev2FinishHrs: roundPrecision(ev2FinishHrs, 2),
    totalHours: roundPrecision(totalHours, 2),
    bothCompleteInWindow,
    shortfallKwh: roundPrecision(shortfallKwh, 1),
  };
}

// 6. EV Continuous Load (80% Rule) Breaker & Wire Derating (NEC 625.41 / 310.16)
const CU_75_AMPACITY: Array<{ size: string; amps: number }> = [
  { size: '14 AWG Cu', amps: 20 },
  { size: '12 AWG Cu', amps: 25 },
  { size: '10 AWG Cu', amps: 35 },
  { size: '8 AWG Cu', amps: 50 },
  { size: '6 AWG Cu', amps: 65 },
  { size: '4 AWG Cu', amps: 85 },
  { size: '3 AWG Cu', amps: 100 },
  { size: '2 AWG Cu', amps: 115 },
  { size: '1 AWG Cu', amps: 130 },
  { size: '1/0 AWG Cu', amps: 150 },
  { size: '2/0 AWG Cu', amps: 175 },
];
const STANDARD_BREAKERS = [15, 20, 25, 30, 35, 40, 45, 50, 60, 70, 80, 90, 100, 110, 125, 150];
const NM_60_CU: Array<{ size: string; amps: number }> = [
  { size: '14 AWG Romex (60°C)', amps: 15 },
  { size: '12 AWG Romex (60°C)', amps: 20 },
  { size: '10 AWG Romex (60°C)', amps: 30 },
  { size: '8 AWG Romex (60°C)', amps: 40 },
  { size: '6 AWG Romex (60°C)', amps: 55 },
  { size: '4 AWG Romex (60°C)', amps: 70 },
  { size: '2 AWG Romex (60°C)', amps: 95 },
];

export function calcEvContinuousLoadBreaker(input: {
  chargerContinuousAmps: number;
  voltageV: number;
  wiringType: 'thhn-75' | 'nm-60';
  ambientDerateFactor: number;
  bundleDerateFactor: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.chargerContinuousAmps <= 0 ||
    input.voltageV <= 0 ||
    input.ambientDerateFactor <= 0 ||
    input.bundleDerateFactor <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive EVSE amps, voltage, and derating factors.' };
  }
  const requiredMinAmps = input.chargerContinuousAmps * 1.25;
  const breakerAmps = STANDARD_BREAKERS.find(b => b >= requiredMinAmps) ?? Math.ceil(requiredMinAmps / 10) * 10;
  const requiredBaseTableAmps = requiredMinAmps / (input.ambientDerateFactor * input.bundleDerateFactor);
  const table = input.wiringType === 'nm-60' ? NM_60_CU : CU_75_AMPACITY;
  const picked = table.find(w => {
    const capped = input.wiringType === 'nm-60'
      ? Math.min(w.amps, w.size.startsWith('14 ') ? 15 : w.size.startsWith('12 ') ? 20 : w.size.startsWith('10 ') ? 30 : w.amps)
      : Math.min(w.amps, w.size.startsWith('14 ') ? 15 : w.size.startsWith('12 ') ? 20 : w.size.startsWith('10 ') ? 30 : w.amps);
    return w.amps >= requiredBaseTableAmps && capped >= requiredMinAmps;
  }) ?? { size: 'Consult electrician (larger than table)', amps: 0 };
  const evseKw = (input.chargerContinuousAmps * input.voltageV) / 1000;
  return {
    isValid: true as const,
    requiredMinAmps: roundPrecision(requiredMinAmps, 1),
    requiredBaseTableAmps: roundPrecision(requiredBaseTableAmps, 1),
    breakerAmps,
    recommendedWire: picked.size,
    wireBaseAmpacity: picked.amps,
    evseKw: roundPrecision(evseKw, 2),
    deratedAmpacity: picked.amps > 0 ? roundPrecision(picked.amps * input.ambientDerateFactor * input.bundleDerateFactor, 1) : 0,
  };
}

// 7. PHEV Gas vs. Public Level 2 Charging Breakeven
export function calcPhevGasVsPublicL2(input: {
  gasPricePerGal: number;
  phevGasMpg: number;
  evMilesPerKwh: number;
  publicL2Mode: 'per-kwh' | 'per-hour';
  publicRate: number;
  sessionIdleFee: number;
  sessionKwh: number;
  chargerPowerKw: number;
  chargingEfficiencyPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.phevGasMpg <= 0 ||
    input.evMilesPerKwh <= 0 ||
    input.sessionKwh <= 0 ||
    input.chargerPowerKw <= 0 ||
    input.chargingEfficiencyPct <= 0 ||
    input.chargingEfficiencyPct > 100
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive MPG, mi/kWh, session kWh, power, and efficiency.' };
  }
  const gasCostPerMile = input.gasPricePerGal / input.phevGasMpg;
  const wallKwh = input.sessionKwh / (input.chargingEfficiencyPct / 100);
  const chargeHours = wallKwh / input.chargerPowerKw;
  const totalPublicCost = (input.publicL2Mode === 'per-kwh' ? wallKwh * input.publicRate : chargeHours * input.publicRate) + input.sessionIdleFee;
  const evMilesAdded = input.sessionKwh * input.evMilesPerKwh;
  const evCostPerMile = totalPublicCost / evMilesAdded;
  const breakevenPerKwh = gasCostPerMile * input.evMilesPerKwh * (input.chargingEfficiencyPct / 100);
  const breakevenPerHour = breakevenPerKwh * input.chargerPowerKw;
  return {
    isValid: true as const,
    gasCostPerMile: roundPrecision(gasCostPerMile, 3),
    evCostPerMile: roundPrecision(evCostPerMile, 3),
    cheaperOption: evCostPerMile < gasCostPerMile ? 'Public L2 Charging' : 'Gasoline',
    breakevenPerKwh: roundCurrency(breakevenPerKwh),
    breakevenPerHour: roundCurrency(breakevenPerHour),
    totalPublicCost: roundCurrency(totalPublicCost),
    evMilesAdded: roundPrecision(evMilesAdded, 1),
    costPer100MilesDiff: roundCurrency((gasCostPerMile - evCostPerMile) * 100),
  };
}

// 8. DC Fast Charging 10%-80% vs. 80%-100% Road-Trip Time Penalty
export function calcDcfcTimePenalty(input: {
  batteryCapacityKwh: number;
  avgKw10to80: number;
  avgKw80to100: number;
  epaRangeMiles: number;
  dcfcRatePerKwh: number;
  highwayEfficiencyFactorPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.batteryCapacityKwh <= 0 ||
    input.avgKw10to80 <= 0 ||
    input.avgKw80to100 <= 0 ||
    input.epaRangeMiles <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive battery kWh, charge rates, and EPA range.' };
  }
  const kwh10to80 = input.batteryCapacityKwh * 0.70;
  const kwh80to100 = input.batteryCapacityKwh * 0.20;
  const min10to80 = (kwh10to80 / input.avgKw10to80) * 60;
  const min80to100 = (kwh80to100 / input.avgKw80to100) * 60;
  const effectiveRange = input.epaRangeMiles * (input.highwayEfficiencyFactorPct / 100);
  const miles10to80 = effectiveRange * 0.70;
  const miles80to100 = effectiveRange * 0.20;
  const milesPerMin10to80 = miles10to80 / min10to80;
  const milesPerMin80to100 = miles80to100 / min80to100;
  const penaltyRatio = safeDivide(milesPerMin10to80, milesPerMin80to100, 1);
  return {
    isValid: true as const,
    min10to80: roundPrecision(min10to80, 1),
    min80to100: roundPrecision(min80to100, 1),
    totalMin10to100: roundPrecision(min10to80 + min80to100, 1),
    milesPerMin10to80: roundPrecision(milesPerMin10to80, 1),
    milesPerMin80to100: roundPrecision(milesPerMin80to100, 1),
    penaltyRatio: roundPrecision(penaltyRatio, 1),
    extraCost80to100: roundCurrency(kwh80to100 * input.dcfcRatePerKwh),
  };
}

// 9. V2H Bidirectional Outage Runtime & Reserve
export function calcV2hOutageRuntime(input: {
  evBatteryKwh: number;
  currentSocPct: number;
  reserveSocPct: number;
  inverterEfficiencyPct: number;
  averageHomeLoadKw: number;
  dailySolarRechargeKwh: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.evBatteryKwh <= 0 ||
    input.inverterEfficiencyPct <= 0 ||
    input.inverterEfficiencyPct > 100 ||
    input.averageHomeLoadKw <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive battery kWh, inverter efficiency, and load kW.' };
  }
  const usableSocPct = Math.max(0, input.currentSocPct - input.reserveSocPct);
  const rawUsableKwh = input.evBatteryKwh * (usableSocPct / 100);
  const acDeliverableKwh = rawUsableKwh * (input.inverterEfficiencyPct / 100);
  const dailyHomeDemandKwh = input.averageHomeLoadKw * 24;
  const netDailyDrawKwh = dailyHomeDemandKwh - input.dailySolarRechargeKwh;
  const runtimeHoursNoSolar = acDeliverableKwh / input.averageHomeLoadKw;
  const daysWithSolar = netDailyDrawKwh <= 0 ? Infinity : acDeliverableKwh / netDailyDrawKwh;
  return {
    isValid: true as const,
    usableSocPct: roundPrecision(usableSocPct, 1),
    acDeliverableKwh: roundPrecision(acDeliverableKwh, 1),
    dailyHomeDemandKwh: roundPrecision(dailyHomeDemandKwh, 1),
    runtimeHoursNoSolar: roundPrecision(runtimeHoursNoSolar, 1),
    daysNoSolar: roundPrecision(runtimeHoursNoSolar / 24, 1),
    selfSustainingWithSolar: netDailyDrawKwh <= 0,
    daysWithSolar: Number.isFinite(daysWithSolar) ? roundPrecision(daysWithSolar, 1) : -1,
  };
}

// 10. Excess-Solar-Only EV Charging Threshold
export function calcExcessSolarEvThreshold(input: {
  solarArrayKwDc: number;
  dcToAcRatioPct: number;
  homeBaseLoadKw: number;
  evVoltageV: number;
  evMinStartAmps: number;
  evMaxAmps: number;
  sunHoursAboveThreshold: number;
  evMilesPerKwh: number;
  chargingEfficiencyPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.evVoltageV <= 0 ||
    input.evMinStartAmps <= 0 ||
    input.chargingEfficiencyPct <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive EV voltage, minimum amps, and efficiency.' };
  }
  const minEvStartKw = (input.evVoltageV * input.evMinStartAmps) / 1000;
  const maxEvKw = (input.evVoltageV * input.evMaxAmps) / 1000;
  const requiredSolarAcKw = input.homeBaseLoadKw + minEvStartKw;
  const peakSolarAcKw = input.solarArrayKwDc * (input.dcToAcRatioPct / 100);
  const availableSurplusKw = Math.max(0, peakSolarAcKw - input.homeBaseLoadKw);
  const usableEvKw = availableSurplusKw >= minEvStartKw ? Math.min(availableSurplusKw, maxEvKw) : 0;
  const usableEvAmps = (usableEvKw * 1000) / input.evVoltageV;
  const dailyWallKwh = usableEvKw * input.sunHoursAboveThreshold;
  const dailyMilesAdded = dailyWallKwh * (input.chargingEfficiencyPct / 100) * input.evMilesPerKwh;
  return {
    isValid: true as const,
    minEvStartKw: roundPrecision(minEvStartKw, 2),
    requiredSolarAcKw: roundPrecision(requiredSolarAcKw, 2),
    availableSurplusKw: roundPrecision(availableSurplusKw, 2),
    meetsThreshold: availableSurplusKw >= minEvStartKw,
    usableEvAmps: roundPrecision(usableEvAmps, 1),
    dailyWallKwh: roundPrecision(dailyWallKwh, 1),
    dailyMilesAdded: roundPrecision(dailyMilesAdded, 1),
  };
}
