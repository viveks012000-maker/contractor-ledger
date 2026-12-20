import { roundCurrency, roundPrecision } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 30. Gas Furnace vs. Cold-Climate Heat Pump Economic Balance-Point
export function calcEconomicBalancePoint(input: {
  gasRatePerTherm: number;
  furnaceAfuePct: number;
  electricityRatePerKwh: number;
  hpCopAt47F: number;
  hpCopAt17F: number;
  hpCopAt5F: number;
}) {
  if (!allFinite(Object.values(input)) || input.furnaceAfuePct <= 0 || input.electricityRatePerKwh <= 0 || input.gasRatePerTherm <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive energy rates and furnace AFUE %.' };
  }
  // Cost per 1,000,000 BTU (1 MMBtu) delivered
  const gasCostPerMmbtu = (input.gasRatePerTherm / (0.1 * (input.furnaceAfuePct / 100)));
  // Required COP to tie gas delivered heating cost:
  // (elecRate / (3412.14 * COP)) * 1e6 = gasCostPerMmbtu
  const breakevenCop = (input.electricityRatePerKwh * 1000000) / (3412.14 * gasCostPerMmbtu);
  const costAt = (cop: number) => (input.electricityRatePerKwh * 1000000) / (3412.14 * Math.max(0.5, cop));
  // Linear interpolation across 47F -> 17F -> 5F
  let balanceTempF = -10;
  if (breakevenCop <= input.hpCopAt5F) balanceTempF = 5;
  else if (breakevenCop <= input.hpCopAt17F) {
    balanceTempF = 5 + ((breakevenCop - input.hpCopAt5F) / Math.max(0.01, input.hpCopAt17F - input.hpCopAt5F)) * 12;
  } else if (breakevenCop <= input.hpCopAt47F) {
    balanceTempF = 17 + ((breakevenCop - input.hpCopAt17F) / Math.max(0.01, input.hpCopAt47F - input.hpCopAt17F)) * 30;
  } else {
    balanceTempF = 60;
  }
  return {
    isValid: true as const,
    gasCostPerMmbtu: roundCurrency(gasCostPerMmbtu),
    hpCostPerMmbtu17F: roundCurrency(costAt(input.hpCopAt17F)),
    hpCostPerMmbtu47F: roundCurrency(costAt(input.hpCopAt47F)),
    breakevenCop: roundPrecision(breakevenCop, 2),
    economicBalanceTempF: balanceTempF >= 60 ? '> 47°F (Gas cheaper all winter)' : balanceTempF <= 5 ? '≤ 5°F (Heat pump cheaper)' : `${roundPrecision(balanceTempF, 0)}°F`,
  };
}

// 31. Ductwork Friction Rate & Static Pressure (Manual D)
export function calcDuctworkFrictionRate(input: {
  blowerExternalStaticInWc: number;
  coilLossInWc: number;
  filterLossInWc: number;
  supplyDiffuserLossInWc: number;
  returnGrilleLossInWc: number;
  otherDeviceLossInWc: number;
  totalEffectiveLengthFt: number;
  airflowCfm: number;
}) {
  if (!allFinite(Object.values(input)) || input.totalEffectiveLengthFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive Total Effective Length (ft).' };
  }
  const componentLosses = input.coilLossInWc + input.filterLossInWc + input.supplyDiffuserLossInWc + input.returnGrilleLossInWc + input.otherDeviceLossInWc;
  const availableStaticPressure = input.blowerExternalStaticInWc - componentLosses;
  const frictionRate = (availableStaticPressure * 100) / input.totalEffectiveLengthFt;
  // Rough round sheet-metal duct velocity/diameter preview from friction rate
  const roughDiaIn = frictionRate > 0 && input.airflowCfm > 0
    ? Math.pow((0.109136 * Math.pow(input.airflowCfm, 1.9)) / frictionRate, 1 / 5.02)
    : 0;
  return {
    isValid: true as const,
    componentLossesInWc: roundPrecision(componentLosses, 3),
    availableStaticPressureInWc: roundPrecision(availableStaticPressure, 3),
    frictionRatePer100Ft: roundPrecision(frictionRate, 3),
    roughRoundTrunkIn: roughDiaIn > 0 ? roundPrecision(roughDiaIn, 1) : 0,
    withinManualDGuideline: frictionRate >= 0.06 && frictionRate <= 0.18,
  };
}

