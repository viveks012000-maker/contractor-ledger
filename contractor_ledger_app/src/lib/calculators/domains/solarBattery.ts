import { roundCurrency, roundPrecision, safeDivide } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 11. NEM 3.0 / Low-Export Tariff Solar + Battery Payback
export function calcNem3SolarBatteryPayback(input: {
  solarCostNet: number;
  batteryCostNet: number;
  annualSolarKwh: number;
  annualHomeKwh: number;
  retailImportRate: number;
  exportCreditRate: number;
  selfConsumeSolarOnlyPct: number;
  selfConsumeWithBatteryPct: number;
  batteryRoundTripEffPct: number;
  annualRateEscalationPct: number;
}) {
  if (!allFinite(Object.values(input)) || input.batteryRoundTripEffPct <= 0 || input.batteryRoundTripEffPct > 100) {
    return { isValid: false as const, errorMessage: 'Enter valid finite inputs and efficiency (1–100%).' };
  }
  const billNoSolar = input.annualHomeKwh * input.retailImportRate;
  const directSolarOnly = Math.min(input.annualHomeKwh, input.annualSolarKwh * (input.selfConsumeSolarOnlyPct / 100));
  const exportSolarOnly = Math.max(0, input.annualSolarKwh - directSolarOnly);
  const savingsSolarOnlyYr1 = Math.min(billNoSolar, directSolarOnly * input.retailImportRate + exportSolarOnly * input.exportCreditRate);

  const batteryShiftedSolar = Math.min(
    input.annualHomeKwh - directSolarOnly,
    Math.max(0, input.annualSolarKwh * ((input.selfConsumeWithBatteryPct - input.selfConsumeSolarOnlyPct) / 100))
  );
  const totalOffsetWithBatt = directSolarOnly + batteryShiftedSolar * (input.batteryRoundTripEffPct / 100);
  const exportWithBatt = Math.max(0, input.annualSolarKwh - directSolarOnly - batteryShiftedSolar);
  const savingsWithBattYr1 = totalOffsetWithBatt * input.retailImportRate + exportWithBatt * input.exportCreditRate;

  const totalCostWithBatt = input.solarCostNet + input.batteryCostNet;
  const paybackSolarOnly = savingsSolarOnlyYr1 > 0 ? input.solarCostNet / savingsSolarOnlyYr1 : -1;
  const paybackWithBatt = savingsWithBattYr1 > 0 ? totalCostWithBatt / savingsWithBattYr1 : -1;
  const batteryIncrementalYr1 = savingsWithBattYr1 - savingsSolarOnlyYr1;
  const batteryIncrementalPayback = batteryIncrementalYr1 > 0 ? input.batteryCostNet / batteryIncrementalYr1 : -1;

  const g = input.annualRateEscalationPct / 100;
  let cum20YrBatt = -totalCostWithBatt;
  for (let yr = 0; yr < 20; yr++) cum20YrBatt += savingsWithBattYr1 * Math.pow(1 + g, yr);
  return {
    isValid: true as const,
    savingsSolarOnlyYr1: roundCurrency(savingsSolarOnlyYr1),
    savingsWithBattYr1: roundCurrency(savingsWithBattYr1),
    batteryIncrementalYr1: roundCurrency(batteryIncrementalYr1),
    paybackSolarOnly: paybackSolarOnly > 0 ? roundPrecision(paybackSolarOnly, 1) : -1,
    paybackWithBatt: paybackWithBatt > 0 ? roundPrecision(paybackWithBatt, 1) : -1,
    batteryIncrementalPayback: batteryIncrementalPayback > 0 ? roundPrecision(batteryIncrementalPayback, 1) : -1,
    net20YrProfitWithBatt: roundCurrency(cum20YrBatt),
  };
}

