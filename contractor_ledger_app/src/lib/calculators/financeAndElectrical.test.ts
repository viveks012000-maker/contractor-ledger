import { describe, expect, it } from 'vitest';
import { calculateChangeOrder } from './constructionChangeOrder';
import { calculateRetainage } from './constructionRetainage';
import { calculateEstimatedVsActualJobCost } from './estimatedVsActualJobCost';
import { calculateEquipmentRentalVsPurchase } from './equipmentRentalVsPurchase';
import { calculateConstructionCashFlow } from './constructionCashFlow';
import { calculatePaymentSchedule } from './contractorPaymentSchedule';
import { calculateElectricalPanelLoad } from './electricalPanelLoad';
import { calculateBackupBatteryRuntime } from './backupBatteryRuntime';
import { BTU_PER_KWH, BTU_PER_THERM, calculateHeatPumpInductionPayback } from './heatPumpInductionPayback';
import { calculateGeneratorSurgeSizing } from './generatorSurgeSizing';
import { calculateOffGridWireBattery, NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT } from './offGridWireBattery';

describe('Project Financial Management Engines (Calcs 19–23, 26)', () => {
  it('Calc 19: Change Order supports positive additions and deductive negative credits accurately', () => {
    // Additions: $1,200 + $800 = $2,000; Credit: $400 -> net direct = $1,600
    // Additive OH 10% ($160) + Markup 10% ($160) -> subtotal $1,920; Tax 5% ($96) -> CO $2,016
    // Original $50,000 + Prev CO -$1,000 + $2,016 = $51,016
    const pos = calculateChangeOrder({
      originalContractValue: 50000, previousChangeOrders: -1000,
      additionalLabor: 1200, additionalMaterials: 800, equipmentCost: 0, subcontractorCost: 0,
      creditsForRemovedWork: 400, contractOverheadPct: 10, contractMarkupPct: 10,
      markupMode: 'additive', applyMarkupToDeductiveCredit: false, applicableTaxPct: 5,
    });
    expect(pos.isValid).toBe(true);
    expect(pos.netDirectChange).toBe(1600);
    expect(pos.netChangeOrderAmount).toBe(2016);
    expect(pos.revisedContractValue).toBe(51016);
    expect(pos.isDeductiveCredit).toBe(false);

    // Legitimate deductive change order without refunding markup
    const neg = calculateChangeOrder({
      originalContractValue: 50000, previousChangeOrders: 0,
      additionalLabor: 0, additionalMaterials: 0, equipmentCost: 0, subcontractorCost: 0,
      creditsForRemovedWork: 2500, contractOverheadPct: 10, contractMarkupPct: 10,
      markupMode: 'additive', applyMarkupToDeductiveCredit: false, applicableTaxPct: 0,
    });
    expect(neg.isValid).toBe(true);
    expect(neg.isDeductiveCredit).toBe(true);
    expect(neg.netChangeOrderAmount).toBe(-2500);
    expect(neg.revisedContractValue).toBe(47500);
  });

  it('Calc 20: Retainage reconciles gross earned, holdbacks, releases, and avoids double-counting prior payments', () => {
    // Contract $100,000 + $10,000 CO = $110,000
    // Completed $60,000 @ 10% ($6,000) + Stored $10,000 @ 10% ($1,000) = $70,000 gross, $7,000 retainage
    // Released $2,000 -> Remaining Retainage Held = $5,000 -> Net Earned Less Retainage = $65,000
    // Prior payments received = $45,000 (which already had $5,000 previously withheld) -> Current Payment Due = $20,000!
    const res = calculateRetainage({
      originalContractValue: 100000, approvedChangeOrders: 10000,
      workCompletedToDate: 60000, storedMaterialsToDate: 10000,
      workRetainagePct: 10, storedMaterialsRetainagePct: 10,
      priorPaymentsReceived: 45000, previouslyWithheldRetainage: 5000, retainageReleasedToDate: 2000,
    });
    expect(res.isValid).toBe(true);
    expect(res.revisedContractValue).toBe(110000);
    expect(res.grossEarnedAmount).toBe(70000);
    expect(res.remainingRetainageHeld).toBe(5000);
    expect(res.netEarnedLessRetainage).toBe(65000);
    expect(res.currentPaymentDue).toBe(20000);
    expect(res.remainingBalanceToFinish).toBe(45000);
  });

  it('Calc 21: Estimated vs Actual Job Cost handles overruns, losses, and zero-denominator categories safely', () => {
    const res = calculateEstimatedVsActualJobCost({
      categories: [
        { id: 'labor', label: 'Labor', estimated: 5000, actual: 6500 }, // +1500 (+30%)
        { id: 'materials', label: 'Materials', estimated: 0, actual: 500 }, // zero estimated -> variancePct null!
      ],
      estimatedRevenue: 10000,
      actualRevenue: 6000, // Actual cost 7000 -> loss of -$1,000 (-16.67% margin)
    });
    expect(res.isValid).toBe(true);
    expect(res.categories[0].variancePct).toBe(30);
    expect(res.categories[1].variancePct).toBeNull();
    expect(res.actualProfit).toBe(-1000);
    expect(res.isActualLoss).toBe(true);
    expect(res.actualMarginPct).toBeCloseTo(-16.67, 2);
    expect(res.overrunCategoriesCount).toBe(2);
  });

  it('Calc 22: Equipment Rental vs Purchase prevents double-counting depreciation & price and finds break-even days', () => {
    // Cash purchase: $30,000 price - $12,000 resale = $18,000 net depreciation + 24 mo * ($150 maint + $100 ins) = $6,000
    // Total ownership cost (0% opportunity cost) = $24,000
    // Rental: 24 mo * 8 days/mo * $200/day = $38,400 -> Buying saves $14,400!
    // Break-even total days = $24,000 / $200 = 120 days -> 5.0 days/month
    const cash = calculateEquipmentRentalVsPurchase({
      purchasePrice: 30000, isFinanced: false, downPaymentAmount: 30000, loanAprPct: 0, loanTermMonths: 36,
      ownershipMonths: 24, expectedUtilizationDaysPerMonth: 8, rentalRatePerDay: 200, rentalEventsPerMonth: 0, rentalDeliveryFeePerEvent: 0,
      estimatedResaleValue: 12000, monthlyMaintenanceCost: 150, monthlyInsuranceAndStorageCost: 100, monthlyTransportCost: 0,
      opportunityCostAprPct: 0,
    });
    expect(cash.isValid).toBe(true);
    expect(cash.netDepreciationCost).toBe(18000);
    expect(cash.totalNetOwnershipCost).toBe(24000);
    expect(cash.totalRentalCost).toBe(38400);
    expect(cash.netAdvantageBuying).toBe(14400);
    expect(cash.recommendedOption).toBe('purchase');
    expect(cash.breakEvenDaysPerMonth).toBe(5);
  });

  it('Calc 23: Construction Cash Flow captures payment-delay funding shortage cleanly', () => {
    // Starting $5,000. Month 1: $0 deposit, $20,000 progress billed (10% retainage = $18,000 net, delayed 1 period), $15,000 payroll/mat outflow
    // Month 1 closing = $5,000 - $15,000 = -$10,000 -> Funding shortage = $10,000!
    // Month 2: receives $18,000 from Month 1 + $2,000 retainage release, $5,000 outflow -> closing = -$10,000 + $20,000 - $5,000 = $5,000
    const res = calculateConstructionCashFlow({
      startingCashBalance: 5000,
      retainagePct: 10,
      paymentDelayPeriods: 1,
      periods: [
        { id: 'm1', label: 'Month 1', customerDeposits: 0, progressBillings: 20000, retainageReleased: 0, payroll: 10000, materials: 5000, subcontractors: 0, overhead: 0, otherExpenses: 0 },
        { id: 'm2', label: 'Month 2', customerDeposits: 0, progressBillings: 0, retainageReleased: 2000, payroll: 5000, materials: 0, subcontractors: 0, overhead: 0, otherExpenses: 0 },
      ],
    });
    expect(res.isValid).toBe(true);
    expect(res.periods[0].closingBalance).toBe(-10000);
    expect(res.maxProjectedFundingShortage).toBe(10000);
    expect(res.periods[1].progressCollectionsReceived).toBe(18000);
    expect(res.endingCashBalance).toBe(5000);
  });

  it('Calc 26: Payment Schedule reconciles contract sum and warns when over-allocated', () => {
    // $40,000 contract, $0 prior, 25% deposit ($10,000), 1 milestone 40% ($16,000) -> final = $14,000
    const balanced = calculatePaymentSchedule({
      totalContractValue: 40000, priorPaymentsReceived: 0,
      depositMode: 'percentage', depositValue: 25, retainagePct: 10,
      milestones: [{ id: 'm1', label: 'Rough-in', mode: 'percentage', value: 40 }],
    });
    expect(balanced.isValid).toBe(true);
    expect(balanced.exceedsAvailableBalance).toBe(false);
    expect(balanced.depositAmount).toBe(10000);
    expect(balanced.finalCompletionGrossAmount).toBe(14000);
    expect(balanced.totalScheduledGross).toBe(40000);
    expect(balanced.totalScheduledNetPlusRelease).toBe(40000);

    const over = calculatePaymentSchedule({
      totalContractValue: 40000, priorPaymentsReceived: 10000,
      depositMode: 'percentage', depositValue: 50, retainagePct: 0,
      milestones: [{ id: 'm1', label: 'Milestone', mode: 'percentage', value: 40 }],
    });
    expect(over.exceedsAvailableBalance).toBe(true);
    expect(over.overAllocatedAmount).toBe(6000); // 20k + 16k = 36k > 30k available
  });
});

