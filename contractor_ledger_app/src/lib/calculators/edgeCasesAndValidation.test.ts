import { describe, expect, it, beforeEach, vi } from 'vitest';
import { CALCULATORS, CALCULATOR_CATEGORIES, TOTAL_CALCULATORS } from '../calculators';
import { INDEXABLE_ROUTES } from '../site';
import { calculateDeckMaterialCost } from './deckMaterialCost';
import { calculatePressureWashingPricing } from './pressureWashingPricing';
import { calculatePaintingEstimate } from './paintingEstimate';
import { calculateHandymanHourlyRate } from './handymanHourlyRate';
import { calculateRoofingEstimate } from './roofingEstimate';
import { calculateConcreteQuantityCost } from './concreteQuantityCost';
import { calculateFenceMaterialCost } from './fenceMaterialCost';
import { calculateLawnMowingPricing } from './lawnMowingPricing';
import { calculateContractorOverhead } from './contractorOverhead';
import { calculateDrywallMaterialCost } from './drywallMaterialCost';
import { calculateFlooringInstallationCost } from './flooringInstallationCost';
import { calculateHouseCleaningPricing } from './houseCleaningPricing';
import { calculateChangeOrder } from './constructionChangeOrder';
import { calculateRetainage } from './constructionRetainage';
import { calculateEstimatedVsActualJobCost } from './estimatedVsActualJobCost';
import { calculateEquipmentRentalVsPurchase } from './equipmentRentalVsPurchase';
import { calculateConstructionCashFlow } from './constructionCashFlow';
import { calculateServiceCallTripCharge } from './serviceCallTripCharge';
import { calculateHvacFlatRatePricing } from './hvacFlatRatePricing';
import { calculatePaymentSchedule } from './contractorPaymentSchedule';
import { calculateElectricalPanelLoad } from './electricalPanelLoad';
import { calculateBackupBatteryRuntime } from './backupBatteryRuntime';
import { calculateHeatPumpInductionPayback } from './heatPumpInductionPayback';
import { calculateGeneratorSurgeSizing } from './generatorSurgeSizing';
import { calculateOffGridWireBattery, NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT } from './offGridWireBattery';
import { saveEstimateTransfer, loadEstimateTransfer, clearEstimateTransfer } from '../financial/transfer';

describe('Registry & Route Integrity (Exact 100 Calculators)', () => {
  it('contains exactly 100 unique calculators distributed across 12 categories without duplicates', () => {
    expect(TOTAL_CALCULATORS).toBe(100);
    expect(CALCULATORS).toHaveLength(100);
    expect(CALCULATOR_CATEGORIES).toHaveLength(12);

    const ids = new Set(CALCULATORS.map(c => c.id));
    const hrefs = new Set(CALCULATORS.map(c => c.href));
    expect(ids.size).toBe(100);
    expect(hrefs.size).toBe(100);

    for (const calc of CALCULATORS) {
      expect(calc.href.startsWith('/calculators/')).toBe(true);
      expect(calc.href.endsWith('/')).toBe(true);
      expect(INDEXABLE_ROUTES).toContain(calc.href);
    }

    const totalCategorized = CALCULATOR_CATEGORIES.reduce(
      (sum, cat) => sum + CALCULATORS.filter(c => c.categoryId === cat.id).length,
      0
    );
    expect(totalCategorized).toBe(100);
  });
});

