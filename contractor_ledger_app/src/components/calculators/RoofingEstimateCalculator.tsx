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
import {
  calculateRoofingEstimate,
  type RoofAreaMode,
  type RoofLaborMode,
  type RoofMaterialType,
} from '../../lib/calculators/roofingEstimate';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const RoofingEstimateCalculator: React.FC = () => {
  const [areaMode, setAreaMode] = useState<RoofAreaMode>('footprint-pitch');
  const [footprintAreaSqFt, setFootprintAreaSqFt] = useState(2000);
  const [roofPitchRise, setRoofPitchRise] = useState(5);
  const [directRoofAreaSqFt, setDirectRoofAreaSqFt] = useState(2167);
  const [materialType, setMaterialType] = useState<RoofMaterialType>('asphalt-shingle');
  const [coveragePerUnitSqFt, setCoveragePerUnitSqFt] = useState(33.33);
  const [materialCostPerUnit, setMaterialCostPerUnit] = useState(40);
  const [wasteAllowancePct, setWasteAllowancePct] = useState(10);
  const [underlaymentCoveragePerRollSqFt, setUnderlaymentCoveragePerRollSqFt] = useState(1000);
  const [underlaymentCostPerRoll, setUnderlaymentCostPerRoll] = useState(120);
  const [tearOffCost, setTearOffCost] = useState(1000);
  const [disposalCost, setDisposalCost] = useState(500);
  const [additionalMaterialsCost, setAdditionalMaterialsCost] = useState(450);
  const [laborMode, setLaborMode] = useState<RoofLaborMode>('per-square');
  const [laborLumpSum, setLaborLumpSum] = useState(3250);
  const [laborCostPerSquare, setLaborCostPerSquare] = useState(150);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateRoofingEstimate({
    areaMode,
    footprintAreaSqFt,
    roofPitchRise,
    directRoofAreaSqFt,
    materialType,
    coveragePerUnitSqFt,
    materialCostPerUnit,
    wasteAllowancePct,
    underlaymentCoveragePerRollSqFt,
    underlaymentCostPerRoll,
    tearOffCost,
    disposalCost,
    additionalMaterialsCost,
    laborMode,
    laborLumpSum,
    laborCostPerSquare,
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
    setAreaMode('footprint-pitch');
    setFootprintAreaSqFt(2000);
    setRoofPitchRise(5);
    setDirectRoofAreaSqFt(2167);
    setMaterialType('asphalt-shingle');
    setCoveragePerUnitSqFt(33.33);
    setMaterialCostPerUnit(40);
    setWasteAllowancePct(10);
    setUnderlaymentCoveragePerRollSqFt(1000);
    setUnderlaymentCostPerRoll(120);
    setTearOffCost(1000);
    setDisposalCost(500);
    setAdditionalMaterialsCost(450);
    setLaborMode('per-square');
    setLaborLumpSum(3250);
    setLaborCostPerSquare(150);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="home"
        title="Roofing Area, Squares &amp; Bid Estimator"
        subtitle="Applies pitch multiplier only to horizontal footprints — direct roof measurements never get pitch-multiplied twice."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Measurement Input Mode"
              value={areaMode}
              onChange={setAreaMode}
              options={[
                { value: 'footprint-pitch', label: 'Footprint + Pitch' },
                { value: 'direct-roof-area', label: 'Direct Sloped Area' },
              ]}
            />
            {areaMode === 'footprint-pitch' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Horizontal Roof Footprint" hint="Includes eaves/overhangs" value={footprintAreaSqFt} onChange={setFootprintAreaSqFt} min={1} unitLabel="sq ft" id="roof-footprint" />
                <NumberInput label="Roof Pitch Rise (per 12 run)" hint="e.g. 5 for 5/12 pitch" value={roofPitchRise} onChange={setRoofPitchRise} min={0} max={36} unitLabel="/ 12" id="roof-pitch" />
              </div>
            ) : (
              <NumberInput label="Direct Sloped Roof Surface Area" hint="From aerial measurement or roof tape — pitch factor is 1.0x" value={directRoofAreaSqFt} onChange={setDirectRoofAreaSqFt} min={1} unitLabel="sq ft" id="roof-direct-area" />
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Roofing Material Type"
              value={materialType}
              onChange={v => setMaterialType(v as RoofMaterialType)}
              id="roof-mat-type"
              options={[
                { value: 'asphalt-shingle', label: 'Asphalt Shingles (Bundles)' },
                { value: 'metal-panel', label: 'Metal Panels / Standing Seam' },
                { value: 'tile', label: 'Clay / Concrete Tile' },
                { value: 'flat-membrane', label: 'TPO / EPDM Membrane' },
                { value: 'other', label: 'Specialty Roofing' },
              ]}
            />
            <PercentageInput label="Waste Allowance (%)" hint="Starter, ridge, hips, valleys" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="roof-waste" />
            <NumberInput label="Manufacturer Coverage / Unit" hint="e.g. 33.33 sq ft/bundle (3 bundles/sq)" value={coveragePerUnitSqFt} onChange={setCoveragePerUnitSqFt} min={0.1} unitLabel="sq ft" id="roof-unit-cov" />
            <CurrencyInput label="Material Cost / Unit ($)" hint="Price per bundle, sheet, or roll" value={materialCostPerUnit} onChange={setMaterialCostPerUnit} id="roof-unit-cost" />
            <NumberInput label="Underlayment Coverage / Roll" hint="Enter 0 to omit underlayment" value={underlaymentCoveragePerRollSqFt} onChange={setUnderlaymentCoveragePerRollSqFt} min={0} unitLabel="sq ft" id="roof-underlay-cov" />
            <CurrencyInput label="Underlayment Cost / Roll ($)" value={underlaymentCostPerRoll} onChange={setUnderlaymentCostPerRoll} id="roof-underlay-cost" />
            <CurrencyInput label="Tear-Off Cost ($)" hint="Existing roof removal" value={tearOffCost} onChange={setTearOffCost} id="roof-tearoff" />
            <CurrencyInput label="Dumpster &amp; Disposal ($)" value={disposalCost} onChange={setDisposalCost} id="roof-disposal" />
            <CurrencyInput label="Flashing, Vents, Drip Edge &amp; Nails ($)" value={additionalMaterialsCost} onChange={setAdditionalMaterialsCost} id="roof-extra-mat" />
            <PercentageInput label="Target Gross Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="roof-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-2">
              <SegmentedToggle
                label="Installation Labor"
                value={laborMode}
                onChange={setLaborMode}
                options={[{ value: 'per-square', label: 'Per Square' }, { value: 'lump-sum', label: 'Lump Sum' }]}
              />
              {laborMode === 'per-square' ? (
                <CurrencyInput label="Install Labor ($ / Square)" value={laborCostPerSquare} onChange={setLaborCostPerSquare} id="roof-labor-sq" />
              ) : (
                <CurrencyInput label="Total Install Labor ($)" value={laborLumpSum} onChange={setLaborLumpSum} id="roof-labor-lump" />
              )}
            </div>
            <div className="space-y-2">
              <SegmentedToggle
                label="Overhead"
                value={overheadMode}
                onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
                options={[{ value: 'fixed', label: 'Fixed $' }, { value: 'percentage', label: 'Direct %' }]}
              />
              {overheadMode === 'fixed' ? (
                <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="roof-oh-fixed" />
              ) : (
                <PercentageInput label="Overhead (%)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="roof-oh-pct" />
              )}
            </div>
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
                    Recommended Roofing Quote
                  </span>
                  <CurrencyAmount value={result.recommendedSellingPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Gross Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.expectedGrossProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Roofing Squares</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.roofingSquaresNet)} sq</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.roofSurfaceAreaSqFt)} sq ft ({result.pitchFactor}x)</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Material Units</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.materialUnitsNeeded}</span>
                    <span className="text-[11px] text-text-muted">+ {result.underlaymentRollsNeeded} underlayment rolls</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Roofing &amp; Underlayment Materials:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Installation Labor:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Tear-Off &amp; Disposal:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.tearOffAndDisposalCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost ({formatCurrency(result.pricePerSquare)}/sq sell):</span><span className="tabular-nums">{formatCurrency(result.totalJobCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Roofing Estimate Calculator',
                    sourceRoute: '/calculators/roofing-estimate/',
                    laborCost: result.laborCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: result.tearOffAndDisposalCost,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'roof-mat', category: 'materials', description: `Roofing material units (${result.materialUnitsNeeded} units)`, quantity: result.materialUnitsNeeded, unit: 'units', unitCost: materialCostPerUnit },
                      ...(result.underlaymentRollsNeeded > 0 ? [{ id: 'roof-ul', category: 'materials' as const, description: `Underlayment (${result.underlaymentRollsNeeded} rolls)`, quantity: result.underlaymentRollsNeeded, unit: 'rolls', unitCost: underlaymentCostPerRoll }] : []),
                      ...(additionalMaterialsCost > 0 ? [{ id: 'roof-acc', category: 'materials' as const, description: 'Flashing, ridge vent, drip edge & fasteners', quantity: 1, unit: 'lump', unitCost: additionalMaterialsCost }] : []),
                      ...(result.laborCost > 0 ? [{ id: 'roof-labor', category: 'labor' as const, description: 'Roof installation labor', quantity: 1, unit: 'lump', unitCost: result.laborCost }] : []),
                      ...(result.tearOffAndDisposalCost > 0 ? [{ id: 'roof-tear', category: 'other' as const, description: 'Tear-off & disposal', quantity: 1, unit: 'lump', unitCost: result.tearOffAndDisposalCost }] : []),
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
            calculatorTitle="Roofing Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Roofing Materials, Underlayment & Accessories', quantityDisplay: `${formatQuantity(result.roofingSquaresNet)} squares (${result.materialUnitsNeeded} units incl. ${wasteAllowancePct}% waste)`, amount: Math.round((result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Tear-Off, Disposal & Installation Scope', amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `Sloped surface area: ${formatQuantity(result.roofSurfaceAreaSqFt)} sq ft (${formatQuantity(result.roofingSquaresNet)} squares), pitch multiplier ${result.pitchFactor}x.`,
              'Quantity and pricing estimate only; structural decking condition, code compliance, and manufacturer warranty specifications must be verified on site.',
            ]}
          />
        </>
      )}
    </div>
  );
};
