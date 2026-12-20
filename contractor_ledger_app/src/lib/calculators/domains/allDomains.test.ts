import { describe, expect, it } from 'vitest';
import {
  calcColdWeatherEvLoss,
  calcDcfcTimePenalty,
  calcDualEvSplitter,
  calcEvContinuousLoadBreaker,
  calcEvLoadShedVsPanelUpgrade,
  calcExcessSolarEvThreshold,
  calcLevel1CommuteRecovery,
  calcPhevGasVsPublicL2,
  calcTouEvWindow,
  calcV2hOutageRuntime,
} from './evCharging';
import {
  calcAcVoltageDrop,
  calcBatteryCycleCostPerKwh,
  calcDemandChargePeakShaving,
  calcNem3SolarBatteryPayback,
  calcOffGridWinterOversizing,
  calcPartialShadingLoss,
  calcPowerStationSolarMax,
  calcSolarInverterClipping,
  calcSolarNetCostIncentives,
  calcSolarStringVoc,
} from './solarBattery';
import {
  calcConduitFill,
  calcGasPipeSizing,
  calcGeneratorFuelPropane,
  calcNeutralBondMatcher,
  calcPhaseConverterSizing,
  calcRvAcSizing,
  calcServerUpsRuntime,
  calcSpdSizer,
  calcSumpPumpRuntime,
} from './generatorsBackup';
import {
  calcAtticInsulationBags,
  calcDuctworkFrictionRate,
  calcEconomicBalancePoint,
  calcElectricTankless,
  calcEnvelopeHeatLoss,
  calcErvHrvVentilation,
  calcManualJBlockLoad,
  calcMiniSplitRefrigerant,
  calcRadiantFloorHeating,
  calcSeer2Hspf2Savings,
} from './hvacEnvelope';
import {
  calcAmpacityDerating,
  calcArcFlashScreening,
  calcGarageSubpanelFeeder,
  calcGecAndEgc,
  calcLedClass2Driver,
  calcMotorNec430,
  calcNec705Busbar120,
  calcNecBoxFill,
  calcNemaMatcher,
  calcTransformerFla,
} from './necEngineering';
import {
  calcAtticVentilationNfa,
  calcBoardFeetLumber,
  calcDeckJoistIrc,
  calcDrivewayTonnage,
  calcFrenchDrain,
  calcRafterGeometry,
  calcRebarMaterial,
  calcRetainingWall,
  calcStairStringerIrc,
  calcVinylSiding,
} from './framingSitework';
import {
  calcAduVsGaragePayback,
  calcBrrrrDeal,
  calcCostSegregation,
  calcCreDscrDebtYield,
  calcHomesHearStacker,
  calcPropertyTaxAppeal,
  calcRoofLeaseCapRate,
  calcRubsSplit,
  calcStrNetYield,
  calcSubBidLeveling,
} from './realEstateIncentives';