// 32. Mini-Split Multi-Zone Line-Set Length & Refrigerant Trim Charge
export function calcMiniSplitRefrigerant(input: {
  factoryPrechargeTotalFt: number;
  zone1Ft: number;
  zone2Ft: number;
  zone3Ft: number;
  zone4Ft: number;
  ozPerExtraFt: number;
  refrigerantCostPerLb: number;
}) {
  if (!allFinite(Object.values(input)) || input.factoryPrechargeTotalFt < 0 || input.ozPerExtraFt < 0) {
    return { isValid: false as const, errorMessage: 'Enter non-negative line-set lengths and charge rate.' };
  }
  const totalFt = input.zone1Ft + input.zone2Ft + input.zone3Ft + input.zone4Ft;
  const excessFt = Math.max(0, totalFt - input.factoryPrechargeTotalFt);
  const additionalOz = excessFt * input.ozPerExtraFt;
  const additionalLbs = additionalOz / 16;
  return {
    isValid: true as const,
    totalLineSetFt: roundPrecision(totalFt, 1),
    excessFt: roundPrecision(excessFt, 1),
    additionalOz: roundPrecision(additionalOz, 1),
    additionalLbs: roundPrecision(additionalLbs, 2),
    trimChargeMaterialCost: roundCurrency(additionalLbs * input.refrigerantCostPerLb),
  };
}

// 33. SEER2 / HSPF2 Upgrade Savings
export function calcSeer2Hspf2Savings(input: {
  coolingTons: number;
  annualCoolingHours: number;
  oldSeer2: number;
  newSeer2: number;
  heatingKbtuPerYear: number;
  oldHspf2: number;
  newHspf2: number;
  electricityRate: number;
  upgradePriceDiff: number;
}) {
  if (!allFinite(Object.values(input)) || input.oldSeer2 <= 0 || input.newSeer2 <= 0 || input.oldHspf2 <= 0 || input.newHspf2 <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive SEER2 and HSPF2 ratings.' };
  }
  const coolingBtuYr = input.coolingTons * 12000 * input.annualCoolingHours;
  const oldCoolKwh = coolingBtuYr / (input.oldSeer2 * 1000);
  const newCoolKwh = coolingBtuYr / (input.newSeer2 * 1000);
  const oldHeatKwh = (input.heatingKbtuPerYear * 1000) / (input.oldHspf2 * 1000);
  const newHeatKwh = (input.heatingKbtuPerYear * 1000) / (input.newHspf2 * 1000);
  const coolSavedKwh = oldCoolKwh - newCoolKwh;
  const heatSavedKwh = oldHeatKwh - newHeatKwh;
  const totalSavedKwh = coolSavedKwh + heatSavedKwh;
  const annualSavings = roundCurrency(totalSavedKwh * input.electricityRate);
  const simplePaybackYrs = annualSavings > 0 ? roundPrecision(input.upgradePriceDiff / annualSavings, 1) : -1;
  return {
    isValid: true as const,
    coolSavedKwh: Math.round(coolSavedKwh),
    heatSavedKwh: Math.round(heatSavedKwh),
    totalSavedKwh: Math.round(totalSavedKwh),
    annualSavings,
    simplePaybackYrs,
  };
}

// 34. Envelope Insulation & Window U-Factor Heat-Loss Impact
export function calcEnvelopeHeatLoss(input: {
  areaSqFt: number;
  oldRorU: number;
  newRorU: number;
  metricMode: 'r-value' | 'u-factor';
  deltaTDesignF: number;
  heatingDegreeDays: number;
  costPerMmbtuHeat: number;
}) {
  if (!allFinite([input.areaSqFt, input.oldRorU, input.newRorU, input.deltaTDesignF, input.heatingDegreeDays, input.costPerMmbtuHeat]) || input.areaSqFt <= 0 || input.oldRorU <= 0 || input.newRorU <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive surface area and R-value / U-factor.' };
  }
  const uOld = input.metricMode === 'r-value' ? 1 / input.oldRorU : input.oldRorU;
  const uNew = input.metricMode === 'r-value' ? 1 / input.newRorU : input.newRorU;
  const designBtuHrOld = uOld * input.areaSqFt * input.deltaTDesignF;
  const designBtuHrNew = uNew * input.areaSqFt * input.deltaTDesignF;
  const designBtuHrSaved = designBtuHrOld - designBtuHrNew;
  const annualMmbtuSaved = ((uOld - uNew) * input.areaSqFt * input.heatingDegreeDays * 24) / 1000000;
  return {
    isValid: true as const,
    designBtuHrOld: Math.round(designBtuHrOld),
    designBtuHrNew: Math.round(designBtuHrNew),
    designBtuHrSaved: Math.round(designBtuHrSaved),
    pctReduction: designBtuHrOld > 0 ? roundPrecision((designBtuHrSaved / designBtuHrOld) * 100, 1) : 0,
    annualMmbtuSaved: roundPrecision(annualMmbtuSaved, 2),
    annualHeatingSavings: roundCurrency(annualMmbtuSaved * input.costPerMmbtuHeat),
  };
}

