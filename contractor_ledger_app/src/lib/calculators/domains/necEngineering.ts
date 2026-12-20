import { roundPrecision } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 40. NEC 314.16 Box Fill Volume & Gang-Box Sizing
const BOX_VOL_PER_AWG: Record<string, number> = {
  '18 AWG': 1.5,
  '16 AWG': 1.75,
  '14 AWG': 2.0,
  '12 AWG': 2.25,
  '10 AWG': 2.5,
  '8 AWG': 3.0,
  '6 AWG': 5.0,
};

export function calcNecBoxFill(input: {
  wireGauge: string;
  currentCarryingConductors: number;
  deviceYokes: number;
  hasInternalClamps: boolean;
  hasEquipmentGrounds: boolean;
  hasFixtureStudOrHickey: boolean;
  boxListedCubicIn: number;
}) {
  if (!allFinite([input.currentCarryingConductors, input.deviceYokes, input.boxListedCubicIn]) || input.currentCarryingConductors < 0 || input.boxListedCubicIn <= 0) {
    return { isValid: false as const, errorMessage: 'Enter non-negative counts and positive box cubic inches.' };
  }
  const vol = BOX_VOL_PER_AWG[input.wireGauge] ?? 2.25;
  const cccCount = Math.floor(input.currentCarryingConductors);
  const yokeVol = Math.floor(input.deviceYokes) * 2 * vol; // NEC 314.16(B)(4): 2 allowances per yoke
  const clampVol = input.hasInternalClamps ? vol : 0; // 1 allowance for all internal clamps combined
  const egcVol = input.hasEquipmentGrounds ? vol : 0; // 1 allowance for first 4 EGCs (simplified baseline)
  const studVol = input.hasFixtureStudOrHickey ? vol : 0;
  const requiredCuIn = cccCount * vol + yokeVol + clampVol + egcVol + studVol;
  const passes = requiredCuIn <= input.boxListedCubicIn;
  const headroomCuIn = input.boxListedCubicIn - requiredCuIn;
  const suggestedBox =
    requiredCuIn <= 18 ? '1-gang deep (18–22 cu in)'
      : requiredCuIn <= 21 ? '4" square × 1-1/2" (21 cu in)'
        : requiredCuIn <= 30.3 ? '4" square × 2-1/8" (30.3 cu in)'
          : requiredCuIn <= 42 ? '4-11/16" × 2-1/8" (42 cu in)'
            : '2-gang+ deep / junction box (>42 cu in)';
  return {
    isValid: true as const,
    volPerConductor: vol,
    requiredCuIn: roundPrecision(requiredCuIn, 2),
    headroomCuIn: roundPrecision(headroomCuIn, 2),
    passes,
    suggestedBox,
  };
}

