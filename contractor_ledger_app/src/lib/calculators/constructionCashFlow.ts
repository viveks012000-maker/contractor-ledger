import { MAX_SAFE_CURRENCY, roundCurrency } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export interface CashFlowPeriodInput {
  id: string;
  label: string;
  customerDeposits: number;
  progressBillings: number;
  retainageReleased: number;
  payroll: number;
  materials: number;
  subcontractors: number;
  overhead: number;
  otherExpenses: number;
}

export interface ConstructionCashFlowInput {
  startingCashBalance: number;
  retainagePct: number;
  paymentDelayPeriods: 0 | 1 | 2;
  periods: CashFlowPeriodInput[];
}

export interface CashFlowPeriodResult {
  id: string;
  label: string;
  openingBalance: number;
  customerDeposits: number;
  progressCollectionsReceived: number;
  retainageWithheldOnBilled: number;
  retainageReleased: number;
  totalInflows: number;
  totalOutflows: number;
  netCashFlow: number;
  closingBalance: number;
  cumulativeCashFlow: number;
}

export interface ConstructionCashFlowResult {
  periods: CashFlowPeriodResult[];
  startingCashBalance: number;
  endingCashBalance: number;
  lowestCashBalance: number;
  maxProjectedFundingShortage: number; // Working capital credit needed if balance dips below $0
  totalInflows: number;
  totalOutflows: number;
  netCashPositionChange: number;
  totalProgressBilled: number;
  totalRetainageWithheld: number;
  totalRetainageReleased: number;
  uncollectedDelayedReceivables: number;
  isValid: boolean;
  errorMessage?: string;
}

function invalidCashFlowResult(errorMessage: string): ConstructionCashFlowResult {
  return {
    periods: [],
    startingCashBalance: 0,
    endingCashBalance: 0,
    lowestCashBalance: 0,
    maxProjectedFundingShortage: 0,
    totalInflows: 0,
    totalOutflows: 0,
    netCashPositionChange: 0,
    totalProgressBilled: 0,
    totalRetainageWithheld: 0,
    totalRetainageReleased: 0,
    uncollectedDelayedReceivables: 0,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 23: Construction Cash Flow Calculator
 * Models period-by-period cash inflows/outflows, retainage holdbacks, and payment delays separately from accounting profit.
 */
export function calculateConstructionCashFlow(input: ConstructionCashFlowInput): ConstructionCashFlowResult {
  const periods = input.periods || [];
  if (periods.length === 0) {
    return invalidCashFlowResult('Add at least one project period.');
  }

  const allNumbers = [
    input.startingCashBalance,
    input.retainagePct,
    ...periods.flatMap(p => [
      p.customerDeposits,
      p.progressBillings,
      p.retainageReleased,
      p.payroll,
      p.materials,
      p.subcontractors,
      p.overhead,
      p.otherExpenses,
    ]),
  ];

  if (hasInvalidFiniteNumbers(allNumbers, MAX_SAFE_CURRENCY)) {
    return invalidCashFlowResult('One or more inputs exceed the safe currency range.');
  }
  if (input.retainagePct < 0 || input.retainagePct > 100) {
    return invalidCashFlowResult('Retainage rate must be between 0% and 100%.');
  }
  if (periods.some(p =>
    p.customerDeposits < 0 ||
    p.progressBillings < 0 ||
    p.retainageReleased < 0 ||
    p.payroll < 0 ||
    p.materials < 0 ||
    p.subcontractors < 0 ||
    p.overhead < 0 ||
    p.otherExpenses < 0
  )) {
    return invalidCashFlowResult('Period inflows and outflows cannot be negative.');
  }

  const scheduledCollections = new Array<number>(periods.length).fill(0);
  let uncollectedDelayedReceivables = 0;
  let totalProgressBilled = 0;
  let totalRetainageWithheld = 0;
  let totalRetainageReleased = 0;

  for (let i = 0; i < periods.length; i += 1) {
    const billed = roundCurrency(periods[i].progressBillings);
    const withheld = roundCurrency(billed * (input.retainagePct / 100));
    const netCollectible = roundCurrency(billed - withheld);
    totalProgressBilled = roundCurrency(totalProgressBilled + billed);
    totalRetainageWithheld = roundCurrency(totalRetainageWithheld + withheld);
    totalRetainageReleased = roundCurrency(totalRetainageReleased + roundCurrency(periods[i].retainageReleased));

    const collectionIdx = i + input.paymentDelayPeriods;
    if (collectionIdx < periods.length) {
      scheduledCollections[collectionIdx] = roundCurrency(scheduledCollections[collectionIdx] + netCollectible);
    } else {
      uncollectedDelayedReceivables = roundCurrency(uncollectedDelayedReceivables + netCollectible);
    }
  }

  const startingCashBalance = roundCurrency(input.startingCashBalance);
  let runningBalance = startingCashBalance;
  let lowestCashBalance = startingCashBalance;
  let totalInflows = 0;
  let totalOutflows = 0;

  const computedPeriods: CashFlowPeriodResult[] = periods.map((p, idx) => {
    const openingBalance = runningBalance;
    const customerDeposits = roundCurrency(p.customerDeposits);
    const progressCollectionsReceived = scheduledCollections[idx];
    const retainageWithheldOnBilled = roundCurrency(roundCurrency(p.progressBillings) * (input.retainagePct / 100));
    const retainageReleased = roundCurrency(p.retainageReleased);

    const periodInflows = roundCurrency(customerDeposits + progressCollectionsReceived + retainageReleased);
    const periodOutflows = roundCurrency(
      roundCurrency(p.payroll) +
      roundCurrency(p.materials) +
      roundCurrency(p.subcontractors) +
      roundCurrency(p.overhead) +
      roundCurrency(p.otherExpenses)
    );
    const netCashFlow = roundCurrency(periodInflows - periodOutflows);
    const closingBalance = roundCurrency(openingBalance + netCashFlow);
    const cumulativeCashFlow = roundCurrency(closingBalance - startingCashBalance);

    runningBalance = closingBalance;
    if (closingBalance < lowestCashBalance) {
      lowestCashBalance = closingBalance;
    }
    totalInflows = roundCurrency(totalInflows + periodInflows);
    totalOutflows = roundCurrency(totalOutflows + periodOutflows);

    return {
      id: p.id,
      label: p.label,
      openingBalance,
      customerDeposits,
      progressCollectionsReceived,
      retainageWithheldOnBilled,
      retainageReleased,
      totalInflows: periodInflows,
      totalOutflows: periodOutflows,
      netCashFlow,
      closingBalance,
      cumulativeCashFlow,
    };
  });

  const endingCashBalance = runningBalance;
  const maxProjectedFundingShortage = roundCurrency(Math.max(0, -lowestCashBalance));
  const netCashPositionChange = roundCurrency(endingCashBalance - startingCashBalance);

  return {
    periods: computedPeriods,
    startingCashBalance,
    endingCashBalance,
    lowestCashBalance,
    maxProjectedFundingShortage,
    totalInflows,
    totalOutflows,
    netCashPositionChange,
    totalProgressBilled,
    totalRetainageWithheld,
    totalRetainageReleased,
    uncollectedDelayedReceivables,
    isValid: true,
  };
}