// 35. ERV / HRV Whole-Home Fresh Air CFM & Latent Moisture Load (ASHRAE 62.2)
export function calcErvHrvVentilation(input: {
  conditionedAreaSqFt: number;
  bedrooms: number;
  sensibleRecoveryEffPct: number;
  latentRecoveryEffPct: number;
  deltaTempF: number;
  deltaHumidityRatioGrainsPerLb: number;
}) {
  if (!allFinite(Object.values(input)) || input.conditionedAreaSqFt <= 0 || input.bedrooms < 0) {
    return { isValid: false as const, errorMessage: 'Enter positive home area and non-negative bedrooms.' };
  }
  // ASHRAE 62.2-2016/2022 baseline total ventilation Q = 0.03*A + 7.5*(Nbr + 1)
  const ashraeCfm = 0.03 * input.conditionedAreaSqFt + 7.5 * (input.bedrooms + 1);
  const rawSensibleBtuHr = 1.08 * ashraeCfm * input.deltaTempF;
  const rawLatentBtuHr = 0.68 * ashraeCfm * input.deltaHumidityRatioGrainsPerLb;
  const netSensibleLoad = rawSensibleBtuHr * (1 - input.sensibleRecoveryEffPct / 100);
  const netLatentLoad = rawLatentBtuHr * (1 - input.latentRecoveryEffPct / 100);
  return {
    isValid: true as const,
    requiredAshraeCfm: Math.round(ashraeCfm),
    rawSensibleBtuHr: Math.round(rawSensibleBtuHr),
    rawLatentBtuHr: Math.round(rawLatentBtuHr),
    netSensibleBtuHr: Math.round(netSensibleLoad),
    netLatentBtuHr: Math.round(netLatentLoad),
    totalBtuHrSaved: Math.round((rawSensibleBtuHr - netSensibleLoad) + (rawLatentBtuHr - netLatentLoad)),
  };
}

// 36. HVAC Manual J Block Load & Tonnage Estimator (Preliminary)
export function calcManualJBlockLoad(input: {
  conditionedSqFt: number;
  climateZoneFactor: 'mild-15' | 'average-20' | 'warm-25' | 'hot-humid-30';
  envelopeTightness: 'tight' | 'average' | 'leaky';
  windowAreaPctOfWall: number;
  occupantsCount: number;
}) {
  if (!allFinite([input.conditionedSqFt, input.windowAreaPctOfWall, input.occupantsCount]) || input.conditionedSqFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive conditioned square footage.' };
  }
  const baseMap = { 'mild-15': 15, 'average-20': 20, 'warm-25': 25, 'hot-humid-30': 30 };
  const tightMult = input.envelopeTightness === 'tight' ? 0.85 : input.envelopeTightness === 'leaky' ? 1.2 : 1.0;
  const winFactor = 1 + Math.max(0, input.windowAreaPctOfWall - 15) * 0.015;
  const sensibleBtu = input.conditionedSqFt * baseMap[input.climateZoneFactor] * tightMult * winFactor;
  const peopleBtu = input.occupantsCount * 400; // ~230 sensible + ~170 latent
  const totalCoolingBtu = sensibleBtu + peopleBtu;
  const tonsExact = totalCoolingBtu / 12000;
  const nominalTons = Math.ceil(tonsExact * 2) / 2;
  return {
    isValid: true as const,
    estimatedCoolingBtuHr: Math.round(totalCoolingBtu),
    tonsExact: roundPrecision(tonsExact, 2),
    preliminaryNominalTons: nominalTons,
    estimatedHeatingBtuHr: Math.round(input.conditionedSqFt * (baseMap[input.climateZoneFactor] * 1.45) * tightMult),
  };
}

// 37. Electric Tankless Water Heater GPM, Temperature Rise & Breaker Load
export function calcElectricTankless(input: {
  flowRateGpm: number;
  inletWaterTempF: number;
  targetOutletTempF: number;
  voltageV: number;
  efficiencyPct: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.flowRateGpm <= 0 ||
    input.voltageV <= 0 ||
    input.efficiencyPct <= 0 ||
    input.targetOutletTempF <= input.inletWaterTempF
  ) {
    return { isValid: false as const, errorMessage: 'Target temperature must exceed inlet temperature with positive GPM & volts.' };
  }
  const tempRiseF = input.targetOutletTempF - input.inletWaterTempF;
  // BTU/hr = 500 * GPM * deltaT; kW = BTU/hr / (3412.14 * eff)
  const btuPerHr = 500 * input.flowRateGpm * tempRiseF;
  const requiredKw = btuPerHr / (3412.14 * (input.efficiencyPct / 100));
  const runningAmps = (requiredKw * 1000) / input.voltageV;
  const breakerBankCount = Math.ceil(runningAmps / 40);
  return {
    isValid: true as const,
    tempRiseF: roundPrecision(tempRiseF, 1),
    requiredKw: roundPrecision(requiredKw, 1),
    runningAmps: roundPrecision(runningAmps, 1),
    suggested40ABreakers: breakerBankCount,
    btuPerHr: Math.round(btuPerHr),
  };
}