// 41. NEC Grounding Electrode (GEC 250.66) & Equipment Ground (EGC 250.122) Upsizing
const EGC_TABLE: Array<{ maxAmps: number; cu: string; al: string; cmCu: number }> = [
  { maxAmps: 15, cu: '14 AWG', al: '12 AWG', cmCu: 4110 },
  { maxAmps: 20, cu: '12 AWG', al: '10 AWG', cmCu: 6530 },
  { maxAmps: 60, cu: '10 AWG', al: '8 AWG', cmCu: 10380 },
  { maxAmps: 100, cu: '8 AWG', al: '6 AWG', cmCu: 16510 },
  { maxAmps: 200, cu: '6 AWG', al: '4 AWG', cmCu: 26240 },
  { maxAmps: 300, cu: '4 AWG', al: '2 AWG', cmCu: 41740 },
  { maxAmps: 400, cu: '3 AWG', al: '1 AWG', cmCu: 52620 },
  { maxAmps: 500, cu: '2 AWG', al: '1/0 AWG', cmCu: 66360 },
  { maxAmps: 600, cu: '1 AWG', al: '2/0 AWG', cmCu: 83690 },
  { maxAmps: 800, cu: '1/0 AWG', al: '3/0 AWG', cmCu: 105600 },
  { maxAmps: 1000, cu: '2/0 AWG', al: '4/0 AWG', cmCu: 133100 },
  { maxAmps: 1200, cu: '3/0 AWG', al: '250 kcmil', cmCu: 167800 },
];
const GEC_CU_BY_SERVICE_INDEX: Array<{ label: string; gecCu: string }> = [
  { label: '2 AWG or smaller Cu', gecCu: '8 AWG Cu' },
  { label: '1 or 1/0 AWG Cu', gecCu: '6 AWG Cu' },
  { label: '2/0 or 3/0 AWG Cu', gecCu: '4 AWG Cu' },
  { label: 'Over 3/0 through 350 kcmil Cu', gecCu: '2 AWG Cu' },
  { label: 'Over 350 through 600 kcmil Cu', gecCu: '1/0 AWG Cu' },
  { label: 'Over 600 through 1100 kcmil Cu', gecCu: '2/0 AWG Cu' },
  { label: 'Over 1100 kcmil Cu', gecCu: '3/0 AWG Cu' },
];
const WIRE_CM: Record<string, number> = {
  '14 AWG': 4110, '12 AWG': 6530, '10 AWG': 10380, '8 AWG': 16510, '6 AWG': 26240,
  '4 AWG': 41740, '3 AWG': 52620, '2 AWG': 66360, '1 AWG': 83690, '1/0 AWG': 105600,
  '2/0 AWG': 133100, '3/0 AWG': 167800, '4/0 AWG': 211600, '250 kcmil': 250000,
};

export function calcGecAndEgc(input: {
  ocpdAmps: number;
  serviceIndex: number;
  electrodeType: 'rod-pipe-plate' | 'concrete-encased' | 'structural-or-water';
  minUngroundedCm: number;
  actualUngroundedCm: number;
}) {
  if (!allFinite([input.ocpdAmps, input.minUngroundedCm, input.actualUngroundedCm]) || input.ocpdAmps <= 0) {
    return { isValid: false as const, errorMessage: 'Enter a positive overcurrent device rating (A).' };
  }
  const baseEgc = EGC_TABLE.find(r => r.maxAmps >= input.ocpdAmps) ?? EGC_TABLE[EGC_TABLE.length - 1];
  const upsizeRatio = input.minUngroundedCm > 0 && input.actualUngroundedCm > input.minUngroundedCm
    ? input.actualUngroundedCm / input.minUngroundedCm
    : 1;
  const requiredEgcCm = baseEgc.cmCu * upsizeRatio;
  const upsizedCu = Object.entries(WIRE_CM).find(([, cm]) => cm >= requiredEgcCm)?.[0] ?? '> 250 kcmil';
  const rawGec = GEC_CU_BY_SERVICE_INDEX[Math.min(GEC_CU_BY_SERVICE_INDEX.length - 1, Math.max(0, input.serviceIndex))].gecCu;
  const cappedGec = input.electrodeType === 'rod-pipe-plate'
    ? 'Max 6 AWG Cu (NEC 250.66(A))'
    : input.electrodeType === 'concrete-encased'
      ? 'Max 4 AWG Cu (NEC 250.66(B))'
      : rawGec;
  return {
    isValid: true as const,
    baseCopperEgc: baseEgc.cu,
    baseAluminumEgc: baseEgc.al,
    upsizeRatio: roundPrecision(upsizeRatio, 2),
    finalCopperEgc: upsizeRatio > 1 ? upsizedCu : baseEgc.cu,
    gecCopperSize: cappedGec,
    rawTableGec: rawGec,
  };
}

