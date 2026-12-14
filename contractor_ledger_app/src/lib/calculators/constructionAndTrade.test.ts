import { describe, expect, it } from 'vitest';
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
import { calculateServiceCallTripCharge } from './serviceCallTripCharge';
import { calculateHvacFlatRatePricing } from './hvacFlatRatePricing';

describe('Construction Materials & Trade Service Pricing Engines (Calcs 7–18, 24–25)', () => {
  it('Calc 7: Deck Material & Cost calculates boards, fasteners, and margin price independently', () => {
    // 16 ft x 12 ft = 192 sq ft; boards along 16' length, 5.5" + 0.125" = 5.625" pitch
    // Rows = ceil(144 / 5.625) = ceil(25.6) = 26 rows; Net LF = 26 * 16 = 416 LF
    // With 10% waste = 457.6 LF / 16 ft boards = 28.6 -> ceil = 29 boards
    // Joist lines @ 16" OC along 16' = floor(192/16)+1 = 13 joists -> 26 * 13 = 338 crossings * 2 * 1.1 = 743.6 -> 744 fasteners
    // Boxes of 350 -> ceil(744 / 350) = 3 boxes
    // Materials: 29 * $35 = $1,015 + 3 * $45 = $135 + $600 framing = $1,750
    // Labor $1,200 + Extra $50 = Direct $3,000; OH 10% = $300 -> Total Cost $3,300
    // 25% margin -> $3,300 / 0.75 = $4,400.00; Profit = $1,100.00
    const res = calculateDeckMaterialCost({
      deckLengthFt: 16,
      deckWidthFt: 12,
      boardWidthIn: 5.5,
      boardLengthFt: 16,
      boardSpacingIn: 0.125,
      boardOrientation: 'along-length',
      wasteAllowancePct: 10,
      joistSpacingIn: 16,
      fastenersPerCrossing: 2,
      fastenersPerBox: 350,
      costPerBoard: 35,
      costPerFastenerBox: 45,
      substructureAndHardwareCost: 600,
      laborCost: 1200,
      additionalExpenses: 50,
      overheadMode: 'percentage',
      overheadValue: 10,
      targetMarginPct: 25,
    });
    expect(res.isValid).toBe(true);
    expect(res.deckAreaSqFt).toBe(192);
    expect(res.estimatedRows).toBe(26);
    expect(res.boardsToPurchase).toBe(29);
    expect(res.estimatedFasteners).toBe(744);
    expect(res.fastenerBoxesToPurchase).toBe(3);
    expect(res.totalMaterialCost).toBe(1750);
    expect(res.directJobCost).toBe(3000);
    expect(res.allocatedOverhead).toBe(300);
    expect(res.totalCost).toBe(3300);
    expect(res.recommendedSellingPrice).toBe(4400);
    expect(res.expectedGrossProfit).toBe(1100);

    // Rejects invalid dimensions and >=100% margin
    expect(calculateDeckMaterialCost({
      deckLengthFt: 0, deckWidthFt: 12, boardWidthIn: 5.5, boardLengthFt: 16, boardSpacingIn: 0.125,
      boardOrientation: 'along-length', wasteAllowancePct: 10, joistSpacingIn: 16, fastenersPerCrossing: 2,
      fastenersPerBox: 350, costPerBoard: 35, costPerFastenerBox: 45, substructureAndHardwareCost: 0,
      laborCost: 0, additionalExpenses: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    }).isValid).toBe(false);
  });

  it('Calc 8: Pressure Washing applies production rate, travel, and enforces minimum charge when needed', () => {
    // 1,500 sq ft @ 750 sq ft/hr = 2.0 washing hrs + 30 min setup (0.5 hr) = 2.5 on-site hrs * 1 crew = 2.5 person-hrs
    // Labor: 2.5 * $40 = $100; Chem: 2 * $15 = $30; Equip: 2 * $10 = $20; Travel: 20 mi * $0.70 = $14 -> Direct = $164
    // OH $0, 20% margin -> $164 / 0.8 = $205.00
    const standard = calculatePressureWashingPricing({
      cleaningAreaSqFt: 1500, surfaceCategory: 'concrete-driveway', productionRateSqFtPerHr: 750,
      crewCount: 1, hourlyLaborRatePerWorker: 40, chemicalGallons: 2, chemicalPricePerGallon: 15,
      equipmentHourlyCost: 10, setupAndCleanupMinutes: 30, roundTripMiles: 20, vehicleCostPerMile: 0.70,
      minimumServiceCharge: 175, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(standard.isValid).toBe(true);
    expect(standard.totalOnSiteHours).toBe(2.5);
    expect(standard.directCost).toBe(164);
    expect(standard.suggestedQuote).toBe(205);
    expect(standard.minimumChargeApplied).toBe(false);

    // Minimum charge floor kicks in at $250
    const floored = calculatePressureWashingPricing({
      cleaningAreaSqFt: 1500, surfaceCategory: 'concrete-driveway', productionRateSqFtPerHr: 750,
      crewCount: 1, hourlyLaborRatePerWorker: 40, chemicalGallons: 2, chemicalPricePerGallon: 15,
      equipmentHourlyCost: 10, setupAndCleanupMinutes: 30, roundTripMiles: 20, vehicleCostPerMile: 0.70,
      minimumServiceCharge: 250, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(floored.suggestedQuote).toBe(250);
    expect(floored.minimumChargeApplied).toBe(true);
    expect(floored.expectedProfit).toBe(86);
  });

  it('Calc 9: Painting Estimate deducts openings once and never multiplies labor hours by coats', () => {
    // Room 12 x 10 x 8 ft high -> perimeter 44 ft * 8 = 352 sq ft gross walls; ceiling = 120 sq ft
    // 2 doors @ 21 sq ft + 2 windows @ 15 sq ft = 72 sq ft openings -> net walls = 280 sq ft
    // 2 coats walls = 560 sq ft; 1 coat ceiling = 120 sq ft -> total 680 sq ft
    // 0% waste @ 340 sq ft/gal = 2.00 gallons exact -> 2 gal * $50 = $100
    // Prep 2 hrs + paint 6 hrs = 8 hrs * $50/hr = $400 (NOT multiplied by 2 coats)
    // Direct = $500, OH $0, 20% margin -> $625.00
    const res = calculatePaintingEstimate({
      areaMode: 'room-dimensions', roomLengthFt: 12, roomWidthFt: 10, wallHeightFt: 8, includeCeiling: true,
      directWallAreaSqFt: 0, directCeilingAreaSqFt: 0,
      doorsCount: 2, areaPerDoorSqFt: 21, windowsCount: 2, areaPerWindowSqFt: 15,
      wallCoats: 2, ceilingCoats: 1, paintCoverageSqFtPerGallon: 340, paintCostPerGallon: 50,
      primerScope: 'none', customPrimerSqFt: 0, primerCoats: 1, primerCoverageSqFtPerGallon: 300, primerCostPerGallon: 35,
      wasteAllowancePct: 0, surfacePrepHours: 2, paintingHoursTotal: 6, hourlyLaborRate: 50,
      additionalMaterialsCost: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(res.isValid).toBe(true);
    expect(res.grossWallAreaSqFt).toBe(352);
    expect(res.netWallAreaSqFt).toBe(280);
    expect(res.paintableCeilingAreaSqFt).toBe(120);
    expect(res.totalPaintApplicationSqFt).toBe(680);
    expect(res.paintGallonsToBuy).toBe(2);
    expect(res.totalLaborCost).toBe(400);
    expect(res.recommendedSellingPrice).toBe(625);
  });

  it('Calc 10: Handyman Hourly Rate computes utilization-adjusted break-even and profitable hourly rates', () => {
    // 50 weeks * 40 hrs = 2,000 hrs * 60% utilization = 1,200 billable hrs
    // Owner pay $72,000 + Overhead $24,000 = $96,000 operating cost -> break-even = $80.00/hr
    // 20% margin -> required revenue = $96,000 / 0.8 = $120,000 -> profitable hourly rate = $100.00/hr
    const res = calculateHandymanHourlyRate({
      desiredAnnualOwnerPay: 72000, workingWeeksPerYear: 50, workingHoursPerWeek: 40, billableUtilizationPct: 60,
      insuranceAnnual: 3000, vehicleAnnual: 9000, toolsAnnual: 3000, licensingAnnual: 1000, adminAnnual: 5000, otherOverheadAnnual: 3000,
      targetProfitMarginPct: 20,
    });
    expect(res.isValid).toBe(true);
    expect(res.realisticBillableHours).toBe(1200);
    expect(res.totalAnnualOverhead).toBe(24000);
    expect(res.breakEvenHourlyRate).toBe(80);
    expect(res.requiredAnnualRevenue).toBe(120000);
    expect(res.profitableHourlyRate).toBe(100);
    expect(calculateHandymanHourlyRate({
      desiredAnnualOwnerPay: 50000, workingWeeksPerYear: 50, workingHoursPerWeek: 40, billableUtilizationPct: 0,
      insuranceAnnual: 0, vehicleAnnual: 0, toolsAnnual: 0, licensingAnnual: 0, adminAnnual: 0, otherOverheadAnnual: 0, targetProfitMarginPct: 20,
    }).isValid).toBe(false);
  });

  it('Calc 11: Roofing Estimate applies pitch multiplier only in footprint mode and computes exact squares', () => {
    // 2,000 sq ft footprint at 5/12 pitch -> sqrt(1 + (5/12)^2) = 13/12 = 1.083333...
    // Sloped area = 2,000 * 13/12 = 2,166.67 sq ft = 21.67 squares
    // With 10% waste = 2,383.33 sq ft / 33.333333 -> ceil(71.5) = 72 bundles
    const footprintRes = calculateRoofingEstimate({
      areaMode: 'footprint-pitch', footprintAreaSqFt: 2000, roofPitchRise: 5, directRoofAreaSqFt: 9999,
      materialType: 'asphalt-shingle', coveragePerUnitSqFt: 33.333333, materialCostPerUnit: 40, wasteAllowancePct: 10,
      underlaymentCoveragePerRollSqFt: 1000, underlaymentCostPerRoll: 120, tearOffCost: 1000, disposalCost: 500,
      additionalMaterialsCost: 400, laborMode: 'lump-sum', laborLumpSum: 3000, laborCostPerSquare: 0,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    });
    expect(footprintRes.isValid).toBe(true);
    expect(footprintRes.pitchFactor).toBeCloseTo(1.0833, 3);
    expect(footprintRes.roofSurfaceAreaSqFt).toBeCloseTo(2166.67, 1);
    expect(footprintRes.roofingSquaresNet).toBeCloseTo(21.67, 1);
    expect(footprintRes.materialUnitsNeeded).toBe(72);
    expect(footprintRes.underlaymentRollsNeeded).toBe(3);

    // Direct roof area mode must NOT multiply by pitch
    const directRes = calculateRoofingEstimate({
      areaMode: 'direct-roof-area', footprintAreaSqFt: 2000, roofPitchRise: 12, directRoofAreaSqFt: 2000,
      materialType: 'asphalt-shingle', coveragePerUnitSqFt: 100, materialCostPerUnit: 100, wasteAllowancePct: 0,
      underlaymentCoveragePerRollSqFt: 1000, underlaymentCostPerRoll: 100, tearOffCost: 0, disposalCost: 0,
      additionalMaterialsCost: 0, laborMode: 'per-square', laborLumpSum: 0, laborCostPerSquare: 150,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(directRes.pitchFactor).toBe(1);
    expect(directRes.roofSurfaceAreaSqFt).toBe(2000);
    expect(directRes.roofingSquaresNet).toBe(20);
    expect(directRes.laborCost).toBe(3000);
    expect(directRes.totalMaterialCost).toBe(2200); // 20*100 + 2*100
    expect(directRes.recommendedSellingPrice).toBe(6500); // 5200 / 0.8
  });

  it('Calc 12: Concrete Quantity converts cu ft to cu yd (1:27), handles cylindrical columns & bags accurately', () => {
    // 20 x 15 x 4" slab = 20 * 15 * (4/12) = 100 cu ft = 3.7037 cu yd
    // 10% waste = 110 cu ft = 4.0741 cu yd; @ 0.60 cu ft/bag = ceil(110 / 0.6) = 184 bags
    const slab = calculateConcreteQuantityCost({
      shape: 'rectangular-slab', sectionCount: 1, lengthFt: 20, widthFt: 15, thicknessIn: 4,
      columnDiameterIn: 12, columnHeightFt: 4, wastePct: 10, supplyMode: 'ready-mix',
      bagYieldCuFt: 0.6, costPerBag: 7, readyMixPricePerCuYd: 180, deliveryFee: 150,
      laborAndEquipmentCost: 1200, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(slab.isValid).toBe(true);
    expect(slab.netCubicFeet).toBe(100);
    expect(slab.netCubicYards).toBe(3.7);
    expect(slab.wasteAdjustedCubicFeet).toBe(110);
    expect(slab.wasteAdjustedCubicYards).toBe(4.07);
    expect(slab.estimatedBagsNeeded).toBe(184);

    // 4 cylindrical columns: 12" diameter (r = 0.5 ft), 4 ft tall -> pi * 0.25 * 4 = pi = 3.14159 cu ft each * 4 = 12.57 cu ft
    const cols = calculateConcreteQuantityCost({
      shape: 'cylindrical-column', sectionCount: 4, lengthFt: 0, widthFt: 0, thicknessIn: 0,
      columnDiameterIn: 12, columnHeightFt: 4, wastePct: 0, supplyMode: 'bagged',
      bagYieldCuFt: 0.6, costPerBag: 6.5, readyMixPricePerCuYd: 0, deliveryFee: 0,
      laborAndEquipmentCost: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 0,
    });
    expect(cols.isValid).toBe(true);
    expect(cols.netCubicFeet).toBeCloseTo(12.57, 2);
    expect(cols.estimatedBagsNeeded).toBe(Math.ceil((4 * Math.PI) / 0.6)); // 21 bags
  });

  it('Calc 13: Fence Material handles separate runs, shared corners, and mid-run gates accurately', () => {
    // 40 ft straight run with one 4-ft gate and 8-ft spacing:
    // Net fence = 36 ft -> ceil(36/8) = 5 bays; 1 run, 0 shared corners, 1 gate -> 5 + 1 - 0 + 1 = 7 posts
    const singleRunWithGate = calculateFenceMaterialCost({
      runs: [{ id: 'r1', label: 'Back', lengthFt: 40 }],
      sharedCornersCount: 0, postSpacingFt: 8, gatesCount: 1, gateWidthFt: 4,
      fenceStyle: 'panel', panelWidthFt: 8, picketWidthIn: 5.5, picketSpacingIn: 0.25,
      railsPerBay: 2, railLengthFt: 8, wasteAllowancePct: 0,
      costPerPost: 25, concreteCostPerPost: 10, costPerPanelOrPicket: 90, costPerRail: 0,
      costPerGatePackage: 250, laborCost: 500, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(singleRunWithGate.isValid).toBe(true);
    expect(singleRunWithGate.netFencingLengthFt).toBe(36);
    expect(singleRunWithGate.totalPosts).toBe(7);
    expect(singleRunWithGate.panelsNeeded).toBe(5);

    // L-shaped 2 runs (40 + 40), 1 shared corner, 0 gates, 8-ft spacing -> 5 + 5 + 2 - 1 = 11 posts
    const lShape = calculateFenceMaterialCost({
      runs: [{ id: 'r1', label: 'Side', lengthFt: 40 }, { id: 'r2', label: 'Back', lengthFt: 40 }],
      sharedCornersCount: 1, postSpacingFt: 8, gatesCount: 0, gateWidthFt: 0,
      fenceStyle: 'picket', panelWidthFt: 8, picketWidthIn: 5.5, picketSpacingIn: 0.5,
      railsPerBay: 3, railLengthFt: 8, wasteAllowancePct: 0,
      costPerPost: 25, concreteCostPerPost: 10, costPerPanelOrPicket: 4, costPerRail: 12,
      costPerGatePackage: 0, laborCost: 0, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 0,
    });
    expect(lShape.totalPosts).toBe(11);
    expect(lShape.picketsNeeded).toBe(160); // 80 ft * 12 / 6 = 160 pickets
    expect(lShape.railsNeeded).toBe(30); // 80 * 3 / 8 = 30 rails
  });

  it('Calc 14: Lawn Mowing models field efficiency accurately (avoiding 100% uninterrupted error)', () => {
    // 43,560 sq ft (1 acre), 48" mower (4 ft), 5 mph, 75% efficiency
    // Capacity = 4 * 5 * 5280 * 0.75 = 79,200 sq ft/hr -> mowing time = 43560/79200 = 0.55 hr = 33.0 min
    // + 15 min trim + 12 min travel = 60 min total route = 1.0 hr * 1 crew * $45 = $45 + $5 fuel + $10 equip = $60 cost
    // 25% margin -> $60 / 0.75 = $80.00/visit; weekly 26 visits -> $2,080 revenue
    const res = calculateLawnMowingPricing({
      areaUnit: 'acres', lawnAreaValue: 1, mowerWidthIn: 48, operatingSpeedMph: 5, fieldEfficiencyPct: 75,
      trimmingAndEdgingMinutes: 15, travelMinutes: 12, crewCount: 1, hourlyLaborRatePerWorker: 45,
      fuelCostPerVisit: 5, equipmentCostPerVisit: 10, minimumJobCharge: 50, serviceFrequency: 'weekly',
      visitsPerSeason: 26, targetMarginPct: 25,
    });
    expect(res.isValid).toBe(true);
    expect(res.lawnAreaSqFt).toBe(43560);
    expect(res.mowingMinutes).toBe(33);
    expect(res.totalCostPerVisit).toBe(60);
    expect(res.suggestedPricePerVisit).toBe(80);
    expect(res.projectedSeasonalRevenue).toBe(2080);
  });

  it('Calc 15: Contractor Overhead normalizes monthly & annual expenses without zero-hour division bugs', () => {
    const res = calculateContractorOverhead({
      expenses: [
        { id: 'rent', label: 'Shop Rent', amount: 1500, frequency: 'monthly' }, // 18,000/yr
        { id: 'ins', label: 'Insurance', amount: 6000, frequency: 'annual' },  // 6,000/yr
      ],
      annualBillableHours: 2400,
      annualRevenue: 240000,
    });
    expect(res.isValid).toBe(true);
    expect(res.totalAnnualOverhead).toBe(24000);
    expect(res.totalMonthlyOverhead).toBe(2000);
    expect(res.overheadPerBillableHour).toBe(10);
    expect(res.overheadPctOfRevenue).toBe(10);

    expect(calculateContractorOverhead({
      expenses: [], annualBillableHours: 0, annualRevenue: 0,
    }).isValid).toBe(false);
  });

  it('Calc 16: Drywall Material applies layers to sheets only and exposed face once to compound/tape', () => {
    // 480 sq ft wall + 200 sq ft ceiling - 2 doors (42 sq ft) - 2 windows (30 sq ft) = 608 sq ft exposed face
    // 2 layers -> 1,216 sq ft drywall + 10% waste = 1,337.6 sq ft / 32 (4x8) = ceil(41.8) = 42 sheets
    // Compound @ 100 sq ft/gal on exposed 608 sq ft -> ceil(6.08) = 7 gallons (NOT 13!)
    const res = calculateDrywallMaterialCost({
      wallAreaSqFt: 480, ceilingAreaSqFt: 200, doorsCount: 2, doorAreaSqFt: 21, windowsCount: 2, windowAreaSqFt: 15,
      layers: 2, sheetSize: '4x8', customSheetWidthFt: 4, customSheetLengthFt: 8, wasteAllowancePct: 10,
      screwsPerSheet: 32, screwsPerBox: 1000, compoundSqFtPerGallon: 100, tapeSqFtPerRoll: 350,
      costPerSheet: 15, costPerScrewBox: 25, costPerGallonCompound: 20, costPerTapeRoll: 8,
      hangingLaborCost: 800, finishingLaborCost: 900, additionalMaterialsCost: 50,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(res.isValid).toBe(true);
    expect(res.singleLayerSurfaceSqFt).toBe(608);
    expect(res.totalDrywallAreaSqFt).toBe(1216);
    expect(res.sheetsNeeded).toBe(42);
    expect(res.screwBoxesNeeded).toBe(2); // 42 * 32 = 1344 screws -> 2 boxes
    expect(res.compoundGallonsNeeded).toBe(7);
    expect(res.tapeRollsNeeded).toBe(2);
  });

  it('Calc 17: Flooring Installation sums multi-room areas and rounds purchasable boxes upward', () => {
    // Room 1: 12x15 = 180, Room 2: 10x10 = 100 -> 280 sq ft + 10% waste = 308 sq ft
    // 25 sq ft/box -> ceil(308 / 25) = ceil(12.32) = 13 boxes * $75 = $975
    const res = calculateFlooringInstallationCost({
      rooms: [{ id: '1', name: 'Living', lengthFt: 12, widthFt: 15 }, { id: '2', name: 'Den', lengthFt: 10, widthFt: 10 }],
      coveragePerBoxSqFt: 25, wasteAllowancePct: 10, costPerBox: 75,
      includeUnderlayment: false, underlaymentCoveragePerRollSqFt: 100, costPerUnderlaymentRoll: 30,
      removalAndDisposalCost: 125, laborMode: 'per-sqft', laborRatePerSqFt: 3, laborLumpSum: 0,
      additionalExpenses: 60, overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 25,
    });
    expect(res.isValid).toBe(true);
    expect(res.netFloorAreaSqFt).toBe(280);
    expect(res.boxesRequired).toBe(13);
    expect(res.flooringMaterialCost).toBe(975);
    expect(res.laborCost).toBe(840);
    expect(res.directCost).toBe(2000); // 975 + 125 + 840 + 60
    expect(res.recommendedSellingPrice).toBe(2666.67);
  });

  it('Calc 18: House Cleaning computes person-hours, price, and annual recurring projections', () => {
    // 2.5 hrs * 2 cleaners = 5 person-hrs * $32 = $160 + $12 supplies + $8 travel = $180 cost
    // 25% margin -> $240/visit; biweekly (26/yr) -> $6,240 revenue, $1,560 profit
    const res = calculateHouseCleaningPricing({
      propertyAreaSqFt: 2000, bedrooms: 3, bathrooms: 2.5, serviceType: 'standard',
      estimatedOnSiteHours: 2.5, numberOfCleaners: 2, hourlyLaborRatePerCleaner: 32,
      suppliesCostPerVisit: 12, travelCostPerVisit: 8, serviceFrequency: 'biweekly', targetMarginPct: 25,
    });
    expect(res.isValid).toBe(true);
    expect(res.totalPersonHours).toBe(5);
    expect(res.totalServiceCost).toBe(180);
    expect(res.suggestedCustomerPrice).toBe(240);
    expect(res.projectedAnnualRevenue).toBe(6240);
    expect(res.projectedAnnualProfit).toBe(1560);
  });

  it('Calc 24: Service Call & Trip Charge computes travel mileage + committed time accurately', () => {
    // 30 mi * $0.70 = $21.00; (30 + 15 + 45 = 90 min = 1.5 hrs) * $80 = $120.00; $15 admin -> $156 direct
    // OH $0, 20% margin -> $156 / 0.8 = $195.00
    const res = calculateServiceCallTripCharge({
      roundTripMiles: 30, vehicleExpensePerMile: 0.7, travelTimeMinutes: 30, setupTimeMinutes: 15,
      minimumBillableLaborMinutes: 45, loadedHourlyLaborCost: 80, administrativeCost: 15,
      overheadMode: 'fixed', overheadValue: 0, targetMarginPct: 20,
    });
    expect(res.isValid).toBe(true);
    expect(res.travelVehicleExpense).toBe(21);
    expect(res.totalHoursCommitted).toBe(1.5);
    expect(res.laborExpense).toBe(120);
    expect(res.minimumServiceBreakEvenCost).toBe(156);
    expect(res.recommendedMinimumCharge).toBe(195);
  });

  it('Calc 25: HVAC Flat Rate computes burdened labor, warranty reserve, overhead, and margin price', () => {
    // 2 hrs * $45 * 1.20 = $108 labor; parts $192; labor+parts = $300 * 5% warranty = $15
    // diag $0 + travel $25 + consumables $10 = $350 direct; OH 10% = $35 -> cost $385
    // 30% margin -> $385 / 0.7 = $550.00
    const res = calculateHvacFlatRatePricing({
      technicianHours: 2, baseHourlyWage: 45, laborBurdenPct: 20, partsCost: 192,
      diagnosticExpense: 0, travelExpense: 25, consumablesCost: 10, warrantyReservePct: 5,
      overheadMode: 'percentage', overheadValue: 10, targetMarginPct: 30,
    });
    expect(res.isValid).toBe(true);
    expect(res.loadedHourlyRate).toBe(54);
    expect(res.loadedLaborCost).toBe(108);
    expect(res.warrantyReserveAmount).toBe(15);
    expect(res.breakEvenPrice).toBe(385);
    expect(res.recommendedFlatRatePrice).toBe(550);
    expect(res.expectedProfit).toBe(165);
  });
});
