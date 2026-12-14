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
import { calculateFenceMaterialCost, type FenceRunInput, type FenceStyle } from '../../lib/calculators/fenceMaterialCost';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

const INITIAL_RUNS: FenceRunInput[] = [
  { id: 'run-1', label: 'Left Side Run', lengthFt: 60 },
  { id: 'run-2', label: 'Back Yard Run', lengthFt: 80 },
  { id: 'run-3', label: 'Right Side Run', lengthFt: 60 },
];

export const FenceMaterialCalculator: React.FC = () => {
  const [runs, setRuns] = useState<FenceRunInput[]>(INITIAL_RUNS);
  const [sharedCornersCount, setSharedCornersCount] = useState(2);
  const [postSpacingFt, setPostSpacingFt] = useState(8);
  const [gatesCount, setGatesCount] = useState(1);
  const [gateWidthFt, setGateWidthFt] = useState(4);
  const [fenceStyle, setFenceStyle] = useState<FenceStyle>('picket');
  const [panelWidthFt, setPanelWidthFt] = useState(8);
  const [picketWidthIn, setPicketWidthIn] = useState(5.5);
  const [picketSpacingIn, setPicketSpacingIn] = useState(0.25);
  const [railsPerBay, setRailsPerBay] = useState(3);
  const [railLengthFt, setRailLengthFt] = useState(8);
  const [wasteAllowancePct, setWasteAllowancePct] = useState(8);
  const [costPerPost, setCostPerPost] = useState(24);
  const [concreteCostPerPost, setConcreteCostPerPost] = useState(11);
  const [costPerPanelOrPicket, setCostPerPanelOrPicket] = useState(3.75);
  const [costPerRail, setCostPerRail] = useState(11);
  const [costPerGatePackage, setCostPerGatePackage] = useState(240);
  const [laborCost, setLaborCost] = useState(1800);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateFenceMaterialCost({
    runs,
    sharedCornersCount,
    postSpacingFt,
    gatesCount,
    gateWidthFt,
    fenceStyle,
    panelWidthFt,
    picketWidthIn,
    picketSpacingIn,
    railsPerBay,
    railLengthFt,
    wasteAllowancePct,
    costPerPost,
    concreteCostPerPost,
    costPerPanelOrPicket,
    costPerRail,
    costPerGatePackage,
    laborCost,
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
    setRuns(INITIAL_RUNS);
    setSharedCornersCount(2);
    setPostSpacingFt(8);
    setGatesCount(1);
    setGateWidthFt(4);
    setFenceStyle('picket');
    setPanelWidthFt(8);
    setPicketWidthIn(5.5);
    setPicketSpacingIn(0.25);
    setRailsPerBay(3);
    setRailLengthFt(8);
    setWasteAllowancePct(8);
    setCostPerPost(24);
    setConcreteCostPerPost(11);
    setCostPerPanelOrPicket(3.75);
    setCostPerRail(11);
    setCostPerGatePackage(240);
    setLaborCost(1800);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  const addRun = () => {
    setRuns(prev => [...prev, { id: `run-${Date.now()}`, label: `Fence Run ${prev.length + 1}`, lengthFt: 40 }]);
  };

  const updateRun = (id: string, field: keyof FenceRunInput, val: string | number) => {
    setRuns(prev => prev.map(r => (r.id === id ? { ...r, [field]: val } : r)));
  };

  const removeRun = (id: string) => {
    setRuns(prev => {
      const next = prev.filter(r => r.id !== id);
      if (sharedCornersCount > next.length) setSharedCornersCount(next.length);
      return next;
    });
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="layers"
        title="Fence Runs, Posts &amp; Installation Estimator"
        subtitle="Handles separate fence runs, shared corner posts, gates, and panel or picket builds."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          {/* Dynamic Runs */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Fence Runs ({runs.length})
              </span>
              <button
                type="button"
                onClick={addRun}
                className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <PlusIcon size={14} />
                <span>Add Run</span>
              </button>
            </div>
            <div className="space-y-2.5">
              {runs.map((run, idx) => (
                <div key={run.id} className="flex flex-col sm:flex-row sm:items-center gap-2 bg-surface p-2.5 rounded border border-border-default">
                  <input
                    type="text"
                    aria-label={`Run ${idx + 1} label`}
                    value={run.label}
                    onChange={e => updateRun(run.id, 'label', e.target.value)}
                    className="flex-1 h-10 px-2.5 rounded border border-border-default text-xs font-medium text-text-primary focus:outline-none focus:border-brand-copper"
                  />
                  <div className="flex items-center gap-2">
                    <div className="flex items-center h-10 rounded border border-border-default px-2.5 w-32 bg-canvas">
                      <input
                        type="number"
                        inputMode="decimal"
                        aria-label={`${run.label} length in feet`}
                        min="0"
                        step="any"
                        value={run.lengthFt}
                        onChange={e => updateRun(run.id, 'lengthFt', e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                        className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                      />
                      <span className="text-xs text-text-muted ml-1.5">ft</span>
                    </div>
                    {runs.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeRun(run.id)}
                        aria-label={`Remove ${run.label}`}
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

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Shared Corner Posts" hint={`0 = disconnected runs; ${Math.max(0, runs.length - 1)} = connected chain; ${runs.length} = closed loop`} value={sharedCornersCount} onChange={setSharedCornersCount} min={0} max={runs.length} step={1} id="fence-corners" />
            <NumberInput label="Post Spacing (ft)" hint="Verify site wind/soil/code requirements" value={postSpacingFt} onChange={setPostSpacingFt} min={1} unitLabel="ft" id="fence-spacing" />
            <NumberInput label="Gates Count" value={gatesCount} onChange={setGatesCount} min={0} step={1} id="fence-gates" />
            <NumberInput label="Gate Opening Width (each)" value={gateWidthFt} onChange={setGateWidthFt} min={0} unitLabel="ft" id="fence-gate-w" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Fence Build Style"
              value={fenceStyle}
              onChange={setFenceStyle}
              options={[
                { value: 'picket', label: 'Stick-Built Pickets & Rails' },
                { value: 'panel', label: 'Pre-Built Fence Panels' },
              ]}
            />
            {fenceStyle === 'panel' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Panel Width (ft)" value={panelWidthFt} onChange={setPanelWidthFt} min={1} unitLabel="ft" id="fence-panel-w" />
                <CurrencyInput label="Cost per Fence Panel ($)" value={costPerPanelOrPicket} onChange={setCostPerPanelOrPicket} id="fence-panel-cost" />
              </div>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Picket Width (in)" value={picketWidthIn} onChange={setPicketWidthIn} min={0.5} unitLabel="in" id="fence-picket-w" />
                <NumberInput label="Gap Between Pickets (in)" value={picketSpacingIn} onChange={setPicketSpacingIn} min={0} unitLabel="in" id="fence-picket-gap" />
                <NumberInput label="Rails per Bay" value={railsPerBay} onChange={setRailsPerBay} min={1} step={1} id="fence-rails-bay" />
                <NumberInput label="Rail Stock Length (ft)" value={railLengthFt} onChange={setRailLengthFt} min={1} unitLabel="ft" id="fence-rail-len" />
                <CurrencyInput label="Cost per Picket ($)" value={costPerPanelOrPicket} onChange={setCostPerPanelOrPicket} id="fence-picket-cost" />
                <CurrencyInput label="Cost per Rail ($)" value={costPerRail} onChange={setCostPerRail} id="fence-rail-cost" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Cost per Post ($)" value={costPerPost} onChange={setCostPerPost} id="fence-post-cost" />
            <CurrencyInput label="Concrete &amp; Gravel / Post ($)" value={concreteCostPerPost} onChange={setConcreteCostPerPost} id="fence-conc-post" />
            <CurrencyInput label="Gate Kit &amp; Hardware / Gate ($)" value={costPerGatePackage} onChange={setCostPerGatePackage} id="fence-gate-cost" />
            <PercentageInput label="Material Waste Allowance (%)" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="fence-waste" />
            <CurrencyInput label="Installation Labor ($)" value={laborCost} onChange={setLaborCost} id="fence-labor" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="fence-margin" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[{ value: 'fixed', label: 'Fixed Dollar ($)' }, { value: 'percentage', label: 'Direct Cost %' }]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="fence-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="fence-oh-pct" />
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
                    Recommended Fence Installation Price
                  </span>
                  <CurrencyAmount value={result.recommendedSellingPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Gross Profit:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Total Posts</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.totalPosts} posts</span>
                    <span className="text-[11px] text-text-muted">{result.lineAndCornerPosts} line/corner + {result.additionalGatePosts} gate</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">{fenceStyle === 'panel' ? 'Panels Needed' : 'Pickets & Rails'}</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">
                      {fenceStyle === 'panel' ? `${result.panelsNeeded}` : `${result.picketsNeeded}`}
                    </span>
                    <span className="text-[11px] text-text-muted">
                      {fenceStyle === 'panel' ? `panels (${formatQuantity(result.netFencingLengthFt)} ft net)` : `pickets + ${result.railsNeeded} rails`}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Posts &amp; Concrete ({result.totalPosts}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.postAndConcreteCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">{fenceStyle === 'panel' ? 'Panels' : 'Pickets & Rails'}:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.panelsOrPicketsCost + result.railsCost)}</span></div>
                  {result.gatesCost > 0 && (
                    <div className="flex justify-between"><span className="text-text-secondary">Gate Kits &amp; Hardware ({gatesCount}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.gatesCost)}</span></div>
                  )}
                  <div className="flex justify-between"><span className="text-text-secondary">Total Material Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Installation Labor:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost:</span><span className="tabular-nums">{formatCurrency(result.totalCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Fence Material & Cost Calculator',
                    sourceRoute: '/calculators/fence-material-cost/',
                    laborCost: result.laborCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: 0,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'fence-posts', category: 'materials', description: `Fence posts & concrete (${result.totalPosts} posts)`, quantity: result.totalPosts, unit: 'posts', unitCost: costPerPost + concreteCostPerPost },
                      { id: 'fence-body', category: 'materials', description: fenceStyle === 'panel' ? `Fence panels (${result.panelsNeeded})` : `Pickets (${result.picketsNeeded}) & rails (${result.railsNeeded})`, quantity: 1, unit: 'lot', unitCost: result.panelsOrPicketsCost + result.railsCost },
                      ...(result.gatesCost > 0 ? [{ id: 'fence-gates', category: 'materials' as const, description: `Gate kits & hardware (${gatesCount})`, quantity: gatesCount, unit: 'ea', unitCost: costPerGatePackage }] : []),
                      ...(result.laborCost > 0 ? [{ id: 'fence-labor', category: 'labor' as const, description: 'Fence installation labor', quantity: 1, unit: 'lump', unitCost: result.laborCost }] : []),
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
            calculatorTitle="Fence Installation Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Fence Materials, Posts, Concrete & Gate Hardware', quantityDisplay: `${formatQuantity(result.totalRunLengthFt)} total ft across ${runs.length} run(s)`, amount: Math.round((result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1))) * 100) / 100 },
              { label: 'Post Setting, Framing & Gate Installation', amount: Math.round((result.recommendedSellingPrice - (result.recommendedSellingPrice * (result.totalMaterialCost / Math.max(result.directCost, 1)))) * 100) / 100 },
            ]}
            assumptions={[
              `${runs.length} fence run(s), ${sharedCornersCount} shared corner(s), ${gatesCount} gate(s) (${gateWidthFt} ft each), post spacing ${postSpacingFt} ft.`,
              'Post spacing and footing depths must satisfy local municipal codes, frost depth, and wind-exposure conditions.',
            ]}
          />
        </>
      )}
    </div>
  );
};