// 42. NEC Ambient Temperature & Bundled Conductor Ampacity Derating (310.16 / 310.15(B)(1) / (C)(1))
const CU_310_16: Record<string, { a60: number; a75: number; a90: number }> = {
  '14 AWG': { a60: 15, a75: 20, a90: 25 },
  '12 AWG': { a60: 20, a75: 25, a90: 30 },
  '10 AWG': { a60: 30, a75: 35, a90: 40 },
  '8 AWG': { a60: 40, a75: 50, a90: 55 },
  '6 AWG': { a60: 55, a75: 65, a90: 75 },
  '4 AWG': { a60: 70, a75: 85, a90: 95 },
  '3 AWG': { a60: 85, a75: 100, a90: 115 },
  '2 AWG': { a60: 95, a75: 115, a90: 130 },
  '1 AWG': { a60: 110, a75: 130, a90: 145 },
  '1/0 AWG': { a60: 125, a75: 150, a90: 170 },
  '2/0 AWG': { a60: 145, a75: 175, a90: 195 },
  '3/0 AWG': { a60: 165, a75: 200, a90: 225 },
  '4/0 AWG': { a60: 195, a75: 230, a90: 260 },
  '250 kcmil': { a60: 215, a75: 255, a90: 290 },
  '350 kcmil': { a60: 260, a75: 310, a90: 350 },
  '500 kcmil': { a60: 320, a75: 380, a90: 430 },
};

function ambientFactor(tempC: number, rating: '60' | '75' | '90'): number {
  if (tempC <= 30) return 1.0;
  if (tempC <= 35) return rating === '60' ? 0.91 : rating === '75' ? 0.94 : 0.96;
  if (tempC <= 40) return rating === '60' ? 0.82 : rating === '75' ? 0.88 : 0.91;
  if (tempC <= 45) return rating === '60' ? 0.71 : rating === '75' ? 0.82 : 0.87;
  if (tempC <= 50) return rating === '60' ? 0.58 : rating === '75' ? 0.75 : 0.82;
  if (tempC <= 55) return rating === '60' ? 0.41 : rating === '75' ? 0.67 : 0.76;
  if (tempC <= 60) return rating === '60' ? 0 : rating === '75' ? 0.58 : 0.71;
  return 0;
}

function bundleFactor(ccc: number): number {
  if (ccc <= 3) return 1.0;
  if (ccc <= 6) return 0.8;
  if (ccc <= 9) return 0.7;
  if (ccc <= 20) return 0.5;
  if (ccc <= 30) return 0.45;
  if (ccc <= 40) return 0.4;
  return 0.35;
}

export function calcAmpacityDerating(input: {
  wireSize: string;
  insulationRating: '60' | '75' | '90';
  terminalRating: '60' | '75';
  ambientTempC: number;
  currentCarryingCount: number;
}) {
  const row = CU_310_16[input.wireSize] ?? CU_310_16['8 AWG'];
  const baseAmp = input.insulationRating === '60' ? row.a60 : input.insulationRating === '75' ? row.a75 : row.a90;
  const termCap = input.terminalRating === '60' ? row.a60 : row.a75;
  const tF = ambientFactor(input.ambientTempC, input.insulationRating);
  const bF = bundleFactor(Math.max(1, Math.floor(input.currentCarryingCount)));
  const derated = baseAmp * tF * bF;
  const finalAllowable = Math.min(derated, termCap);
  return {
    isValid: true as const,
    baseAmpacity: baseAmp,
    terminalLimitAmpacity: termCap,
    tempCorrectionFactor: tF,
    bundleAdjustmentFactor: bF,
    deratedAmpacity: roundPrecision(derated, 2),
    finalAllowableAmpacity: roundPrecision(finalAllowable, 2),
    exceedsAmbientRating: tF === 0,
  };
}

