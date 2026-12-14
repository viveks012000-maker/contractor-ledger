import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SelectInput } from '../ui/SelectInput';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { PlusIcon, TrashIcon } from '../ui/Icons';
import {
  calculateConstructionCashFlow,
  type CashFlowPeriodInput,
} from '../../lib/calculators/constructionCashFlow';
import { formatCurrency } from '../../lib/financial/formatters';

const INITIAL_PERIODS: CashFlowPeriodInput[] = [
  { id: 'm1', label: 'Month 1', customerDeposits: 12000, progressBillings: 15000, retainageReleased: 0, payroll: 9500, materials: 11000, subcontractors: 4000, overhead: 2000, otherExpenses: 500 },
  { id: 'm2', label: 'Month 2', customerDeposits: 0, progressBillings: 28000, retainageReleased: 0, payroll: 11000, materials: 9000, subcontractors: 8500, overhead: 2000, otherExpenses: 500 },
  { id: 'm3', label: 'Month 3', customerDeposits: 0, progressBillings: 32000, retainageReleased: 0, payroll: 10500, materials: 6000, subcontractors: 10000, overhead: 2000, otherExpenses: 500 },
  { id: 'm4', label: 'Month 4', customerDeposits: 0, progressBillings: 15000, retainageReleased: 9000, payroll: 5500, materials: 2000, subcontractors: 4500, overhead: 1500, otherExpenses: 300 },
];

