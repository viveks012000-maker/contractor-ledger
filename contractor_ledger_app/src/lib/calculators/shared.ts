import { MAX_SAFE_CURRENCY, roundCurrency, safeDivide } from '../financial/formatters';
import type { OverheadMode } from '../financial/types';

export interface MarginPricingSummary {
  directCost: number;
  allocatedOverhead: number;
  totalCost: number;
  sellingPrice: number;
  profit: number;
  actualMarginPct: number;
  markupEquivalentPct: number;
  isValid: boolean;
  errorMessage?: string;
}

export function hasInvalidFiniteNumbers(values: number[], maxAbs = MAX_SAFE_CURRENCY): boolean {
  return values.some(v => !Number.isFinite(v) || Math.abs(v) > maxAbs);
}

export function computeOverheadAndPrice(params: {
  directCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}): MarginPricingSummary {
  const { directCost, overheadMode, overheadValue, targetMarginPct } = params;

  if (
    hasInvalidFiniteNumbers([directCost, overheadValue, targetMarginPct]) ||
    directCost < 0 ||
    overheadValue < 0
  ) {
    return {
      directCost: 0,
      allocatedOverhead: 0,
      totalCost: 0,
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'Costs and overhead values must be non-negative finite numbers within range.',
    };
  }

  if (targetMarginPct < 0) {
    return {
      directCost: roundCurrency(directCost),
      allocatedOverhead: 0,
      totalCost: roundCurrency(directCost),
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'Target margin cannot be negative.',
    };
  }

  if (targetMarginPct >= 100) {
    return {
      directCost: roundCurrency(directCost),
      allocatedOverhead: 0,
      totalCost: roundCurrency(directCost),
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'Target margin must be strictly less than 100%.',
    };
  }

  const safeDirect = roundCurrency(directCost);
  const rawOverhead = overheadMode === 'percentage'
    ? safeDirect * (overheadValue / 100)
    : overheadValue;

  if (!Number.isFinite(rawOverhead) || rawOverhead > MAX_SAFE_CURRENCY) {
    return {
      directCost: safeDirect,
      allocatedOverhead: 0,
      totalCost: safeDirect,
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'Allocated overhead exceeds the safe currency range.',
    };
  }

  const allocatedOverhead = roundCurrency(rawOverhead);
  const rawTotalCost = safeDirect + allocatedOverhead;
  if (!Number.isFinite(rawTotalCost) || rawTotalCost > MAX_SAFE_CURRENCY) {
    return {
      directCost: safeDirect,
      allocatedOverhead,
      totalCost: 0,
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'Total job cost exceeds the safe currency range.',
    };
  }

  const totalCost = roundCurrency(rawTotalCost);

  if (totalCost === 0) {
    return {
      directCost: 0,
      allocatedOverhead: 0,
      totalCost: 0,
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: targetMarginPct,
      markupEquivalentPct: 0,
      isValid: true,
    };
  }

  const rawSellingPrice = totalCost / (1 - targetMarginPct / 100);
  if (!Number.isFinite(rawSellingPrice) || rawSellingPrice > MAX_SAFE_CURRENCY) {
    return {
      directCost: safeDirect,
      allocatedOverhead,
      totalCost,
      sellingPrice: 0,
      profit: 0,
      actualMarginPct: 0,
      markupEquivalentPct: 0,
      isValid: false,
      errorMessage: 'The target margin produces a price outside the safe currency range.',
    };
  }

  const sellingPrice = roundCurrency(rawSellingPrice);
  const profit = roundCurrency(sellingPrice - totalCost);
  const actualMarginPct = roundCurrency(safeDivide(profit, sellingPrice, 0) * 100);
  const markupEquivalentPct = roundCurrency(safeDivide(profit, totalCost, 0) * 100);

  return {
    directCost: safeDirect,
    allocatedOverhead,
    totalCost,
    sellingPrice,
    profit,
    actualMarginPct,
    markupEquivalentPct,
    isValid: true,
  };
}
