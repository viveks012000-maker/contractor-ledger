import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { ScenarioComparisonCard } from '../ui/ScenarioComparisonCard';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { CalculatorTransferBar } from '../ui/CalculatorTransferBar';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateHvacFlatRatePricing } from '../../lib/calculators/hvacFlatRatePricing';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const HvacFlatRateCalculator: React.FC = () => {
  const [technicianHours, setTechnicianHours] = useState(2);
  const [baseHourlyWage, setBaseHourlyWage] = useState(45);
  const [laborBurdenPct, setLaborBurdenPct] = useState(22);
  const [partsCost, setPartsCost] = useState(185);
  const [diagnosticExpense, setDiagnosticExpense] = useState(25);
  const [travelExpense, setTravelExpense] = useState(20);
  const [consumablesCost, setConsumablesCost] = useState(15);
  const [warrantyReservePct, setWarrantyReservePct] = useState(5);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(15);
  const [targetMarginPct, setTargetMarginPct] = useState(30);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateHvacFlatRatePricing({
    technicianHours,
    baseHourlyWage,
    laborBurdenPct,
    partsCost,
    diagnosticExpense,
    travelExpense,
    consumablesCost,
    warrantyReservePct,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setBaseHourlyWage(s.defaultLaborRate);
    setLaborBurdenPct(s.defaultBurdenPercent);
    setOverheadMode('percentage');
    setOverheadValue(s.defaultOverheadPercent);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setTechnicianHours(2);
    setBaseHourlyWage(45);
    setLaborBurdenPct(22);
    setPartsCost(185);
    setDiagnosticExpense(25);
    setTravelExpense(20);
    setConsumablesCost(15);
    setWarrantyReservePct(5);
    setOverheadMode('percentage');
    setOverheadValue(15);
    setTargetMarginPct(30);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="wrench"
        title="HVAC Flat Rate Task Pricing"
        subtitle="Financial flat-rate pricing calculator only — does not provide HVAC diagnostic, EPA refrigerant, or repair instructions."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Technician Repair Hours" value={technicianHours} onChange={setTechnicianHours} min={0} step="0.25" unitLabel="hrs" id="hvac-hrs" />
            <CurrencyInput label="Tech Base Hourly Wage ($/hr)" value={baseHourlyWage} onChange={v => { setBaseHourlyWage(v); setSettingsSource('override'); }} id="hvac-wage" />
            <PercentageInput label="Labor Payroll Burden (%)" hint="Taxes, workers' comp, benefits" value={laborBurdenPct} onChange={v => { setLaborBurdenPct(v); setSettingsSource('override'); }} max={100} id="hvac-burden" />
            <CurrencyInput label="Wholesale Parts Cost ($)" value={partsCost} onChange={setPartsCost} id="hvac-parts" />
            <CurrencyInput label="Diagnostic / Testing Allocation ($)" value={diagnosticExpense} onChange={setDiagnosticExpense} id="hvac-diag" />
            <CurrencyInput label="Travel / Truck Roll ($)" value={travelExpense} onChange={setTravelExpense} id="hvac-travel" />
            <CurrencyInput label="Consumables ($)" hint="Brazing rod, nitrogen, wire nuts, cleaners" value={consumablesCost} onChange={setConsumablesCost} id="hvac-cons" />
            <PercentageInput label="Warranty Callback Reserve (%)" hint="Applied to loaded labor + parts" value={warrantyReservePct} onChange={setWarrantyReservePct} max={50} id="hvac-warr" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <SegmentedToggle
                label="Overhead"
                value={overheadMode}
                onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
                options={[{ value: 'percentage', label: 'Direct %' }, { value: 'fixed', label: 'Fixed $' }]}
              />
              {overheadMode === 'percentage' ? (
                <PercentageInput label="Overhead (%)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="hvac-oh-pct" />
              ) : (
                <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="hvac-oh-fixed" />
              )}
            </div>
            <PercentageInput label="Desired Gross Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="hvac-margin" />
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
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Recommended Flat-Rate Customer Price
                  </span>
                  <CurrencyAmount value={result.recommendedFlatRatePrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Break-Even Price</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.breakEvenPrice)}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Loaded Tech Rate</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.loadedHourlyRate)}/hr</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Burdened Labor ({formatQuantity(technicianHours)} hrs):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.loadedLaborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Parts &amp; Consumables:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.partsCost + result.consumablesCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Diagnostic &amp; Travel:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.diagnosticAndTravelCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Warranty Reserve ({warrantyReservePct}%):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.warrantyReserveAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedFlatRatePrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'HVAC Flat Rate Pricing Calculator',
                    sourceRoute: '/calculators/hvac-flat-rate-pricing/',
                    laborCost: result.loadedLaborCost,
                    materialCost: result.partsCost + result.consumablesCost,
                    otherCost: result.diagnosticAndTravelCost + result.warrantyReserveAmount,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'hvac-lab', category: 'labor', description: `Technician labor (${formatQuantity(technicianHours)} hrs loaded)`, quantity: technicianHours, unit: 'hrs', unitCost: result.loadedHourlyRate },
                      { id: 'hvac-parts', category: 'materials', description: 'HVAC parts & consumables', quantity: 1, unit: 'lot', unitCost: result.partsCost + result.consumablesCost },
                      { id: 'hvac-other', category: 'other', description: 'Diagnostic, travel & warranty reserve', quantity: 1, unit: 'lump', unitCost: result.diagnosticAndTravelCost + result.warrantyReserveAmount },
                    ],
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <>
          <div className="mt-8 pt-8 border-t border-border-default">
            <ScenarioComparisonCard directCost={result.directServiceCost} overhead={result.allocatedOverhead} targetMarginPct={targetMarginPct} />
          </div>
          <EstimateExportBar
            calculatorTitle="HVAC Flat Rate Service Quote"
            finalPrice={result.recommendedFlatRatePrice}
            customerLineItems={[
              { label: 'Flat-Rate HVAC Service Repair (Parts, Labor & Warranty Included)', amount: result.recommendedFlatRatePrice },
            ]}
            assumptions={[
              'Financial flat-rate quote based on user-entered technician hours, parts, and business margin targets.',
            ]}
          />
        </>
      )}
    </div>
  );
};
