import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { ScenarioComparisonCard } from '../ui/ScenarioComparisonCard';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { CalculatorTransferBar } from '../ui/CalculatorTransferBar';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  calculateConcreteQuantityCost,
  type ConcreteShape,
  type ConcreteSupplyMode,
} from '../../lib/calculators/concreteQuantityCost';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const ConcreteQuantityCalculator: React.FC = () => {
  const [shape, setShape] = useState<ConcreteShape>('rectangular-slab');
  const [sectionCount, setSectionCount] = useState(1);
  const [lengthFt, setLengthFt] = useState(20);
  const [widthFt, setWidthFt] = useState(15);
  const [thicknessIn, setThicknessIn] = useState(4);
  const [columnDiameterIn, setColumnDiameterIn] = useState(12);
  const [columnHeightFt, setColumnHeightFt] = useState(4);
  const [wastePct, setWastePct] = useState(10);
  const [supplyMode, setSupplyMode] = useState<ConcreteSupplyMode>('ready-mix');
  const [bagYieldCuFt, setBagYieldCuFt] = useState(0.60);
  const [costPerBag, setCostPerBag] = useState(7.25);
  const [readyMixPricePerCuYd, setReadyMixPricePerCuYd] = useState(185);
  const [deliveryFee, setDeliveryFee] = useState(150);
  const [laborAndEquipmentCost, setLaborAndEquipmentCost] = useState(1100);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateConcreteQuantityCost({
    shape,
    sectionCount,
    lengthFt,
    widthFt,
    thicknessIn,
    columnDiameterIn,
    columnHeightFt,
    wastePct,
    supplyMode,
    bagYieldCuFt,
    costPerBag,
    readyMixPricePerCuYd,
    deliveryFee,
    laborAndEquipmentCost,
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
    setShape('rectangular-slab');
    setSectionCount(1);
    setLengthFt(20);
    setWidthFt(15);
    setThicknessIn(4);
    setColumnDiameterIn(12);
    setColumnHeightFt(4);
    setWastePct(10);
    setSupplyMode('ready-mix');
    setBagYieldCuFt(0.60);
    setCostPerBag(7.25);
    setReadyMixPricePerCuYd(185);
    setDeliveryFee(150);
    setLaborAndEquipmentCost(1100);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="cube"
        title="Concrete Volume, Bags &amp; Cost Estimator"
        subtitle="Geometric volume estimation (1 cu yd = 27 cu ft). Does not perform structural mix or rebar engineering."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Concrete Structure Shape"
              value={shape}
              onChange={setShape}
              options={[
                { value: 'rectangular-slab', label: 'Rectangular Slab' },
                { value: 'rectangular-footing', label: 'Footing / Wall' },
                { value: 'cylindrical-column', label: 'Cylindrical Column' },
              ]}
            />

            {shape === 'cylindrical-column' ? (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <NumberInput label="Diameter" value={columnDiameterIn} onChange={setColumnDiameterIn} min={1} unitLabel="in" id="conc-dia" />
                <NumberInput label="Height / Depth" value={columnHeightFt} onChange={setColumnHeightFt} min={0.1} unitLabel="ft" id="conc-col-ht" />
                <NumberInput label="Identical Columns" value={sectionCount} onChange={setSectionCount} min={1} step={1} id="conc-count" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Length (ft)" value={lengthFt} onChange={setLengthFt} min={0.1} unitLabel="ft" id="conc-len" />
                <NumberInput label="Width (ft)" hint="For 18 in footing, enter 1.5 ft" value={widthFt} onChange={setWidthFt} min={0.1} unitLabel="ft" id="conc-wid" />
                <NumberInput label={shape === 'rectangular-footing' ? 'Depth / Height (in)' : 'Slab Thickness (in)'} value={thicknessIn} onChange={setThicknessIn} min={0.5} unitLabel="in" id="conc-thick" />
                <NumberInput label="Identical Sections" value={sectionCount} onChange={setSectionCount} min={1} step={1} id="conc-count" />
              </div>
            )}
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Concrete Supply Method"
              value={supplyMode}
              onChange={setSupplyMode}
              options={[
                { value: 'ready-mix', label: 'Ready-Mix Truck ($/cu yd)' },
                { value: 'bagged', label: 'Pre-Mixed Bags ($/bag)' },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PercentageInput label="Over-Excavation / Waste (%)" hint="Subgrade variation & spillage" value={wastePct} onChange={setWastePct} max={100} id="conc-waste" />
              <NumberInput label="Bag Yield (cu ft / bag)" hint="Check bag label (e.g. 0.60 for 80 lb, 0.45 for 60 lb)" value={bagYieldCuFt} onChange={setBagYieldCuFt} min={0.05} step="0.01" unitLabel="cu ft" id="conc-bag-yield" />
              {supplyMode === 'ready-mix' ? (
                <CurrencyInput label="Ready-Mix Price ($/cu yd)" value={readyMixPricePerCuYd} onChange={setReadyMixPricePerCuYd} id="conc-rm-price" />
              ) : (
                <CurrencyInput label="Price per Concrete Bag ($)" value={costPerBag} onChange={setCostPerBag} id="conc-bag-cost" />
              )}
              <CurrencyInput label="Delivery / Short-Load Fee ($)" value={deliveryFee} onChange={setDeliveryFee} id="conc-deliv" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Forming, Labor &amp; Equipment ($)" hint="Site prep, pouring, finishing, pump" value={laborAndEquipmentCost} onChange={setLaborAndEquipmentCost} id="conc-labor" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="conc-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[{ value: 'fixed', label: 'Fixed Dollar ($)' }, { value: 'percentage', label: 'Direct Cost %' }]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="conc-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="conc-oh-pct" />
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
                    Waste-Adjusted Volume Needed
                  </span>
                  <div className="text-4xl font-bold font-sans tracking-tight text-white tabular-nums mt-1" aria-live="polite" aria-atomic="true">
                    {formatQuantity(result.wasteAdjustedCubicYards)} <span className="text-lg font-medium text-text-secondary">cu yd</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Recommended Job Selling Price:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.recommendedSellingPrice)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Cubic Feet (w/ Waste)</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.wasteAdjustedCubicFeet)} cu ft</span>
                    <span className="text-[11px] text-text-muted">Net: {formatQuantity(result.netCubicFeet)} cu ft</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Estimated Bags</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.estimatedBagsNeeded} bags</span>
                    <span className="text-[11px] text-text-muted">@ {bagYieldCuFt} cu ft/bag</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Concrete Material Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.concreteMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Delivery / Short-Load Fee:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.deliveryFee)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Forming, Labor &amp; Equipment:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborAndEquipmentCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Project Cost:</span><span className="tabular-nums">{formatCurrency(result.totalProjectCost)}</span></div>
                  <div className="flex justify-between font-bold text-profit-inverse"><span>Expected Profit:</span><span className="tabular-nums">+{formatCurrency(result.expectedProfit)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Concrete Quantity & Cost Calculator',
                    sourceRoute: '/calculators/concrete-quantity-cost/',
                    laborCost: result.laborAndEquipmentCost,
                    materialCost: result.concreteMaterialCost,
                    otherCost: result.deliveryFee,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      {
                        id: 'conc-mat',
                        category: 'materials',
                        description: supplyMode === 'ready-mix'
                          ? `Ready-mix concrete (${formatQuantity(result.wasteAdjustedCubicYards)} cu yd incl. ${wastePct}% waste)`
                          : `Bagged concrete (${result.estimatedBagsNeeded} bags @ ${bagYieldCuFt} cu ft)`,
                        quantity: supplyMode === 'ready-mix' ? result.wasteAdjustedCubicYards : result.estimatedBagsNeeded,
                        unit: supplyMode === 'ready-mix' ? 'cu yd' : 'bags',
                        unitCost: supplyMode === 'ready-mix' ? readyMixPricePerCuYd : costPerBag,
                      },
                      ...(result.deliveryFee > 0 ? [{ id: 'conc-deliv', category: 'other' as const, description: 'Concrete delivery / short-load fee', quantity: 1, unit: 'lump', unitCost: result.deliveryFee }] : []),
                      ...(result.laborAndEquipmentCost > 0 ? [{ id: 'conc-labor', category: 'labor' as const, description: 'Forming, pouring & finishing labor/equipment', quantity: 1, unit: 'lump', unitCost: result.laborAndEquipmentCost }] : []),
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
            calculatorTitle="Concrete Volume &amp; Cost Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Concrete Supply & Delivery', quantityDisplay: `${formatQuantity(result.wasteAdjustedCubicYards)} cu yd incl. ${wastePct}% waste`, amount: Math.round((result.recommendedSellingPrice * ((result.concreteMaterialCost + result.deliveryFee) / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Site Prep, Forming, Placement & Finishing', amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * ((result.concreteMaterialCost + result.deliveryFee) / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `Net volume: ${formatQuantity(result.netCubicYards)} cu yd (${formatQuantity(result.netCubicFeet)} cu ft); waste-adjusted: ${formatQuantity(result.wasteAdjustedCubicYards)} cu yd.`,
              'Geometric volume estimate only; PSI mix strength, reinforcement, frost depth, and structural engineering must be specified by project requirements.',
            ]}
          />
        </>
      )}
    </div>
  );
};
