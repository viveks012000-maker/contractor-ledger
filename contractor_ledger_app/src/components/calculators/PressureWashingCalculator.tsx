import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SelectInput } from '../ui/SelectInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { ScenarioComparisonCard } from '../ui/ScenarioComparisonCard';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { CalculatorTransferBar } from '../ui/CalculatorTransferBar';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculatePressureWashingPricing, type PressureWashSurface } from '../../lib/calculators/pressureWashingPricing';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const PressureWashingCalculator: React.FC = () => {
  const [cleaningAreaSqFt, setCleaningAreaSqFt] = useState(1500);
  const [surfaceCategory, setSurfaceCategory] = useState<PressureWashSurface>('concrete-driveway');
  const [productionRateSqFtPerHr, setProductionRateSqFtPerHr] = useState(750);
  const [crewCount, setCrewCount] = useState(1);
  const [hourlyLaborRatePerWorker, setHourlyLaborRatePerWorker] = useState(40);
  const [chemicalGallons, setChemicalGallons] = useState(2);
  const [chemicalPricePerGallon, setChemicalPricePerGallon] = useState(15);
  const [equipmentHourlyCost, setEquipmentHourlyCost] = useState(10);
  const [setupAndCleanupMinutes, setSetupAndCleanupMinutes] = useState(30);
  const [roundTripMiles, setRoundTripMiles] = useState(20);
  const [vehicleCostPerMile, setVehicleCostPerMile] = useState(0.70);
  const [minimumServiceCharge, setMinimumServiceCharge] = useState(175);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('fixed');
  const [overheadValue, setOverheadValue] = useState(0);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculatePressureWashingPricing({
    cleaningAreaSqFt,
    surfaceCategory,
    productionRateSqFtPerHr,
    crewCount,
    hourlyLaborRatePerWorker,
    chemicalGallons,
    chemicalPricePerGallon,
    equipmentHourlyCost,
    setupAndCleanupMinutes,
    roundTripMiles,
    vehicleCostPerMile,
    minimumServiceCharge,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setHourlyLaborRatePerWorker(Math.round((s.defaultLaborRate * (1 + s.defaultBurdenPercent / 100)) * 100) / 100);
    setVehicleCostPerMile(s.defaultVehicleCostPerMile);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setCleaningAreaSqFt(1500);
    setSurfaceCategory('concrete-driveway');
    setProductionRateSqFtPerHr(750);
    setCrewCount(1);
    setHourlyLaborRatePerWorker(40);
    setChemicalGallons(2);
    setChemicalPricePerGallon(15);
    setEquipmentHourlyCost(10);
    setSetupAndCleanupMinutes(30);
    setRoundTripMiles(20);
    setVehicleCostPerMile(0.70);
    setMinimumServiceCharge(175);
    setOverheadMode('fixed');
    setOverheadValue(0);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="droplet"
        title="Pressure Washing &amp; Soft-Wash Pricing"
        subtitle="Build quotes from your own speed, chemical, equipment, and travel costs (no invented market rates)."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Cleaning Area (sq ft)" hint="Measured surface area" value={cleaningAreaSqFt} onChange={setCleaningAreaSqFt} min={1} unitLabel="sq ft" id="pw-area" />
            <SelectInput
              label="Surface Category"
              hint="Sets quote scope label only"
              value={surfaceCategory}
              onChange={v => setSurfaceCategory(v as PressureWashSurface)}
              id="pw-surface"
              options={[
                { value: 'concrete-driveway', label: 'Concrete Driveway / Walk' },
                { value: 'wood-deck', label: 'Wood / Composite Deck' },
                { value: 'vinyl-siding', label: 'House / Vinyl Siding' },
                { value: 'brick-paver', label: 'Brick / Paver Patio' },
                { value: 'roof-softwash', label: 'Roof Soft-Wash' },
                { value: 'custom', label: 'Commercial / Custom Surface' },
              ]}
            />
            <NumberInput label="Production Speed (sq ft/hr)" hint="Your crew's actual cleaning pace" value={productionRateSqFtPerHr} onChange={setProductionRateSqFtPerHr} min={1} unitLabel="sq ft/hr" id="pw-speed" />
            <NumberInput label="Setup &amp; Cleanup Time" hint="Hose layout, pre-wet, rinse, pack-up" value={setupAndCleanupMinutes} onChange={setSetupAndCleanupMinutes} min={0} unitLabel="min" id="pw-setup" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Crew Size" hint="Workers on job" value={crewCount} onChange={setCrewCount} min={1} step={1} id="pw-crew" />
            <CurrencyInput label="Loaded Labor Cost ($/hr)" hint="Per worker incl. payroll burden" value={hourlyLaborRatePerWorker} onChange={v => { setHourlyLaborRatePerWorker(v); setSettingsSource('override'); }} id="pw-labor-rate" />
            <NumberInput label="Chemical / Detergent Used" hint="Mixed or concentrate gallons" value={chemicalGallons} onChange={setChemicalGallons} min={0} unitLabel="gal" id="pw-chem-gal" />
            <CurrencyInput label="Chemical Cost ($/gal)" hint="Your supplier cost per gallon" value={chemicalPricePerGallon} onChange={setChemicalPricePerGallon} id="pw-chem-price" />
            <CurrencyInput label="Equipment / Fuel ($/wash hr)" hint="Washer wear, fuel, pump upkeep" value={equipmentHourlyCost} onChange={setEquipmentHourlyCost} id="pw-equip-hr" />
            <NumberInput label="Round-Trip Travel Distance" hint="Miles to and from job site" value={roundTripMiles} onChange={setRoundTripMiles} min={0} unitLabel="mi" id="pw-miles" />
            <CurrencyInput label="Vehicle Cost ($/mile)" hint="Avoid double-counting if inside overhead" value={vehicleCostPerMile} onChange={v => { setVehicleCostPerMile(v); setSettingsSource('override'); }} id="pw-mile-cost" />
            <CurrencyInput label="Minimum Service Charge ($)" hint="Minimum quote floor for small stops" value={minimumServiceCharge} onChange={setMinimumServiceCharge} id="pw-min-charge" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <SegmentedToggle
                label="Overhead"
                value={overheadMode}
                onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
                options={[{ value: 'fixed', label: 'Fixed $' }, { value: 'percentage', label: 'Direct %' }]}
              />
              {overheadMode === 'fixed' ? (
                <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="pw-oh-fixed" />
              ) : (
                <PercentageInput label="Overhead (%)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="pw-oh-pct" />
              )}
            </div>
            <PercentageInput label="Target Gross Margin (%)" hint="Desired profit yield on quote" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="pw-margin" />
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
                    Suggested Customer Quote
                  </span>
                  <CurrencyAmount
                    value={result.suggestedQuote}
                    aria-live="polite"
                    aria-atomic="true"
                    className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums"
                  />
                  {result.minimumChargeApplied && (
                    <span className="text-xs font-semibold text-profit-inverse block mt-1">
                      Minimum service charge applied (margin price was {formatCurrency(result.calculatedMarginPrice)}).
                    </span>
                  )}
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Est. On-Site Time</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.totalOnSiteHours)} hrs</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.totalPersonHours)} person-hrs</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Effective Rate</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">${result.pricePerSqFt.toFixed(2)}</span>
                    <span className="text-[11px] text-text-muted">per sq ft</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Crew Labor:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Chemicals &amp; Surfactants:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.chemicalCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Rig / Equipment Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.equipmentCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Travel Expense:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.travelCost)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Job Cost:</span><span className="tabular-nums">{formatCurrency(result.totalJobCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.suggestedQuote} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Pressure Washing Pricing Calculator',
                    sourceRoute: '/calculators/pressure-washing-pricing/',
                    laborCost: result.laborCost,
                    materialCost: result.chemicalCost,
                    otherCost: Math.round((result.equipmentCost + result.travelCost) * 100) / 100,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'pw-labor', category: 'labor', description: `Pressure washing crew (${formatQuantity(result.totalPersonHours)} person-hrs)`, quantity: result.totalPersonHours, unit: 'hrs', unitCost: hourlyLaborRatePerWorker },
                      { id: 'pw-chem', category: 'materials', description: 'Cleaning chemicals & detergents', quantity: chemicalGallons, unit: 'gal', unitCost: chemicalPricePerGallon },
                      { id: 'pw-equip', category: 'equipment', description: 'Washer equipment & fuel', quantity: result.washingHours, unit: 'hrs', unitCost: equipmentHourlyCost },
                      ...(result.travelCost > 0 ? [{ id: 'pw-travel', category: 'other' as const, description: `Vehicle travel (${roundTripMiles} mi)`, quantity: roundTripMiles, unit: 'mi', unitCost: vehicleCostPerMile }] : []),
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
            <ScenarioComparisonCard directCost={result.directCost} overhead={result.allocatedOverhead} targetMarginPct={targetMarginPct} />
          </div>
          <EstimateExportBar
            calculatorTitle="Pressure Washing Service Quote"
            finalPrice={result.suggestedQuote}
            customerLineItems={[
              { label: `Exterior Surface Cleaning (${surfaceCategory.replace(/-/g, ' ')})`, quantityDisplay: `${formatQuantity(cleaningAreaSqFt)} sq ft`, amount: result.suggestedQuote },
            ]}
            assumptions={[
              `Estimated cleaning area: ${formatQuantity(cleaningAreaSqFt)} sq ft; estimated on-site duration: ${formatQuantity(result.totalOnSiteHours)} hours.`,
              result.minimumChargeApplied ? `Minimum service charge of ${formatCurrency(minimumServiceCharge)} applied.` : 'Priced from user-entered crew, chemical, equipment, and travel costs.',
            ]}
          />
        </>
      )}
    </div>
  );
};