describe('Boundary, Invalid, Extreme & Zero-Denominator Guards Across All 25 New Engines', () => {
  it('rejects NaN, Infinity, negative, and extreme values safely across construction and trade calculators', () => {
    expect(calculateDeckMaterialCost({
      deckLengthFt: Number.NaN, deckWidthFt: 10, boardWidthIn: 5.5, boardLengthFt: 12, boardSpacingIn: 0.125,
      boardOrientation: 'diagonal', wasteAllowancePct: 10, joistSpacingIn: 16, fastenersPerCrossing: 2, fastenersPerBox: 350,
      costPerBoard: 30, costPerFastenerBox: 40, substructureAndHardwareCost: 0, laborCost: 0, additionalExpenses: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    }).isValid).toBe(false);

    // Diagonal deck boards work cleanly
    const diagDeck = calculateDeckMaterialCost({
      deckLengthFt: 10, deckWidthFt: 10, boardWidthIn: 5.5, boardLengthFt: 12, boardSpacingIn: 0.5,
      boardOrientation: 'diagonal', wasteAllowancePct: 15, joistSpacingIn: 16, fastenersPerCrossing: 2, fastenersPerBox: 350,
      costPerBoard: 30, costPerFastenerBox: 40, substructureAndHardwareCost: 0, laborCost: 500, additionalExpenses: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(diagDeck.isValid).toBe(true);
    expect(diagDeck.boardsToPurchase).toBeGreaterThan(0);

    expect(calculatePressureWashingPricing({
      cleaningAreaSqFt: 1000, surfaceCategory: 'custom', productionRateSqFtPerHr: 0, crewCount: 1,
      hourlyLaborRatePerWorker: 40, chemicalGallons: 1, chemicalPricePerGallon: 10, equipmentHourlyCost: 5,
      setupAndCleanupMinutes: 15, roundTripMiles: 10, vehicleCostPerMile: 0.7, minimumServiceCharge: 100,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    }).isValid).toBe(false);

    // Painting caps openings at gross wall area without negative paint area
    const cappedOpenings = calculatePaintingEstimate({
      areaMode: 'direct-area', roomLengthFt: 0, roomWidthFt: 0, wallHeightFt: 0, includeCeiling: true,
      directWallAreaSqFt: 50, directCeilingAreaSqFt: 100, doorsCount: 5, areaPerDoorSqFt: 21, windowsCount: 0, areaPerWindowSqFt: 15,
      wallCoats: 2, ceilingCoats: 1, paintCoverageSqFtPerGallon: 350, paintCostPerGallon: 50,
      primerScope: 'walls-and-ceiling', customPrimerSqFt: 0, primerCoats: 1, primerCoverageSqFtPerGallon: 300, primerCostPerGallon: 35,
      wasteAllowancePct: 10, surfacePrepHours: 1, paintingHoursTotal: 2, hourlyLaborRate: 50, additionalMaterialsCost: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 100,
    });
    expect(cappedOpenings.isValid).toBe(false); // margin 100% rejected

    const validCapped = calculatePaintingEstimate({
      areaMode: 'direct-area', roomLengthFt: 0, roomWidthFt: 0, wallHeightFt: 0, includeCeiling: true,
      directWallAreaSqFt: 50, directCeilingAreaSqFt: 100, doorsCount: 5, areaPerDoorSqFt: 21, windowsCount: 0, areaPerWindowSqFt: 15,
      wallCoats: 2, ceilingCoats: 1, paintCoverageSqFtPerGallon: 350, paintCostPerGallon: 50,
      primerScope: 'walls-and-ceiling', customPrimerSqFt: 0, primerCoats: 1, primerCoverageSqFtPerGallon: 300, primerCostPerGallon: 35,
      wasteAllowancePct: 10, surfacePrepHours: 1, paintingHoursTotal: 2, hourlyLaborRate: 50, additionalMaterialsCost: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(validCapped.isValid).toBe(true);
    expect(validCapped.openingsCappedWarning).toBe(true);
    expect(validCapped.netWallAreaSqFt).toBe(0);
    expect(validCapped.paintableCeilingAreaSqFt).toBe(100);

    expect(calculateHandymanHourlyRate({
      desiredAnnualOwnerPay: 60000, workingWeeksPerYear: 53, workingHoursPerWeek: 40, billableUtilizationPct: 60,
      insuranceAnnual: 0, vehicleAnnual: 0, toolsAnnual: 0, licensingAnnual: 0, adminAnnual: 0, otherOverheadAnnual: 0, targetProfitMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateRoofingEstimate({
      areaMode: 'footprint-pitch', footprintAreaSqFt: 1500, roofPitchRise: 6, directRoofAreaSqFt: 0,
      materialType: 'metal-panel', coveragePerUnitSqFt: 0, materialCostPerUnit: 50, wasteAllowancePct: 10,
      underlaymentCoveragePerRollSqFt: 400, underlaymentCostPerRoll: 80, tearOffCost: 0, disposalCost: 0,
      additionalMaterialsCost: 0, laborMode: 'lump-sum', laborLumpSum: 1000, laborCostPerSquare: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    }).isValid).toBe(false);

    expect(calculateConcreteQuantityCost({
      shape: 'rectangular-footing', sectionCount: 0, lengthFt: 10, widthFt: 2, thicknessIn: 12,
      columnDiameterIn: 12, columnHeightFt: 4, wastePct: 10, supplyMode: 'ready-mix', bagYieldCuFt: 0.6,
      costPerBag: 7, readyMixPricePerCuYd: 180, deliveryFee: 0, laborAndEquipmentCost: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateFenceMaterialCost({
      runs: [{ id: '1', label: 'Run', lengthFt: 20 }], sharedCornersCount: 0, postSpacingFt: 8,
      gatesCount: 1, gateWidthFt: 30, fenceStyle: 'panel', panelWidthFt: 8, picketWidthIn: 5.5,
      picketSpacingIn: 0.25, railsPerBay: 2, railLengthFt: 8, wasteAllowancePct: 0, costPerPost: 20,
      concreteCostPerPost: 10, costPerPanelOrPicket: 80, costPerRail: 10, costPerGatePackage: 200,
      laborCost: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateLawnMowingPricing({
      areaUnit: 'sqft', lawnAreaValue: 5000, mowerWidthIn: 48, operatingSpeedMph: 4, fieldEfficiencyPct: 101,
      trimmingAndEdgingMinutes: 10, travelMinutes: 10, crewCount: 1, hourlyLaborRatePerWorker: 40,
      fuelCostPerVisit: 3, equipmentCostPerVisit: 5, minimumJobCharge: 40, serviceFrequency: 'weekly',
      visitsPerSeason: 26, targetMarginPct: 25,
    }).isValid).toBe(false);

    expect(calculateContractorOverhead({
      expenses: [{ id: '1', label: 'Rent', amount: -100, frequency: 'monthly' }],
      annualBillableHours: 2000,
      annualRevenue: 100000,
    }).isValid).toBe(false);

    expect(calculateDrywallMaterialCost({
      wallAreaSqFt: 0, ceilingAreaSqFt: 0, doorsCount: 0, doorAreaSqFt: 21, windowsCount: 0, windowAreaSqFt: 15,
      layers: 1, sheetSize: '4x8', customSheetWidthFt: 4, customSheetLengthFt: 8, wasteAllowancePct: 10,
      screwsPerSheet: 32, screwsPerBox: 1000, compoundSqFtPerGallon: 100, tapeSqFtPerRoll: 350,
      costPerSheet: 15, costPerScrewBox: 25, costPerGallonCompound: 20, costPerTapeRoll: 8,
      hangingLaborCost: 0, finishingLaborCost: 0, additionalMaterialsCost: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateFlooringInstallationCost({
      rooms: [], coveragePerBoxSqFt: 20, wasteAllowancePct: 10, costPerBox: 60,
      includeUnderlayment: false, underlaymentCoveragePerRollSqFt: 100, costPerUnderlaymentRoll: 30,
      removalAndDisposalCost: 0, laborMode: 'lump-sum', laborRatePerSqFt: 0, laborLumpSum: 500,
      additionalExpenses: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateHouseCleaningPricing({
      propertyAreaSqFt: 1500, bedrooms: 3, bathrooms: 2, serviceType: 'deep',
      estimatedOnSiteHours: 0, numberOfCleaners: 2, hourlyLaborRatePerCleaner: 30,
      suppliesCostPerVisit: 10, travelCostPerVisit: 10, serviceFrequency: 'monthly', targetMarginPct: 25,
    }).isValid).toBe(false);

    expect(calculateServiceCallTripCharge({
      roundTripMiles: 10, vehicleExpensePerMile: 0.7, travelTimeMinutes: 20, setupTimeMinutes: 10,
      minimumBillableLaborMinutes: 30, loadedHourlyLaborCost: 60, administrativeCost: 10,
      overheadMode: 'fixed', overheadValue: Number.POSITIVE_INFINITY, targetMarginPct: 20,
    }).isValid).toBe(false);

    expect(calculateHvacFlatRatePricing({
      technicianHours: 2, baseHourlyWage: 40, laborBurdenPct: 20, partsCost: -50,
      diagnosticExpense: 0, travelExpense: 20, consumablesCost: 10, warrantyReservePct: 5,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    }).isValid).toBe(false);
  });

  it('verifies financial edge cases (compounded CO, zero-APR loan, retainage cap warnings, zero revenue Est vs Actual)', () => {
    const compoundedCO = calculateChangeOrder({
      originalContractValue: 10000, previousChangeOrders: 0,
      additionalLabor: 1000, additionalMaterials: 0, equipmentCost: 0, subcontractorCost: 0, creditsForRemovedWork: 0,
      contractOverheadPct: 10, contractMarkupPct: 10, markupMode: 'compounded', applyMarkupToDeductiveCredit: false, applicableTaxPct: 0,
    });
    // 1000 + 100 OH = 1100; 1100 * 10% = 110 markup -> 1210 CO
    expect(compoundedCO.netChangeOrderAmount).toBe(1210);

    const zeroAprLoan = calculateEquipmentRentalVsPurchase({
      purchasePrice: 12000, isFinanced: true, downPaymentAmount: 0, loanAprPct: 0, loanTermMonths: 12,
      ownershipMonths: 12, expectedUtilizationDaysPerMonth: 10, rentalRatePerDay: 150, rentalEventsPerMonth: 0, rentalDeliveryFeePerEvent: 0,
      estimatedResaleValue: 6000, monthlyMaintenanceCost: 0, monthlyInsuranceAndStorageCost: 0, monthlyTransportCost: 0, opportunityCostAprPct: 0,
    });
    expect(zeroAprLoan.monthlyLoanPayment).toBe(1000);
    expect(zeroAprLoan.totalInterestPaidInPeriod).toBe(0);
    expect(zeroAprLoan.totalNetOwnershipCost).toBe(6000);

    const retainageWarn = calculateRetainage({
      originalContractValue: 50000, approvedChangeOrders: 0,
      workCompletedToDate: 60000, storedMaterialsToDate: 0,
      workRetainagePct: 10, storedMaterialsRetainagePct: 10,
      priorPaymentsReceived: 0, previouslyWithheldRetainage: 0, retainageReleasedToDate: 0,
    });
    expect(retainageWarn.exceedsContractWarning).toBe(true);

    const zeroRev = calculateEstimatedVsActualJobCost({
      categories: [{ id: 'labor', label: 'Labor', estimated: 100, actual: 200 }],
      estimatedRevenue: 0,
      actualRevenue: 0,
    });
    expect(zeroRev.actualProfit).toBe(-200);
    expect(zeroRev.actualMarginPct).toBe(-100);

    expect(calculateConstructionCashFlow({
      startingCashBalance: 0, retainagePct: 105, paymentDelayPeriods: 0,
      periods: [{ id: '1', label: 'M1', customerDeposits: 0, progressBillings: 0, retainageReleased: 0, payroll: 0, materials: 0, subcontractors: 0, overhead: 0, otherExpenses: 0 }],
    }).isValid).toBe(false);

    expect(calculatePaymentSchedule({
      totalContractValue: 10000, priorPaymentsReceived: 12000,
      depositMode: 'fixed', depositValue: 0, retainagePct: 0, milestones: [],
    }).isValid).toBe(false);
  });

  it('verifies electrical methods (NEC 220.82 vs 220.83(A) vs Preliminary, EMS 625.42, Table 8 materials)', () => {
    // NEC 220.57 7,200 VA minimum applies to a 16A 240V (3,840 VA) EV charger without EMS
    const panel22082 = calculateElectricalPanelLoad({
      method: 'nec-220-82-optional', serviceRatingAmps: 100, serviceVoltage: 240,
      dwellingAreaSqFt: 1500, smallApplianceCircuits: 2, laundryCircuits: 1,
      electricRangeVA: 8000, electricDryerVA: 5000, existingWaterHeaterVA: 4500, otherFixedAppliancesVA: 0,
      existingCoolingVA: 3000, existingHeatingVA: 0,
      proposedEvseAmpsAtServiceVolts: 16, evseHasEmsLoadLimit: false, evseEmsLimitVA: 0,
      evseOptionalTreatment: 'optional-pool-40pct', isAddingNewHeatPumpOrHvac: false, replacesExistingHvac: false,
      proposedHeatPumpCompressorVA: 0, proposedAuxHeatStripVA: 0, hvacAuxMode: 'heat-pump-only', proposedWaterHeaterOrOtherVA: 0,
    });
    expect(panel22082.proposedEvseEvaluatedVA).toBe(7200);
    // General = 4500 + 3000 + 1500 + 8000 + 5000 + 4500 = 26,500 + 7,200 EVSE = 33,700 -> 10k + 0.4*(23.7k) = 19,480 + 3,000 AC = 22,480 VA
    expect(panel22082.combinedDemandVA).toBe(22480);

    // NEC 625.42 EMS limit caps EVSE at 4,800 VA
    const emsPanel = calculateElectricalPanelLoad({
      method: 'preliminary-transparent', serviceRatingAmps: 100, serviceVoltage: 240,
      dwellingAreaSqFt: 1000, smallApplianceCircuits: 2, laundryCircuits: 1,
      electricRangeVA: 0, electricDryerVA: 0, existingWaterHeaterVA: 0, otherFixedAppliancesVA: 0,
      existingCoolingVA: 0, existingHeatingVA: 0,
      proposedEvseAmpsAtServiceVolts: 48, evseHasEmsLoadLimit: true, evseEmsLimitVA: 4800,
      evseOptionalTreatment: 'full-100pct-conservative', isAddingNewHeatPumpOrHvac: false, replacesExistingHvac: false,
      proposedHeatPumpCompressorVA: 0, proposedAuxHeatStripVA: 0, hvacAuxMode: 'heat-pump-only', proposedWaterHeaterOrOtherVA: 0,
    });
    // 3000 + 3000 + 1500 + 4800 = 12,300 VA unreduced
    expect(emsPanel.proposedEvseEvaluatedVA).toBe(4800);
    expect(emsPanel.combinedDemandVA).toBe(12300);

    // Battery rejects startingWatts < runningWatts
    expect(calculateBackupBatteryRuntime({
      capacityMode: 'wh', batteryCapacityWh: 1000, batteryCapacityAh: 0, batteryVoltageV: 12,
      usableCapacityPct: 80, reserveBufferPct: 10, inverterContinuousWatts: 1000, inverterSurgeWatts: 2000,
      acInverterEfficiencyPct: 85, dcConverterEfficiencyPct: 95,
      devices: [{ id: '1', name: 'Bad', category: 'other', runningWatts: 500, startingWatts: 200, dutyCyclePct: 100, quantity: 1, isDcDirect: false, measurementBasis: 'measured' }],
    }).isValid).toBe(false);

    // Heat pump rejects all 3 segments disabled
    expect(calculateHeatPumpInductionPayback({
      electricityRatePerKwh: 0.15, gasRatePerTherm: 1.5, annualElectricityEscalationPct: 0, annualGasEscalationPct: 0, analysisHorizonYears: 10,
      includeSpaceHeating: false, spaceHeatingGasThermsPerYear: 0, gasFurnaceAfuePct: 80, heatPumpSeasonalCop: 3, spaceHeatingInstallCost: 0, spaceHeatingBaselineGasReplaceCost: 0,
      includeWaterHeating: false, waterHeatingGasThermsPerYear: 0, gasWaterHeaterUef: 0.6, heatPumpWaterHeaterUef: 3, waterHeaterInstallCost: 0, waterHeaterBaselineGasReplaceCost: 0,
      includeCooking: false, cookingGasThermsPerYear: 0, gasCooktopEfficiencyPct: 38, inductionCooktopEfficiencyPct: 85, cookingInstallCost: 0, cookingBaselineGasReplaceCost: 0,
      annualMaintenanceDifference: 0, userConfirmedRebates: 0,
    }).isValid).toBe(false);

    // Generator rejects continuous > surge
    expect(calculateGeneratorSurgeSizing({
      generatorContinuousWatts: 5000, generatorSurgeWatts: 4000, generatorVoltage: 240, surgeDurationSeconds: 5,
      loads: [{ id: '1', name: 'Test', quantity: 1, runningMode: 'watts', runningWatts: 1000, runningAmps: 0, runningPowerFactor: 1, powerFactorConfirmed: true, startupMode: 'none', startupWatts: 0, lockedRotorAmps: 0, startingPowerFactor: 1, startingPowerFactorConfirmed: true }],
    }).isValid).toBe(false);

    // Off-grid Table 8 checks across copper-coated and aluminum
    expect(NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT['copper-coated']['10']).toBe(1.29);
    expect(NEC_TABLE_8_RESISTANCE_OHMS_PER_1000FT.aluminum['4/0']).toBe(0.1);
    expect(calculateOffGridWireBattery({
      systemVoltage: 12, dailyLoadMode: 'watts-hours', averageLoadWatts: 100, dailyHoursOfUse: 25, directDailyLoadWh: 0,
      inverterEfficiencyPct: 85, backupDays: 1, usableBatteryCapacityPct: 80, reserveMarginPct: 10,
      circuitCurrentMode: 'direct-amps', circuitLoadWatts: 0, circuitDirectAmps: 20, oneWayCableLengthFt: 10,
      conductorMaterial: 'copper-uncoated', wireGaugeAwg: '10', targetMaxVoltageDropPct: 3,
    }).isValid).toBe(false);
  });
});

describe('Cross-Calculator Estimate Transfer Persistence', () => {
  let mockSession: Record<string, string> = {};

  beforeEach(() => {
    mockSession = {};
    vi.stubGlobal('window', {
      sessionStorage: {
        getItem: vi.fn((k: string) => mockSession[k] ?? null),
        setItem: vi.fn((k: string, v: string) => { mockSession[k] = v; }),
        removeItem: vi.fn((k: string) => { delete mockSession[k]; }),
      },
    });
  });

  it('saves, loads, and clears sanitized cost transfers without exposing NaN or negative costs', () => {
    const ok = saveEstimateTransfer({
      sourceName: 'Deck Material & Cost Calculator',
      sourceRoute: '/calculators/deck-material-cost/',
      laborCost: 1200.456,
      materialCost: -50,
      otherCost: Number.NaN,
      suggestedMarginPct: 28,
      lineItems: [
        { id: '1', category: 'labor', description: 'Deck Labor', quantity: 1, unit: 'lump', unitCost: 1200.456 },
      ],
    });
    expect(ok).toBe(true);

    const loaded = loadEstimateTransfer();
    expect(loaded).not.toBeNull();
    expect(loaded?.laborCost).toBe(1200.46);
    expect(loaded?.materialCost).toBe(0);
    expect(loaded?.otherCost).toBe(0);
    expect(loaded?.suggestedMarginPct).toBe(28);

    clearEstimateTransfer();
    expect(loadEstimateTransfer()).toBeNull();
  });
});