// 38. Attic Insulation Upgrade Bags, R-Value & Energy Savings
export function calcAtticInsulationBags(input: {
  atticAreaSqFt: number;
  existingRValue: number;
  targetRValue: number;
  sqFtPerBagAtTargetDeltaR: number;
  pricePerBag: number;
  heatingDegreeDays: number;
  costPerMmbtuHeat: number;
}) {
  if (
    !allFinite(Object.values(input)) ||
    input.atticAreaSqFt <= 0 ||
    input.existingRValue <= 0 ||
    input.targetRValue <= input.existingRValue ||
    input.sqFtPerBagAtTargetDeltaR <= 0
  ) {
    return { isValid: false as const, errorMessage: 'Target R-value must exceed existing R-value with positive bag coverage.' };
  }
  const addedR = input.targetRValue - input.existingRValue;
  const bagsExact = input.atticAreaSqFt / input.sqFtPerBagAtTargetDeltaR;
  const bagsToBuy = Math.ceil(bagsExact);
  const materialCost = roundCurrency(bagsToBuy * input.pricePerBag);
  const deltaU = 1 / input.existingRValue - 1 / input.targetRValue;
  const annualMmbtuSaved = (deltaU * input.atticAreaSqFt * input.heatingDegreeDays * 24) / 1000000;
  const annualSavings = roundCurrency(annualMmbtuSaved * input.costPerMmbtuHeat);
  return {
    isValid: true as const,
    addedRValue: roundPrecision(addedR, 0),
    bagsToBuy,
    materialCost,
    annualMmbtuSaved: roundPrecision(annualMmbtuSaved, 2),
    annualSavings,
    simplePaybackYrs: annualSavings > 0 ? roundPrecision(materialCost / annualSavings, 1) : -1,
  };
}

// 39. Radiant Floor Heating (Hydronic PEX vs. Electric Mat)
export function calcRadiantFloorHeating(input: {
  floorAreaSqFt: number;
  tubeSpacingIn: 6 | 9 | 12;
  wattsPerSqFtElectric: number;
  heatOutputBtuPerHrSqFt: number;
  heatingHoursPerDay: number;
  heatingDaysPerYear: number;
  electricityRatePerKwh: number;
  gasRatePerTherm: number;
  boilerEffPct: number;
}) {
  if (!allFinite([input.floorAreaSqFt, input.wattsPerSqFtElectric, input.heatOutputBtuPerHrSqFt, input.heatingHoursPerDay, input.heatingDaysPerYear, input.electricityRatePerKwh, input.gasRatePerTherm, input.boilerEffPct]) || input.floorAreaSqFt <= 0 || input.boilerEffPct <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive floor area and boiler efficiency.' };
  }
  const pexLfPerSqFt = input.tubeSpacingIn === 6 ? 2.0 : input.tubeSpacingIn === 9 ? 1.33 : 1.0;
  const totalPexFt = Math.ceil(input.floorAreaSqFt * pexLfPerSqFt * 1.1);
  const maxLoopFt = 300;
  const loopCount = Math.ceil(totalPexFt / maxLoopFt);
  const annualHours = input.heatingHoursPerDay * input.heatingDaysPerYear;
  const electricAnnualKwh = (input.floorAreaSqFt * input.wattsPerSqFtElectric * annualHours) / 1000;
  const electricAnnualCost = roundCurrency(electricAnnualKwh * input.electricityRatePerKwh);
  const hydronicTherms = (input.floorAreaSqFt * input.heatOutputBtuPerHrSqFt * annualHours) / (100000 * (input.boilerEffPct / 100));
  const hydronicAnnualCost = roundCurrency(hydronicTherms * input.gasRatePerTherm);
  return {
    isValid: true as const,
    totalPexFt,
    suggestedLoops: loopCount,
    electricAnnualCost,
    hydronicAnnualCost,
    annualSavingsWithHydronic: roundCurrency(electricAnnualCost - hydronicAnnualCost),
    electricTotalKw: roundPrecision((input.floorAreaSqFt * input.wattsPerSqFtElectric) / 1000, 2),
  };
}
