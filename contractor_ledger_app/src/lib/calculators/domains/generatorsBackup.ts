import { roundCurrency, roundPrecision, safeDivide } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 21. Conduit Fill & Raceway Sizing (NEC Chapter 9 Tables 1, 4 & 5)
const CONDUIT_AREA_100: Record<'emt' | 'pvc40', Array<{ trade: string; area: number }>> = {
  emt: [
    { trade: '1/2"', area: 0.304 },
    { trade: '3/4"', area: 0.533 },
    { trade: '1"', area: 0.864 },
    { trade: '1-1/4"', area: 1.496 },
    { trade: '1-1/2"', area: 2.036 },
    { trade: '2"', area: 3.356 },
    { trade: '2-1/2"', area: 5.858 },
    { trade: '3"', area: 8.84 },
    { trade: '3-1/2"', area: 11.946 },
    { trade: '4"', area: 15.481 },
  ],
  pvc40: [
    { trade: '1/2"', area: 0.285 },
    { trade: '3/4"', area: 0.513 },
    { trade: '1"', area: 0.864 },
    { trade: '1-1/4"', area: 1.496 },
    { trade: '1-1/2"', area: 2.039 },
    { trade: '2"', area: 3.356 },
    { trade: '2-1/2"', area: 5.755 },
    { trade: '3"', area: 8.68 },
    { trade: '3-1/2"', area: 11.748 },
    { trade: '4"', area: 15.205 },
  ],
};
const THHN_AREA_SQIN: Record<string, number> = {
  '14 AWG': 0.0097,
  '12 AWG': 0.0133,
  '10 AWG': 0.0211,
  '8 AWG': 0.0366,
  '6 AWG': 0.0507,
  '4 AWG': 0.0824,
  '3 AWG': 0.0973,
  '2 AWG': 0.1158,
  '1 AWG': 0.1562,
  '1/0 AWG': 0.1855,
  '2/0 AWG': 0.2223,
  '3/0 AWG': 0.2679,
  '4/0 AWG': 0.3237,
  '250 kcmil': 0.397,
  '300 kcmil': 0.4608,
  '350 kcmil': 0.5242,
  '400 kcmil': 0.5863,
  '500 kcmil': 0.7073,
};

export function calcConduitFill(input: {
  racewayType: 'emt' | 'pvc40';
  wire1Size: string;
  wire1Count: number;
  wire2Size: string;
  wire2Count: number;
  isNipple24InOrLess: boolean;
}) {
  const c1 = Math.max(0, Math.floor(input.wire1Count));
  const c2 = Math.max(0, Math.floor(input.wire2Count));
  const totalCount = c1 + c2;
  if (totalCount < 1) {
    return { isValid: false as const, errorMessage: 'Include at least 1 conductor.' };
  }
  const totalWireArea = c1 * (THHN_AREA_SQIN[input.wire1Size] ?? 0) + c2 * (THHN_AREA_SQIN[input.wire2Size] ?? 0);
  const maxFillPct = input.isNipple24InOrLess ? 60 : totalCount === 1 ? 53 : totalCount === 2 ? 31 : 40;
  const minConduitArea = totalWireArea / (maxFillPct / 100);
  const raceways = CONDUIT_AREA_100[input.racewayType];
  const minMatch = raceways.find(r => r.area >= minConduitArea);
  const fillPctActual = minMatch ? (totalWireArea / minMatch.area) * 100 : 100;
  return {
    isValid: true as const,
    totalConductors: totalCount,
    totalWireAreaSqIn: roundPrecision(totalWireArea, 4),
    maxFillPct,
    minRequiredConduitAreaSqIn: roundPrecision(minConduitArea, 3),
    recommendedTradeSize: minMatch ? `${minMatch.trade} ${input.racewayType.toUpperCase()}` : 'Larger than 4"',
    actualFillPct: roundPrecision(fillPctActual, 1),
  };
}

