import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { PlusIcon, TrashIcon } from '../ui/Icons';
import {
  calculatePaymentSchedule,
  type PaymentMilestoneInput,
  type PaymentValueMode,
} from '../../lib/calculators/contractorPaymentSchedule';
import { formatCurrency, formatPercent } from '../../lib/financial/formatters';

const INITIAL_MILESTONES: PaymentMilestoneInput[] = [
  { id: 'ms-1', label: 'Materials Delivered & Framing Start', mode: 'percentage', value: 35 },
  { id: 'ms-2', label: 'Substantial Rough-In Completion', mode: 'percentage', value: 30 },
];

export const PaymentScheduleCalculator: React.FC = () => {
  const [totalContractValue, setTotalContractValue] = useState(40000);
  const [priorPaymentsReceived, setPriorPaymentsReceived] = useState(0);
  const [depositMode, setDepositMode] = useState<PaymentValueMode>('percentage');
  const [depositValue, setDepositValue] = useState(20);
  const [retainagePct, setRetainagePct] = useState(0);
  const [milestones, setMilestones] = useState<PaymentMilestoneInput[]>(INITIAL_MILESTONES);

  const result = calculatePaymentSchedule({
    totalContractValue,
    priorPaymentsReceived,
    depositMode,
    depositValue,
    retainagePct,
    milestones,
  });

  const addMilestone = () => {
    setMilestones(prev => [
      ...prev,
      { id: `ms-${Date.now()}`, label: `Progress Milestone ${prev.length + 1}`, mode: 'percentage', value: 10 },
    ]);
  };

  const updateMilestone = (id: string, patch: Partial<PaymentMilestoneInput>) => {
    setMilestones(prev => prev.map(m => (m.id === id ? { ...m, ...patch } : m)));
  };

  const removeMilestone = (id: string) => {
    setMilestones(prev => prev.filter(m => m.id !== id));
  };

  const handleReset = () => {
    setTotalContractValue(40000);
    setPriorPaymentsReceived(0);
    setDepositMode('percentage');
    setDepositValue(20);
    setRetainagePct(0);
    setMilestones(INITIAL_MILESTONES);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="calendar"
        title="Contractor Deposit &amp; Draw Schedule"
        subtitle="Structures deposits, milestones, optional retainage, and final balance strictly reconciled to the contract value."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CurrencyInput label="Total Contract Value ($)" value={totalContractValue} onChange={setTotalContractValue} id="ps-contract" />
            <CurrencyInput label="Prior Payments Received ($)" value={priorPaymentsReceived} onChange={setPriorPaymentsReceived} id="ps-prior" />
            <PercentageInput label="Progress Retainage (%)" hint="Optional holdback on milestones" value={retainagePct} onChange={setRetainagePct} max={100} id="ps-ret" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Upfront Deposit Input"
              value={depositMode}
              onChange={setDepositMode}
              options={[{ value: 'percentage', label: 'Percent of Contract (%)' }, { value: 'fixed', label: 'Fixed Dollar ($)' }]}
            />
            {depositMode === 'percentage' ? (
              <PercentageInput label="Deposit Percentage (%)" hint="Check your state's statutory deposit limit" value={depositValue} onChange={setDepositValue} max={100} id="ps-dep-pct" />
            ) : (
              <CurrencyInput label="Deposit Amount ($)" value={depositValue} onChange={setDepositValue} id="ps-dep-fixed" />
            )}
          </div>

          {/* Milestones */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Progress Milestones ({milestones.length})
              </span>
              <button
                type="button"
                onClick={addMilestone}
                className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <PlusIcon size={14} />
                <span>Add Milestone</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {milestones.map((m, idx) => (
                <div key={m.id} className="p-2.5 rounded border border-border-default bg-surface flex flex-col sm:flex-row sm:items-center gap-2">
                  <input
                    type="text"
                    aria-label={`Milestone ${idx + 1} description`}
                    value={m.label}
                    onChange={e => updateMilestone(m.id, { label: e.target.value })}
                    className="flex-1 h-10 px-2.5 rounded border border-border-default text-xs font-medium text-text-primary focus:outline-none focus:border-brand-copper"
                  />
                  <div className="flex items-center gap-2">
                    <select
                      aria-label={`Milestone ${idx + 1} type`}
                      value={m.mode}
                      onChange={e => updateMilestone(m.id, { mode: e.target.value as PaymentValueMode })}
                      className="h-10 px-2 rounded border border-border-default bg-canvas text-xs font-semibold text-text-primary"
                    >
                      <option value="percentage">%</option>
                      <option value="fixed">$</option>
                    </select>
                    <input
                      type="number"
                      inputMode="decimal"
                      aria-label={`Milestone ${idx + 1} value`}
                      min="0"
                      step="any"
                      value={m.value}
                      onChange={e => updateMilestone(m.id, { value: e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0 })}
                      className="h-10 w-24 px-2.5 rounded border border-border-default bg-canvas text-xs font-semibold tabular-nums text-right focus:outline-none focus:border-brand-copper"
                    />
                    <button
                      type="button"
                      onClick={() => removeMilestone(m.id)}
                      aria-label={`Remove ${m.label}`}
                      className="min-h-10 min-w-10 flex items-center justify-center rounded text-text-muted hover:text-error-text hover:bg-canvas"
                    >
                      <TrashIcon size={15} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="p-3.5 rounded bg-canvas border border-border-default text-xs text-text-secondary leading-relaxed">
            <strong>State Deposit Cap Warning:</strong> Several U.S. states cap upfront residential contractor deposits (for example, strict dollar or percentage limits in certain states). Verify home-improvement contract laws in your state before setting a deposit schedule.
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.exceedsAvailableBalance ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                {result.exceedsAvailableBalance && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-xs font-medium text-error-text">
                    Warning: Deposit plus progress milestones exceed the remaining available contract balance by{' '}
                    <strong>{formatCurrency(result.overAllocatedAmount)}</strong>. Reduce percentages or milestone amounts so the schedule reconciles.
                  </p>
                )}

                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Remaining Balance to Schedule
                  </span>
                  <CurrencyAmount value={result.remainingBalanceToSchedule} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Final Completion Gross Balance:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.finalCompletionGrossAmount)}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  {result.scheduledRows.map(row => (
                    <div key={row.id} className="py-1.5 border-b border-graphite-border/60 flex justify-between items-start gap-2">
                      <div>
                        <span className={`block font-semibold ${row.isFinalBalance ? 'text-profit-inverse' : 'text-text-primary'}`}>
                          {row.label}
                        </span>
                        <span className="text-[11px] text-text-muted">
                          {formatPercent(row.pctOfContract)} of contract
                          {row.retainageWithheld > 0 ? ` (−${formatCurrency(row.retainageWithheld)} retainage)` : ''}
                        </span>
                      </div>
                      <span className="font-bold text-text-primary tabular-nums text-right">
                        {formatCurrency(row.netPayableAmount)}
                      </span>
                    </div>
                  ))}
                  <div className="flex justify-between pt-2 font-bold text-profit-inverse">
                    <span>Reconciled Scheduled Net Total:</span>
                    <span className="tabular-nums">{formatCurrency(result.totalScheduledNetPlusRelease)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Contractor Draw &amp; Payment Schedule"
          finalPrice={result.remainingBalanceToSchedule}
          customerLineItems={result.scheduledRows.map(r => ({
            label: r.label,
            quantityDisplay: formatPercent(r.pctOfContract),
            amount: r.netPayableAmount,
          }))}
          assumptions={[
            `Total contract value: ${formatCurrency(totalContractValue)}; prior payments received: ${formatCurrency(priorPaymentsReceived)}.`,
            'Verify deposit percentage compliance with applicable state home-improvement statutes.',
          ]}
        />
      )}
    </div>
  );
};
