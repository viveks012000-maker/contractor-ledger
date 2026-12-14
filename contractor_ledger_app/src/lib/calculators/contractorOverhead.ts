import { MAX_SAFE_CURRENCY, roundCurrency, safeDivide } from '../financial/formatters';
import type { CurrencyBreakdownItem } from '../financial/types';
import { hasInvalidFiniteNumbers } from './shared';

export type ExpenseFrequency = 'monthly' | 'annual';

export interface OverheadExpenseItem {
  id: string;
  label: string;
  amount: number;
  frequency: ExpenseFrequency;
}

export interface ContractorOverheadInput {
  expenses: OverheadExpenseItem[];
  annualBillableHours: number;
  annualRevenue: number;
}

export interface NormalizedOverheadExpense extends OverheadExpenseItem {
  annualAmount: number;
  monthlyAmount: number;
  pctOfTotal: number;
}

export interface ContractorOverheadResult {
  normalizedExpenses: NormalizedOverheadExpense[];
  totalAnnualOverhead: number;
  totalMonthlyOverhead: number;
  overheadPerBillableHour: number;
  overheadPctOfRevenue: number | null;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidOverheadResult(errorMessage: string): ContractorOverheadResult {
  return {
    normalizedExpenses: [],
    totalAnnualOverhead: 0,
    totalMonthlyOverhead: 0,
    overheadPerBillableHour: 0,
    overheadPctOfRevenue: null,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 15: Contractor Overhead Calculator
 * Aggregates indirect business expenses (never direct job labor/materials) and calculates hourly recovery and revenue share.
 */
export function calculateContractorOverhead(input: ContractorOverheadInput): ContractorOverheadResult {
  const expenses = input.expenses || [];
  if (hasInvalidFiniteNumbers([input.annualBillableHours, input.annualRevenue, ...expenses.map(e => e.amount)], MAX_SAFE_CURRENCY)) {
    return invalidOverheadResult('One or more inputs exceed the supported calculation range.');
  }
  if (expenses.some(e => e.amount < 0)) {
    return invalidOverheadResult('Overhead expense amounts cannot be negative.');
  }
  if (input.annualBillableHours <= 0) {
    return invalidOverheadResult('Expected annual billable hours must be greater than zero.');
  }
  if (input.annualRevenue < 0) {
    return invalidOverheadResult('Annual revenue cannot be negative.');
  }

  let totalAnnualOverheadRaw = 0;
  const computedRows = expenses.map(item => {
    const annualRaw = item.frequency === 'monthly' ? item.amount * 12 : item.amount;
    const annualAmount = roundCurrency(annualRaw);
    const monthlyAmount = roundCurrency(annualRaw / 12);
    totalAnnualOverheadRaw += annualAmount;
    return {
      ...item,
      annualAmount,
      monthlyAmount,
    };
  });

  if (!Number.isFinite(totalAnnualOverheadRaw) || totalAnnualOverheadRaw > MAX_SAFE_CURRENCY) {
    return invalidOverheadResult('Total annual overhead exceeds the safe currency range.');
  }

  const totalAnnualOverhead = roundCurrency(totalAnnualOverheadRaw);
  const totalMonthlyOverhead = roundCurrency(totalAnnualOverhead / 12);
  const overheadPerBillableHour = roundCurrency(safeDivide(totalAnnualOverhead, input.annualBillableHours, 0));
  const overheadPctOfRevenue = input.annualRevenue > 0
    ? roundCurrency((totalAnnualOverhead / input.annualRevenue) * 100)
    : null;

  const normalizedExpenses: NormalizedOverheadExpense[] = computedRows.map(row => ({
    ...row,
    pctOfTotal: totalAnnualOverhead > 0 ? roundCurrency((row.annualAmount / totalAnnualOverhead) * 100) : 0,
  }));

  const chartColors = [
    'var(--color-chart-labor)',
    'var(--color-chart-materials)',
    'var(--color-chart-overhead)',
    'var(--color-chart-burden)',
    'var(--color-chart-other)',
  ];
  const breakdown: CurrencyBreakdownItem[] = normalizedExpenses
    .filter(item => item.annualAmount > 0)
    .slice(0, 5)
    .map((item, idx) => ({
      id: item.id,
      label: item.label,
      amount: item.annualAmount,
      percentageOfTotal: item.pctOfTotal,
      color: chartColors[idx % chartColors.length],
    }));

  return {
    normalizedExpenses,
    totalAnnualOverhead,
    totalMonthlyOverhead,
    overheadPerBillableHour,
    overheadPctOfRevenue,
    breakdown,
    isValid: true,
  };
}