// 22. Generator Fuel Burn, Propane Tank Runtime & Cold-Weather Vaporization
export function calcGeneratorFuelPropane(input: {
  fuelType: 'propane' | 'gasoline';
  tankGallonsUsable: number;
  fuelBurnGalPerHourAtLoad: number;
  ambientTempF: number;
  tankWaterCapGal: number;
  fuelPricePerGal: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.tankGallonsUsable <= 0 ||
    input.fuelBurnGalPerHourAtLoad <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive usable tank gallons and burn rate.' };
  }
  const runtimeHours = input.tankGallonsUsable / input.fuelBurnGalPerHourAtLoad;
  const dailyCost = roundCurrency(input.fuelBurnGalPerHourAtLoad * 24 * input.fuelPricePerGal);
  const btuRequiredPerHr = input.fuelType === 'propane' ? input.fuelBurnGalPerHourAtLoad * 91500 : input.fuelBurnGalPerHourAtLoad * 120000;
  // Rule-of-thumb propane vaporization capacity per gallon tank water cap (~20% full cold baseline)
  const tempFactor = input.ambientTempF >= 40 ? 1.0 : input.ambientTempF >= 20 ? 0.72 : input.ambientTempF >= 0 ? 0.45 : 0.25;
  const approxVaporBtuPerHr = input.fuelType === 'propane' ? input.tankWaterCapGal * 950 * tempFactor : 0;
  const vaporizationOk = input.fuelType !== 'propane' || approxVaporBtuPerHr >= btuRequiredPerHr;
  return {
    isValid: true as const,
    runtimeHours: roundPrecision(runtimeHours, 1),
    runtimeDays: roundPrecision(runtimeHours / 24, 1),
    btuRequiredPerHr: Math.round(btuRequiredPerHr),
    approxVaporBtuPerHr: Math.round(approxVaporBtuPerHr),
    vaporizationOk,
    dailyCost,
  };
}

// 23. Standby Generator Natural Gas Pipe Sizing & Pressure Drop (NFPA 54 / IFGC planning estimate)
export function calcGasPipeSizing(input: {
  generatorBtuPerHr: number;
  otherConnectedBtuPerHr: number;
  equivalentRunLengthFt: number;
  pipeSizeIn: '0.5' | '0.75' | '1' | '1.25' | '1.5' | '2';
  specificGravity: number;
}) {
  if (!allFinite([input.generatorBtuPerHr, input.otherConnectedBtuPerHr, input.equivalentRunLengthFt, input.specificGravity]) || input.equivalentRunLengthFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive equivalent pipe run length.' };
  }
  const ID_MAP: Record<string, number> = { '0.5': 0.622, '0.75': 0.824, '1': 1.049, '1.25': 1.38, '1.5': 1.61, '2': 2.067 };
  const totalBtu = input.generatorBtuPerHr + input.otherConnectedBtuPerHr;
  const cfh = totalBtu / 1000;
  const d = ID_MAP[input.pipeSizeIn] ?? 1.049;
  // Spitzglass low-pressure drop equation (0.5 in WC allowable baseline check)
  const dropInWc = (Math.pow(cfh, 1.85) * input.specificGravity * input.equivalentRunLengthFt) / (1550 * Math.pow(d, 4.95));
  const recommended = Object.entries(ID_MAP).find(([, id]) => {
    const dp = (Math.pow(cfh, 1.85) * input.specificGravity * input.equivalentRunLengthFt) / (1550 * Math.pow(id, 4.95));
    return dp <= 0.5;
  });
  return {
    isValid: true as const,
    totalBtu: Math.round(totalBtu),
    totalCfh: roundPrecision(cfh, 1),
    estimatedDropInWc: roundPrecision(dropInWc, 2),
    meetsHalfInchWc: dropInWc <= 0.5,
    recommendedMinPipe: recommended ? `${recommended[0]}" Sch 40` : '> 2" (verify with gas utility)',
  };
}

// 24. Bonded vs. Floating Neutral Generator & Transfer Switch Matcher
export function calcNeutralBondMatcher(input: {
  generatorNeutral: 'bonded' | 'floating';
  transferSwitchType: 'non-switching-2pole' | 'switching-3pole-sds' | 'interlock-kit' | 'cord-direct';
}) {
  const isSds = input.transferSwitchType === 'switching-3pole-sds';
  const isDirect = input.transferSwitchType === 'cord-direct';
  let status: 'compatible' | 'conflict' = 'compatible';
  let headline = 'Neutral Bonding Configuration Matches';
  let action = '';
  if (isDirect) {
    status = input.generatorNeutral === 'bonded' ? 'compatible' : 'conflict';
    headline = input.generatorNeutral === 'bonded'
      ? 'Bonded Neutral Required for Standalone Cords'
      : 'Floating Neutral Lacks Ground-Fault Return Path';
    action = input.generatorNeutral === 'bonded'
      ? 'OK for direct extension-cord loads only (not wired to a house panel).'
      : 'Use a bonded-neutral generator or UL-listed bonding plug ONLY when operating standalone.';
  } else if (isSds) {
    status = input.generatorNeutral === 'bonded' ? 'compatible' : 'conflict';
    headline = input.generatorNeutral === 'bonded'
      ? 'Bonded Neutral Matches Neutral-Switching (SDS) Switch'
      : 'Floating Neutral Leaves Switched System Unbonded';
    action = input.generatorNeutral === 'bonded'
      ? 'A 3-pole/neutral-switching transfer switch isolates the utility neutral so the generator must supply the single neutral-to-ground bond.'
      : 'Separately derived systems require a neutral-to-ground bond per NEC 250.30/250.35. Confirm with a licensed electrician.';
  } else {
    status = input.generatorNeutral === 'floating' ? 'compatible' : 'conflict';
    headline = input.generatorNeutral === 'floating'
      ? 'Floating Neutral Matches Standard Panel / Interlock'
      : 'Duplicate Neutral-Ground Bond Hazard';
    action = input.generatorNeutral === 'floating'
      ? 'Standard 2-pole transfer switches and interlock kits share the main panel neutral-to-ground bond — generator neutral should remain floating.'
      : 'A bonded generator connected to a non-neutral-switching switch creates parallel neutral current on ground conductors and trips GFCI protection. Consult a licensed electrician.';
  }
  return { isValid: true as const, status, headline, action };
}