// 43. Detached Garage / Workshop Subpanel Feeder & Grounding (NEC 225.31 / 250.32)
export function calcGarageSubpanelFeeder(input: {
  feederAmps: number;
  oneWayDistanceFt: number;
  conductorMaterial: 'copper' | 'aluminum';
  systemVoltageV: number;
  maxVoltageDropPct: number;
}) {
  if (!allFinite([input.feederAmps, input.oneWayDistanceFt, input.systemVoltageV, input.maxVoltageDropPct]) || input.feederAmps <= 0 || input.systemVoltageV <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive feeder amps and voltage.' };
  }
  const CU_R: Array<{ size: string; r: number; a75: number }> = [
    { size: '10 AWG', r: 1.24, a75: 35 }, { size: '8 AWG', r: 0.778, a75: 50 }, { size: '6 AWG', r: 0.491, a75: 65 },
    { size: '4 AWG', r: 0.308, a75: 85 }, { size: '2 AWG', r: 0.194, a75: 115 }, { size: '1 AWG', r: 0.154, a75: 130 },
    { size: '1/0 AWG', r: 0.122, a75: 150 }, { size: '2/0 AWG', r: 0.0967, a75: 175 }, { size: '3/0 AWG', r: 0.0766, a75: 200 },
    { size: '4/0 AWG', r: 0.0608, a75: 230 },
  ];
  const AL_R: Array<{ size: string; r: number; a75: number }> = [
    { size: '8 AWG', r: 1.28, a75: 40 }, { size: '6 AWG', r: 0.808, a75: 50 }, { size: '4 AWG', r: 0.508, a75: 65 },
    { size: '2 AWG', r: 0.319, a75: 90 }, { size: '1 AWG', r: 0.253, a75: 100 }, { size: '1/0 AWG', r: 0.201, a75: 120 },
    { size: '2/0 AWG', r: 0.159, a75: 135 }, { size: '3/0 AWG', r: 0.126, a75: 155 }, { size: '4/0 AWG', r: 0.100, a75: 180 },
  ];
  const tbl = input.conductorMaterial === 'aluminum' ? AL_R : CU_R;
  const pick = tbl.find(row => {
    const drop = (2 * input.feederAmps * input.oneWayDistanceFt * row.r) / 1000;
    const dropPct = (drop / input.systemVoltageV) * 100;
    return row.a75 >= input.feederAmps && dropPct <= input.maxVoltageDropPct;
  }) ?? tbl[tbl.length - 1];
  const dropV = (2 * input.feederAmps * input.oneWayDistanceFt * pick.r) / 1000;
  const dropPct = (dropV / input.systemVoltageV) * 100;
  const egc = EGC_TABLE.find(e => e.maxAmps >= input.feederAmps) ?? EGC_TABLE[EGC_TABLE.length - 1];
  return {
    isValid: true as const,
    wireConfig: `4-wire feeder (2 Hot + Isolated Neutral + EGC)`,
    recommendedFeeder: `${pick.size} ${input.conductorMaterial}`,
    minCopperEgc: egc.cu,
    voltageDropPct: roundPrecision(dropPct, 2),
    groundingReq: 'Separate ground rod(s) + unbonded neutral bar (NEC 250.32(B)(1))',
  };
}

// 44. Transformer Full-Load Amps (FLA) & Overcurrent Protection (NEC 450.3(B))
export function calcTransformerFla(input: {
  kvaRating: number;
  phase: '1-phase' | '3-phase';
  primaryVoltageV: number;
  secondaryVoltageV: number;
  protectionScheme: 'primary-only' | 'primary-and-secondary';
}) {
  if (!allFinite([input.kvaRating, input.primaryVoltageV, input.secondaryVoltageV]) || input.kvaRating <= 0 || input.primaryVoltageV <= 0 || input.secondaryVoltageV <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive kVA, primary volts, and secondary volts.' };
  }
  const denom = input.phase === '3-phase' ? Math.sqrt(3) : 1;
  const priFla = (input.kvaRating * 1000) / (input.primaryVoltageV * denom);
  const secFla = (input.kvaRating * 1000) / (input.secondaryVoltageV * denom);
  // NEC Table 450.3(B) <= 1000V nominal:
  const priPct = input.protectionScheme === 'primary-only'
    ? (priFla >= 9 ? 1.25 : priFla >= 2 ? 1.67 : 3.0)
    : 2.5;
  const secPct = input.protectionScheme === 'primary-and-secondary'
    ? (secFla >= 9 ? 1.25 : 1.67)
    : 0;
  return {
    isValid: true as const,
    primaryFla: roundPrecision(priFla, 1),
    secondaryFla: roundPrecision(secFla, 1),
    maxPrimaryOcpdAmps: roundPrecision(priFla * priPct, 1),
    primaryRulePct: `${Math.round(priPct * 100)}%`,
    maxSecondaryOcpdAmps: secPct > 0 ? roundPrecision(secFla * secPct, 1) : 0,
    secondaryRulePct: secPct > 0 ? `${Math.round(secPct * 100)}%` : 'Not required (primary-only)',
  };
}