// 12. Solar Inverter Clipping Loss (DC-to-AC Ratio)
export function calcSolarInverterClipping(input: {
  arrayDcKw: number;
  inverterAcKw: number;
  annualYieldKwhPerKwDc: number;
  electricityValuePerKwh: number;
  siteClimateProfile: 'cool-sunny' | 'moderate' | 'hot-hazy';
}) {
  if (!allFinite(Object.values(input)) || input.arrayDcKw <= 0 || input.inverterAcKw <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive DC array and AC inverter kW ratings.' };
  }
  const ilr = input.arrayDcKw / input.inverterAcKw;
  // Transparent heuristic clipping curve calibrated to ILR > 1.15 based on climate irradiance distribution
  const slope = input.siteClimateProfile === 'cool-sunny' ? 0.085 : input.siteClimateProfile === 'hot-hazy' ? 0.045 : 0.065;
  const clippingLossPct = ilr <= 1.1 ? 0 : Math.min(25, Math.pow(ilr - 1.1, 1.45) * slope * 100);
  const unclippedAnnualKwh = input.arrayDcKw * input.annualYieldKwhPerKwDc;
  const clippedKwh = unclippedAnnualKwh * (clippingLossPct / 100);
  const netAnnualKwh = unclippedAnnualKwh - clippedKwh;
  return {
    isValid: true as const,
    dcToAcRatio: roundPrecision(ilr, 2),
    clippingLossPct: roundPrecision(clippingLossPct, 2),
    unclippedAnnualKwh: Math.round(unclippedAnnualKwh),
    clippedKwh: Math.round(clippedKwh),
    netAnnualKwh: Math.round(netAnnualKwh),
    annualClippedValue: roundCurrency(clippedKwh * input.electricityValuePerKwh),
    statusLabel: ilr > 1.45 ? 'High ILR — review clipping' : ilr >= 1.15 ? 'Common design range' : 'Low DC/AC ratio',
  };
}

// 13. Solar String Sizing & Cold-Weather Voc Limit (NEC 690.7)
export function calcSolarStringVoc(input: {
  panelVocAtStc: number;
  panelVmpAtStc: number;
  vocTempCoeffPctPerC: number; // typically negative e.g. -0.28
  recordLowTempC: number;
  inverterMaxDcV: number;
  mpptMinV: number;
  mpptMaxV: number;
  hotCellTempC: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.panelVocAtStc <= 0 ||
    input.panelVmpAtStc <= 0 ||
    input.inverterMaxDcV <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive panel Voc, Vmp, and inverter max voltage.' };
  }
  const coeff = input.vocTempCoeffPctPerC / 100; // negative number
  const coldVocPerPanel = input.panelVocAtStc * (1 + coeff * (input.recordLowTempC - 25));
  const hotVmpPerPanel = input.panelVmpAtStc * (1 + coeff * (input.hotCellTempC - 25));
  const maxPanelsInSeries = Math.floor(input.inverterMaxDcV / coldVocPerPanel);
  const maxPanelsMppt = input.mpptMaxV > 0 ? Math.floor(input.mpptMaxV / input.panelVmpAtStc) : maxPanelsInSeries;
  const minPanelsMppt = hotVmpPerPanel > 0 ? Math.ceil(input.mpptMinV / hotVmpPerPanel) : 1;
  return {
    isValid: true as const,
    coldVocPerPanel: roundPrecision(coldVocPerPanel, 2),
    hotVmpPerPanel: roundPrecision(hotVmpPerPanel, 2),
    maxPanelsInSeries,
    maxPanelsMppt,
    minPanelsMppt,
    validWindowExists: maxPanelsInSeries >= minPanelsMppt,
    stringColdVocAtMax: roundPrecision(maxPanelsInSeries * coldVocPerPanel, 1),
  };
}

// 14. Partial Roof Shading & Bypass-Diode Loss
export function calcPartialShadingLoss(input: {
  systemKwDc: number;
  annualYieldKwhPerKw: number;
  totalPanels: number;
  shadedPanels: number;
  diodesPerPanel: number;
  shadedSubstringsPerPanel: number;
  shadedHoursSharePct: number;
  inverterTopology: 'string' | 'micro-or-optimizer';
  electricityRate: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.totalPanels < 1 ||
    input.diodesPerPanel < 1 ||
    input.shadedPanels < 0 ||
    input.shadedPanels > input.totalPanels
  ) {
    return { isValid: false as const, errorMessage: 'Check panel count, diode count, and shaded panels <= total.' };
  }
  const annualNoShadeKwh = input.systemKwDc * input.annualYieldKwhPerKw;
  const fracPanelsShaded = input.shadedPanels / input.totalPanels;
  const fracSubstringsLost = Math.min(1, input.shadedSubstringsPerPanel / input.diodesPerPanel);
  const hourShare = Math.min(1, Math.max(0, input.shadedHoursSharePct / 100));
  // Micro/optimizer isolates lost substrings to shaded panels only; string inverter suffers mismatch on unshaded panels in series
  const effectiveLossFrac = input.inverterTopology === 'micro-or-optimizer'
    ? fracPanelsShaded * fracSubstringsLost * hourShare
    : Math.min(1, (fracPanelsShaded * fracSubstringsLost * 1.65) * hourShare);
  const lostAnnualKwh = annualNoShadeKwh * effectiveLossFrac;
  return {
    isValid: true as const,
    annualNoShadeKwh: Math.round(annualNoShadeKwh),
    estimatedLossPct: roundPrecision(effectiveLossFrac * 100, 1),
    lostAnnualKwh: Math.round(lostAnnualKwh),
    netAnnualKwh: Math.round(annualNoShadeKwh - lostAnnualKwh),
    annualDollarLoss: roundCurrency(lostAnnualKwh * input.electricityRate),
  };
}

