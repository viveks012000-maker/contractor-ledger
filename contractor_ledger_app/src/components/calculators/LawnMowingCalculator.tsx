import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SelectInput } from '../ui/SelectInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { CalculatorTransferBar } from '../ui/CalculatorTransferBar';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateLawnMowingPricing, type LawnAreaUnit, type MowingFrequency } from '../../lib/calculators/lawnMowingPricing';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';

export const LawnMowingCalculator: React.FC = () => {
  const [areaUnit, setAreaUnit] = useState<LawnAreaUnit>('sqft');
  const [lawnAreaValue, setLawnAreaValue] = useState(12000);
  const [mowerWidthIn, setMowerWidthIn] = useState(48);
  const [operatingSpeedMph, setOperatingSpeedMph] = useState(4.5);
  const [fieldEfficiencyPct, setFieldEfficiencyPct] = useState(70);
  const [trimmingAndEdgingMinutes, setTrimmingAndEdgingMinutes] = useState(15);
  const [travelMinutes, setTravelMinutes] = useState(12);
  const [crewCount, setCrewCount] = useState(1);
  const [hourlyLaborRatePerWorker, setHourlyLaborRatePerWorker] = useState(42);
  const [fuelCostPerVisit, setFuelCostPerVisit] = useState(4.5);
  const [equipmentCostPerVisit, setEquipmentCostPerVisit] = useState(9);
  const [minimumJobCharge, setMinimumJobCharge] = useState(55);
  const [serviceFrequency, setServiceFrequency] = useState<MowingFrequency>('weekly');
  const [visitsPerSeason, setVisitsPerSeason] = useState(26);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateLawnMowingPricing({
    areaUnit,
    lawnAreaValue,
    mowerWidthIn,
    operatingSpeedMph,
    fieldEfficiencyPct,
    trimmingAndEdgingMinutes,
    travelMinutes,
    crewCount,
    hourlyLaborRatePerWorker,
    fuelCostPerVisit,
    equipmentCostPerVisit,
    minimumJobCharge,
    serviceFrequency,
    visitsPerSeason,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setHourlyLaborRatePerWorker(Math.round((s.defaultLaborRate * (1 + s.defaultBurdenPercent / 100)) * 100) / 100);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleFrequencyChange = (freq: MowingFrequency) => {
    setServiceFrequency(freq);
    if (freq === 'weekly') setVisitsPerSeason(26);
    else if (freq === 'biweekly') setVisitsPerSeason(13);
    else if (freq === 'monthly') setVisitsPerSeason(7);
    else setVisitsPerSeason(1);
  };

  const handleReset = () => {
    setAreaUnit('sqft');
    setLawnAreaValue(12000);
    setMowerWidthIn(48);
    setOperatingSpeedMph(4.5);
    setFieldEfficiencyPct(70);
    setTrimmingAndEdgingMinutes(15);
    setTravelMinutes(12);
    setCrewCount(1);
    setHourlyLaborRatePerWorker(42);
    setFuelCostPerVisit(4.5);
    setEquipmentCostPerVisit(9);
    setMinimumJobCharge(55);
    setServiceFrequency('weekly');
    setVisitsPerSeason(26);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="trending"
        title="Lawn Mowing Route &amp; Recurring Pricing"
        subtitle="Uses mower deck width, operating speed, and realistic field efficiency (turns, overlap, obstacles) to estimate visit cost."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Lawn Size Unit"
              value={areaUnit}
              onChange={unit => {
                if (unit !== areaUnit) {
                  setAreaUnit(unit);
                  setLawnAreaValue(unit === 'acres'
                    ? Math.round((lawnAreaValue / 43560) * 1000) / 1000
                    : Math.round(lawnAreaValue * 43560));
                }
              }}
              options={[{ value: 'sqft', label: 'Square Feet (sq ft)' }, { value: 'acres', label: 'Acres (ac)' }]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberInput label={`Turf Area (${areaUnit === 'acres' ? 'Acres' : 'Sq Ft'})`} hint="Subtract house, driveway & beds" value={lawnAreaValue} onChange={setLawnAreaValue} min={0.01} unitLabel={areaUnit === 'acres' ? 'ac' : 'sq ft'} id="lawn-area" />
              <NumberInput label="Mower Deck Width" value={mowerWidthIn} onChange={setMowerWidthIn} min={12} unitLabel="in" id="lawn-deck" />
              <NumberInput label="Mowing Speed" value={operatingSpeedMph} onChange={setOperatingSpeedMph} min={0.5} step="0.5" unitLabel="mph" id="lawn-speed" />
              <PercentageInput label="Field Efficiency (%)" hint="Accounts for turns, overlap & gates (typically 60–80%)" value={fieldEfficiencyPct} onChange={setFieldEfficiencyPct} min={10} max={100} id="lawn-eff" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="String Trimming, Edging &amp; Blowing" value={trimmingAndEdgingMinutes} onChange={setTrimmingAndEdgingMinutes} min={0} unitLabel="min" id="lawn-trim" />
            <NumberInput label="Route Drive Time / Stop" value={travelMinutes} onChange={setTravelMinutes} min={0} unitLabel="min" id="lawn-travel" />
            <NumberInput label="Crew Count" value={crewCount} onChange={setCrewCount} min={1} step={1} id="lawn-crew" />
            <CurrencyInput label="Loaded Labor Rate ($/hr)" value={hourlyLaborRatePerWorker} onChange={v => { setHourlyLaborRatePerWorker(v); setSettingsSource('override'); }} id="lawn-rate" />
            <CurrencyInput label="Fuel Cost per Visit ($)" value={fuelCostPerVisit} onChange={setFuelCostPerVisit} id="lawn-fuel" />
            <CurrencyInput label="Mower Wear &amp; Blades / Visit ($)" value={equipmentCostPerVisit} onChange={setEquipmentCostPerVisit} id="lawn-equip" />
            <CurrencyInput label="Minimum Job Charge ($)" value={minimumJobCharge} onChange={setMinimumJobCharge} id="lawn-min" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="lawn-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Service Frequency"
              value={serviceFrequency}
              onChange={v => handleFrequencyChange(v as MowingFrequency)}
              id="lawn-freq"
              options={[
                { value: 'weekly', label: 'Weekly Service' },
                { value: 'biweekly', label: 'Bi-Weekly Service' },
                { value: 'monthly', label: 'Monthly Service' },
                { value: 'one-time', label: 'One-Time Cut' },
              ]}
            />
            <NumberInput
              label="Mowing Visits per Season"
              value={serviceFrequency === 'one-time' ? 1 : visitsPerSeason}
              onChange={setVisitsPerSeason}
              min={1}
              step={1}
              disabled={serviceFrequency === 'one-time'}
              id="lawn-visits"
            />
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
                    Suggested Price per Visit
                  </span>
                  <CurrencyAmount value={result.suggestedPricePerVisit} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  {result.minimumChargeApplied && (
                    <span className="text-xs font-semibold text-profit-inverse block mt-1">
                      Minimum charge applied (margin price was {formatCurrency(result.calculatedMarginPrice)}).
                    </span>
                  )}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit / Visit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfitPerVisit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Total Route Time</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.totalRouteMinutes} min</span>
                    <span className="text-[11px] text-text-muted">{result.mowingMinutes}m mow + {trimmingAndEdgingMinutes}m trim + {travelMinutes}m drive</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Seasonal Revenue</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.projectedSeasonalRevenue)}</span>
                    <span className="text-[11px] text-text-muted">Profit: {formatCurrency(result.projectedSeasonalProfit)}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Turf Area:</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.lawnAreaSqFt)} sq ft ({result.lawnAreaAcres} ac)</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Crew Labor ({result.totalPersonHours} person-hrs):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCostPerVisit)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Fuel &amp; Equipment Allocation:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(fuelCostPerVisit + equipmentCostPerVisit)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost per Visit:</span><span className="tabular-nums">{formatCurrency(result.totalCostPerVisit)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.suggestedPricePerVisit} totalLabel="Visit Price" items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Lawn Mowing Pricing Calculator',
                    sourceRoute: '/calculators/lawn-mowing-pricing/',
                    laborCost: result.laborCostPerVisit,
                    materialCost: fuelCostPerVisit,
                    otherCost: equipmentCostPerVisit,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'lawn-labor', category: 'labor', description: `Mowing & trimming crew (${result.totalPersonHours} person-hrs)`, quantity: result.totalPersonHours, unit: 'hrs', unitCost: hourlyLaborRatePerWorker },
                      { id: 'lawn-equip', category: 'equipment', description: 'Mower fuel & wear per visit', quantity: 1, unit: 'visit', unitCost: fuelCostPerVisit + equipmentCostPerVisit },
                    ],
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Lawn Maintenance Estimate"
          finalPrice={result.suggestedPricePerVisit}
          customerLineItems={[
            { label: `Lawn Mowing, Trimming & Blowing (${serviceFrequency})`, quantityDisplay: `${formatQuantity(result.lawnAreaSqFt)} sq ft`, amount: result.suggestedPricePerVisit },
          ]}
          assumptions={[
            `Estimated visit price based on ${formatQuantity(result.lawnAreaSqFt)} sq ft turf area and ${serviceFrequency} service schedule.`,
            `Projected seasonal total (${serviceFrequency === 'one-time' ? 1 : visitsPerSeason} visits): ${formatCurrency(result.projectedSeasonalRevenue)}.`,
          ]}
        />
      )}
    </div>
  );
};