// 45. Motor FLC, Branch Circuit Breaker & Overload Sizing (NEC Article 430)
const FLC_1P_230: Record<string, number> = { '0.5': 4.9, '0.75': 6.9, '1': 8, '1.5': 10, '2': 12, '3': 17, '5': 28, '7.5': 40, '10': 50 };
const FLC_1P_115: Record<string, number> = { '0.5': 9.8, '0.75': 13.8, '1': 16, '1.5': 20, '2': 24, '3': 34, '5': 56, '7.5': 80, '10': 100 };
const FLC_3P_230: Record<string, number> = { '1': 4.2, '1.5': 6, '2': 6.8, '3': 9.6, '5': 15.2, '7.5': 22, '10': 28, '15': 42, '20': 54, '25': 68, '30': 80, '40': 104, '50': 130, '60': 154, '75': 192, '100': 248 };
const FLC_3P_460: Record<string, number> = { '1': 2.1, '1.5': 3, '2': 3.4, '3': 4.8, '5': 7.6, '7.5': 11, '10': 14, '15': 21, '20': 27, '25': 34, '30': 40, '40': 52, '50': 65, '60': 77, '75': 96, '100': 124 };

export function calcMotorNec430(input: {
  phaseVolt: '1p-115' | '1p-230' | '3p-230' | '3p-460';
  hp: string;
  nameplateFla: number;
  serviceFactor115OrTemp40C: boolean;
  ocpdType: 'inverse-time-breaker' | 'dual-element-fuse';
}) {
  const table =
    input.phaseVolt === '1p-115' ? FLC_1P_115
      : input.phaseVolt === '1p-230' ? FLC_1P_230
        : input.phaseVolt === '3p-230' ? FLC_3P_230
          : FLC_3P_460;
  const tableFlc = table[input.hp] ?? 0;
  if (tableFlc <= 0 || input.nameplateFla <= 0) {
    return { isValid: false as const, errorMessage: 'Select a valid HP/voltage pair and positive nameplate FLA.' };
  }
  const minConductorAmps = tableFlc * 1.25; // NEC 430.22
  const maxOcpdMult = input.ocpdType === 'inverse-time-breaker' ? 2.5 : 1.75; // NEC Table 430.52
  const maxOcpdAmps = tableFlc * maxOcpdMult;
  const overloadMult = input.serviceFactor115OrTemp40C ? 1.25 : 1.15; // NEC 430.32(A)(1)
  const maxOverloadAmps = input.nameplateFla * overloadMult;
  return {
    isValid: true as const,
    tableFlc,
    minConductorAmps: roundPrecision(minConductorAmps, 1),
    maxOcpdAmps: roundPrecision(maxOcpdAmps, 1),
    maxOverloadAmps: roundPrecision(maxOverloadAmps, 1),
    overloadPct: `${Math.round(overloadMult * 100)}% of nameplate FLA`,
  };
}