export const ConstructionCashFlowCalculator: React.FC = () => {
  const [startingCashBalance, setStartingCashBalance] = useState(10000);
  const [retainagePct, setRetainagePct] = useState(10);
  const [paymentDelayPeriods, setPaymentDelayPeriods] = useState<0 | 1 | 2>(1);
  const [periods, setPeriods] = useState<CashFlowPeriodInput[]>(INITIAL_PERIODS);

  const result = calculateConstructionCashFlow({
    startingCashBalance,
    retainagePct,
    paymentDelayPeriods,
    periods,
  });

  const updatePeriod = (id: string, field: keyof CashFlowPeriodInput, val: string | number) => {
    setPeriods(prev => prev.map(p => (p.id === id ? { ...p, [field]: val } : p)));
  };

  const addPeriod = () => {
    setPeriods(prev => [
      ...prev,
      {
        id: `m-${Date.now()}`,
        label: `Month ${prev.length + 1}`,
        customerDeposits: 0,
        progressBillings: 0,
        retainageReleased: 0,
        payroll: 0,
        materials: 0,
        subcontractors: 0,
        overhead: 0,
        otherExpenses: 0,
      },
    ]);
  };

  const removePeriod = (id: string) => {
    setPeriods(prev => prev.filter(p => p.id !== id));
  };

  const handleReset = () => {
    setStartingCashBalance(10000);
    setRetainagePct(10);
    setPaymentDelayPeriods(1);
    setPeriods(INITIAL_PERIODS);
  };

  const maxAbsBalance = result.isValid
    ? Math.max(1, ...result.periods.map(p => Math.abs(p.closingBalance)))
    : 1;

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="trending"
        title="Construction Project Cash Flow Projection"
        subtitle="Models cash timing, payment lag, and retainage holdbacks — distinct from accounting profit on your income statement."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-8 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CurrencyInput label="Starting Cash Reserve ($)" value={startingCashBalance} onChange={setStartingCashBalance} min={-10000000} id="cf-start" />
            <PercentageInput label="Progress Retainage (%)" value={retainagePct} onChange={setRetainagePct} max={100} id="cf-ret" />
            <SelectInput
              label="Invoice Payment Delay"
              value={String(paymentDelayPeriods)}
              onChange={v => setPaymentDelayPeriods(Number(v) as 0 | 1 | 2)}
              id="cf-delay"
              options={[
                { value: '0', label: 'Same Period (0 lag)' },
                { value: '1', label: 'Net-30 (1 period lag)' },
                { value: '2', label: 'Net-60 (2 periods lag)' },
              ]}
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
              Period Schedule ({periods.length} Periods)
            </span>
            <button
              type="button"
              onClick={addPeriod}
              className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
            >
              <PlusIcon size={14} />
              <span>Add Period</span>
            </button>
          </div>

          <div className="space-y-4">
            {periods.map((p, idx) => {
              const pRes = result.periods[idx];
              return (
                <div key={p.id} className="p-4 rounded-lg border border-border-default bg-surface space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border-default">
                    <input
                      type="text"
                      aria-label={`Period ${idx + 1} label`}
                      value={p.label}
                      onChange={e => updatePeriod(p.id, 'label', e.target.value)}
                      className="h-9 px-2.5 rounded border border-border-default bg-canvas text-xs font-bold text-text-primary w-36 focus:outline-none focus:border-brand-copper"
                    />
                    <div className="flex items-center gap-3 text-xs tabular-nums">
                      {pRes && (
                        <>
                          <span className="text-text-secondary">
                            Net: <strong className={pRes.netCashFlow < 0 ? 'text-error-text' : 'text-profit-positive'}>{formatCurrency(pRes.netCashFlow)}</strong>
                          </span>
                          <span className="text-text-secondary">
                            Close: <strong className={pRes.closingBalance < 0 ? 'text-error-text' : 'text-text-primary'}>{formatCurrency(pRes.closingBalance)}</strong>
                          </span>
                        </>
                      )}
                      {periods.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removePeriod(p.id)}
                          aria-label={`Remove ${p.label}`}
                          className="min-h-9 min-w-9 flex items-center justify-center rounded text-text-muted hover:text-error-text hover:bg-canvas"
                        >
                          <TrashIcon size={14} />
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {([
                      ['customerDeposits', 'Deposits ($)'],
                      ['progressBillings', 'Progress Billed ($)'],
                      ['retainageReleased', 'Retainage Released ($)'],
                      ['payroll', 'Payroll ($)'],
                      ['materials', 'Materials ($)'],
                      ['subcontractors', 'Subcontractors ($)'],
                      ['overhead', 'Overhead ($)'],
                      ['otherExpenses', 'Other Outflow ($)'],
                    ] as Array<[keyof CashFlowPeriodInput, string]>).map(([field, label]) => (
                      <div key={field} className="flex flex-col gap-0.5">
                        <label htmlFor={`cf-${p.id}-${field}`} className="text-[11px] font-semibold text-text-secondary">
                          {label}
                        </label>
                        <div className="h-9 rounded border border-border-default bg-canvas flex items-center px-2 focus-within:border-brand-copper">
                          <span className="text-[11px] text-text-muted mr-1">$</span>
                          <input
                            id={`cf-${p.id}-${field}`}
                            type="number"
                            inputMode="decimal"
                            min="0"
                            step="any"
                            value={p[field] as number}
                            onChange={e => updatePeriod(p.id, field, e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                            className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-4">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.maxProjectedFundingShortage > 0 ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Maximum Projected Funding Shortage
                  </span>
                  <CurrencyAmount
                    value={result.maxProjectedFundingShortage}
                    aria-live="polite"
                    aria-atomic="true"
                    className={`leading-tight font-bold font-sans tracking-tight tabular-nums ${result.maxProjectedFundingShortage > 0 ? 'text-error-text' : 'text-profit-inverse'}`}
                  />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Ending Cash Balance:</span>
                    <span className={`font-bold tabular-nums ${result.endingCashBalance < 0 ? 'text-error-text' : 'text-profit-inverse'}`}>
                      {formatCurrency(result.endingCashBalance)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Lowest Cash Point</span>
                    <span className={`text-lg font-bold tabular-nums block mt-0.5 ${result.lowestCashBalance < 0 ? 'text-error-text' : 'text-text-primary'}`}>
                      {formatCurrency(result.lowestCashBalance)}
                    </span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Cumulative Cash Flow</span>
                    <span className={`text-lg font-bold tabular-nums block mt-0.5 ${result.netCashPositionChange < 0 ? 'text-error-text' : 'text-profit-inverse'}`}>
                      {formatCurrency(result.netCashPositionChange)}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Total Cash Inflows:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalInflows)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Total Cash Outflows:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalOutflows)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Retainage Withheld:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalRetainageWithheld)}</span></div>
                  {result.uncollectedDelayedReceivables > 0 && (
                    <div className="flex justify-between"><span className="text-text-secondary">Delayed Receivables Post-Period:</span><span className="font-semibold text-brand-copper tabular-nums">{formatCurrency(result.uncollectedDelayedReceivables)}</span></div>
                  )}
                </div>

                {/* Compact Cash Balance Trajectory Bars */}
                <div className="pt-3 border-t border-graphite-border space-y-2">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-inverse-muted block">
                    Closing Balance by Period
                  </span>
                  {result.periods.map(p => {
                    const widthPct = Math.min(100, Math.max(4, Math.round((Math.abs(p.closingBalance) / maxAbsBalance) * 100)));
                    return (
                      <div key={p.id} className="space-y-0.5 text-[11px]">
                        <div className="flex justify-between">
                          <span className="text-text-inverse-muted">{p.label}</span>
                          <span className={`font-semibold tabular-nums ${p.closingBalance < 0 ? 'text-error-text' : 'text-profit-inverse'}`}>
                            {formatCurrency(p.closingBalance)}
                          </span>
                        </div>
                        <div className="w-full h-2 rounded bg-graphite-raised overflow-hidden">
                          <div
                            className={`h-full ${p.closingBalance < 0 ? 'bg-error-text' : 'bg-profit-inverse'}`}
                            style={{ width: `${widthPct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Construction Cash Flow Projection"
          finalPrice={result.endingCashBalance}
          customerLineItems={result.periods.map(p => ({
            label: `${p.label} (In ${formatCurrency(p.totalInflows)} / Out ${formatCurrency(p.totalOutflows)})`,
            quantityDisplay: `Close ${formatCurrency(p.closingBalance)}`,
            amount: p.netCashFlow,
          }))}
          assumptions={[
            `Starting cash ${formatCurrency(startingCashBalance)}, retainage ${retainagePct}%, collection lag ${paymentDelayPeriods} period(s).`,
            'Cash flow measures liquidity timing only and is separate from GAAP/accrual job profitability.',
          ]}
        />
      )}
    </div>
  );
};
