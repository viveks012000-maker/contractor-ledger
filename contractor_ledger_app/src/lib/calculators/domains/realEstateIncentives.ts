import { roundCurrency, roundPrecision, safeDivide } from '../../financial/formatters';

function allFinite(vals: unknown[]): boolean {
  return vals.filter(v => typeof v === 'number').every(v => Number.isFinite(v));
}

// 60. BRRRR Rehab, Hard-Money Holding Cost & Refinance LTV
export function calcBrrrrDeal(input: {
  purchasePrice: number;
  rehabBudget: number;
  closingCostsBuy: number;
  hardMoneyRatePct: number;
  rehabMonths: number;
  monthlyTaxesInsUtil: number;
  afterRepairValue: number;
  refiLtvPct: number;
  refiClosingCosts: number;
  monthlyRent: number;
  monthlyOpexPct: number;
  refiRatePct: number;
}) {
  if (!allFinite(Object.values(input)) || input.afterRepairValue <= 0 || input.rehabMonths < 0) {
    return { isValid: false as const, errorMessage: 'Enter valid purchase, rehab, and positive ARV.' };
  }
  const hardMoneyInterest = (input.purchasePrice + input.rehabBudget) * (input.hardMoneyRatePct / 100) * (input.rehabMonths / 12);
  const holdingCosts = hardMoneyInterest + input.monthlyTaxesInsUtil * input.rehabMonths;
  const totalCashIn = input.purchasePrice + input.rehabBudget + input.closingCostsBuy + holdingCosts + input.refiClosingCosts;
  const refiLoanAmount = input.afterRepairValue * (input.refiLtvPct / 100);
  const cashLeftInDeal = totalCashIn - refiLoanAmount;
  const r = (input.refiRatePct / 100) / 12;
  const monthlyPi = r > 0 ? (refiLoanAmount * r) / (1 - Math.pow(1 + r, -360)) : refiLoanAmount / 360;
  const monthlyNoi = input.monthlyRent * (1 - input.monthlyOpexPct / 100);
  const monthlyCashFlow = monthlyNoi - monthlyPi;
  const cocPct = cashLeftInDeal > 0 ? ((monthlyCashFlow * 12) / cashLeftInDeal) * 100 : -1;
  return {
    isValid: true as const,
    totalCashIn: roundCurrency(totalCashIn),
    holdingCosts: roundCurrency(holdingCosts),
    refiLoanAmount: roundCurrency(refiLoanAmount),
    cashLeftInDeal: roundCurrency(cashLeftInDeal),
    monthlyCashFlow: roundCurrency(monthlyCashFlow),
    annualCashFlow: roundCurrency(monthlyCashFlow * 12),
    infiniteReturn: cashLeftInDeal <= 0 && monthlyCashFlow > 0,
    cashOnCashPct: cocPct >= 0 ? roundPrecision(cocPct, 1) : 0,
  };
}

// 61. Cost Segregation & Bonus Depreciation First-Year Tax Shield (OBBBA IRC 168(k) 100% default)
export function calcCostSegregation(input: {
  depreciableBuildingBasis: number;
  propertyClassYears: 27.5 | 39;
  reclassifiedShortLifePct: number; // e.g., 22% moved to 5/7/15 yr
  bonusDepreciationPct: number; // 100% post-Jan 19 2025 under OBBBA (user editable)
  marginalTaxRatePct: number;
  studyFee: number;
}) {
  if (!allFinite(Object.values(input)) || input.depreciableBuildingBasis <= 0 || input.reclassifiedShortLifePct < 0 || input.reclassifiedShortLifePct > 100) {
    return { isValid: false as const, errorMessage: 'Enter positive building basis and valid reclassification %.' };
  }
  const straightLineBaselineYr1 = input.depreciableBuildingBasis / input.propertyClassYears;
  const shortLifeBasis = input.depreciableBuildingBasis * (input.reclassifiedShortLifePct / 100);
  const remainingBasis = input.depreciableBuildingBasis - shortLifeBasis;
  const bonusDeduction = shortLifeBasis * (input.bonusDepreciationPct / 100);
  const nonBonusShortYr1 = (shortLifeBasis - bonusDeduction) / 7;
  const costSegTotalYr1 = bonusDeduction + nonBonusShortYr1 + remainingBasis / input.propertyClassYears;
  const incrementalYr1Deduction = costSegTotalYr1 - straightLineBaselineYr1;
  const firstYearTaxShield = incrementalYr1Deduction * (input.marginalTaxRatePct / 100);
  const netBenefitAfterFee = firstYearTaxShield - input.studyFee;
  return {
    isValid: true as const,
    straightLineBaselineYr1: roundCurrency(straightLineBaselineYr1),
    costSegTotalYr1: roundCurrency(costSegTotalYr1),
    incrementalYr1Deduction: roundCurrency(incrementalYr1Deduction),
    firstYearTaxShield: roundCurrency(firstYearTaxShield),
    netBenefitAfterFee: roundCurrency(netBenefitAfterFee),
    feeRoiMultiple: input.studyFee > 0 ? roundPrecision(firstYearTaxShield / input.studyFee, 1) : 0,
  };
}