// 15. Home Battery Depth-of-Discharge & Cycle-Life Cost-Per-kWh
export function calcBatteryCycleCostPerKwh(input: {
  installedBatteryCost: number;
  nameplateKwh: number;
  usableDodPct: number;
  ratedCyclesAtDod: number;
  roundTripEfficiencyPct: number;
  avgChargingRatePerKwh: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.nameplateKwh <= 0 ||
    input.usableDodPct <= 0 ||
    input.usableDodPct > 100 ||
    input.ratedCyclesAtDod <= 0 ||
    input.roundTripEfficiencyPct <= 0 ||
    input.roundTripEfficiencyPct > 100
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive battery kWh, DoD, cycle count, and efficiency.' };
  }
  const usableKwhPerCycle = input.nameplateKwh * (input.usableDodPct / 100);
  const lifetimeDeliveredKwh = usableKwhPerCycle * input.ratedCyclesAtDod * (input.roundTripEfficiencyPct / 100);
  const amortizedCostPerKwh = safeDivide(input.installedBatteryCost, lifetimeDeliveredKwh, 0);
  const chargingLossPremiumPerKwh = input.avgChargingRatePerKwh * (1 / (input.roundTripEfficiencyPct / 100) - 1);
  const effectiveStorageCostPerKwh = amortizedCostPerKwh + input.avgChargingRatePerKwh + chargingLossPremiumPerKwh;
  return {
    isValid: true as const,
    usableKwhPerCycle: roundPrecision(usableKwhPerCycle, 2),
    lifetimeDeliveredKwh: Math.round(lifetimeDeliveredKwh),
    amortizedHardwareCostPerKwh: roundCurrency(amortizedCostPerKwh),
    chargingLossPremiumPerKwh: roundCurrency(chargingLossPremiumPerKwh),
    allInCostPerKwh: roundCurrency(effectiveStorageCostPerKwh),
    estimatedYearsAt1CycleDay: roundPrecision(input.ratedCyclesAtDod / 365, 1),
  };
}

// 16. Off-Grid Winter Autonomy & Cloudy-Day Array Oversizing
export function calcOffGridWinterOversizing(input: {
  dailyLoadWh: number;
  winterPeakSunHours: number;
  autonomyDays: number;
  systemDerateFactorPct: number;
  batteryDodPct: number;
  systemVoltageV: number;
  daysToRechargeAfterOutage: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.winterPeakSunHours <= 0 ||
    input.systemDerateFactorPct <= 0 ||
    input.batteryDodPct <= 0 ||
    input.systemVoltageV <= 0 ||
    input.daysToRechargeAfterOutage <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive sun hours, derate %, DoD %, voltage, and recharge days.' };
  }
  const derate = input.systemDerateFactorPct / 100;
  const requiredDailyGenerationWh = input.dailyLoadWh / derate;
  const batteryBankGrossWh = (input.dailyLoadWh * input.autonomyDays) / (input.batteryDodPct / 100);
  const batteryBankAh = batteryBankGrossWh / input.systemVoltageV;
  const arrayBaseWatts = requiredDailyGenerationWh / input.winterPeakSunHours;
  const rechargeExtraWhPerDay = (input.dailyLoadWh * input.autonomyDays) / (input.daysToRechargeAfterOutage * derate);
  const arrayWithRechargeWatts = (requiredDailyGenerationWh + rechargeExtraWhPerDay) / input.winterPeakSunHours;
  return {
    isValid: true as const,
    batteryBankGrossWh: Math.round(batteryBankGrossWh),
    batteryBankAh: Math.round(batteryBankAh),
    arrayBaseKw: roundPrecision(arrayBaseWatts / 1000, 2),
    arrayWithRechargeKw: roundPrecision(arrayWithRechargeWatts / 1000, 2),
    oversizePct: roundPrecision(((arrayWithRechargeWatts - arrayBaseWatts) / arrayBaseWatts) * 100, 0),
  };
}