describe('Authoritative Electrical, Energy & Backup Power Engines (Calcs 27–31)', () => {
  it('Calc 27: NEC 220.83(B) Existing Dwelling Optional Load Check verifies exact 8kVA/40% and 100% HVAC math', () => {
    // Independent NEC 220.83(B) hand calculation:
    // Service: 200A @ 240V (48,000 VA capacity)
    // Area: 2,000 sq ft * 3 VA = 6,000 VA
    // 2 small appliance (3,000) + 1 laundry (1,500) + Range (12,000) + Dryer (5,000) + Water Heater (4,500) + Other (1,500)
    // Existing General Loads = 6000 + 3000 + 1500 + 12000 + 5000 + 4500 + 1500 = 33,500 VA
    // Adding EVSE 48A @ 240V = 11,520 VA (in 40% optional pool) + New Heat Pump 4,800 VA compressor + 10,000 VA aux strip (replaces existing HVAC)
    // General pool = 33,500 + 11,520 = 45,020 VA -> 8,000 + 0.4 * (45,020 - 8,000) = 8,000 + 14,808 = 22,808 VA
    // Heating = 4,800 + 0.65 * 10,000 = 11,300 VA (vs Cooling 4,800 VA) -> HVAC 100% = 11,300 VA
    // Combined Demand = 22,808 + 11,300 = 34,108 VA -> 34,108 / 240 = 142.1 A
    const res = calculateElectricalPanelLoad({
      method: 'nec-220-83-existing',
      serviceRatingAmps: 200,
      serviceVoltage: 240,
      dwellingAreaSqFt: 2000,
      smallApplianceCircuits: 2,
      laundryCircuits: 1,
      electricRangeVA: 12000,
      electricDryerVA: 5000,
      existingWaterHeaterVA: 4500,
      otherFixedAppliancesVA: 1500,
      existingCoolingVA: 3600,
      existingHeatingVA: 0,
      proposedEvseAmpsAtServiceVolts: 48,
      evseHasEmsLoadLimit: false,
      evseEmsLimitVA: 0,
      evseOptionalTreatment: 'optional-pool-40pct',
      isAddingNewHeatPumpOrHvac: true,
      replacesExistingHvac: true,
      proposedHeatPumpCompressorVA: 4800,
      proposedAuxHeatStripVA: 10000,
      hvacAuxMode: 'heat-pump-plus-aux-non-interlocked',
      proposedWaterHeaterOrOtherVA: 0,
    });
    expect(res.isValid).toBe(true);
    expect(res.existingGeneralLoadsVA).toBe(33500);
    expect(res.proposedEvseEvaluatedVA).toBe(11520);
    expect(res.proposedHvacEvaluatedVA).toBe(11300);
    expect(res.combinedDemandVA).toBe(34108);
    expect(res.combinedDemandAmps).toBe(142.1);
    expect(res.estimatedHeadroomAmps).toBe(57.9);
    expect(res.preliminaryStatus).toBe('within-preliminary-rating');
  });

  it('Calc 28: Backup Battery Runtime tracks Wh/Ah, usable capacity, inverter losses, surge, and medical warnings', () => {
    // 100Ah * 12.8V = 1,280 Wh gross; 80% usable = 1,024 Wh; 10% reserve = 921.6 Wh net available
    // Device 1: Router 15W AC (100% duty, eff 80%) -> 15 / 0.8 = 18.75W battery draw
    // Device 2: Fridge 120W running / 700W surge (50% duty, eff 80%) -> avg 60W / 0.8 = 75W battery draw
    // Total battery draw = 93.75 W -> Runtime = 921.6 / 93.75 = 9.8304 -> 9.83 hrs
    // Peak simultaneous running = 15 + 120 = 135W; worst-case startup = 135 + (700 - 120) = 715W
    const res = calculateBackupBatteryRuntime({
      capacityMode: 'ah-volts',
      batteryCapacityWh: 0,
      batteryCapacityAh: 100,
      batteryVoltageV: 12.8,
      usableCapacityPct: 80,
      reserveBufferPct: 10,
      inverterContinuousWatts: 600,
      inverterSurgeWatts: 700,
      acInverterEfficiencyPct: 80,
      dcConverterEfficiencyPct: 95,
      devices: [
        { id: '1', name: 'Router', category: 'communications', runningWatts: 15, startingWatts: 15, dutyCyclePct: 100, quantity: 1, isDcDirect: false, measurementBasis: 'measured' },
        { id: '2', name: 'Fridge', category: 'refrigeration', runningWatts: 120, startingWatts: 700, dutyCyclePct: 50, quantity: 1, isDcDirect: false, measurementBasis: 'nameplate-max' },
      ],
    });
    expect(res.isValid).toBe(true);
    expect(res.grossBatteryWh).toBe(1280);
    expect(res.netAvailableWh).toBe(921.6);
    expect(res.totalBatteryDrawWatts).toBe(93.8);
    expect(res.estimatedRuntimeHours).toBe(9.83);
    expect(res.continuousCapacityExceeded).toBe(false);
    expect(res.surgeCapacityExceeded).toBe(true); // 715W > 700W
    expect(res.hasMedicalDevices).toBe(false);
    expect(res.hasUnmeasuredNameplateEstimate).toBe(true);
  });

  it('Calc 29: Gas-to-Heat-Pump & Induction Payback uses exact BTU/therm/kWh physics and reports negative savings accurately', () => {
    // Space heating: 600 therms @ 80% AFUE -> 600 * 100,000 * 0.8 = 48,000,000 delivered BTU
    // Heat pump COP 3.0 -> 48,000,000 / (3,412.14 * 3.0) = 4,689.14 kWh
    // Gas @ $1.50/therm = $900/yr; Elec @ $0.14/kWh = $656.48/yr -> savings = $243.52/yr
    // Incremental cost = $14,000 - $6,000 - $0 = $8,000 -> Simple payback = 8,000 / 243.52 = 32.9 yrs
    const res = calculateHeatPumpInductionPayback({
      electricityRatePerKwh: 0.14, gasRatePerTherm: 1.50, annualElectricityEscalationPct: 0, annualGasEscalationPct: 0, analysisHorizonYears: 15,
      includeSpaceHeating: true, spaceHeatingGasThermsPerYear: 600, gasFurnaceAfuePct: 80, heatPumpSeasonalCop: 3.0, spaceHeatingInstallCost: 14000, spaceHeatingBaselineGasReplaceCost: 6000,
      includeWaterHeating: false, waterHeatingGasThermsPerYear: 0, gasWaterHeaterUef: 0.62, heatPumpWaterHeaterUef: 3.3, waterHeaterInstallCost: 0, waterHeaterBaselineGasReplaceCost: 0,
      includeCooking: false, cookingGasThermsPerYear: 0, gasCooktopEfficiencyPct: 38, inductionCooktopEfficiencyPct: 85, cookingInstallCost: 0, cookingBaselineGasReplaceCost: 0,
      annualMaintenanceDifference: 0, userConfirmedRebates: 0,
    });
    expect(res.isValid).toBe(true);
    const expectedKwh = (600 * BTU_PER_THERM * 0.8) / (BTU_PER_KWH * 3.0);
    expect(res.totalNewAnnualElectricKwh).toBeCloseTo(expectedKwh, 0);
    expect(res.year1AnnualOperatingSavings).toBeCloseTo(900 - expectedKwh * 0.14, 1);
    expect(res.hasPositivePayback).toBe(true);
    expect(res.simplePaybackYears).toBeCloseTo(8000 / res.year1AnnualOperatingSavings, 1);

    // Expensive electricity ($0.35/kWh) vs cheap gas ($1.00/therm) -> NO positive payback!
    const negativePayback = calculateHeatPumpInductionPayback({
      electricityRatePerKwh: 0.35, gasRatePerTherm: 1.00, annualElectricityEscalationPct: 0, annualGasEscalationPct: 0, analysisHorizonYears: 10,
      includeSpaceHeating: false, spaceHeatingGasThermsPerYear: 0, gasFurnaceAfuePct: 80, heatPumpSeasonalCop: 3, spaceHeatingInstallCost: 0, spaceHeatingBaselineGasReplaceCost: 0,
      includeWaterHeating: false, waterHeatingGasThermsPerYear: 0, gasWaterHeaterUef: 0.62, heatPumpWaterHeaterUef: 3.3, waterHeaterInstallCost: 0, waterHeaterBaselineGasReplaceCost: 0,
      includeCooking: true, cookingGasThermsPerYear: 40, gasCooktopEfficiencyPct: 38, inductionCooktopEfficiencyPct: 85, cookingInstallCost: 2200, cookingBaselineGasReplaceCost: 1000,
      annualMaintenanceDifference: 0, userConfirmedRebates: 0,
    });
    expect(negativePayback.isValid).toBe(true);
    expect(negativePayback.year1AnnualOperatingSavings).toBeLessThan(0);
    expect(negativePayback.hasPositivePayback).toBe(false);
    expect(negativePayback.simplePaybackYears).toBeNull();
  });

  it('Calc 30: Generator Surge Sizing cleanly distinguishes Watts, VA, and LRA Amperes', () => {
    // 240V generator: 7,500W continuous / 9,500W surge
    // Load 1: Resistive heater 1,500W (PF 1.0) -> 1,500 VA
    // Load 2: Well pump 10A @ 240V, PF 0.85 -> 2,400 VA, 2,040 W; LRA = 35A @ 240V = 8,400 VA, starting PF 0.5 -> 4,200 W startup
    // Total running = 3,540 W, 3,900 VA (16.3 A); Peak staged startup = 3,540 + (4,200 - 2,040) = 5,700 W; 3,900 + (8,400 - 2,400) = 9,900 VA!
    const res = calculateGeneratorSurgeSizing({
      generatorContinuousWatts: 7500, generatorSurgeWatts: 9500, generatorVoltage: 240, surgeDurationSeconds: 0,
      loads: [
        { id: '1', name: 'Heater', quantity: 1, runningMode: 'watts', runningWatts: 1500, runningAmps: 0, runningPowerFactor: 1, powerFactorConfirmed: true, startupMode: 'none', startupWatts: 0, lockedRotorAmps: 0, startingPowerFactor: 1, startingPowerFactorConfirmed: true },
        { id: '2', name: 'Well Pump', quantity: 1, runningMode: 'amps', runningWatts: 0, runningAmps: 10, runningPowerFactor: 0.85, powerFactorConfirmed: false, startupMode: 'lra-amps', startupWatts: 0, lockedRotorAmps: 35, startingPowerFactor: 0.5, startingPowerFactorConfirmed: false },
      ],
    });
    expect(res.isValid).toBe(true);
    expect(res.totalRunningWatts).toBe(3540);
    expect(res.totalRunningVa).toBe(3900);
    expect(res.totalRunningAmps).toBe(16.3);
    expect(res.peakStagedStartupWatts).toBe(5700);
    expect(res.peakStagedStartupVa).toBe(9900);
    expect(res.exceedsContinuousRating).toBe(false);
    expect(res.exceedsSurgeRating).toBe(true); // 9,900 VA > 9,500W surge envelope!
    expect(res.missingInfoFlags.length).toBeGreaterThanOrEqual(3);
  });

  it('Calc 31: Off-Grid Wire/Battery uses NEC Chapter 9 Table 8 and doubles one-way cable length', () => {
    // 24V system, 100A circuit, 15 ft ONE-WAY (30 ft total round-trip), 2 AWG uncoated copper (0.194 ohms / 1,000 ft at 75C)
    // Circuit resistance = (30 / 1000) * 0.194 = 0.00582 ohms
    // Vdrop = 100 * 0.00582 = 0.582 V -> 0.582 / 24 = 2.425% -> 2.43%
    // Power loss = 100^2 * 0.00582 = 58.2 W
    // Battery: 2,400 Wh/day / 0.90 eff = 2,666.67 Wh/day * 2 days * 1.0 reserve / 0.80 DoD = 6,666.67 Wh -> 277.8 Ah @ 24V
    expect(NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT['copper-uncoated']['2']).toBe(0.194);
    const res = calculateOffGridWireBattery({
      systemVoltage: 24, dailyLoadMode: 'direct-wh', averageLoadWatts: 0, dailyHoursOfUse: 24, directDailyLoadWh: 2400,
      inverterEfficiencyPct: 90, backupDays: 2, usableBatteryCapacityPct: 80, reserveMarginPct: 0,
      circuitCurrentMode: 'direct-amps', circuitLoadWatts: 0, circuitDirectAmps: 100, oneWayCableLengthFt: 15,
      conductorMaterial: 'copper-uncoated', wireGaugeAwg: '2', targetMaxVoltageDropPct: 3,
    });
    expect(res.isValid).toBe(true);
    expect(res.totalCircuitLengthFt).toBe(30);
    expect(res.totalCircuitResistanceOhms).toBe(0.00582);
    expect(res.voltageDropVolts).toBe(0.582);
    expect(res.voltageDropPct).toBe(2.43);
    expect(res.conductorPowerLossWatts).toBe(58.2);
    expect(res.meetsTargetVoltageDrop).toBe(true);
    expect(res.requiredGrossBankWh).toBeCloseTo(6666.7, 1);
    expect(res.requiredGrossBankAh).toBeCloseTo(277.8, 1);
  });
});
