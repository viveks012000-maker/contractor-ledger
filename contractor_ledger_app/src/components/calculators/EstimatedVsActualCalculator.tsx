import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  calculateEstimatedVsActualJobCost,
  type EstimatedVsActualCategoryInput,
} from '../../lib/calculators/estimatedVsActualJobCost';
import { formatCurrency, formatPercent } from '../../lib/financial/formatters';

const INITIAL_CATEGORIES: EstimatedVsActualCategoryInput[] = [
  { id: 'labor', label: 'Direct Labor & Burden', estimated: 6000, actual: 6900 },
  { id: 'materials', label: 'Materials & Supplies', estimated: 4500, actual: 4300 },
  { id: 'equipment', label: 'Equipment & Rentals', estimated: 800, actual: 1050 },
  { id: 'subcontractors', label: 'Subcontractors', estimated: 3200, actual: 3200 },
  { id: 'overhead', label: 'Allocated Overhead', estimated: 1500, actual: 1650 },
  { id: 'other', label: 'Permits, Disposal & Other', estimated: 500, actual: 450 },
];

export const EstimatedVsActualCalculator: React.FC = () => {
  const [categories, setCategories] = useState<EstimatedVsActualCategoryInput[]>(INITIAL_CATEGORIES);
  const [estimatedRevenue, setEstimatedRevenue] = useState(22000);
  const [actualRevenue, setActualRevenue] = useState(22000);

  const result = calculateEstimatedVsActualJobCost({
    categories,
    estimatedRevenue,
    actualRevenue,
  });

  const updateCat = (id: string, field: 'estimated' | 'actual', val: number) => {
    setCategories(prev => prev.map(c => (c.id === id ? { ...c, [field]: val } : c)));
  };

  const handleReset = () => {
    setCategories(INITIAL_CATEGORIES);
    setEstimatedRevenue(22000);
    setActualRevenue(22000);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="barchart"
        title="Estimated vs. Actual Job Cost Variance"
        subtitle="Audit budget vs. actual spend by cost category and track realized gross profit and margin erosion."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-8 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Estimated Contract Revenue ($)" value={estimatedRevenue} onChange={setEstimatedRevenue} id="eva-est-rev" />
            <CurrencyInput label="Actual Billed Revenue ($)" hint="Includes approved change orders" value={actualRevenue} onChange={setActualRevenue} id="eva-act-rev" />
          </div>

          <div className="rounded-lg border border-border-default overflow-hidden">
            <div className="bg-canvas px-4 py-2.5 border-b border-border-default grid grid-cols-12 gap-2 text-xs font-bold text-text-secondary uppercase tracking-wider">
              <span className="col-span-12 sm:col-span-4">Cost Category</span>
              <span className="col-span-4 sm:col-span-3 text-right">Estimated</span>
              <span className="col-span-4 sm:col-span-3 text-right">Actual</span>
              <span className="col-span-4 sm:col-span-2 text-right">Variance</span>
            </div>
            <div className="divide-y divide-border-default bg-surface">
              {categories.map((cat, idx) => {
                const rowRes = result.categories[idx];
                return (
                  <div key={cat.id} className="p-3.5 grid grid-cols-12 gap-2 items-center">
                    <span className="col-span-12 sm:col-span-4 text-xs sm:text-sm font-semibold text-text-primary">
                      {cat.label}
                    </span>
                    <div className="col-span-4 sm:col-span-3">
                      <div className="flex items-center h-10 rounded border border-border-default shadow-field px-2 bg-canvas">
                        <span className="text-xs text-text-muted mr-1">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label={`${cat.label} estimated cost`}
                          min="0"
                          step="any"
                          value={cat.estimated}
                          onChange={e => updateCat(cat.id, 'estimated', e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                          className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                        />
                      </div>
                    </div>
                    <div className="col-span-4 sm:col-span-3">
                      <div className="flex items-center h-10 rounded border border-border-default shadow-field px-2 bg-surface">
                        <span className="text-xs text-text-muted mr-1">$</span>
                        <input
                          type="number"
                          inputMode="decimal"
                          aria-label={`${cat.label} actual cost`}
                          min="0"
                          step="any"
                          value={cat.actual}
                          onChange={e => updateCat(cat.id, 'actual', e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                          className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                        />
                      </div>
                    </div>
                    <div className="col-span-4 sm:col-span-2 text-right">
                      {rowRes && (
                        <>
                          <span className={`text-xs font-bold tabular-nums block ${rowRes.isOverrun ? 'text-error-text' : rowRes.costVariance < 0 ? 'text-profit-positive' : 'text-text-secondary'}`}>
                            {rowRes.costVariance > 0 ? `+${formatCurrency(rowRes.costVariance)}` : formatCurrency(rowRes.costVariance)}
                          </span>
                          <span className="text-[11px] text-text-muted tabular-nums">
                            {rowRes.variancePct !== null ? `${rowRes.variancePct > 0 ? '+' : ''}${formatPercent(rowRes.variancePct)}` : 'N/A'}
                          </span>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-4">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.isActualLoss ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Actual Realized Profit
                  </span>
                  <CurrencyAmount
                    value={result.actualProfit}
                    aria-live="polite"
                    aria-atomic="true"
                    className={`leading-tight font-bold font-sans tracking-tight tabular-nums ${result.isActualLoss ? 'text-error-text' : 'text-profit-inverse'}`}
                  />
                  {result.isActualLoss && (
                    <span className="text-xs font-bold text-error-text block mt-1">
                      Job completed at a net loss.
                    </span>
                  )}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Actual Profit Margin:</span>
                    <span className={`font-bold tabular-nums ${result.isActualLoss ? 'text-error-text' : 'text-profit-inverse'}`}>
                      {result.actualMarginPct !== null ? formatPercent(result.actualMarginPct) : 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Cost Variance</span>
                    <span className={`text-lg font-bold tabular-nums block mt-0.5 ${result.totalCostVariance > 0 ? 'text-error-text' : 'text-profit-inverse'}`}>
                      {result.totalCostVariance > 0 ? `+${formatCurrency(result.totalCostVariance)}` : formatCurrency(result.totalCostVariance)}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {result.totalCostVariancePct !== null ? `${result.totalCostVariancePct > 0 ? '+' : ''}${formatPercent(result.totalCostVariancePct)}` : 'N/A'}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Overrun Categories</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{result.overrunCategoriesCount} / {result.categories.length}</span>
                    <span className="text-[11px] text-text-muted">above estimate</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Estimated Total Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.estimatedTotalCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Actual Total Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.actualTotalCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Expected Profit ({result.expectedMarginPct !== null ? formatPercent(result.expectedMarginPct) : 'N/A'}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.expectedProfit)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Profit Slippage / Gain:</span><span className={`font-semibold tabular-nums ${result.profitVariance < 0 ? 'text-error-text' : 'text-profit-inverse'}`}>{result.profitVariance > 0 ? `+${formatCurrency(result.profitVariance)}` : formatCurrency(result.profitVariance)}</span></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Job Cost Variance Report"
          finalPrice={result.actualProfit}
          customerLineItems={result.categories.map(c => ({
            label: `${c.label} (Est ${formatCurrency(c.estimated)} vs Actual ${formatCurrency(c.actual)})`,
            quantityDisplay: c.variancePct !== null ? `${c.variancePct > 0 ? '+' : ''}${formatPercent(c.variancePct)}` : 'N/A',
            amount: c.costVariance,
          }))}
          assumptions={[
            `Estimated revenue ${formatCurrency(estimatedRevenue)} vs actual revenue ${formatCurrency(actualRevenue)}.`,
          ]}
        />
      )}
    </div>
  );
};
