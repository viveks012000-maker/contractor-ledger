import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { ScenarioComparisonCard } from '../ui/ScenarioComparisonCard';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateServiceCallTripCharge } from '../../lib/calculators/serviceCallTripCharge';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const ServiceCallTripChargeCalculator: React.FC = () => {
  const [roundTripMiles, setRoundTripMiles] = useState(28);
  const [vehicleExpensePerMile, setVehicleExpensePerMile] = useState(0.70);
  const [travelTimeMinutes, setTravelTimeMinutes] = useState(35);
  const [setupTimeMinutes, setSetupTimeMinutes] = useState(15);
  const [minimumBillableLaborMinutes, setMinimumBillableLaborMinutes] = useState(60);
  const [loadedHourlyLaborCost, setLoadedHourlyLaborCost] = useState(75);
  const [administrativeCost, setAdministrativeCost] = useState(18);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('fixed');
  const [overheadValue, setOverheadValue] = useState(0);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateServiceCallTripCharge({
    roundTripMiles,
    vehicleExpensePerMile,
    travelTimeMinutes,
    setupTimeMinutes,
    minimumBillableLaborMinutes,
    loadedHourlyLaborCost,
    administrativeCost,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setLoadedHourlyLaborCost(Math.round((s.defaultLaborRate * (1 + s.defaultBurdenPercent / 100)) * 100) / 100);
    setVehicleExpensePerMile(s.defaultVehicleCostPerMile);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setRoundTripMiles(28);
    setVehicleExpensePerMile(0.70);
    setTravelTimeMinutes(35);
    setSetupTimeMinutes(15);
    setMinimumBillableLaborMinutes(60);
    setLoadedHourlyLaborCost(75);
    setAdministrativeCost(18);
    setOverheadMode('fixed');
    setOverheadValue(0);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="truck"
        title="Minimum Service Call &amp; Trip Charge"
        subtitle="Covers truck roll mileage, windshield time, setup, minimum on-site labor, and dispatch admin without double-counting vehicle expenses."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Round-Trip Distance" hint="Shop/previous stop and return" value={roundTripMiles} onChange={setRoundTripMiles} min={0} unitLabel="mi" id="sc-miles" />
            <CurrencyInput label="Vehicle Expense ($/mile)" hint="Set to $0 if already inside your overhead %" value={vehicleExpensePerMile} onChange={v => { setVehicleExpensePerMile(v); setSettingsSource('override'); }} id="sc-mile-cost" />
            <NumberInput label="Round-Trip Travel Time" value={travelTimeMinutes} onChange={setTravelTimeMinutes} min={0} unitLabel="min" id="sc-drive-min" />
            <NumberInput label="Setup &amp; Wrap-Up Time" value={setupTimeMinutes} onChange={setSetupTimeMinutes} min={0} unitLabel="min" id="sc-setup-min" />
            <NumberInput label="Minimum Billable On-Site Time" hint="Diagnostic or minimum first-hour block" value={minimumBillableLaborMinutes} onChange={setMinimumBillableLaborMinutes} min={0} unitLabel="min" id="sc-site-min" />
            <CurrencyInput label="Loaded Labor Cost ($/hr)" hint="Direct wage + payroll burden" value={loadedHourlyLaborCost} onChange={v => { setLoadedHourlyLaborCost(v); setSettingsSource('override'); }} id="sc-labor" />
            <CurrencyInput label="Dispatch &amp; Admin Cost / Call ($)" value={administrativeCost} onChange={setAdministrativeCost} id="sc-admin" />
            <PercentageInput label="Target Gross Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="sc-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Additional Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[{ value: 'fixed', label: 'Fixed Dollar ($)' }, { value: 'percentage', label: 'Direct Cost %' }]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead per Call ($)" hint="Omit vehicle expenses if already entered per mile above" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="sc-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" hint="Use non-vehicle overhead % to avoid double-counting mileage" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="sc-oh-pct" />
            )}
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
                    Recommended Minimum Service Charge
                  </span>
                  <CurrencyAmount value={result.recommendedMinimumCharge} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Break-Even Cost</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.minimumServiceBreakEvenCost)}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Committed Time</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.totalHoursCommitted)} hrs</span>
                    <span className="text-[11px] text-text-muted">{result.totalMinutesCommitted} minutes</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Travel Mileage Expense ({roundTripMiles} mi):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.travelVehicleExpense)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Labor ({formatQuantity(result.totalHoursCommitted)} hrs):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborExpense)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Dispatch / Admin:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.administrativeCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedMinimumCharge} items={result.breakdown} className="pt-2" />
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
            calculatorTitle="Service Call &amp; Trip Fee Schedule"
            finalPrice={result.recommendedMinimumCharge}
            customerLineItems={[
              { label: 'Minimum Service Dispatch & Diagnostic Visit', quantityDisplay: `Includes up to ${minimumBillableLaborMinutes} min on-site`, amount: result.recommendedMinimumCharge },
            ]}
            assumptions={[
              `Includes ${roundTripMiles} mi round-trip dispatch and ${result.totalMinutesCommitted} committed minutes.`,
            ]}
          />
        </>
      )}
    </div>
  );
};
