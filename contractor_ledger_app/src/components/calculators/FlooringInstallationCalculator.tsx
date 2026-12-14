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
import { PlusIcon, TrashIcon } from '../ui/Icons';
import {
  calculateFlooringInstallationCost,
  type FlooringLaborMode,
  type FlooringRoomInput,
} from '../../lib/calculators/flooringInstallationCost';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

const INITIAL_ROOMS: FlooringRoomInput[] = [
  { id: 'room-1', name: 'Living Room', lengthFt: 16, widthFt: 14 },
  { id: 'room-2', name: 'Hallway / Entry', lengthFt: 14, widthFt: 4 },
];

export const FlooringInstallationCalculator: React.FC = () => {
  const [rooms, setRooms] = useState<FlooringRoomInput[]>(INITIAL_ROOMS);
  const [coveragePerBoxSqFt, setCoveragePerBoxSqFt] = useState(24);
  const [wasteAllowancePct, setWasteAllowancePct] = useState(10);
  const [costPerBox, setCostPerBox] = useState(72);
  const [includeUnderlayment, setIncludeUnderlayment] = useState(true);
  const [underlaymentCoveragePerRollSqFt, setUnderlaymentCoveragePerRollSqFt] = useState(100);
  const [costPerUnderlaymentRoll, setCostPerUnderlaymentRoll] = useState(45);
  const [removalAndDisposalCost, setRemovalAndDisposalCost] = useState(250);
  const [laborMode, setLaborMode] = useState<FlooringLaborMode>('per-sqft');
  const [laborRatePerSqFt, setLaborRatePerSqFt] = useState(3.25);
  const [laborLumpSum, setLaborLumpSum] = useState(910);
  const [additionalExpenses, setAdditionalExpenses] = useState(120);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateFlooringInstallationCost({
    rooms,
    coveragePerBoxSqFt,
    wasteAllowancePct,
    costPerBox,
    includeUnderlayment,
    underlaymentCoveragePerRollSqFt,
    costPerUnderlaymentRoll,
    removalAndDisposalCost,
    laborMode,
    laborRatePerSqFt,
    laborLumpSum,
    additionalExpenses,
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
    setRooms(INITIAL_ROOMS);
    setCoveragePerBoxSqFt(24);
    setWasteAllowancePct(10);
    setCostPerBox(72);
    setIncludeUnderlayment(true);
    setUnderlaymentCoveragePerRollSqFt(100);
    setCostPerUnderlaymentRoll(45);
    setRemovalAndDisposalCost(250);
    setLaborMode('per-sqft');
    setLaborRatePerSqFt(3.25);
    setLaborLumpSum(910);
    setAdditionalExpenses(120);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  const addRoom = () => {
    setRooms(prev => [...prev, { id: `room-${Date.now()}`, name: `Room ${prev.length + 1}`, lengthFt: 12, widthFt: 10 }]);
  };

  const updateRoom = (id: string, field: keyof FlooringRoomInput, val: string | number) => {
    setRooms(prev => prev.map(r => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const removeRoom = (id: string) => {
    setRooms(prev => prev.filter(r => r.id !== id));
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="grid"
        title="Multi-Room Flooring Cost &amp; Box Estimator"
        subtitle="Totals room areas, adds installation waste, and rounds purchasable cartons/boxes upward."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          {/* Rooms List */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Project Rooms ({rooms.length})
              </span>
              <button
                type="button"
                onClick={addRoom}
                className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <PlusIcon size={14} />
                <span>Add Room</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {rooms.map((room, idx) => (
                <div key={room.id} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-surface p-2.5 rounded border border-border-default">
                  <input
                    type="text"
                    aria-label={`Room ${idx + 1} name`}
                    value={room.name}
                    onChange={e => updateRoom(room.id, 'name', e.target.value)}
                    className="flex-1 h-10 px-2.5 rounded border border-border-default text-xs font-medium text-text-primary focus:outline-none focus:border-brand-copper"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="flex items-center h-10 rounded border border-border-default px-2 w-24 bg-canvas">
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`${room.name} length in feet`}
                        min="0"
                        step="any"
                        value={room.lengthFt}
                        onChange={e => updateRoom(room.id, 'lengthFt', e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                        className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                      />
                      <span className="text-[11px] text-text-muted ml-1">L</span>
                    </div>
                    <span className="text-xs text-text-muted">×</span>
                    <div className="flex items-center h-10 rounded border border-border-default px-2 w-24 bg-canvas">
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`${room.name} width in feet`}
                        min="0"
                        step="any"
                        value={room.widthFt}
                        onChange={e => updateRoom(room.id, 'widthFt', e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                        className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                      />
                      <span className="text-[11px] text-text-muted ml-1">W</span>
                    </div>
                    <span className="text-xs font-semibold text-text-secondary tabular-nums w-16 text-right">
                      {formatQuantity(room.lengthFt * room.widthFt)} sf
                    </span>
                    {rooms.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRoom(room.id)}
                        aria-label={`Remove ${room.name}`}
                        className="min-h-10 min-w-10 flex items-center justify-center rounded text-text-muted hover:text-error-text hover:bg-canvas"
                      >
                        <TrashIcon size={15} />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumberInput label="Coverage / Box" hint="Check carton label" value={coveragePerBoxSqFt} onChange={setCoveragePerBoxSqFt} min={0.5} unitLabel="sq ft" id="fl-cov-box" />
            <PercentageInput label="Install Waste (%)" hint="Cuts, pattern match, closets" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="fl-waste" />
            <CurrencyInput label="Cost per Box ($)" value={costPerBox} onChange={setCostPerBox} id="fl-box-cost" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={includeUnderlayment}
                onChange={e => setIncludeUnderlayment(e.target.checked)}
                className="w-4 h-4 accent-brand-copper rounded"
              />
              <span>Include Underlayment / Moisture Barrier Rolls</span>
            </label>
            {includeUnderlayment && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Underlayment Coverage / Roll" value={underlaymentCoveragePerRollSqFt} onChange={setUnderlaymentCoveragePerRollSqFt} min={1} unitLabel="sq ft" id="fl-ul-cov" />
                <CurrencyInput label="Cost per Roll ($)" value={costPerUnderlaymentRoll} onChange={setCostPerUnderlaymentRoll} id="fl-ul-cost" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Old Floor Removal &amp; Disposal ($)" value={removalAndDisposalCost} onChange={setRemovalAndDisposalCost} id="fl-removal" />
            <CurrencyInput label="Transitions, Baseboard &amp; Prep ($)" value={additionalExpenses} onChange={setAdditionalExpenses} id="fl-extra" />
            <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-2 sm:col-span-2">
              <SegmentedToggle
                label="Installation Labor Pricing"
                value={laborMode}
                onChange={setLaborMode}
                options={[{ value: 'per-sqft', label: 'Per Square Foot' }, { value: 'lump-sum', label: 'Lump Sum' }]}
              />
              {laborMode === 'per-sqft' ? (
                <CurrencyInput label="Install Labor Rate ($/sq ft)" value={laborRatePerSqFt} onChange={setLaborRatePerSqFt} id="fl-labor-sf" />
              ) : (
                <CurrencyInput label="Total Install Labor ($)" value={laborLumpSum} onChange={setLaborLumpSum} id="fl-labor-lump" />
              )}
            </div>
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
                <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="fl-oh-fixed" />
              ) : (
                <PercentageInput label="Overhead (%)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="fl-oh-pct" />
              )}
            </div>
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="fl-margin" />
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
                    Recommended Selling Price
                  </span>
                  <CurrencyAmount value={result.recommendedSellingPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit ({formatCurrency(result.pricePerSqFt)}/sq ft):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Boxes to Order</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.boxesRequired} boxes</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.purchasedFlooringSqFt)} sq ft purchased</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Net Floor Area</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.netFloorAreaSqFt)} sq ft</span>
                    <span className="text-[11px] text-text-muted">w/ waste: {formatQuantity(result.wasteAdjustedAreaSqFt)} sq ft</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Flooring Boxes ({result.boxesRequired} × {formatCurrency(costPerBox)}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.flooringMaterialCost)}</span></div>
                  {includeUnderlayment && (
                    <div className="flex justify-between"><span className="text-text-secondary">Underlayment ({result.underlaymentRollsRequired} rolls):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.underlaymentCost)}</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-text-secondary">Removal, Prep &amp; Transitions:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.removalAndDisposalCost + result.additionalExpenses)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Installation Labor:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Project Cost:</span><span className="tabular-nums">{formatCurrency(result.totalProjectCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Flooring Installation Cost Calculator',
                    sourceRoute: '/calculators/flooring-installation-cost/',
                    laborCost: result.laborCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: result.removalAndDisposalCost + result.additionalExpenses,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'fl-boxes', category: 'materials', description: `Flooring cartons (${result.boxesRequired} boxes @ ${coveragePerBoxSqFt} sq ft)`, quantity: result.boxesRequired, unit: 'boxes', unitCost: costPerBox },
                      ...(result.underlaymentRollsRequired > 0 ? [{ id: 'fl-ul', category: 'materials' as const, description: `Underlayment (${result.underlaymentRollsRequired} rolls)`, quantity: result.underlaymentRollsRequired, unit: 'rolls', unitCost: costPerUnderlaymentRoll }] : []),
                      ...(result.laborCost > 0 ? [{ id: 'fl-labor', category: 'labor' as const, description: 'Flooring installation labor', quantity: 1, unit: 'lump', unitCost: result.laborCost }] : []),
                      ...(result.removalAndDisposalCost + result.additionalExpenses > 0 ? [{ id: 'fl-other', category: 'other' as const, description: 'Old floor removal, disposal & transitions', quantity: 1, unit: 'lump', unitCost: result.removalAndDisposalCost + result.additionalExpenses }] : []),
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
            calculatorTitle="Flooring Installation Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Flooring Cartons & Underlayment', quantityDisplay: `${result.boxesRequired} boxes (${formatQuantity(result.purchasedFlooringSqFt)} sq ft)`, amount: Math.round((result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Removal, Subfloor Prep & Flooring Installation', quantityDisplay: `${formatQuantity(result.netFloorAreaSqFt)} net sq ft`, amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `Net floor area across ${rooms.length} room(s): ${formatQuantity(result.netFloorAreaSqFt)} sq ft; ${wasteAllowancePct}% waste allowance applied before rounding up to whole boxes.`,
            ]}
          />
        </>
      )}
    </div>
  );
};