// 17. Portable Power Station Solar Input Maxing
export function calcPowerStationSolarMax(input: {
  stationMaxVoltsV: number;
  stationMaxAmpsA: number;
  stationMaxWattsW: number;
  panelVocV: number;
  panelVmpV: number;
  panelImpA: number;
  panelsInSeries: number;
  parallelStrings: number;
  coldTempDerateMarginPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.panelsInSeries < 1 ||
    input.parallelStrings < 1 ||
    input.stationMaxVoltsV <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter valid station limits and panel configuration (>= 1S1P).' };
  }
  const coldFactor = 1 + input.coldTempDerateMarginPct / 100;
  const stringColdVoc = input.panelVocV * input.panelsInSeries * coldFactor;
  const stringVmp = input.panelVmpV * input.panelsInSeries;
  const arrayImp = input.panelImpA * input.parallelStrings;
  const arrayNominalW = stringVmp * arrayImp;
  const acceptedAmps = Math.min(arrayImp, input.stationMaxAmpsA);
  const acceptedWatts = Math.min(stringVmp * acceptedAmps, input.stationMaxWattsW);
  const vocExceeded = stringColdVoc > input.stationMaxVoltsV;
  return {
    isValid: true as const,
    stringColdVoc: roundPrecision(stringColdVoc, 1),
    stringVmp: roundPrecision(stringVmp, 1),
    arrayImp: roundPrecision(arrayImp, 1),
    arrayNominalW: Math.round(arrayNominalW),
    acceptedWatts: Math.round(acceptedWatts),
    clippedWatts: Math.max(0, Math.round(arrayNominalW - acceptedWatts)),
    vocExceeded,
    voltageHeadroomV: roundPrecision(input.stationMaxVoltsV - stringColdVoc, 1),
  };
}

// 18. AC Voltage Drop & Wire Gauge Sizing (NEC Chapter 9 Table 8/9 approximation)
const AC_CU_R_PER_1000: Array<{ size: string; r: number }> = [
  { size: '14 AWG', r: 3.14 },
  { size: '12 AWG', r: 1.98 },
  { size: '10 AWG', r: 1.24 },
  { size: '8 AWG', r: 0.778 },
  { size: '6 AWG', r: 0.491 },
  { size: '4 AWG', r: 0.308 },
  { size: '3 AWG', r: 0.245 },
  { size: '2 AWG', r: 0.194 },
  { size: '1 AWG', r: 0.154 },
  { size: '1/0 AWG', r: 0.122 },
  { size: '2/0 AWG', r: 0.0967 },
  { size: '3/0 AWG', r: 0.0766 },
  { size: '4/0 AWG', r: 0.0608 },
  { size: '250 kcmil', r: 0.0515 },
  { size: '350 kcmil', r: 0.0367 },
  { size: '500 kcmil', r: 0.0258 },
];

export function calcAcVoltageDrop(input: {
  phase: '1-phase' | '3-phase';
  material: 'copper' | 'aluminum';
  voltageV: number;
  currentAmps: number;
  oneWayLengthFt: number;
  wireSize: string;
  targetMaxDropPct: number;
}) {
  if (
    !allFinite([input.voltageV, input.currentAmps, input.oneWayLengthFt, input.targetMaxDropPct]) ||
    input.voltageV <= 0 ||
    input.currentAmps < 0 ||
    input.oneWayLengthFt < 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive voltage and non-negative current/length.' };
  }
  const matMult = input.material === 'aluminum' ? 1.64 : 1.0;
  const k = input.phase === '3-phase' ? Math.sqrt(3) : 2;
  const row = AC_CU_R_PER_1000.find(x => x.size === input.wireSize) ?? AC_CU_R_PER_1000[4];
  const dropFor = (rCu: number) => (k * input.currentAmps * input.oneWayLengthFt * (rCu * matMult)) / 1000;
  const vDrop = dropFor(row.r);
  const vDropPct = (vDrop / input.voltageV) * 100;
  const endVoltage = input.voltageV - vDrop;
  const minRec = AC_CU_R_PER_1000.find(x => (dropFor(x.r) / input.voltageV) * 100 <= input.targetMaxDropPct);
  return {
    isValid: true as const,
    voltageDropV: roundPrecision(vDrop, 2),
    voltageDropPct: roundPrecision(vDropPct, 2),
    endVoltageV: roundPrecision(endVoltage, 1),
    meetsTarget: vDropPct <= input.targetMaxDropPct,
    recommendedSize: minRec ? `${minRec.size} ${input.material}` : 'Parallel / > 500 kcmil',
    powerLossWatts: roundPrecision(vDrop * input.currentAmps * (input.phase === '3-phase' ? Math.sqrt(3) : 1), 1),
  };
}