// 25. Sump Pump Battery Backup Runtime
export function calcSumpPumpRuntime(input: {
  batteryAh: number;
  batteryVoltageV: number;
  usableDodPct: number;
  inverterEffPct: number;
  pumpWatts: number;
  secondsPerCycle: number;
  cyclesPerHour: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.batteryAh <= 0 ||
    input.pumpWatts <= 0 ||
    input.secondsPerCycle <= 0 ||
    input.cyclesPerHour <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive battery Ah, pump watts, and cycle frequency.' };
  }
  const usableWh = input.batteryAh * input.batteryVoltageV * (input.usableDodPct / 100);
  const effectiveWh = usableWh * (input.inverterEffPct / 100);
  const whPerCycle = input.pumpWatts * (input.secondsPerCycle / 3600);
  const totalCycles = Math.floor(effectiveWh / whPerCycle);
  const runtimeHours = totalCycles / input.cyclesPerHour;
  return {
    isValid: true as const,
    usableWh: Math.round(usableWh),
    effectiveWh: Math.round(effectiveWh),
    whPerCycle: roundPrecision(whPerCycle, 2),
    totalCycles,
    runtimeHours: roundPrecision(runtimeHours, 1),
    avgDrawWatts: roundPrecision(whPerCycle * input.cyclesPerHour, 1),
  };
}

// 26. RV Air Conditioner Inverter & Generator Sizing
export function calcRvAcSizing(input: {
  acRunningWatts: number;
  acSurgeWatts: number;
  hasSoftStart: boolean;
  softStartReductionPct: number;
  otherConcurrentWatts: number;
  inverterEfficiencyPct: number;
  batteryVoltageV: number;
}) {
  if (!allFinite(Object.values(input)) || input.acRunningWatts <= 0 || input.inverterEfficiencyPct <= 0 || input.batteryVoltageV <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive AC watts, inverter efficiency, and battery voltage.' };
  }
  const effSurgeW = input.hasSoftStart
    ? input.acRunningWatts + (input.acSurgeWatts - input.acRunningWatts) * (1 - input.softStartReductionPct / 100)
    : input.acSurgeWatts;
  const totalRunningW = input.acRunningWatts + input.otherConcurrentWatts;
  const totalPeakW = effSurgeW + input.otherConcurrentWatts;
  const recInverterContW = Math.ceil((totalRunningW * 1.25) / 500) * 500;
  const recGeneratorW = Math.ceil((totalPeakW * 1.15) / 500) * 500;
  const dcBatteryAmpsRunning = (totalRunningW / (input.inverterEfficiencyPct / 100)) / input.batteryVoltageV;
  return {
    isValid: true as const,
    effectiveStartWatts: Math.round(effSurgeW),
    totalRunningW: Math.round(totalRunningW),
    totalPeakW: Math.round(totalPeakW),
    recInverterContW,
    recGeneratorW,
    dcBatteryAmpsRunning: roundPrecision(dcBatteryAmpsRunning, 1),
  };
}

