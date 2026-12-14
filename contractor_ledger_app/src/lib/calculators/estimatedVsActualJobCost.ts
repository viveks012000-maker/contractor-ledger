import { MAX_SAFE_CURRENCY, roundCurrency } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type JobCostCategoryId = 'labor' | 'materials' | 'equipment' | 'subcontractors' | 'overhead' | 'other';

export interface EstimatedVsActualCategoryInput {
  id: JobCostCategoryId;
  label: string;
  estimated: number;
  actual: number;
}

export interface EstimatedVsActualInput {
  categories: EstimatedVsActualCategoryInput[];
  estimatedRevenue: number;
  actualRevenue: number;
}

export interface CategoryVarianceResult {
  id: JobCostCategoryId;
  label: string;
  estimated: number;
  actual: number;
  costVariance: number; // actual - estimated (> 0 means cost overrun)
  variancePct: number | null; // null when estimated === 0
  isOverrun: boolean;
}

export interface EstimatedVsActualResult {
  categories: CategoryVarianceResult[];
  estimatedTotalCost: number;
  actualTotalCost: number;
  totalCostVariance: number;
  totalCostVariancePct: number | null;
  estimatedRevenue: number;
  actualRevenue: number;
  revenueVariance: number;
  expectedProfit: number;
  actualProfit: number;
  profitVariance: number;
  expectedMarginPct: number | null;
  actualMarginPct: number | null;
  isActualLoss: boolean;
  overrunCategoriesCount: number;
  isValid: boolean;
  errorMessage?: string;
}

function invalidJobVarianceResult(errorMessage: string): EstimatedVsActualResult {
  return {
    categories: [],
    estimatedTotalCost: 0,
    actualTotalCost: 0,
    totalCostVariance: 0,
    totalCostVariancePct: null,
    estimatedRevenue: 0,
    actualRevenue: 0,
    revenueVariance: 0,
    expectedProfit: 0,
    actualProfit: 0,
    profitVariance: 0,
    expectedMarginPct: null,
    actualMarginPct: null,
    isActualLoss: false,
    overrunCategoriesCount: 0,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 21: Estimated vs. Actual Job Cost Calculator
 * Handles zero-denominator percentages safely (returning null instead of Infinity/0%) and preserves negative profits/losses.
 */
export function calculateEstimatedVsActualJobCost(input: EstimatedVsActualInput): EstimatedVsActualResult {
  const categories = input.categories || [];
  const allValues = [
    input.estimatedRevenue,
    input.actualRevenue,
    ...categories.flatMap(c => [c.estimated, c.actual]),
  ];
  if (hasInvalidFiniteNumbers(allValues, MAX_SAFE_CURRENCY)) {
    return invalidJobVarianceResult('One or more inputs exceed the safe currency range.');
  }
  if (allValues.some(v => v < 0)) {
    return invalidJobVarianceResult('Job cost and revenue amounts cannot be negative.');
  }

  let estimatedTotalRaw = 0;
  let actualTotalRaw = 0;
  let overrunCategoriesCount = 0;

  const categoryResults: CategoryVarianceResult[] = categories.map(cat => {
    const est = roundCurrency(cat.estimated);
    const act = roundCurrency(cat.actual);
    const costVariance = roundCurrency(act - est);
    const isOverrun = costVariance > 0;
    if (isOverrun) overrunCategoriesCount += 1;

    estimatedTotalRaw += est;
    actualTotalRaw += act;

    return {
      id: cat.id,
      label: cat.label,
      estimated: est,
      actual: act,
      costVariance,
      variancePct: est > 0 ? roundCurrency((costVariance / est) * 100) : null,
      isOverrun,
    };
  });

  if (!Number.isFinite(estimatedTotalRaw) || estimatedTotalRaw > MAX_SAFE_CURRENCY || !Number.isFinite(actualTotalRaw) || actualTotalRaw > MAX_SAFE_CURRENCY) {
    return invalidJobVarianceResult('Total job costs exceed the safe currency range.');
  }

  const estimatedTotalCost = roundCurrency(estimatedTotalRaw);
  const actualTotalCost = roundCurrency(actualTotalRaw);
  const totalCostVariance = roundCurrency(actualTotalCost - estimatedTotalCost);
  const totalCostVariancePct = estimatedTotalCost > 0
    ? roundCurrency((totalCostVariance / estimatedTotalCost) * 100)
    : null;

  const estimatedRevenue = roundCurrency(input.estimatedRevenue);
  const actualRevenue = roundCurrency(input.actualRevenue);
  const revenueVariance = roundCurrency(actualRevenue - estimatedRevenue);

  const expectedProfit = roundCurrency(estimatedRevenue - estimatedTotalCost);
  const actualProfit = roundCurrency(actualRevenue - actualTotalCost);
  const profitVariance = roundCurrency(actualProfit - expectedProfit);

  const expectedMarginPct = estimatedRevenue > 0
    ? roundCurrency((expectedProfit / estimatedRevenue) * 100)
    : actualTotalCost === 0 ? null : null;

  const actualMarginPct = actualRevenue > 0
    ? roundCurrency((actualProfit / actualRevenue) * 100)
    : actualTotalCost > 0
      ? -100
      : null;

  return {
    categories: categoryResults,
    estimatedTotalCost,
    actualTotalCost,
    totalCostVariance,
    totalCostVariancePct,
    estimatedRevenue,
    actualRevenue,
    revenueVariance,
    expectedProfit,
    actualProfit,
    profitVariance,
    expectedMarginPct,
    actualMarginPct,
    isActualLoss: actualProfit < 0,
    overrunCategoriesCount,
    isValid: true,
  };
}