describe('Expanded 69 Calculators — Independent Mathematical Verification', () => {
  it('EV Charging domain (10 tools)', () => {
    const roi = calcEvLoadShedVsPanelUpgrade({ loadShedDeviceCost: 950, loadShedInstallCost: 750, panelUpgradeCost: 3800, utilityServiceUpgradeCost: 1200, annualMaintenanceDiff: 0, discountRatePct: 5, horizonYears: 10, evFutureAddOnsAvoidedValue: 0 });
    expect(roi.isValid && roi.grossCapexSavings).toBe(3300);

    const cold = calcColdWeatherEvLoss({ batteryCapacityKwh: 75, startSocPct: 20, targetSocPct: 80, chargerPowerKw: 9.6, baseEfficiencyPct: 90, ambientTempF: 20, preconditionMinutes: 20, preconditionPowerKw: 3.5, rangeLossPct: 25, baseMilesPerKwh: 3.5, electricityRatePerKwh: 0.16 });
    expect(cold.isValid && cold.energyToPackKwh).toBe(45);
    expect(cold.isValid && cold.coldPenaltyPct).toBe(7.5);

    const l1 = calcLevel1CommuteRecovery({ dailyCommuteMiles: 40, milesPerKwh: 3.4, circuitAmps: 12, voltageV: 120, chargingEfficiencyPct: 82, overnightPlugHours: 12, electricityRatePerKwh: 0.16 });
    expect(l1.isValid && l1.coversDailyCommute).toBe(true);

    const tou = calcTouEvWindow({ dailyEnergyNeededKwh: 18, chargerPowerKw: 7.7, chargingEfficiencyPct: 90, windowHours: 6, superOffPeakRate: 0.08, peakRate: 0.34, drivingDaysPerYear: 260 });
    expect(tou.isValid && tou.annualSavings).toBe(1352);

    const dual = calcDualEvSplitter({ ev1KwhNeeded: 20, ev2KwhNeeded: 25, circuitAmps: 50, voltageV: 240, efficiencyPct: 90, mode: 'dynamic-split', availableWindowHours: 10 });
    expect(dual.isValid && dual.continuousAmps).toBe(40);
    expect(dual.isValid && dual.bothCompleteInWindow).toBe(true);

    const brk = calcEvContinuousLoadBreaker({ chargerContinuousAmps: 48, voltageV: 240, wiringType: 'thhn-75', ambientDerateFactor: 1, bundleDerateFactor: 1 });
    expect(brk.isValid && brk.breakerAmps).toBe(60);

    const phev = calcPhevGasVsPublicL2({ gasPricePerGal: 3.6, phevGasMpg: 42, evMilesPerKwh: 3.3, publicL2Mode: 'per-kwh', publicRate: 0.35, sessionIdleFee: 0, sessionKwh: 14, chargerPowerKw: 3.7, chargingEfficiencyPct: 88 });
    expect(phev.isValid && phev.cheaperOption).toBe('Gasoline');

    const dcfc = calcDcfcTimePenalty({ batteryCapacityKwh: 80, avgKw10to80: 130, avgKw80to100: 32, epaRangeMiles: 300, dcfcRatePerKwh: 0.48, highwayEfficiencyFactorPct: 85 });
    expect(dcfc.isValid && dcfc.min80to100).toBe(30);

    const v2h = calcV2hOutageRuntime({ evBatteryKwh: 98, currentSocPct: 85, reserveSocPct: 20, inverterEfficiencyPct: 90, averageHomeLoadKw: 1.2, dailySolarRechargeKwh: 8 });
    expect(v2h.isValid && v2h.acDeliverableKwh).toBe(57.3);

    const ex = calcExcessSolarEvThreshold({ solarArrayKwDc: 8, dcToAcRatioPct: 80, homeBaseLoadKw: 1.5, evVoltageV: 240, evMinStartAmps: 6, evMaxAmps: 40, sunHoursAboveThreshold: 4, evMilesPerKwh: 3.5, chargingEfficiencyPct: 90 });
    expect(ex.isValid && ex.meetsThreshold).toBe(true);
    expect(ex.isValid && ex.minEvStartKw).toBe(1.44);
  });

  it('Solar & Battery domain (10 tools)', () => {
    const nem = calcNem3SolarBatteryPayback({ solarCostNet: 22000, batteryCostNet: 11000, annualSolarKwh: 11000, annualHomeKwh: 10500, retailImportRate: 0.36, exportCreditRate: 0.06, selfConsumeSolarOnlyPct: 35, selfConsumeWithBatteryPct: 78, batteryRoundTripEffPct: 90, annualRateEscalationPct: 4 });
    expect(nem.isValid && nem.savingsWithBattYr1).toBeGreaterThan(nem.isValid ? nem.savingsSolarOnlyYr1 : 0);

    const clip = calcSolarInverterClipping({ arrayDcKw: 10, inverterAcKw: 7.6, annualYieldKwhPerKwDc: 1450, electricityValuePerKwh: 0.16, siteClimateProfile: 'moderate' });
    expect(clip.isValid && clip.dcToAcRatio).toBe(1.32);

    const voc = calcSolarStringVoc({ panelVocAtStc: 37.2, panelVmpAtStc: 31.4, vocTempCoeffPctPerC: -0.28, recordLowTempC: -10, inverterMaxDcV: 600, mpptMinV: 120, mpptMaxV: 500, hotCellTempC: 65 });
    expect(voc.isValid && voc.maxPanelsInSeries).toBe(14);

    const sh = calcPartialShadingLoss({ systemKwDc: 8, annualYieldKwhPerKw: 1400, totalPanels: 20, shadedPanels: 4, diodesPerPanel: 3, shadedSubstringsPerPanel: 1, shadedHoursSharePct: 25, inverterTopology: 'string', electricityRate: 0.18 });
    expect(sh.isValid && sh.estimatedLossPct).toBeGreaterThan(0);

    const cyc = calcBatteryCycleCostPerKwh({ installedBatteryCost: 11000, nameplateKwh: 13.5, usableDodPct: 90, ratedCyclesAtDod: 4000, roundTripEfficiencyPct: 90, avgChargingRatePerKwh: 0.08 });
    expect(cyc.isValid && cyc.lifetimeDeliveredKwh).toBe(43740);

    const win = calcOffGridWinterOversizing({ dailyLoadWh: 4000, winterPeakSunHours: 2.2, autonomyDays: 3, systemDerateFactorPct: 78, batteryDodPct: 80, systemVoltageV: 48, daysToRechargeAfterOutage: 2 });
    expect(win.isValid && win.batteryBankGrossWh).toBe(15000);

    const ps = calcPowerStationSolarMax({ stationMaxVoltsV: 60, stationMaxAmpsA: 15, stationMaxWattsW: 500, panelVocV: 22.4, panelVmpV: 18.6, panelImpA: 10.7, panelsInSeries: 2, parallelStrings: 2, coldTempDerateMarginPct: 15 });
    expect(ps.isValid && ps.vocExceeded).toBe(false);
    expect(ps.isValid && ps.acceptedWatts).toBe(500);

    const vd = calcAcVoltageDrop({ phase: '1-phase', material: 'copper', voltageV: 240, currentAmps: 40, oneWayLengthFt: 120, wireSize: '6 AWG', targetMaxDropPct: 3 });
    expect(vd.isValid && vd.voltageDropV).toBe(4.71);
    expect(vd.isValid && vd.meetsTarget).toBe(true);

    const srec = calcSolarNetCostIncentives({ grossSystemCost: 34000, stateRebateDollars: 2000, utilityBatteryRebate: 3000, userConfirmedFederalCreditPct: 0, annualGenerationMwh: 10.5, srecPricePerMwh: 40, srecYears: 10 });
    expect(srec.isValid && srec.effectiveNetAfterSrecs).toBe(24800);

    const pk = calcDemandChargePeakShaving({ baselinePeakKw: 65, batteryMaxPowerKw: 25, batteryUsableKwh: 60, spikeDurationHours: 2, monthlyDemandRatePerKw: 22, batterySystemCost: 48000, roundTripEffPct: 90 });
    expect(pk.isValid && pk.annualSavings).toBe(6600);
  });

  it('Generators & Backup Power domain (9 tools)', () => {
    const cf = calcConduitFill({ racewayType: 'emt', wire1Size: '6 AWG', wire1Count: 3, wire2Size: '10 AWG', wire2Count: 1, isNipple24InOrLess: false });
    expect(cf.isValid && cf.recommendedTradeSize).toBe('3/4" EMT');

    const lp = calcGeneratorFuelPropane({ fuelType: 'propane', tankGallonsUsable: 100, fuelBurnGalPerHourAtLoad: 1.6, ambientTempF: 25, tankWaterCapGal: 250, fuelPricePerGal: 3.1 });
    expect(lp.isValid && lp.runtimeHours).toBe(62.5);

    const gas = calcGasPipeSizing({ generatorBtuPerHr: 250000, otherConnectedBtuPerHr: 100000, equivalentRunLengthFt: 60, pipeSizeIn: '1.25', specificGravity: 0.6 });
    expect(gas.isValid && gas.totalCfh).toBe(350);

    const nb1 = calcNeutralBondMatcher({ generatorNeutral: 'floating', transferSwitchType: 'interlock-kit' });
    const nb2 = calcNeutralBondMatcher({ generatorNeutral: 'bonded', transferSwitchType: 'interlock-kit' });
    expect(nb1.status).toBe('compatible');
    expect(nb2.status).toBe('conflict');

    const sump = calcSumpPumpRuntime({ batteryAh: 100, batteryVoltageV: 12, usableDodPct: 50, inverterEffPct: 85, pumpWatts: 400, secondsPerCycle: 20, cyclesPerHour: 12 });
    expect(sump.isValid && sump.totalCycles).toBe(229);

    const rv = calcRvAcSizing({ acRunningWatts: 1500, acSurgeWatts: 3400, hasSoftStart: true, softStartReductionPct: 60, otherConcurrentWatts: 350, inverterEfficiencyPct: 88, batteryVoltageV: 12 });
    expect(rv.isValid && rv.totalPeakW).toBe(2610);

    const spd = calcSpdSizer({ installLocation: 'main-panel-load', exposureRisk: 'moderate', systemVoltage: '120-240-1p', hasSensitiveElectronics: true });
    expect(spd.recommendedKaPerPhase).toBe('80 kA/phase min');

    const pc = calcPhaseConverterSizing({ largestMotorHp: 5, otherConcurrentHp: 2, motorStartType: 'standard', converterType: 'rotary', voltageV: 240 });
    expect(pc.isValid && pc.recommendedRatingHp).toBe(10);

    const ups = calcServerUpsRuntime({ upsRatedVa: 1500, upsPowerFactor: 0.67, upsBatteryWh: 216, usableEfficiencyPct: 75, rackLoadWatts: 320, loadPowerFactor: 0.92 });
    expect(ups.isValid && ups.runtimeMinutes).toBe(30.4);
  });

  it('HVAC & Envelope domain (10 tools)', () => {
    const bp = calcEconomicBalancePoint({ gasRatePerTherm: 1.5, furnaceAfuePct: 80, electricityRatePerKwh: 0.16, hpCopAt47F: 3.8, hpCopAt17F: 2.5, hpCopAt5F: 1.85 });
    expect(bp.isValid && bp.breakevenCop).toBe(2.5);

    const md = calcDuctworkFrictionRate({ blowerExternalStaticInWc: 0.5, coilLossInWc: 0.18, filterLossInWc: 0.1, supplyDiffuserLossInWc: 0.03, returnGrilleLossInWc: 0.03, otherDeviceLossInWc: 0, totalEffectiveLengthFt: 220, airflowCfm: 1200 });
    expect(md.isValid && md.frictionRatePer100Ft).toBe(0.073);

    const ms = calcMiniSplitRefrigerant({ factoryPrechargeTotalFt: 98, zone1Ft: 35, zone2Ft: 40, zone3Ft: 45, zone4Ft: 0, ozPerExtraFt: 0.22, refrigerantCostPerLb: 32 });
    expect(ms.isValid && ms.additionalOz).toBe(4.8);

    const s2 = calcSeer2Hspf2Savings({ coolingTons: 3, annualCoolingHours: 1100, oldSeer2: 13.4, newSeer2: 18, heatingKbtuPerYear: 35000, oldHspf2: 7.5, newHspf2: 9.5, electricityRate: 0.16, upgradePriceDiff: 3200 });
    expect(s2.isValid && s2.totalSavedKwh).toBeGreaterThan(1500);

    const env = calcEnvelopeHeatLoss({ areaSqFt: 300, oldRorU: 0.48, newRorU: 0.25, metricMode: 'u-factor', deltaTDesignF: 55, heatingDegreeDays: 4800, costPerMmbtuHeat: 22 });
    expect(env.isValid && env.designBtuHrSaved).toBe(3795);

    const erv = calcErvHrvVentilation({ conditionedAreaSqFt: 2200, bedrooms: 3, sensibleRecoveryEffPct: 78, latentRecoveryEffPct: 55, deltaTempF: 25, deltaHumidityRatioGrainsPerLb: 35 });
    expect(erv.isValid && erv.requiredAshraeCfm).toBe(96);

    const mj = calcManualJBlockLoad({ conditionedSqFt: 2200, climateZoneFactor: 'average-20', envelopeTightness: 'average', windowAreaPctOfWall: 18, occupantsCount: 4 });
    expect(mj.isValid && mj.preliminaryNominalTons).toBe(4);

    const tw = calcElectricTankless({ flowRateGpm: 3.5, inletWaterTempF: 50, targetOutletTempF: 115, voltageV: 240, efficiencyPct: 99 });
    expect(tw.isValid && tw.suggested40ABreakers).toBe(4);

    const ins = calcAtticInsulationBags({ atticAreaSqFt: 1600, existingRValue: 11, targetRValue: 49, sqFtPerBagAtTargetDeltaR: 22, pricePerBag: 18.5, heatingDegreeDays: 4800, costPerMmbtuHeat: 22 });
    expect(ins.isValid && ins.bagsToBuy).toBe(73);

    const rad = calcRadiantFloorHeating({ floorAreaSqFt: 600, tubeSpacingIn: 9, wattsPerSqFtElectric: 12, heatOutputBtuPerHrSqFt: 25, heatingHoursPerDay: 6, heatingDaysPerYear: 150, electricityRatePerKwh: 0.16, gasRatePerTherm: 1.5, boilerEffPct: 92 });
    expect(rad.isValid && rad.suggestedLoops).toBe(3);
  });

  it('NEC Code & Power Engineering domain (10 tools)', () => {
    const bf = calcNecBoxFill({ wireGauge: '12 AWG', currentCarryingConductors: 4, deviceYokes: 1, hasInternalClamps: true, hasEquipmentGrounds: true, hasFixtureStudOrHickey: false, boxListedCubicIn: 21 });
    expect(bf.isValid && bf.requiredCuIn).toBe(18);
    expect(bf.isValid && bf.passes).toBe(true);

    const ge = calcGecAndEgc({ ocpdAmps: 100, serviceIndex: 2, electrodeType: 'structural-or-water', minUngroundedCm: 0, actualUngroundedCm: 0 });
    expect(ge.isValid && ge.finalCopperEgc).toBe('8 AWG');
    expect(ge.isValid && ge.gecCopperSize).toBe('4 AWG Cu');

    const amp = calcAmpacityDerating({ wireSize: '8 AWG', insulationRating: '90', terminalRating: '75', ambientTempC: 45, currentCarryingCount: 6 });
    expect(amp.finalAllowableAmpacity).toBe(38.28);

    const gar = calcGarageSubpanelFeeder({ feederAmps: 60, oneWayDistanceFt: 85, conductorMaterial: 'aluminum', systemVoltageV: 240, maxVoltageDropPct: 3 });
    expect(gar.isValid && gar.minCopperEgc).toBe('10 AWG');

    const xf = calcTransformerFla({ kvaRating: 45, phase: '3-phase', primaryVoltageV: 480, secondaryVoltageV: 208, protectionScheme: 'primary-only' });
    expect(xf.isValid && xf.primaryFla).toBe(54.1);

    const mtr = calcMotorNec430({ phaseVolt: '3p-460', hp: '10', nameplateFla: 13.5, serviceFactor115OrTemp40C: true, ocpdType: 'inverse-time-breaker' });
    expect(mtr.isValid && mtr.tableFlc).toBe(14);
    expect(mtr.isValid && mtr.maxOcpdAmps).toBe(35);

    const bus = calcNec705Busbar120({ busbarRatingAmps: 200, mainBreakerAmps: 200, proposedSolarBreakerAmps: 40, isOppositeEndFed: true });
    expect(bus.isValid && bus.compliant).toBe(true);

    const af = calcArcFlashScreening({ systemVoltageKv: 0.48, boltedFaultCurrentKa: 18, clearingTimeSec: 0.05, workingDistanceIn: 18, enclosureType: 'enclosed-box' });
    expect(af.isValid && af.estimatedEnergyCalCm2).toBeGreaterThan(0);

    const led = calcLedClass2Driver({ voltageV: 24, wattsPerFoot: 4.4, totalRunLengthFt: 45, driverHeadroomPct: 20 });
    expect(led.isValid && led.driversRequired).toBe(3);

    expect(calcNemaMatcher({ configKey: '240-50-straight' }).code).toBe('NEMA 14-50');
  });

  it('Framing & Sitework domain (10 tools)', () => {
    const raf = calcRafterGeometry({ buildingSpanFt: 24, ridgeThicknessIn: 1.5, overhangHorizontalIn: 18, pitchRisePer12: 6 });
    expect(raf.isValid && raf.pitchAngleDeg).toBe(26.6);

    const st = calcStairStringerIrc({ totalRiseIn: 108, treadDepthIn: 10.5, headroomClearanceIn: 82 });
    expect(st.isValid && st.risers).toBe(14);
    expect(st.isValid && st.compliant).toBe(true);

    const dj = calcDeckJoistIrc({ species: 'southern-pine', joistSize: '2x8', spacingOcIn: '16', actualSpanFt: 11, tributaryPostAreaSqFt: 48, totalLoadPsf: 50, soilBearingPsf: 1500 });
    expect(dj.isValid && dj.spanOk).toBe(true);

    const reb = calcRebarMaterial({ barSize: '#4', totalRunFeet: 240, barStockLengthFt: 20, lapMultiplierDiameters: 40, pricePerStockBar: 13.5, beamLengthForStirrupsFt: 20, stirrupSpacingIn: 12 });
    expect(reb.isValid && reb.barsNeeded).toBe(14);

    const bf = calcBoardFeetLumber({ nominalSize: '2x6', lengthFt: 12, pieces: 20, cutsPerPiece: 3, kerfIn: 0.125, pricePerBoardFoot: 1.85 });
    expect(bf.isValid && bf.totalBoardFeet).toBe(240);

    const av = calcAtticVentilationNfa({ atticFloorSqFt: 1800, ventRatio: '300', ridgeVentNfaSqInPerLf: 18, soffitVentNfaSqInPerLf: 10 });
    expect(av.isValid && av.totalNfaSqIn).toBe(864);

    const rw = calcRetainingWall({ wallLengthFt: 40, exposedWallHeightFt: 3.5, blockLengthIn: 16, blockHeightIn: 6, drainageGravelWidthFt: 1, costPerBlock: 5.5, geogridLayers: 2, geogridEmbedmentDepthFt: 4 });
    expect(rw.isValid && rw.courses).toBe(8);

    const dw = calcDrivewayTonnage({ lengthFt: 60, widthFt: 16, surfaceThicknessIn: 3, baseDepthIn: 6, surfaceMaterial: 'asphalt', surfaceCostPerTon: 115, baseCostPerTon: 32 });
    expect(dw.isValid && dw.surfaceTons).toBe(18);

    const fd = calcFrenchDrain({ trenchLengthFt: 50, trenchWidthIn: 12, trenchDepthIn: 18, slopePct: 1.5, pipeDiameterIn: 4, gravelPricePerTon: 42 });
    expect(fd.isValid && fd.totalDropIn).toBe(9);

    const vs = calcVinylSiding({ grossWallSqFt: 2200, openingsSqFt: 280, wastePct: 10, costPerSquare: 165, perimeterOpeningsLf: 220, fasciaAndSoffitLf: 160, jChannelLengthFt: 12.5 });
    expect(vs.isValid && vs.squaresToOrder).toBe(22);
  });

  it('Real Estate Investing, Bidding & Rebates domain (10 tools)', () => {
    const br = calcBrrrrDeal({ purchasePrice: 185000, rehabBudget: 55000, closingCostsBuy: 6500, hardMoneyRatePct: 11.5, rehabMonths: 6, monthlyTaxesInsUtil: 650, afterRepairValue: 335000, refiLtvPct: 75, refiClosingCosts: 4500, monthlyRent: 2650, monthlyOpexPct: 35, refiRatePct: 6.75 });
    expect(br.isValid && br.refiLoanAmount).toBe(251250);

    const cs = calcCostSegregation({ depreciableBuildingBasis: 1000000, propertyClassYears: 27.5, reclassifiedShortLifePct: 22, bonusDepreciationPct: 100, marginalTaxRatePct: 35, studyFee: 6500 });
    expect(cs.isValid && cs.firstYearTaxShield).toBeGreaterThan(70000);

    const str = calcStrNetYield({ totalInvestmentBasis: 450000, peakNights: 130, peakAdr: 310, offPeakNights: 90, offPeakAdr: 185, avgStayNights: 3, cleaningCostPerTurn: 160, guestCleaningFeeCollected: 150, platformFeePct: 15, annualFixedOpex: 18500 });
    expect(str.isValid && str.occupancyPct).toBe(60.3);

    const bl = calcSubBidLeveling({ bidABase: 42000, bidAExclusions: 5500, bidBBase: 45500, bidBExclusions: 800, bidCBase: 48200, bidCExclusions: 0, contingencyPct: 5 });
    expect(bl.isValid && bl.lowestBidName).toBe('Bid B');

    const cre = calcCreDscrDebtYield({ annualGrossIncome: 260000, vacancyPct: 7, annualOpex: 82000, loanAmount: 1400000, interestRatePct: 6.85, amortYears: 25 });
    expect(cre.isValid && cre.meetsTypical125).toBe(true);

    const ru = calcRubsSplit({ totalMonthlyBill: 1850, commonAreaDeductionPct: 10, totalBuildingSqFt: 8400, totalBuildingOccupants: 18, sqFtWeightPct: 50, unitSqFt: 1050, unitOccupants: 2 });
    expect(ru.isValid && ru.billablePool).toBe(1665);

    const adu = calcAduVsGaragePayback({ garageConvCost: 95000, garageConvSqFt: 450, garageConvMonthlyRent: 1850, detachedAduCost: 245000, detachedAduSqFt: 750, detachedAduMonthlyRent: 2800, opexAndTaxPct: 25 });
    expect(adu.isValid && adu.fasterPaybackOption).toBe('Garage Conversion');

    const pt = calcPropertyTaxAppeal({ currentAssessedValue: 520000, supportedMarketValue: 445000, assessmentRatioPct: 100, taxRateMillOrPct: 1.4, appealContingencyFeePct: 25, filingFeeDollars: 250 });
    expect(pt.isValid && pt.fiveYearNetSavings).toBe(4737.5);

    const rl = calcRoofLeaseCapRate({ roofAreaSqFt: 40000, annualLeasePerSqFt: 0.65, annualOwnerInsuranceMaintCost: 2500, propertyCapRatePct: 6.5, leaseTermYears: 20, annualEscalatorPct: 2 });
    expect(rl.isValid && rl.valuationBoost).toBe(361538.46);

    const hh = calcHomesHearStacker({ grossProjectCost: 26000, incomeTier: '80-to-150-ami', heatPumpCost: 14000, hpWaterHeaterCost: 3800, panelUpgradeCost: 4000, wiringUpgradeCost: 1500, inductionRangeCost: 2200, insulationAirSealCost: 0, homesPerformanceTierRebate: 0, utilityRebate: 1500 });
    expect(hh.isValid && hh.estimatedHearRebate).toBe(12340);
  });
});