// 62. Short-Term Rental (Airbnb / VRBO) Seasonality, Cleaning & Net Yield
export function calcStrNetYield(input: {
  totalInvestmentBasis: number;
  peakNights: number;
  peakAdr: number;
  offPeakNights: number;
  offPeakAdr: number;
  avgStayNights: number;
  cleaningCostPerTurn: number;
  guestCleaningFeeCollected: number;
  platformFeePct: number;
  annualFixedOpex: number;
}) {
  if (!allFinite(Object.values(input)) || input.totalInvestmentBasis <= 0 || input.avgStayNights < 1) {
    return { isValid: false as const, errorMessage: 'Enter positive investment basis and average stay >= 1 night.' };
  }
  const totalNights = input.peakNights + input.offPeakNights;
  const turnovers = totalNights / input.avgStayNights;
  const roomRevenue = input.peakNights * input.peakAdr + input.offPeakNights * input.offPeakAdr;
  const grossRevenue = roomRevenue + turnovers * input.guestCleaningFeeCollected;
  const platformFees = grossRevenue * (input.platformFeePct / 100);
  const totalCleaningExpense = turnovers * input.cleaningCostPerTurn;
  const annualNoi = grossRevenue - platformFees - totalCleaningExpense - input.annualFixedOpex;
  const occupancyPct = (totalNights / 365) * 100;
  const netYieldPct = (annualNoi / input.totalInvestmentBasis) * 100;
  return {
    isValid: true as const,
    occupancyPct: roundPrecision(occupancyPct, 1),
    grossRevenue: roundCurrency(grossRevenue),
    turnovers: roundPrecision(turnovers, 1),
    annualNoi: roundCurrency(annualNoi),
    netYieldPct: roundPrecision(netYieldPct, 2),
    revPar: roundCurrency(roomRevenue / 365),
  };
}

// 63. Subcontractor Bid Leveling & Scope-Gap Comparison
export function calcSubBidLeveling(input: {
  bidABase: number;
  bidAExclusions: number;
  bidBBase: number;
  bidBExclusions: number;
  bidCBase: number;
  bidCExclusions: number;
  contingencyPct: number;
}) {
  if (!allFinite(Object.values(input))) {
    return { isValid: false as const, errorMessage: 'Enter valid finite bid numbers.' };
  }
  const mult = 1 + input.contingencyPct / 100;
  const bids = [
    { name: 'Bid A', total: roundCurrency((input.bidABase + input.bidAExclusions) * mult) },
    { name: 'Bid B', total: roundCurrency((input.bidBBase + input.bidBExclusions) * mult) },
    { name: 'Bid C', total: roundCurrency((input.bidCBase + input.bidCExclusions) * mult) },
  ].filter(b => b.total > 0);
  if (bids.length === 0) return { isValid: false as const, errorMessage: 'Enter at least one positive bid.' };
  bids.sort((a, b) => a.total - b.total);
  const spread = bids[bids.length - 1].total - bids[0].total;
  return {
    isValid: true as const,
    lowestBidName: bids[0].name,
    lowestAdjustedTotal: bids[0].total,
    bidATotal: roundCurrency((input.bidABase + input.bidAExclusions) * mult),
    bidBTotal: roundCurrency((input.bidBBase + input.bidBExclusions) * mult),
    bidCTotal: roundCurrency((input.bidCBase + input.bidCExclusions) * mult),
    highLowSpread: roundCurrency(spread),
  };
}

