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
import { calculateDrywallMaterialCost, type DrywallSheetSize } from '../../lib/calculators/drywallMaterialCost';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const DrywallMaterialCalculator: React.FC = () => {
  const [wallAreaSqFt, setWallAreaSqFt] = useState(640);
  const [ceilingAreaSqFt, setCeilingAreaSqFt] = useState(240);
  const [doorsCount, setDoorsCount] = useState(2);
  const [doorAreaSqFt, setDoorAreaSqFt] = useState(21);
  const [windowsCount, setWindowsCount] = useState(2);
  const [windowAreaSqFt, setWindowAreaSqFt] = useState(15);
  const [layers, setLayers] = useState(1);
  const [sheetSize, setSheetSize] = useState<DrywallSheetSize>('4x8');
  const [customSheetWidthFt, setCustomSheetWidthFt] = useState(4);
  const [customSheetLengthFt, setCustomSheetLengthFt] = useState(8);
  const [wasteAllowancePct, setWasteAllowancePct] = useState(12);
  const [screwsPerSheet, setScrewsPerSheet] = useState(32);
  const [screwsPerBox, setScrewsPerBox] = useState(1000);
  const [compoundSqFtPerGallon, setCompoundSqFtPerGallon] = useState(100);
  const [tapeSqFtPerRoll, setTapeSqFtPerRoll] = useState(350);
  const [costPerSheet, setCostPerSheet] = useState(15.5);
  const [costPerScrewBox, setCostPerScrewBox] = useState(28);
  const [costPerGallonCompound, setCostPerGallonCompound] = useState(19);
  const [costPerTapeRoll, setCostPerTapeRoll] = useState(7.5);
  const [hangingLaborCost, setHangingLaborCost] = useState(950);
  const [finishingLaborCost, setFinishingLaborCost] = useState(1100);
  const [additionalMaterialsCost, setAdditionalMaterialsCost] = useState(65);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateDrywallMaterialCost({
    wallAreaSqFt,
    ceilingAreaSqFt,
    doorsCount,
    doorAreaSqFt,
    windowsCount,
    windowAreaSqFt,
    layers,
    sheetSize,
    customSheetWidthFt,
    customSheetLengthFt,
    wasteAllowancePct,
    screwsPerSheet,
    screwsPerBox,
    compoundSqFtPerGallon,
    tapeSqFtPerRoll,
    costPerSheet,
    costPerScrewBox,
    costPerGallonCompound,
    costPerTapeRoll,
    hangingLaborCost,
    finishingLaborCost,
    additionalMaterialsCost,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setOverheadMode('percentage');
    setOverheadValue(s.defaultOverheadPercent);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setWallAreaSqFt(640);
    setCeilingAreaSqFt(240);
    setDoorsCount(2);
    setDoorAreaSqFt(21);
    setWindowsCount(2);
    setWindowAreaSqFt(15);
    setLayers(1);
    setSheetSize('4x8');
    setCustomSheetWidthFt(4);
    setCustomSheetLengthFt(8);
    setWasteAllowancePct(12);
    setScrewsPerSheet(32);
    setScrewsPerBox(1000);
    setCompoundSqFtPerGallon(100);
    setTapeSqFtPerRoll(350);
    setCostPerSheet(15.5);
    setCostPerScrewBox(28);
    setCostPerGallonCompound(19);
    setCostPerTapeRoll(7.5);
    setHangingLaborCost(950);
    setFinishingLaborCost(1100);
    setAdditionalMaterialsCost(65);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="layers"
        title="Drywall Sheets, Compound &amp; Finishing Cost"
        subtitle="Area-based sheet estimation with user-entered compound and fastener coverages."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Gross Wall Area (sq ft)" value={wallAreaSqFt} onChange={setWallAreaSqFt} min={0} unitLabel="sq ft" id="dw-wall" />
            <NumberInput label="Ceiling Area (sq ft)" value={ceilingAreaSqFt} onChange={setCeilingAreaSqFt} min={0} unitLabel="sq ft" id="dw-ceil" />
            <NumberInput label="Doors Count" value={doorsCount} onChange={setDoorsCount} min={0} step={1} id="dw-doors" />
            <NumberInput label="Sq Ft per Door" value={doorAreaSqFt} onChange={setDoorAreaSqFt} min={0} unitLabel="sq ft" id="dw-door-sf" />
            <NumberInput label="Windows Count" value={windowsCount} onChange={setWindowsCount} min={0} step={1} id="dw-wins" />
            <NumberInput label="Sq Ft per Window" value={windowAreaSqFt} onChange={setWindowAreaSqFt} min={0} unitLabel="sq ft" id="dw-win-sf" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <SelectInput
                label="Sheet Size"
                value={sheetSize}
                onChange={v => setSheetSize(v as DrywallSheetSize)}
                id="dw-sheet-size"
                options={[
                  { value: '4x8', label: '4 ft × 8 ft (32 sq ft)' },
                  { value: '4x10', label: '4 ft × 10 ft (40 sq ft)' },
                  { value: '4x12', label: '4 ft × 12 ft (48 sq ft)' },
                  { value: 'custom', label: 'Custom Dimensions' },
                ]}
              />
              <NumberInput label="Drywall Layers" hint="e.g. 2 for fire-rated assemblies" value={layers} onChange={setLayers} min={1} step={1} id="dw-layers" />
              <PercentageInput label="Sheet Waste (%)" hint="Openings & cut scrap" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="dw-waste" />
            </div>
            {sheetSize === 'custom' && (
              <div className="grid grid-cols-2 gap-4">
                <NumberInput label="Sheet Width (ft)" value={customSheetWidthFt} onChange={setCustomSheetWidthFt} min={1} unitLabel="ft" id="dw-cw" />
                <NumberInput label="Sheet Length (ft)" value={customSheetLengthFt} onChange={setCustomSheetLengthFt} min={1} unitLabel="ft" id="dw-cl" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Screws per Sheet" hint="User-entered fastener density" value={screwsPerSheet} onChange={setScrewsPerSheet} min={0} step={1} id="dw-screw-sh" />
            <NumberInput label="Screws per Box" value={screwsPerBox} onChange={setScrewsPerBox} min={1} step={1} id="dw-screw-box" />
            <NumberInput label="Compound Coverage (sq ft/gal)" hint="Varies by Level 3/4/5 finish" value={compoundSqFtPerGallon} onChange={setCompoundSqFtPerGallon} min={1} unitLabel="sq ft/gal" id="dw-mud-cov" />
            <NumberInput label="Tape Coverage (sq ft/roll)" hint="User-entered seam allowance" value={tapeSqFtPerRoll} onChange={setTapeSqFtPerRoll} min={1} unitLabel="sq ft/roll" id="dw-tape-cov" />
            <CurrencyInput label="Cost per Sheet ($)" value={costPerSheet} onChange={setCostPerSheet} id="dw-sheet-cost" />
            <CurrencyInput label="Cost per Screw Box ($)" value={costPerScrewBox} onChange={setCostPerScrewBox} id="dw-screw-cost" />
            <CurrencyInput label="Compound Cost / Gal ($)" value={costPerGallonCompound} onChange={setCostPerGallonCompound} id="dw-mud-cost" />
            <CurrencyInput label="Tape Cost / Roll ($)" value={costPerTapeRoll} onChange={setCostPerTapeRoll} id="dw-tape-cost" />
            <CurrencyInput label="Corner Bead &amp; Sundries ($)" value={additionalMaterialsCost} onChange={setAdditionalMaterialsCost} id="dw-extra-mat" />
            <CurrencyInput label="Hanging Labor Cost ($)" value={hangingLaborCost} onChange={setHangingLaborCost} id="dw-hang-labor" />
            <CurrencyInput label="Taping &amp; Finishing Labor ($)" value={finishingLaborCost} onChange={setFinishingLaborCost} id="dw-fin-labor" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="dw-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[{ value: 'fixed', label: 'Fixed Dollar ($)' }, { value: 'percentage', label: 'Direct Cost %' }]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="dw-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="dw-oh-pct" />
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
                    Recommended Drywall Bid Price
                  </span>
                  <CurrencyAmount value={result.recommendedSellingPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Gross Profit:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Drywall Sheets</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.sheetsNeeded} sheets</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.wasteAdjustedAreaSqFt)} sq ft w/ waste</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Mud, Tape &amp; Screws</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{result.compoundGallonsNeeded} gal / {result.tapeRollsNeeded} rolls</span>
                    <span className="text-[11px] text-text-muted">{result.screwBoxesNeeded} screw box(es) (~{result.estimatedScrews})</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Net Exposed Surface ({layers} layer):</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.singleLayerSurfaceSqFt)} sq ft</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Total Material Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Hanging &amp; Finishing Labor:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalLaborAndFinishingCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost:</span><span className="tabular-nums">{formatCurrency(result.totalJobCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Drywall Material & Cost Calculator',
                    sourceRoute: '/calculators/drywall-material-cost/',
                    laborCost: result.totalLaborAndFinishingCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: 0,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'dw-sheets', category: 'materials', description: `Drywall sheets (${result.sheetsNeeded} × ${sheetSize})`, quantity: result.sheetsNeeded, unit: 'sheets', unitCost: costPerSheet },
                      { id: 'dw-fin-mat', category: 'materials', description: `Compound (${result.compoundGallonsNeeded} gal), tape (${result.tapeRollsNeeded}), screws & corner bead`, quantity: 1, unit: 'lot', unitCost: result.totalMaterialCost - (result.sheetsNeeded * costPerSheet) },
                      { id: 'dw-labor', category: 'labor', description: 'Drywall hanging & taping/finishing labor', quantity: 1, unit: 'lump', unitCost: result.totalLaborAndFinishingCost },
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
            calculatorTitle="Drywall Supply &amp; Installation Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Drywall Board, Compound, Tape & Fasteners', quantityDisplay: `${result.sheetsNeeded} sheets (${formatQuantity(result.singleLayerSurfaceSqFt)} sq ft)`, amount: Math.round((result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Board Hanging, Taping & Finishing Scope', amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `Area-based sheet calculation (${layers} layer(s), ${wasteAllowancePct}% waste). Does not replace room-by-room stud layout cutting plans.`,
            ]}
          />
        </>
      )}
    </div>
  );
};