// 19. Solar + Battery Net Cost After State Rebates, Utility Incentives & SRECs
export function calcSolarNetCostIncentives(input: {
  grossSystemCost: number;
  stateRebateDollars: number;
  utilityBatteryRebate: number;
  userConfirmedFederalCreditPct: number; // default 0 because residential 25D ended after 2025 unless verified commercial/other
  annualGenerationMwh: number;
  srecPricePerMwh: number;
  srecYears: number;
}) {
  if (!allFinite(Object.values(input)) || input.grossSystemCost < 0 || input.userConfirmedFederalCreditPct < 0) {
    return { isValid: false as const, errorMessage: 'Enter finite non-negative project costs and incentives.' };
  }
  const afterDirectRebates = Math.max(0, input.grossSystemCost - input.stateRebateDollars - input.utilityBatteryRebate);
  const federalCreditDollars = roundCurrency(afterDirectRebates * (input.userConfirmedFederalCreditPct / 100));
  const netUpfrontCost = roundCurrency(Math.max(0, afterDirectRebates - federalCreditDollars));
  const totalSrecRevenue = roundCurrency(input.annualGenerationMwh * input.srecPricePerMwh * input.srecYears);
  const effectiveNetAfterSrecs = roundCurrency(netUpfrontCost - totalSrecRevenue);
  const totalIncentives = roundCurrency(input.stateRebateDollars + input.utilityBatteryRebate + federalCreditDollars + totalSrecRevenue);
  return {
    isValid: true as const,
    afterDirectRebates: roundCurrency(afterDirectRebates),
    federalCreditDollars,
    netUpfrontCost,
    totalSrecRevenue,
    effectiveNetAfterSrecs,
    totalIncentives,
    effectiveDiscountPct: input.grossSystemCost > 0 ? roundPrecision((totalIncentives / input.grossSystemCost) * 100, 1) : 0,
  };
}

// 20. Utility Demand-Charge Peak Shaving Battery
export function calcDemandChargePeakShaving(input: {
  baselinePeakKw: number;
  batteryMaxPowerKw: number;
  batteryUsableKwh: number;
  spikeDurationHours: number;
  monthlyDemandRatePerKw: number;
  batterySystemCost: number;
  roundTripEffPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.baselinePeakKw <= 0 ||
    input.spikeDurationHours <= 0 ||
    input.roundTripEffPct <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive peak kW, spike duration, and efficiency.' };
  }
  const energyLimitedKw = (input.batteryUsableKwh * (input.roundTripEffPct / 100)) / input.spikeDurationHours;
  const maxShavedKw = Math.min(input.baselinePeakKw, input.batteryMaxPowerKw, energyLimitedKw);
  const newPeakKw = Math.max(0, input.baselinePeakKw - maxShavedKw);
  const monthlySavings = roundCurrency(maxShavedKw * input.monthlyDemandRatePerKw);
  const annualSavings = roundCurrency(monthlySavings * 12);
  const simplePaybackYears = annualSavings > 0 ? roundPrecision(input.batterySystemCost / annualSavings, 1) : -1;
  return {
    isValid: true as const,
    energyLimitedKw: roundPrecision(energyLimitedKw, 1),
    maxShavedKw: roundPrecision(maxShavedKw, 1),
    newPeakKw: roundPrecision(newPeakKw, 1),
    monthlySavings,
    annualSavings,
    simplePaybackYears,
  };
}
