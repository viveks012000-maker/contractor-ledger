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
import { calculatePaintingEstimate, type PaintAreaInputMode, type PrimerScope } from '../../lib/calculators/paintingEstimate';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const PaintingEstimateCalculator: React.FC = () => {
  const [areaMode, setAreaMode] = useState<PaintAreaInputMode>('room-dimensions');
  const [roomLengthFt, setRoomLengthFt] = useState(14);
  const [roomWidthFt, setRoomWidthFt] = useState(12);
  const [wallHeightFt, setWallHeightFt] = useState(9);
  const [includeCeiling, setIncludeCeiling] = useState(true);
  const [directWallAreaSqFt, setDirectWallAreaSqFt] = useState(468);
  const [directCeilingAreaSqFt, setDirectCeilingAreaSqFt] = useState(168);
  const [doorsCount, setDoorsCount] = useState(2);
  const [areaPerDoorSqFt, setAreaPerDoorSqFt] = useState(21);
  const [windowsCount, setWindowsCount] = useState(2);
  const [areaPerWindowSqFt, setAreaPerWindowSqFt] = useState(15);
  const [wallCoats, setWallCoats] = useState(2);
  const [ceilingCoats, setCeilingCoats] = useState(1);
  const [paintCoverageSqFtPerGallon, setPaintCoverageSqFtPerGallon] = useState(350);
  const [paintCostPerGallon, setPaintCostPerGallon] = useState(55);
  const [primerScope, setPrimerScope] = useState<PrimerScope>('walls-only');
  const [customPrimerSqFt, setCustomPrimerSqFt] = useState(100);
  const [primerCoats, setPrimerCoats] = useState(1);
  const [primerCoverageSqFtPerGallon, setPrimerCoverageSqFtPerGallon] = useState(300);
  const [primerCostPerGallon, setPrimerCostPerGallon] = useState(38);
  const [wasteAllowancePct, setWasteAllowancePct] = useState(10);
  const [surfacePrepHours, setSurfacePrepHours] = useState(2);
  const [paintingHoursTotal, setPaintingHoursTotal] = useState(6);
  const [hourlyLaborRate, setHourlyLaborRate] = useState(55);
  const [additionalMaterialsCost, setAdditionalMaterialsCost] = useState(45);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculatePaintingEstimate({
    areaMode,
    roomLengthFt,
    roomWidthFt,
    wallHeightFt,
    includeCeiling,
    directWallAreaSqFt,
    directCeilingAreaSqFt,
    doorsCount,
    areaPerDoorSqFt,
    windowsCount,
    areaPerWindowSqFt,
    wallCoats,
    ceilingCoats,
    paintCoverageSqFtPerGallon,
    paintCostPerGallon,
    primerScope,
    customPrimerSqFt,
    primerCoats,
    primerCoverageSqFtPerGallon,
    primerCostPerGallon,
    wasteAllowancePct,
    surfacePrepHours,
    paintingHoursTotal,
    hourlyLaborRate,
    additionalMaterialsCost,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setHourlyLaborRate(Math.round((s.defaultLaborRate * (1 + s.defaultBurdenPercent / 100)) * 100) / 100);
    setOverheadMode('percentage');
    setOverheadValue(s.defaultOverheadPercent);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setAreaMode('room-dimensions');
    setRoomLengthFt(14);
    setRoomWidthFt(12);
    setWallHeightFt(9);
    setIncludeCeiling(true);
    setDirectWallAreaSqFt(468);
    setDirectCeilingAreaSqFt(168);
    setDoorsCount(2);
    setAreaPerDoorSqFt(21);
    setWindowsCount(2);
    setAreaPerWindowSqFt(15);
    setWallCoats(2);
    setCeilingCoats(1);
    setPaintCoverageSqFtPerGallon(350);
    setPaintCostPerGallon(55);
    setPrimerScope('walls-only');
    setCustomPrimerSqFt(100);
    setPrimerCoats(1);
    setPrimerCoverageSqFtPerGallon(300);
    setPrimerCostPerGallon(38);
    setWasteAllowancePct(10);
    setSurfacePrepHours(2);
    setPaintingHoursTotal(6);
    setHourlyLaborRate(55);
    setAdditionalMaterialsCost(45);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="layers"
        title="Painting Estimate &amp; Gallon Calculator"
        subtitle="Deducts openings cleanly and tracks total painting hours without double-counting coats."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Area Entry Mode"
              value={areaMode}
              onChange={setAreaMode}
              options={[
                { value: 'room-dimensions', label: 'Room Length × Width × Height' },
                { value: 'direct-area', label: 'Direct Wall &amp; Ceiling Sq Ft' },
              ]}
            />

            {areaMode === 'room-dimensions' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <NumberInput label="Room Length" value={roomLengthFt} onChange={setRoomLengthFt} min={0} unitLabel="ft" id="paint-len" />
                <NumberInput label="Room Width" value={roomWidthFt} onChange={setRoomWidthFt} min={0} unitLabel="ft" id="paint-wid" />
                <NumberInput label="Wall Height" value={wallHeightFt} onChange={setWallHeightFt} min={0} unitLabel="ft" id="paint-ht" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Gross Wall Area" value={directWallAreaSqFt} onChange={setDirectWallAreaSqFt} min={0} unitLabel="sq ft" id="paint-dir-wall" />
                <NumberInput label="Ceiling Area" value={directCeilingAreaSqFt} onChange={setDirectCeilingAreaSqFt} min={0} unitLabel="sq ft" id="paint-dir-ceil" />
              </div>
            )}

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={includeCeiling}
                onChange={e => setIncludeCeiling(e.target.checked)}
                className="w-4 h-4 accent-brand-copper rounded"
              />
              <span>Include Ceiling Surface in Paint Estimate</span>
            </label>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <NumberInput label="Doors" value={doorsCount} onChange={setDoorsCount} min={0} step={1} id="paint-doors" />
            <NumberInput label="Sq Ft / Door" value={areaPerDoorSqFt} onChange={setAreaPerDoorSqFt} min={0} unitLabel="sq ft" id="paint-door-sf" />
            <NumberInput label="Windows" value={windowsCount} onChange={setWindowsCount} min={0} step={1} id="paint-windows" />
            <NumberInput label="Sq Ft / Window" value={areaPerWindowSqFt} onChange={setAreaPerWindowSqFt} min={0} unitLabel="sq ft" id="paint-win-sf" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Wall Coats" value={wallCoats} onChange={setWallCoats} min={0} step={1} id="paint-wall-coats" />
            <NumberInput label="Ceiling Coats" value={ceilingCoats} onChange={setCeilingCoats} min={0} step={1} disabled={!includeCeiling} id="paint-ceil-coats" />
            <NumberInput label="Paint Coverage" hint="Manufacturer sq ft / gal / coat" value={paintCoverageSqFtPerGallon} onChange={setPaintCoverageSqFtPerGallon} min={1} unitLabel="sq ft/gal" id="paint-cov" />
            <CurrencyInput label="Paint Cost per Gallon ($)" value={paintCostPerGallon} onChange={setPaintCostPerGallon} id="paint-gal-cost" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SelectInput
              label="Primer Application Scope"
              value={primerScope}
              onChange={v => setPrimerScope(v as PrimerScope)}
              id="paint-primer-scope"
              options={[
                { value: 'none', label: 'No Primer Required' },
                { value: 'walls-only', label: 'Walls Only' },
                { value: 'walls-and-ceiling', label: 'Walls & Ceiling' },
                { value: 'spot-custom', label: 'Spot Priming (Custom Sq Ft)' },
              ]}
            />
            {primerScope !== 'none' && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {primerScope === 'spot-custom' && (
                  <NumberInput label="Spot Primer Area" value={customPrimerSqFt} onChange={setCustomPrimerSqFt} min={0} unitLabel="sq ft" id="paint-spot-sf" />
                )}
                <NumberInput label="Primer Coats" value={primerCoats} onChange={setPrimerCoats} min={0} step={1} id="paint-primer-coats" />
                <NumberInput label="Primer Coverage" value={primerCoverageSqFtPerGallon} onChange={setPrimerCoverageSqFtPerGallon} min={1} unitLabel="sq ft/gal" id="paint-primer-cov" />
                <CurrencyInput label="Primer Cost / Gal ($)" value={primerCostPerGallon} onChange={setPrimerCostPerGallon} id="paint-primer-cost" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <PercentageInput label="Material Waste Allowance (%)" hint="Roller soak, cut-in, touch-up" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="paint-waste" />
            <CurrencyInput label="Tape, Caulk, Rollers &amp; Sundries ($)" value={additionalMaterialsCost} onChange={setAdditionalMaterialsCost} id="paint-sundries" />
            <NumberInput label="Surface Prep Hours" hint="Patching, sanding, masking" value={surfacePrepHours} onChange={setSurfacePrepHours} min={0} unitLabel="hrs" id="paint-prep-hrs" />
            <NumberInput label="Total Painting Hours (All Coats)" hint="Total application hours across every coat" value={paintingHoursTotal} onChange={setPaintingHoursTotal} min={0} unitLabel="hrs" id="paint-app-hrs" />
            <CurrencyInput label="Loaded Labor Rate ($/hr)" value={hourlyLaborRate} onChange={v => { setHourlyLaborRate(v); setSettingsSource('override'); }} id="paint-labor-rate" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="paint-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[{ value: 'fixed', label: 'Fixed Dollar ($)' }, { value: 'percentage', label: 'Direct Cost %' }]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="paint-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="paint-oh-pct" />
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
                {result.openingsCappedWarning && (
                  <p className="rounded border border-error-border bg-error-bg/20 p-2.5 text-xs text-error-text">
                    Door and window openings exceed gross wall area; wall area was floored at 0 sq ft.
                  </p>
                )}
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Recommended Job Price
                  </span>
                  <CurrencyAmount value={result.recommendedSellingPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Gross Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Paint Required</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.paintGallonsToBuy} gal</span>
                    <span className="text-[11px] text-text-muted">Exact: {result.paintGallonsExact} gal</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Net Paintable Area</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.netPaintableAreaSqFt)} sq ft</span>
                    <span className="text-[11px] text-text-muted">-{formatQuantity(result.openingsDeductedSqFt)} openings</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Paint ({result.paintGallonsToBuy} gal):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.paintCost)}</span></div>
                  {result.primerGallonsToBuy > 0 && (
                    <div className="flex justify-between"><span className="text-text-secondary">Primer ({result.primerGallonsToBuy} gal, exact {result.primerGallonsExact}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.primerCost)}</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-text-secondary">Total Materials &amp; Sundries:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Prep + Painting Labor ({formatQuantity(surfacePrepHours + paintingHoursTotal)} hrs):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalLaborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost:</span><span className="tabular-nums">{formatCurrency(result.totalCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Painting Estimate Calculator',
                    sourceRoute: '/calculators/painting-estimate/',
                    laborCost: result.totalLaborCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: 0,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'paint-gal', category: 'materials', description: `Interior/Exterior finish paint (${result.paintGallonsToBuy} gal)`, quantity: result.paintGallonsToBuy, unit: 'gal', unitCost: paintCostPerGallon },
                      ...(result.primerGallonsToBuy > 0 ? [{ id: 'paint-prim', category: 'materials' as const, description: `Primer (${result.primerGallonsToBuy} gal)`, quantity: result.primerGallonsToBuy, unit: 'gal', unitCost: primerCostPerGallon }] : []),
                      ...(additionalMaterialsCost > 0 ? [{ id: 'paint-sundry', category: 'materials' as const, description: 'Painting prep supplies & sundries', quantity: 1, unit: 'lump', unitCost: additionalMaterialsCost }] : []),
                      { id: 'paint-labor', category: 'labor', description: 'Surface prep & painting labor', quantity: surfacePrepHours + paintingHoursTotal, unit: 'hrs', unitCost: hourlyLaborRate },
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
            calculatorTitle="Painting Job Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Paint, Primer & Surface Preparation Materials', quantityDisplay: `${result.paintGallonsToBuy} gal finish paint${result.primerGallonsToBuy > 0 ? ` + ${result.primerGallonsToBuy} gal primer` : ''}`, amount: Math.round((result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Surface Preparation & Coating Application', quantityDisplay: `${formatQuantity(result.netPaintableAreaSqFt)} net sq ft`, amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `Net wall area: ${formatQuantity(result.netWallAreaSqFt)} sq ft (${wallCoats} coat(s)); ceiling area: ${formatQuantity(result.paintableCeilingAreaSqFt)} sq ft (${includeCeiling ? ceilingCoats : 0} coat(s)).`,
              `Openings deducted: ${formatQuantity(result.openingsDeductedSqFt)} sq ft. Paint coverage assumed at ${paintCoverageSqFtPerGallon} sq ft/gal with ${wasteAllowancePct}% waste.`,
            ]}
          />
        </>
      )}
    </div>
  );
};