// 64. Commercial Real Estate DSCR & Debt Yield
export function calcCreDscrDebtYield(input: {
  annualGrossIncome: number;
  vacancyPct: number;
  annualOpex: number;
  loanAmount: number;
  interestRatePct: number;
  amortYears: number;
}) {
  if (!allFinite(Object.values(input)) || input.loanAmount <= 0 || input.amortYears <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive loan amount and amortization years.' };
  }
  const egi = input.annualGrossIncome * (1 - input.vacancyPct / 100);
  const noi = egi - input.annualOpex;
  const r = (input.interestRatePct / 100) / 12;
  const n = input.amortYears * 12;
  const monthlyAds = r > 0 ? (input.loanAmount * r) / (1 - Math.pow(1 + r, -n)) : input.loanAmount / n;
  const annualDebtService = monthlyAds * 12;
  const dscr = safeDivide(noi, annualDebtService, 0);
  const debtYieldPct = (noi / input.loanAmount) * 100;
  return {
    isValid: true as const,
    effectiveGrossIncome: roundCurrency(egi),
    noi: roundCurrency(noi),
    annualDebtService: roundCurrency(annualDebtService),
    dscr: roundPrecision(dscr, 2),
    debtYieldPct: roundPrecision(debtYieldPct, 2),
    meetsTypical125: dscr >= 1.25,
  };
}

// 65. Landlord Utility Sub-Metering & RUBS Split
export function calcRubsSplit(input: {
  totalMonthlyBill: number;
  commonAreaDeductionPct: number;
  totalBuildingSqFt: number;
  totalBuildingOccupants: number;
  sqFtWeightPct: number; // remainder weighted by occupancy
  unitSqFt: number;
  unitOccupants: number;
}) {
  if (!allFinite(Object.values(input)) || input.totalBuildingSqFt <= 0 || input.totalBuildingOccupants <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive building sq ft and occupant count.' };
  }
  const billablePool = input.totalMonthlyBill * (1 - input.commonAreaDeductionPct / 100);
  const wSqFt = Math.min(1, Math.max(0, input.sqFtWeightPct / 100));
  const wOcc = 1 - wSqFt;
  const unitShareFrac = wSqFt * (input.unitSqFt / input.totalBuildingSqFt) + wOcc * (input.unitOccupants / input.totalBuildingOccupants);
  const unitMonthlyCharge = billablePool * unitShareFrac;
  return {
    isValid: true as const,
    billablePool: roundCurrency(billablePool),
    unitSharePct: roundPrecision(unitShareFrac * 100, 2),
    unitMonthlyCharge: roundCurrency(unitMonthlyCharge),
    unitAnnualCharge: roundCurrency(unitMonthlyCharge * 12),
    landlordCommonCost: roundCurrency(input.totalMonthlyBill - billablePool),
  };
}

// 66. Garage Conversion vs. Detached ADU Cost-Per-Sq-Ft & Payback
export function calcAduVsGaragePayback(input: {
  garageConvCost: number;
  garageConvSqFt: number;
  garageConvMonthlyRent: number;
  detachedAduCost: number;
  detachedAduSqFt: number;
  detachedAduMonthlyRent: number;
  opexAndTaxPct: number;
}) {
  if (!allFinite(Object.values(input)) || input.garageConvSqFt <= 0 || input.detachedAduSqFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive ADU square footages.' };
  }
  const keepFrac = 1 - input.opexAndTaxPct / 100;
  const gNoi = input.garageConvMonthlyRent * 12 * keepFrac;
  const dNoi = input.detachedAduMonthlyRent * 12 * keepFrac;
  const gPayback = gNoi > 0 ? roundPrecision(input.garageConvCost / gNoi, 1) : -1;
  const dPayback = dNoi > 0 ? roundPrecision(input.detachedAduCost / dNoi, 1) : -1;
  return {
    isValid: true as const,
    garageCostPerSqFt: roundCurrency(input.garageConvCost / input.garageConvSqFt),
    detachedCostPerSqFt: roundCurrency(input.detachedAduCost / input.detachedAduSqFt),
    garageAnnualNoi: roundCurrency(gNoi),
    detachedAnnualNoi: roundCurrency(dNoi),
    garagePaybackYrs: gPayback,
    detachedPaybackYrs: dPayback,
    fasterPaybackOption: (gPayback > 0 && (dPayback <= 0 || gPayback <= dPayback)) ? 'Garage Conversion' : 'Detached ADU',
  };
}

// 67. Property Tax Assessment Overvaluation & Appeal Savings
export function calcPropertyTaxAppeal(input: {
  currentAssessedValue: number;
  supportedMarketValue: number;
  assessmentRatioPct: number; // 100% in most states, e.g. 33.33% or 80% in some counties
  taxRateMillOrPct: number; // effective % of assessed value
  appealContingencyFeePct: number;
  filingFeeDollars: number;
}) {
  if (!allFinite(Object.values(input)) || input.currentAssessedValue <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive current assessed value.' };
  }
  const targetAssessed = input.supportedMarketValue * (input.assessmentRatioPct / 100);
  const assessedReduction = Math.max(0, input.currentAssessedValue - targetAssessed);
  const annualTaxSavings = assessedReduction * (input.taxRateMillOrPct / 100);
  const year1Fee = input.filingFeeDollars + annualTaxSavings * (input.appealContingencyFeePct / 100);
  const netYear1Savings = annualTaxSavings - year1Fee;
  const fiveYearSavings = annualTaxSavings * 5 - year1Fee;
  return {
    isValid: true as const,
    targetAssessedValue: roundCurrency(targetAssessed),
    assessedReduction: roundCurrency(assessedReduction),
    annualTaxSavings: roundCurrency(annualTaxSavings),
    year1AppealFee: roundCurrency(year1Fee),
    netYear1Savings: roundCurrency(netYear1Savings),
    fiveYearNetSavings: roundCurrency(fiveYearSavings),
  };
}