// 27. Whole-House Surge Protector (Type 1 vs. Type 2) & kA Rating Sizer
export function calcSpdSizer(input: {
  installLocation: 'meter-service' | 'main-panel-load' | 'subpanel';
  exposureRisk: 'low' | 'moderate' | 'high-lightning';
  systemVoltage: '120-240-1p' | '120-208-3p' | '277-480-3p';
  hasSensitiveElectronics: boolean;
}) {
  const spdType = input.installLocation === 'meter-service' ? 'Type 1 SPD (line side of main)' : 'Type 2 SPD (load side / breaker)';
  const baseKa = input.exposureRisk === 'high-lightning' ? 80 : input.exposureRisk === 'moderate' ? 50 : 36;
  const recKa = input.hasSensitiveElectronics ? Math.max(baseKa, 80) : baseKa;
  const vprTarget = input.systemVoltage === '277-480-3p' ? '1,200V L-N / 2,000V L-L' : '600–700V L-N / 1,200V L-L';
  const inomTarget = input.installLocation === 'meter-service' ? '20 kA (UL 1449)' : '10–20 kA (UL 1449)';
  return {
    isValid: true as const,
    spdType,
    recommendedKaPerPhase: `${recKa} kA/phase min`,
    vprTarget,
    inomTarget,
    recommendedLayers: input.installLocation === 'meter-service' ? 'Add Type 2 / Type 3 for sensitive electronics' : 'Point-of-use Type 3 recommended for servers/AV',
  };
}

// 28. Single-Phase to 3-Phase Rotary / VFD Phase Converter Sizing
export function calcPhaseConverterSizing(input: {
  largestMotorHp: number;
  otherConcurrentHp: number;
  motorStartType: 'easy-fan' | 'standard' | 'heavy-compressor';
  converterType: 'rotary' | 'vfd';
  voltageV: number;
}) {
  if (!allFinite([input.largestMotorHp, input.otherConcurrentHp, input.voltageV]) || input.largestMotorHp <= 0 || input.voltageV <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive motor HP and voltage.' };
  }
  const mult = input.converterType === 'vfd'
    ? (input.motorStartType === 'heavy-compressor' ? 2.0 : 1.732)
    : (input.motorStartType === 'heavy-compressor' ? 2.0 : input.motorStartType === 'standard' ? 1.5 : 1.25);
  const recommendedHp = Math.ceil((input.largestMotorHp * mult + input.otherConcurrentHp) / 5) * 5;
  const minSinglePhaseInputAmps = ((input.largestMotorHp + input.otherConcurrentHp) * 746 * 1.732) / (input.voltageV * 0.85);
  return {
    isValid: true as const,
    recommendedRatingHp: Math.max(recommendedHp, Math.ceil(input.largestMotorHp * mult)),
    minSinglePhaseFeedAmps: roundPrecision(minSinglePhaseInputAmps, 1),
    requiredBreakerAmps: Math.ceil((minSinglePhaseInputAmps * 1.25) / 10) * 10,
    converterNote: input.converterType === 'vfd'
      ? 'VFDs typically feed a single motor directly; avoid switching motors downstream of a VFD.'
      : 'Rotary converters support multiple concurrent 3-phase shop machines.',
  };
}

// 29. Home Lab / Server Rack UPS Runtime & VA-to-Watts Power Factor
export function calcServerUpsRuntime(input: {
  upsRatedVa: number;
  upsPowerFactor: number;
  upsBatteryWh: number;
  usableEfficiencyPct: number;
  rackLoadWatts: number;
  loadPowerFactor: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.upsRatedVa <= 0 ||
    input.upsPowerFactor <= 0 ||
    input.upsPowerFactor > 1 ||
    input.rackLoadWatts <= 0 ||
    input.loadPowerFactor <= 0 ||
    input.loadPowerFactor > 1 ||
    input.upsBatteryWh <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Check UPS VA, power factor (0.1–1.0), battery Wh, and rack watts.' };
  }
  const upsMaxWatts = input.upsRatedVa * input.upsPowerFactor;
  const loadVa = input.rackLoadWatts / input.loadPowerFactor;
  const loadPctW = (input.rackLoadWatts / upsMaxWatts) * 100;
  const loadPctVa = (loadVa / input.upsRatedVa) * 100;
  const runtimeMinutes = safeDivide(input.upsBatteryWh * (input.usableEfficiencyPct / 100), input.rackLoadWatts, 0) * 60;
  return {
    isValid: true as const,
    upsMaxWatts: Math.round(upsMaxWatts),
    loadVa: Math.round(loadVa),
    loadPctW: roundPrecision(loadPctW, 1),
    loadPctVa: roundPrecision(loadPctVa, 1),
    overloaded: loadPctW > 100 || loadPctVa > 100,
    runtimeMinutes: roundPrecision(runtimeMinutes, 1),
  };
}