// 46. NEC 120% Busbar Rule Solar Backfeed Limit (NEC 705.12(B)(3)(2))
export function calcNec705Busbar120(input: {
  busbarRatingAmps: number;
  mainBreakerAmps: number;
  proposedSolarBreakerAmps: number;
  isOppositeEndFed: boolean;
}) {
  if (!allFinite([input.busbarRatingAmps, input.mainBreakerAmps, input.proposedSolarBreakerAmps]) || input.busbarRatingAmps <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive busbar and breaker ratings (A).' };
  }
  const limit120 = input.busbarRatingAmps * 1.2;
  const maxSolarBreakerAmps = Math.max(0, limit120 - input.mainBreakerAmps);
  const maxContinuousBackfeedA = maxSolarBreakerAmps * 0.8;
  const totalApplied = input.mainBreakerAmps + input.proposedSolarBreakerAmps;
  const compliant = input.isOppositeEndFed && input.proposedSolarBreakerAmps <= maxSolarBreakerAmps;
  return {
    isValid: true as const,
    busbar120LimitAmps: roundPrecision(limit120, 0),
    maxSolarBreakerAmps: roundPrecision(maxSolarBreakerAmps, 0),
    maxContinuousBackfeedA: roundPrecision(maxContinuousBackfeedA, 1),
    totalAppliedAmps: roundPrecision(totalApplied, 0),
    compliant,
    reason: !input.isOppositeEndFed
      ? 'Opposite-end feed required for 120% rule (NEC 705.12)'
      : input.proposedSolarBreakerAmps <= maxSolarBreakerAmps
        ? 'Within 120% busbar allowance'
        : `Exceeds limit by ${roundPrecision(input.proposedSolarBreakerAmps - maxSolarBreakerAmps, 0)} A`,
  };
}

// 47. Simplified Arc-Flash Incident Energy & PPE Category Estimator (Preliminary Screening)
export function calcArcFlashScreening(input: {
  systemVoltageKv: number;
  boltedFaultCurrentKa: number;
  clearingTimeSec: number;
  workingDistanceIn: number;
  enclosureType: 'open-air' | 'enclosed-box';
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.systemVoltageKv <= 0 ||
    input.boltedFaultCurrentKa <= 0 ||
    input.clearingTimeSec <= 0 ||
    input.workingDistanceIn <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Enter positive kV, fault current (kA), clearing time, and distance.' };
  }
  // Simplified educational Lee/screening energy approximation — NOT certified IEEE 1584-2018 output
  const cf = input.enclosureType === 'enclosed-box' ? 1.5 : 1.0;
  const distFactor = Math.pow(18 / input.workingDistanceIn, 1.5);
  const rawEnergyCalCm2 = 0.01 * cf * input.systemVoltageKv * input.boltedFaultCurrentKa * input.clearingTimeSec * 22 * distFactor;
  const boundaryIn = input.workingDistanceIn * Math.sqrt(Math.max(1, rawEnergyCalCm2 / 1.2));
  const ppeCategory =
    rawEnergyCalCm2 <= 1.2 ? 'Minimal (< 1.2 cal/cm²)'
      : rawEnergyCalCm2 <= 4 ? 'PPE Category 1 (min 4 cal/cm²)'
        : rawEnergyCalCm2 <= 8 ? 'PPE Category 2 (min 8 cal/cm²)'
          : rawEnergyCalCm2 <= 25 ? 'PPE Category 3 (min 25 cal/cm²)'
            : rawEnergyCalCm2 <= 40 ? 'PPE Category 4 (min 40 cal/cm²)'
              : 'DANGER > 40 cal/cm² (De-energize / Engineering study)';
  return {
    isValid: true as const,
    estimatedEnergyCalCm2: roundPrecision(rawEnergyCalCm2, 2),
    estimatedBoundaryFt: roundPrecision(boundaryIn / 12, 1),
    ppeCategory,
  };
}

