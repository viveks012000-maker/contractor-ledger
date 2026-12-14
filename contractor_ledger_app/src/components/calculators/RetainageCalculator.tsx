import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { PercentageInput } from '../ui/PercentageInput';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateRetainage } from '../../lib/calculators/constructionRetainage';
import { formatCurrency } from '../../lib/financial/formatters';

export const RetainageCalculator: React.FC = () => {
  const [originalContractValue, setOriginalContractValue] = useState(120000);
  const [approvedChangeOrders, setApprovedChangeOrders] = useState(8000);
  const [workCompletedToDate, setWorkCompletedToDate] = useState(72000);
  const [storedMaterialsToDate, setStoredMaterialsToDate] = useState(8000);
  const [workRetainagePct, setWorkRetainagePct] = useState(10);
  const [storedMaterialsRetainagePct, setStoredMaterialsRetainagePct] = useState(10);
  const [priorPaymentsReceived, setPriorPaymentsReceived] = useState(45000);
  const [previouslyWithheldRetainage, setPreviouslyWithheldRetainage] = useState(5000);
  const [retainageReleasedToDate, setRetainageReleasedToDate] = useState(0);

  const result = calculateRetainage({
    originalContractValue,
    approvedChangeOrders,
    workCompletedToDate,
    storedMaterialsToDate,
    workRetainagePct,
    storedMaterialsRetainagePct,
    priorPaymentsReceived,
    previouslyWithheldRetainage,
    retainageReleasedToDate,
  });

  const handleReset = () => {
    setOriginalContractValue(120000);
    setApprovedChangeOrders(8000);
    setWorkCompletedToDate(72000);
    setStoredMaterialsToDate(8000);
    setWorkRetainagePct(10);
    setStoredMaterialsRetainagePct(10);
    setPriorPaymentsReceived(45000);
    setPreviouslyWithheldRetainage(5000);
    setRetainageReleasedToDate(0);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="lock"
        title="Construction Retainage &amp; Progress Pay App"
        subtitle="Tracks cumulative gross earned billing, retainage withheld/released, and current net payment without double-deducting prior payments."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Original Contract Sum ($)" value={originalContractValue} onChange={setOriginalContractValue} id="ret-orig" />
            <CurrencyInput label="Net Approved Change Orders ($)" hint="May be negative" min={-100000000} value={approvedChangeOrders} onChange={setApprovedChangeOrders} id="ret-co" />
            <CurrencyInput label="Completed Work to Date ($)" hint="Cumulative gross work performed" value={workCompletedToDate} onChange={setWorkCompletedToDate} id="ret-work" />
            <CurrencyInput label="Eligible Stored Materials ($)" hint="Cumulative materials stored on/off site" value={storedMaterialsToDate} onChange={setStoredMaterialsToDate} id="ret-stored" />
            <PercentageInput label="Retainage Rate on Completed Work (%)" hint="Check state statute & contract limit" value={workRetainagePct} onChange={setWorkRetainagePct} max={100} id="ret-work-pct" />
            <PercentageInput label="Retainage Rate on Stored Materials (%)" value={storedMaterialsRetainagePct} onChange={setStoredMaterialsRetainagePct} max={100} id="ret-stored-pct" />
            <CurrencyInput label="Prior Net Payments Received ($)" hint="Previous net progress checks collected" value={priorPaymentsReceived} onChange={setPriorPaymentsReceived} id="ret-prior-paid" />
            <CurrencyInput label="Previously Withheld Retainage ($)" hint="Shown on prior billing (informational delta only)" value={previouslyWithheldRetainage} onChange={setPreviouslyWithheldRetainage} id="ret-prior-held" />
            <CurrencyInput label="Approved Retainage Released ($)" hint="Cumulative retainage released to contractor" value={retainageReleasedToDate} onChange={setRetainageReleasedToDate} id="ret-released" />
          </div>

          <div className="p-3.5 rounded bg-canvas border border-border-default text-xs text-text-secondary leading-relaxed">
            <strong>State Law Notice:</strong> Maximum permitted retainage percentages and release timelines vary significantly across U.S. states and between public and private contracts. Confirm statutory caps for your project jurisdiction.
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className="result-panel p-6 space-y-5 lg:sticky lg:top-24">
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                {result.exceedsContractWarning && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-2.5 text-xs text-error-text">
                    Warning: Gross completed + stored materials ({formatCurrency(result.grossEarnedAmount)}) exceeds the revised contract value ({formatCurrency(result.revisedContractValue)}).
                  </p>
                )}
                {result.releaseExceedsWithheldWarning && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-2.5 text-xs text-error-text">
                    Note: Retainage release exceeds calculated retainage; remaining retainage withheld is floored at $0.00.
                  </p>
                )}

                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Current Progress Payment Due
                  </span>
                  <CurrencyAmount value={result.currentPaymentDue} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Remaining Retainage Withheld:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.remainingRetainageHeld)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Gross Earned to Date</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.grossEarnedAmount)}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Earned Less Retainage</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.netEarnedLessRetainage)}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Revised Contract Sum:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.revisedContractValue)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Retainage on Work ({workRetainagePct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.retainageOnWork)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Retainage on Stored ({storedMaterialsRetainagePct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.retainageOnStoredMaterials)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Net Change in Retainage Held:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.retainageChangeThisPeriod)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Less Prior Net Payments:</span><span className="font-semibold text-text-primary tabular-nums">-{formatCurrency(priorPaymentsReceived)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Balance to Finish + Retainage:</span><span className="tabular-nums">{formatCurrency(result.remainingBalanceToFinish + result.remainingRetainageHeld)}</span></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Progress Billing &amp; Retainage Summary"
          finalPrice={result.currentPaymentDue}
          customerLineItems={[
            { label: 'Total Completed & Stored to Date', amount: result.grossEarnedAmount },
            { label: 'Less: Remaining Retainage Held', amount: -result.remainingRetainageHeld },
            { label: 'Less: Prior Payments Received', amount: -priorPaymentsReceived },
          ]}
          assumptions={[
            `Revised contract sum: ${formatCurrency(result.revisedContractValue)}.`,
            `Retainage rates entered: ${workRetainagePct}% completed work, ${storedMaterialsRetainagePct}% stored materials.`,
          ]}
        />
      )}
    </div>
  );
};