// 68. Commercial Roof / Solar Lease NOI & Cap-Rate Valuation Boost
export function calcRoofLeaseCapRate(input: {
  roofAreaSqFt: number;
  annualLeasePerSqFt: number;
  annualOwnerInsuranceMaintCost: number;
  propertyCapRatePct: number;
  leaseTermYears: number;
  annualEscalatorPct: number;
}) {
  if (!allFinite(Object.values(input)) || input.propertyCapRatePct <= 0 || input.roofAreaSqFt <= 0) {
    return { isValid: false as const, errorMessage: 'Enter positive roof area and cap rate %.' };
  }
  const yr1GrossLease = input.roofAreaSqFt * input.annualLeasePerSqFt;
  const yr1NoiAdd = yr1GrossLease - input.annualOwnerInsuranceMaintCost;
  const valuationBoost = yr1NoiAdd / (input.propertyCapRatePct / 100);
  let totalNominalLease = 0;
  for (let y = 0; y < input.leaseTermYears; y++) {
    totalNominalLease += yr1GrossLease * Math.pow(1 + input.annualEscalatorPct / 100, y);
  }
  return {
    isValid: true as const,
    yr1GrossLease: roundCurrency(yr1GrossLease),
    yr1NoiAdd: roundCurrency(yr1NoiAdd),
    valuationBoost: roundCurrency(valuationBoost),
    totalNominalLease: roundCurrency(totalNominalLease),
  };
}

// 69. HOMES / HEAR Home Electrification Rebate & Utility Incentive Stacker
export function calcHomesHearStacker(input: {
  grossProjectCost: number;
  incomeTier: 'below-80-ami' | '80-to-150-ami' | 'above-150-ami';
  heatPumpCost: number;
  hpWaterHeaterCost: number;
  panelUpgradeCost: number;
  wiringUpgradeCost: number;
  inductionRangeCost: number;
  insulationAirSealCost: number;
  homesPerformanceTierRebate: number; // user-entered state program estimate (max $8k typ.)
  utilityRebate: number;
}) {
  if (!allFinite([input.grossProjectCost, input.heatPumpCost, input.hpWaterHeaterCost, input.panelUpgradeCost, input.wiringUpgradeCost, input.inductionRangeCost, input.insulationAirSealCost, input.homesPerformanceTierRebate, input.utilityRebate])) {
    return { isValid: false as const, errorMessage: 'Enter finite non-negative project costs.' };
  }
  // HEAR statutory caps (state-rolled-out via DOE; 100% covered <80% AMI, 50% covered 80–150% AMI, $0 >150% AMI)
  const share = input.incomeTier === 'below-80-ami' ? 1.0 : input.incomeTier === '80-to-150-ami' ? 0.5 : 0;
  const hearRaw =
    Math.min(8000, input.heatPumpCost * share) +
    Math.min(1750, input.hpWaterHeaterCost * share) +
    Math.min(4000, input.panelUpgradeCost * share) +
    Math.min(2500, input.wiringUpgradeCost * share) +
    Math.min(840, input.inductionRangeCost * share) +
    Math.min(1600, input.insulationAirSealCost * share);
  const hearTotal = Math.min(14000, hearRaw);
  const totalStacked = Math.min(input.grossProjectCost, hearTotal + input.homesPerformanceTierRebate + input.utilityRebate);
  const netOutOfPocket = Math.max(0, input.grossProjectCost - totalStacked);
  return {
    isValid: true as const,
    estimatedHearRebate: roundCurrency(hearTotal),
    homesRebateIncluded: roundCurrency(input.homesPerformanceTierRebate),
    utilityRebateIncluded: roundCurrency(input.utilityRebate),
    totalStackedIncentives: roundCurrency(totalStacked),
    netOutOfPocket: roundCurrency(netOutOfPocket),
    effectiveSavingsPct: input.grossProjectCost > 0 ? roundPrecision((totalStacked / input.grossProjectCost) * 100, 1) : 0,
  };
}