// 48. Low-Voltage LED Strip & Landscape Lighting Class-2 Driver Splitter
export function calcLedClass2Driver(input: {
  voltageV: 12 | 24;
  wattsPerFoot: number;
  totalRunLengthFt: number;
  driverHeadroomPct: number;
}) {
  if (!allFinite([input.wattsPerFoot, input.totalRunLengthFt, input.driverHeadroomPct]) || input.wattsPerFoot <= 0 || input.totalRunLengthFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive watts/ft and run length.' };
  }
  const totalWatts = input.wattsPerFoot * input.totalRunLengthFt;
  const totalAmps = totalWatts / input.voltageV;
  // NEC Class 2 limits: 12V = 60W max (5A); 24V = 96W/100VA max (~4A)
  const class2LimitW = input.voltageV === 12 ? 60 : 96;
  const usableWattsPerDriver = class2LimitW * (1 - input.driverHeadroomPct / 100);
  const driversRequired = Math.ceil(totalWatts / Math.max(10, usableWattsPerDriver));
  return {
    isValid: true as const,
    totalWatts: roundPrecision(totalWatts, 1),
    totalAmps: roundPrecision(totalAmps, 2),
    class2LimitW,
    usableWattsPerDriver: roundPrecision(usableWattsPerDriver, 1),
    driversRequired,
    wattsPerDriverZone: roundPrecision(totalWatts / driversRequired, 1),
  };
}

// 49. NEMA Plug, Receptacle & Twist-Lock Configuration Matcher
const NEMA_MAP: Record<string, { code: string; desc: string; minWire: string; typicalUse: string }> = {
  '120-15-straight': { code: 'NEMA 5-15', desc: '125V, 15A, 2-pole 3-wire grounding', minWire: '14 AWG Cu', typicalUse: 'Standard household outlets, Level 1 EV (~1.4 kW)' },
  '120-20-straight': { code: 'NEMA 5-20', desc: '125V, 20A, 2-pole 3-wire grounding (T-slot)', minWire: '12 AWG Cu', typicalUse: 'Dedicated garage/kitchen circuits, Level 1 EV (~1.9 kW)' },
  '240-30-straight': { code: 'NEMA 14-30', desc: '125/250V, 30A, 3-pole 4-wire grounding', minWire: '10 AWG Cu', typicalUse: 'Electric dryers, 24A EV charging (5.76 kW)' },
  '240-50-straight': { code: 'NEMA 14-50', desc: '125/250V, 50A, 3-pole 4-wire grounding', minWire: '6 AWG Cu (THHN) / 6 NM', typicalUse: 'Ranges, RVs, 40A EVSE (9.6 kW)' },
  '240-50-240only': { code: 'NEMA 6-50', desc: '250V, 50A, 2-pole 3-wire (no neutral)', minWire: '6 AWG Cu', typicalUse: 'Welders, shop heaters, 240V EVSE without neutral' },
  '120-30-rv': { code: 'NEMA TT-30', desc: '125V, 30A, 2-pole 3-wire (RV Travel Trailer)', minWire: '10 AWG Cu', typicalUse: '30A RV shore power pedestals (3.6 kW max)' },
  '120-30-lock': { code: 'NEMA L5-30', desc: '125V, 30A, Twist-Lock 2-pole 3-wire', minWire: '10 AWG Cu', typicalUse: '120V portable generators, marine shore power' },
  '240-30-lock': { code: 'NEMA L14-30', desc: '125/250V, 30A, Twist-Lock 3-pole 4-wire', minWire: '10 AWG Cu', typicalUse: 'Portable generator inlet boxes (7.2 kW max)' },
  '240-50-lock': { code: 'CS6369 / SS2-50', desc: '125/250V, 50A, Twist-Lock California Standard', minWire: '6 AWG Cu', typicalUse: '50A generator transfer inlets (12 kW max)' },
};

export function calcNemaMatcher(input: { configKey: string }) {
  const entry = NEMA_MAP[input.configKey] ?? NEMA_MAP['240-50-straight'];
  return { isValid: true as const, ...entry };
}
