import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateChangeOrder, type ChangeOrderMarkupMode } from '../../lib/calculators/constructionChangeOrder';
import { formatCurrency } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';

export const ChangeOrderCalculator: React.FC = () => {
  const [originalContractValue, setOriginalContractValue] = useState(85000);
  const [previousChangeOrders, setPreviousChangeOrders] = useState(2500);
  const [additionalLabor, setAdditionalLabor] = useState(1800);
  const [additionalMaterials, setAdditionalMaterials] = useState(1400);
  const [equipmentCost, setEquipmentCost] = useState(250);
  const [subcontractorCost, setSubcontractorCost] = useState(950);
  const [creditsForRemovedWork, setCreditsForRemovedWork] = useState(600);
  const [contractOverheadPct, setContractOverheadPct] = useState(10);
  const [contractMarkupPct, setContractMarkupPct] = useState(10);
  const [markupMode, setMarkupMode] = useState<ChangeOrderMarkupMode>('additive');
  const [applyMarkupToDeductiveCredit, setApplyMarkupToDeductiveCredit] = useState(false);
  const [applicableTaxPct, setApplicableTaxPct] = useState(0);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateChangeOrder({
    originalContractValue,
    previousChangeOrders,
    additionalLabor,
    additionalMaterials,
    equipmentCost,
    subcontractorCost,
    creditsForRemovedWork,
    contractOverheadPct,
    contractMarkupPct,
    markupMode,
    applyMarkupToDeductiveCredit,
    applicableTaxPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setContractOverheadPct(s.defaultOverheadPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setOriginalContractValue(85000);
    setPreviousChangeOrders(2500);
    setAdditionalLabor(1800);
    setAdditionalMaterials(1400);
    setEquipmentCost(250);
    setSubcontractorCost(950);
    setCreditsForRemovedWork(600);
    setContractOverheadPct(10);
    setContractMarkupPct(10);
    setMarkupMode('additive');
    setApplyMarkupToDeductiveCredit(false);
    setApplicableTaxPct(0);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="filediff"
        title="Construction Change Order &amp; Revised Contract"
        subtitle="Supports additive work and deductive credits using contract-permitted overhead, markup, and tax rates."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Original Contract Value ($)" value={originalContractValue} onChange={setOriginalContractValue} id="co-orig" />
            <CurrencyInput label="Previously Approved Change Orders ($)" hint="Enter negative value for prior net credits" min={-100000000} value={previousChangeOrders} onChange={setPreviousChangeOrders} id="co-prev" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              Added Scope &amp; Deductive Credits
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CurrencyInput label="Additional Labor ($)" value={additionalLabor} onChange={setAdditionalLabor} id="co-labor" />
              <CurrencyInput label="Additional Materials ($)" value={additionalMaterials} onChange={setAdditionalMaterials} id="co-mat" />
              <CurrencyInput label="Additional Equipment ($)" value={equipmentCost} onChange={setEquipmentCost} id="co-equip" />
              <CurrencyInput label="Additional Subcontractors ($)" value={subcontractorCost} onChange={setSubcontractorCost} id="co-sub" />
              <CurrencyInput label="Credits for Removed Work ($)" hint="Subtracted from additions above" value={creditsForRemovedWork} onChange={setCreditsForRemovedWork} id="co-credit" />
              <PercentageInput label="Applicable Tax Rate (%)" hint="Enter contract-specific tax % (if any)" value={applicableTaxPct} onChange={setApplicableTaxPct} max={25} id="co-tax" />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Contract Markup Method"
              value={markupMode}
              onChange={setMarkupMode}
              options={[
                { value: 'additive', label: 'Additive (OH% + Profit% on Direct)' },
                { value: 'compounded', label: 'Compounded (Profit% on Direct+OH)' },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PercentageInput label="Contract-Permitted Overhead (%)" value={contractOverheadPct} onChange={v => { setContractOverheadPct(v); setSettingsSource('override'); }} max={100} id="co-oh" />
              <PercentageInput label="Contract-Permitted Markup / Fee (%)" value={contractMarkupPct} onChange={setContractMarkupPct} max={100} id="co-markup" />
            </div>
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={applyMarkupToDeductiveCredit}
                onChange={e => setApplyMarkupToDeductiveCredit(e.target.checked)}
                className="w-4 h-4 accent-brand-copper rounded"
              />
              <span>Credit back overhead &amp; markup when net direct change is negative (deductive CO)</span>
            </label>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.isDeductiveCredit ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    {result.isDeductiveCredit ? 'Net Deductive Change Order (Credit)' : 'Net Change Order Amount'}
                  </span>
                  <CurrencyAmount value={result.netChangeOrderAmount} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Revised Total Contract Value:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.revisedContractValue)}</span>
                  </div>
                </div>

                {result.negativeRevisedContractWarning && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-2.5 text-xs text-error-text">
                    Warning: Credits reduce the revised contract value below $0.
                  </p>
                )}

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Gross Scope Additions:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.grossAdditions)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Removed Work Credits:</span><span className="font-semibold text-error-text tabular-nums">-{formatCurrency(result.creditsForRemovedWork)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Net Direct Change:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.netDirectChange)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Contract Overhead ({contractOverheadPct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.overheadAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Contract Markup ({contractMarkupPct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.markupAmount)}</span></div>
                  {applicableTaxPct > 0 && (
                    <div className="flex justify-between"><span className="text-text-secondary">Applicable Tax ({applicableTaxPct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.taxAmount)}</span></div>
                  )}
                  <div className="flex justify-between pt-2 border-t border-brand-copper-border/40 font-bold text-text-primary">
                    <span>Original + Prior COs ({formatCurrency(originalContractValue + previousChangeOrders)}):</span>
                    <span className="tabular-nums">{formatCurrency(result.revisedContractValue)}</span>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Construction Change Order Summary"
          finalPrice={result.netChangeOrderAmount}
          customerLineItems={[
            { label: 'Net Direct Scope Adjustments', amount: result.netDirectChange },
            { label: 'Contract Overhead & Fee', amount: Math.round((result.overheadAmount + result.markupAmount) * 100) / 100 },
            ...(result.taxAmount !== 0 ? [{ label: `Applicable Tax (${applicableTaxPct}%)`, amount: result.taxAmount }] : []),
          ]}
          assumptions={[
            `Original contract: ${formatCurrency(originalContractValue)}; prior approved COs: ${formatCurrency(previousChangeOrders)}; revised contract value: ${formatCurrency(result.revisedContractValue)}.`,
            'Overhead, markup, and credit terms follow the user-selected contract provisions.',
          ]}
        />
      )}
    </div>
  );
};
