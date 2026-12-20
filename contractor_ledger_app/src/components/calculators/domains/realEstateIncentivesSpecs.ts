import { formatCurrency, formatPercent } from '../../../lib/financial/formatters';
import { num, str, type CalculatorSpec } from '../../../lib/spec/types';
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
} from '../../../lib/calculators/domains/realEstateIncentives';

const TAX_NOTE = {
  title: 'Educational Financial & Tax Estimate — Not CPA or Legal Advice',
  points: [
    'Tax depreciation, property tax appeals, and state rebate caps depend on individual tax filing status, jurisdiction rules, and active program funding.',
  ],
};

export const REAL_ESTATE_SPECS: Record<string, CalculatorSpec> = {
  'brrrr-rehab-refinance-ltv': {
    id: 'brrrr-rehab-refinance-ltv',
    iconName: 'trending',
    headerTitle: 'BRRRR Rehab, Holding Cost & Refinance LTV',
    headerSubtitle: 'Model total cash in (purchase, rehab, hard-money interest, closings), refi pull-out, cash left in deal, and CoC return.',
    exportTitle: 'BRRRR Deal Analysis',
    exportMode: 'planning',
    sections: [
      {
        title: 'Acquisition & Rehab',
        fields: [
          { key: 'purchasePrice', kind: 'currency', label: 'Purchase Price ($)', defaultValue: 185000 },
          { key: 'rehabBudget', kind: 'currency', label: 'Rehab Budget ($)', defaultValue: 55000 },
          { key: 'closingCostsBuy', kind: 'currency', label: 'Buy Closing & Points ($)', defaultValue: 6500 },
          { key: 'hardMoneyRatePct', kind: 'percent', label: 'Hard-Money Interest Rate (%)', defaultValue: 11.5, max: 30 },
          { key: 'rehabMonths', kind: 'number', label: 'Rehab + Seasoning Duration', defaultValue: 6, min: 1, max: 36, unitLabel: 'mo' },
          { key: 'monthlyTaxesInsUtil', kind: 'currency', label: 'Holding Tax/Ins/Util ($/mo)', defaultValue: 650 },
        ],
      },
      {
        title: 'Refinance & Rental',
        fields: [
          { key: 'afterRepairValue', kind: 'currency', label: 'After-Repair Value (ARV $)', defaultValue: 335000 },
          { key: 'refiLtvPct', kind: 'percent', label: 'Refinance LTV (%)', defaultValue: 75, max: 90 },
          { key: 'refiClosingCosts', kind: 'currency', label: 'Refi Closing Costs ($)', defaultValue: 4500 },
          { key: 'refiRatePct', kind: 'percent', label: '30-Yr Refi Rate (%)', defaultValue: 6.75, max: 15 },
          { key: 'monthlyRent', kind: 'currency', label: 'Stabilized Monthly Rent ($)', defaultValue: 2650 },
          { key: 'monthlyOpexPct', kind: 'percent', label: 'OpEx + Vacancy + CapEx (%)', defaultValue: 35, max: 80 },
        ],
      },
    ],
    compute: v => {
      const r = calcBrrrrDeal({
        purchasePrice: num(v, 'purchasePrice'),
        rehabBudget: num(v, 'rehabBudget'),
        closingCostsBuy: num(v, 'closingCostsBuy'),
        hardMoneyRatePct: num(v, 'hardMoneyRatePct'),
        rehabMonths: num(v, 'rehabMonths'),
        monthlyTaxesInsUtil: num(v, 'monthlyTaxesInsUtil'),
        afterRepairValue: num(v, 'afterRepairValue'),
        refiLtvPct: num(v, 'refiLtvPct'),
        refiClosingCosts: num(v, 'refiClosingCosts'),
        monthlyRent: num(v, 'monthlyRent'),
        monthlyOpexPct: num(v, 'monthlyOpexPct'),
        refiRatePct: num(v, 'refiRatePct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.monthlyCashFlow < 0,
        primary: {
          label: 'Cash Left in Deal After Refi',
          currencyValue: r.cashLeftInDeal,
          subLabel: 'Cash-on-Cash Return:',
          subValue: r.infiniteReturn ? 'Infinite (All cash recovered!)' : formatPercent(r.cashOnCashPct),
          subTone: r.monthlyCashFlow >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Monthly Cash Flow', value: formatCurrency(r.monthlyCashFlow) },
          { label: 'Refi Loan Amount', value: formatCurrency(r.refiLoanAmount) },
        ],
        rows: [
          { label: 'Total Project Cash In', value: formatCurrency(r.totalCashIn) },
          { label: 'Holding & Interest Costs', value: formatCurrency(r.holdingCosts) },
          { label: 'Annual Cash Flow', value: formatCurrency(r.annualCashFlow), bold: true },
        ],
      };
    },
  },

  'cost-segregation-bonus-depreciation': {
    id: 'cost-segregation-bonus-depreciation',
    iconName: 'barchart',
    headerTitle: 'Cost Segregation & Bonus Depreciation Tax Shield',
    headerSubtitle: 'Estimate Year-1 incremental tax savings using 100% OBBBA bonus depreciation (post-Jan 19, 2025; editable).',
    safetyBanner: TAX_NOTE,
    exportTitle: 'Cost Segregation Tax Shield',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'depreciableBuildingBasis', kind: 'currency', label: 'Depreciable Building Basis ($)', hint: 'Exclude land value!', defaultValue: 1000000 },
          { key: 'propertyClassYears', kind: 'toggle', label: 'Property Class', defaultValue: '27.5', options: [
            { value: '27.5', label: 'Residential (27.5 yr)' },
            { value: '39', label: 'Commercial (39 yr)' },
          ] },
          { key: 'reclassifiedShortLifePct', kind: 'percent', label: 'Reclassified to 5/7/15-Yr (%)', hint: 'Typical engineering range 15–30%', defaultValue: 22, max: 60 },
          { key: 'bonusDepreciationPct', kind: 'percent', label: 'Bonus Depreciation Rate (%)', hint: '100% permanent post-Jan 19, 2025 (OBBBA)', defaultValue: 100, max: 100 },
          { key: 'marginalTaxRatePct', kind: 'percent', label: 'Combined Marginal Tax Rate (%)', defaultValue: 35, max: 55 },
          { key: 'studyFee', kind: 'currency', label: 'Engineering Study Fee ($)', defaultValue: 6500 },
        ],
      },
    ],
    compute: v => {
      const r = calcCostSegregation({
        depreciableBuildingBasis: num(v, 'depreciableBuildingBasis'),
        propertyClassYears: str(v, 'propertyClassYears') === '39' ? 39 : 27.5,
        reclassifiedShortLifePct: num(v, 'reclassifiedShortLifePct'),
        bonusDepreciationPct: num(v, 'bonusDepreciationPct'),
        marginalTaxRatePct: num(v, 'marginalTaxRatePct'),
        studyFee: num(v, 'studyFee'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Year-1 Tax Shield Savings',
          currencyValue: r.firstYearTaxShield,
          subLabel: 'Net Benefit After Study Fee:',
          subValue: `${formatCurrency(r.netBenefitAfterFee)} (${r.feeRoiMultiple}× fee)`,
          subTone: r.netBenefitAfterFee >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Cost Seg Yr-1 Deduction', value: formatCurrency(r.costSegTotalYr1) },
          { label: 'Incremental Yr-1 Ded.', value: formatCurrency(r.incrementalYr1Deduction) },
        ],
        rows: [
          { label: 'Straight-Line Baseline Yr-1', value: formatCurrency(r.straightLineBaselineYr1) },
        ],
      };
    },
  },

  'str-seasonality-net-yield': {
    id: 'str-seasonality-net-yield',
    iconName: 'calendar',
    headerTitle: 'Short-Term Rental Seasonality & Net Yield',
    headerSubtitle: 'Model peak vs. off-peak occupancy, turnover cleaning expenses, platform fees, and net unlevered yield.',
    exportTitle: 'STR Net Yield Analysis',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'totalInvestmentBasis', kind: 'currency', label: 'All-In Property Basis ($)', defaultValue: 450000 },
          { key: 'annualFixedOpex', kind: 'currency', label: 'Annual Fixed OpEx ($/yr)', hint: 'Taxes, ins, HOA, utilities, internet', defaultValue: 18500 },
          { key: 'peakNights', kind: 'number', label: 'Peak Nights Booked / Yr', defaultValue: 130, min: 0, max: 365, step: 1 },
          { key: 'peakAdr', kind: 'currency', label: 'Peak Avg Daily Rate ($)', defaultValue: 310 },
          { key: 'offPeakNights', kind: 'number', label: 'Off-Peak Nights Booked / Yr', defaultValue: 90, min: 0, max: 365, step: 1 },
          { key: 'offPeakAdr', kind: 'currency', label: 'Off-Peak Avg Daily Rate ($)', defaultValue: 185 },
          { key: 'avgStayNights', kind: 'number', label: 'Avg Stay Length', defaultValue: 3, min: 1, step: 0.5, unitLabel: 'nights' },
          { key: 'platformFeePct', kind: 'percent', label: 'Platform / Mgmt Fee (%)', defaultValue: 15, max: 50 },
          { key: 'cleaningCostPerTurn', kind: 'currency', label: 'Cleaner Cost / Turn ($)', defaultValue: 160 },
          { key: 'guestCleaningFeeCollected', kind: 'currency', label: 'Guest Cleaning Fee ($)', defaultValue: 150 },
        ],
      },
    ],
    compute: v => {
      const r = calcStrNetYield({
        totalInvestmentBasis: num(v, 'totalInvestmentBasis'),
        peakNights: num(v, 'peakNights'),
        peakAdr: num(v, 'peakAdr'),
        offPeakNights: num(v, 'offPeakNights'),
        offPeakAdr: num(v, 'offPeakAdr'),
        avgStayNights: num(v, 'avgStayNights'),
        cleaningCostPerTurn: num(v, 'cleaningCostPerTurn'),
        guestCleaningFeeCollected: num(v, 'guestCleaningFeeCollected'),
        platformFeePct: num(v, 'platformFeePct'),
        annualFixedOpex: num(v, 'annualFixedOpex'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Net Unlevered Yield (Cap Rate)',
          textValue: `${r.netYieldPct}%`,
          subLabel: 'Annual NOI:',
          subValue: formatCurrency(r.annualNoi),
          subTone: r.annualNoi >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Gross Revenue', value: formatCurrency(r.grossRevenue) },
          { label: 'Occupancy / RevPAR', value: `${r.occupancyPct}%`, note: formatCurrency(r.revPar) },
        ],
        rows: [
          { label: 'Estimated Annual Turnovers', value: `${r.turnovers} turns` },
        ],
      };
    },
  },

  'subcontractor-bid-leveling': {
    id: 'subcontractor-bid-leveling',
    iconName: 'scale',
    headerTitle: 'Subcontractor Bid Leveling & Scope-Gap Comparison',
    headerSubtitle: 'Add missing scope exclusions and contingency evenly across up to 3 subcontractor bids for true apples-to-apples leveling.',
    exportTitle: 'Subcontractor Bid Leveling',
    exportMode: 'quote',
    sections: [
      {
        fields: [
          { key: 'bidABase', kind: 'currency', label: 'Bid A Base Price ($)', defaultValue: 42000 },
          { key: 'bidAExclusions', kind: 'currency', label: 'Bid A Missing Scope ($)', defaultValue: 5500 },
          { key: 'bidBBase', kind: 'currency', label: 'Bid B Base Price ($)', defaultValue: 45500 },
          { key: 'bidBExclusions', kind: 'currency', label: 'Bid B Missing Scope ($)', defaultValue: 800 },
          { key: 'bidCBase', kind: 'currency', label: 'Bid C Base Price ($)', defaultValue: 48200 },
          { key: 'bidCExclusions', kind: 'currency', label: 'Bid C Missing Scope ($)', defaultValue: 0 },
          { key: 'contingencyPct', kind: 'percent', label: 'Uniform Scope Contingency (%)', defaultValue: 5, max: 30, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcSubBidLeveling({
        bidABase: num(v, 'bidABase'),
        bidAExclusions: num(v, 'bidAExclusions'),
        bidBBase: num(v, 'bidBBase'),
        bidBExclusions: num(v, 'bidBExclusions'),
        bidCBase: num(v, 'bidCBase'),
        bidCExclusions: num(v, 'bidCExclusions'),
        contingencyPct: num(v, 'contingencyPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: `Lowest Leveled Bid: ${r.lowestBidName}`,
          currencyValue: r.lowestAdjustedTotal,
          subLabel: 'High-to-Low Spread:',
          subValue: formatCurrency(r.highLowSpread),
        },
        rows: [
          { label: 'Bid A Adjusted Total', value: formatCurrency(r.bidATotal) },
          { label: 'Bid B Adjusted Total', value: formatCurrency(r.bidBTotal) },
          { label: 'Bid C Adjusted Total', value: formatCurrency(r.bidCTotal) },
        ],
        exportFinalPrice: r.lowestAdjustedTotal,
      };
    },
  },

  'commercial-cre-dscr-debt-yield': {
    id: 'commercial-cre-dscr-debt-yield',
    iconName: 'building',
    headerTitle: 'Commercial Real Estate DSCR & Debt Yield',
    headerSubtitle: 'Check Debt Service Coverage Ratio (typical 1.25× lender threshold) and Debt Yield for commercial mortgages.',
    exportTitle: 'CRE DSCR & Debt Yield',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'annualGrossIncome', kind: 'currency', label: 'Gross Potential Income ($/yr)', defaultValue: 260000 },
          { key: 'vacancyPct', kind: 'percent', label: 'Vacancy & Credit Loss (%)', defaultValue: 7, max: 50 },
          { key: 'annualOpex', kind: 'currency', label: 'Annual Operating Expenses ($/yr)', defaultValue: 82000 },
          { key: 'loanAmount', kind: 'currency', label: 'Proposed Loan Amount ($)', defaultValue: 1400000 },
          { key: 'interestRatePct', kind: 'percent', label: 'Interest Rate (%)', defaultValue: 6.85, max: 20 },
          { key: 'amortYears', kind: 'number', label: 'Amortization', defaultValue: 25, min: 5, max: 40, step: 1, unitLabel: 'yrs' },
        ],
      },
    ],
    compute: v => {
      const r = calcCreDscrDebtYield({
        annualGrossIncome: num(v, 'annualGrossIncome'),
        vacancyPct: num(v, 'vacancyPct'),
        annualOpex: num(v, 'annualOpex'),
        loanAmount: num(v, 'loanAmount'),
        interestRatePct: num(v, 'interestRatePct'),
        amortYears: num(v, 'amortYears'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.meetsTypical125,
        primary: {
          label: 'DSCR (NOI ÷ Debt Service)',
          textValue: `${r.dscr}×`,
          subLabel: 'Typical 1.25× Threshold:',
          subValue: r.meetsTypical125 ? 'MEETS (≥1.25×)' : 'BELOW 1.25×',
          subTone: r.meetsTypical125 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Debt Yield', value: `${r.debtYieldPct}%` },
          { label: 'Annual NOI', value: formatCurrency(r.noi) },
        ],
        rows: [
          { label: 'Effective Gross Income', value: formatCurrency(r.effectiveGrossIncome) },
          { label: 'Annual Debt Service', value: formatCurrency(r.annualDebtService) },
        ],
      };
    },
  },

  'landlord-utility-rubs-split': {
    id: 'landlord-utility-rubs-split',
    iconName: 'receipt',
    headerTitle: 'Landlord Utility Sub-Metering & RUBS Split',
    headerSubtitle: 'Allocate master-metered water, trash, or gas bills using weighted square footage and occupancy minus common-area deduction.',
    exportTitle: 'RUBS Utility Allocation',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'totalMonthlyBill', kind: 'currency', label: 'Master Monthly Utility Bill ($)', defaultValue: 1850 },
          { key: 'commonAreaDeductionPct', kind: 'percent', label: 'Common-Area Deduction (%)', defaultValue: 10, max: 50 },
          { key: 'totalBuildingSqFt', kind: 'number', label: 'Total Building Rentable Area', defaultValue: 8400, min: 100, unitLabel: 'sq ft' },
          { key: 'totalBuildingOccupants', kind: 'number', label: 'Total Occupants in Building', defaultValue: 18, min: 1, step: 1 },
          { key: 'sqFtWeightPct', kind: 'percent', label: 'Square Footage Weight (%)', hint: 'Remainder weighted by occupancy', defaultValue: 50, max: 100, colSpan: 2 },
          { key: 'unitSqFt', kind: 'number', label: 'Target Unit Sq Ft', defaultValue: 1050, min: 50, unitLabel: 'sq ft' },
          { key: 'unitOccupants', kind: 'number', label: 'Target Unit Occupants', defaultValue: 2, min: 0, step: 1 },
        ],
      },
    ],
    compute: v => {
      const r = calcRubsSplit({
        totalMonthlyBill: num(v, 'totalMonthlyBill'),
        commonAreaDeductionPct: num(v, 'commonAreaDeductionPct'),
        totalBuildingSqFt: num(v, 'totalBuildingSqFt'),
        totalBuildingOccupants: num(v, 'totalBuildingOccupants'),
        sqFtWeightPct: num(v, 'sqFtWeightPct'),
        unitSqFt: num(v, 'unitSqFt'),
        unitOccupants: num(v, 'unitOccupants'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Target Unit Monthly Charge',
          currencyValue: r.unitMonthlyCharge,
          subLabel: 'Unit Share of Billable Pool:',
          subValue: `${r.unitSharePct}%`,
        },
        subKpis: [
          { label: 'Annual Unit Estimate', value: formatCurrency(r.unitAnnualCharge) },
          { label: 'Common Area Kept', value: formatCurrency(r.landlordCommonCost) },
        ],
        rows: [
          { label: 'Total Billable Tenant Pool', value: formatCurrency(r.billablePool) },
        ],
        exportAssumptions: ['Verify local/state landlord-tenant RUBS disclosure laws before billing tenants.'],
      };
    },
  },

  'garage-conversion-vs-detached-adu': {
    id: 'garage-conversion-vs-detached-adu',
    iconName: 'home',
    headerTitle: 'Garage Conversion vs. Detached ADU Payback',
    headerSubtitle: 'Compare build cost per sq ft, net annual rental NOI, and simple payback period side-by-side.',
    exportTitle: 'Garage Conversion vs. ADU',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'garageConvCost', kind: 'currency', label: 'Garage Conversion Cost ($)', defaultValue: 95000 },
          { key: 'garageConvSqFt', kind: 'number', label: 'Garage Conversion Area', defaultValue: 450, min: 100, unitLabel: 'sq ft' },
          { key: 'garageConvMonthlyRent', kind: 'currency', label: 'Garage ADU Rent ($/mo)', defaultValue: 1850 },
          { key: 'detachedAduCost', kind: 'currency', label: 'Detached ADU Build Cost ($)', defaultValue: 245000 },
          { key: 'detachedAduSqFt', kind: 'number', label: 'Detached ADU Area', defaultValue: 750, min: 150, unitLabel: 'sq ft' },
          { key: 'detachedAduMonthlyRent', kind: 'currency', label: 'Detached ADU Rent ($/mo)', defaultValue: 2800 },
          { key: 'opexAndTaxPct', kind: 'percent', label: 'OpEx, Tax & Vacancy (%)', defaultValue: 25, max: 70, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcAduVsGaragePayback({
        garageConvCost: num(v, 'garageConvCost'),
        garageConvSqFt: num(v, 'garageConvSqFt'),
        garageConvMonthlyRent: num(v, 'garageConvMonthlyRent'),
        detachedAduCost: num(v, 'detachedAduCost'),
        detachedAduSqFt: num(v, 'detachedAduSqFt'),
        detachedAduMonthlyRent: num(v, 'detachedAduMonthlyRent'),
        opexAndTaxPct: num(v, 'opexAndTaxPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Faster Simple Payback',
          textValue: r.fasterPaybackOption,
          subLabel: 'Garage / Detached Payback:',
          subValue: `${r.garagePaybackYrs} yrs / ${r.detachedPaybackYrs} yrs`,
        },
        subKpis: [
          { label: 'Garage $/sq ft', value: formatCurrency(r.garageCostPerSqFt) },
          { label: 'Detached $/sq ft', value: formatCurrency(r.detachedCostPerSqFt) },
        ],
        rows: [
          { label: 'Garage Annual NOI', value: formatCurrency(r.garageAnnualNoi) },
          { label: 'Detached ADU Annual NOI', value: formatCurrency(r.detachedAnnualNoi) },
        ],
      };
    },
  },

  'property-tax-appeal-savings': {
    id: 'property-tax-appeal-savings',
    iconName: 'scale',
    headerTitle: 'Property Tax Assessment Overvaluation & Appeal',
    headerSubtitle: 'Estimate annual and 5-year net property tax savings after filing and contingency fees.',
    safetyBanner: TAX_NOTE,
    exportTitle: 'Property Tax Appeal Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'currentAssessedValue', kind: 'currency', label: 'Current Assessed Value ($)', defaultValue: 520000 },
          { key: 'supportedMarketValue', kind: 'currency', label: 'Supported Comp Market Value ($)', defaultValue: 445000 },
          { key: 'assessmentRatioPct', kind: 'percent', label: 'County Assessment Ratio (%)', hint: '100% in most counties', defaultValue: 100, max: 100 },
          { key: 'taxRateMillOrPct', kind: 'percent', label: 'Effective Tax Rate (%)', defaultValue: 1.4, max: 10 },
          { key: 'appealContingencyFeePct', kind: 'percent', label: 'Representative Fee (% Yr-1)', defaultValue: 25, max: 60 },
          { key: 'filingFeeDollars', kind: 'currency', label: 'Filing / Appraisal Fee ($)', defaultValue: 250 },
        ],
      },
    ],
    compute: v => {
      const r = calcPropertyTaxAppeal({
        currentAssessedValue: num(v, 'currentAssessedValue'),
        supportedMarketValue: num(v, 'supportedMarketValue'),
        assessmentRatioPct: num(v, 'assessmentRatioPct'),
        taxRateMillOrPct: num(v, 'taxRateMillOrPct'),
        appealContingencyFeePct: num(v, 'appealContingencyFeePct'),
        filingFeeDollars: num(v, 'filingFeeDollars'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Net 5-Year Appeal Savings',
          currencyValue: r.fiveYearNetSavings,
          subLabel: 'Annual Gross Tax Reduction:',
          subValue: formatCurrency(r.annualTaxSavings),
          subTone: r.annualTaxSavings > 0 ? 'positive' : 'neutral',
        },
        subKpis: [
          { label: 'Net Year-1 Savings', value: formatCurrency(r.netYear1Savings) },
          { label: 'Assessed Reduction', value: formatCurrency(r.assessedReduction) },
        ],
        rows: [
          { label: 'Year-1 Appeal Fee Total', value: formatCurrency(r.year1AppealFee) },
        ],
      };
    },
  },

  'commercial-roof-solar-lease-cap-rate': {
    id: 'commercial-roof-solar-lease-cap-rate',
    iconName: 'building',
    headerTitle: 'Commercial Roof / Solar Lease NOI & Cap-Rate Boost',
    headerSubtitle: 'Capitalize annual rooftop lease NOI into incremental building equity value and multi-year lease cash flow.',
    exportTitle: 'Roof Solar Lease Valuation',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'roofAreaSqFt', kind: 'number', label: 'Leasable Roof Area', defaultValue: 40000, min: 1000, unitLabel: 'sq ft' },
          { key: 'annualLeasePerSqFt', kind: 'currency', label: 'Annual Lease Rate ($/sq ft-yr)', defaultValue: 0.65 },
          { key: 'annualOwnerInsuranceMaintCost', kind: 'currency', label: 'Owner Ins/Maint Add ($/yr)', defaultValue: 2500 },
          { key: 'propertyCapRatePct', kind: 'percent', label: 'Property Cap Rate (%)', defaultValue: 6.5, min: 1, max: 20 },
          { key: 'leaseTermYears', kind: 'number', label: 'Lease Term', defaultValue: 20, min: 1, max: 40, step: 1, unitLabel: 'yrs' },
          { key: 'annualEscalatorPct', kind: 'percent', label: 'Annual Escalator (%)', defaultValue: 2, max: 10 },
        ],
      },
    ],
    compute: v => {
      const r = calcRoofLeaseCapRate({
        roofAreaSqFt: num(v, 'roofAreaSqFt'),
        annualLeasePerSqFt: num(v, 'annualLeasePerSqFt'),
        annualOwnerInsuranceMaintCost: num(v, 'annualOwnerInsuranceMaintCost'),
        propertyCapRatePct: num(v, 'propertyCapRatePct'),
        leaseTermYears: num(v, 'leaseTermYears'),
        annualEscalatorPct: num(v, 'annualEscalatorPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Cap-Rate Valuation Boost',
          currencyValue: r.valuationBoost,
          subLabel: 'Year-1 Incremental NOI:',
          subValue: `${formatCurrency(r.yr1NoiAdd)}/yr`,
          subTone: r.yr1NoiAdd >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Yr-1 Gross Lease', value: formatCurrency(r.yr1GrossLease) },
          { label: 'Nominal Term Revenue', value: formatCurrency(r.totalNominalLease) },
        ],
      };
    },
  },

  'homes-hear-rebate-stacker': {
    id: 'homes-hear-rebate-stacker',
    iconName: 'percent',
    headerTitle: 'HOMES / HEAR Electrification Rebate Stacker',
    headerSubtitle: 'Model statutory HEAR appliance caps ($14k max, state-rolled-out), HOMES performance tier, and utility rebates.',
    safetyBanner: {
      title: 'State-by-State Availability Notice (2026)',
      points: [
        'HOMES and HEAR are administered individually by DOE-approved State Energy Offices — verify live program launch status and AMI income limits in your zip code.',
      ],
    },
    exportTitle: 'HOMES / HEAR Rebate Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'incomeTier', kind: 'select', label: 'Household Income Tier (% Area Median)', defaultValue: '80-to-150-ami', colSpan: 2, options: [
            { value: 'below-80-ami', label: '< 80% AMI (Up to 100% of HEAR caps)' },
            { value: '80-to-150-ami', label: '80% – 150% AMI (Up to 50% of cost within caps)' },
            { value: 'above-150-ami', label: '> 150% AMI ($0 HEAR; check HOMES / utility)' },
          ] },
          { key: 'grossProjectCost', kind: 'currency', label: 'Total Project Cost ($)', defaultValue: 26000 },
          { key: 'heatPumpCost', kind: 'currency', label: 'Heat Pump HVAC ($8k cap)', defaultValue: 14000 },
          { key: 'hpWaterHeaterCost', kind: 'currency', label: 'Heat Pump Water Heater ($1,750)', defaultValue: 3800 },
          { key: 'panelUpgradeCost', kind: 'currency', label: 'Electrical Panel ($4k cap)', defaultValue: 4000 },
          { key: 'wiringUpgradeCost', kind: 'currency', label: 'Wiring Upgrade ($2.5k cap)', defaultValue: 1500 },
          { key: 'inductionRangeCost', kind: 'currency', label: 'Induction Range ($840 cap)', defaultValue: 2200 },
          { key: 'insulationAirSealCost', kind: 'currency', label: 'Insulation / Air Seal ($1.6k cap)', defaultValue: 0 },
          { key: 'homesPerformanceTierRebate', kind: 'currency', label: 'HOMES Est. Rebate ($)', defaultValue: 0 },
          { key: 'utilityRebate', kind: 'currency', label: 'Local Utility Rebate ($)', defaultValue: 1500, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcHomesHearStacker({
        grossProjectCost: num(v, 'grossProjectCost'),
        incomeTier: str(v, 'incomeTier') as 'below-80-ami' | '80-to-150-ami' | 'above-150-ami',
        heatPumpCost: num(v, 'heatPumpCost'),
        hpWaterHeaterCost: num(v, 'hpWaterHeaterCost'),
        panelUpgradeCost: num(v, 'panelUpgradeCost'),
        wiringUpgradeCost: num(v, 'wiringUpgradeCost'),
        inductionRangeCost: num(v, 'inductionRangeCost'),
        insulationAirSealCost: num(v, 'insulationAirSealCost'),
        homesPerformanceTierRebate: num(v, 'homesPerformanceTierRebate'),
        utilityRebate: num(v, 'utilityRebate'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Net Out-of-Pocket After Stack',
          currencyValue: r.netOutOfPocket,
          subLabel: 'Total Stacked Incentives:',
          subValue: `${formatCurrency(r.totalStackedIncentives)} (${formatPercent(r.effectiveSavingsPct)})`,
          subTone: 'positive',
        },
        subKpis: [
          { label: 'HEAR Cap Estimate', value: formatCurrency(r.estimatedHearRebate) },
          { label: 'HOMES + Utility', value: formatCurrency(r.homesRebateIncluded + r.utilityRebateIncluded) },
        ],
      };
    },
  },
};
