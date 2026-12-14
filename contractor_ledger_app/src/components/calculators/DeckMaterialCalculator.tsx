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
import { calculateDeckMaterialCost, type DeckBoardOrientation } from '../../lib/calculators/deckMaterialCost';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';
import type { OverheadMode } from '../../lib/financial/types';

export const DeckMaterialCalculator: React.FC = () => {
  const [deckLengthFt, setDeckLengthFt] = useState(16);
  const [deckWidthFt, setDeckWidthFt] = useState(12);
  const [boardWidthIn, setBoardWidthIn] = useState(5.5);
  const [boardLengthFt, setBoardLengthFt] = useState(16);
  const [boardSpacingIn, setBoardSpacingIn] = useState(0.125);
  const [boardOrientation, setBoardOrientation] = useState<DeckBoardOrientation>('along-length');
  const [wasteAllowancePct, setWasteAllowancePct] = useState(10);
  const [joistSpacingIn, setJoistSpacingIn] = useState(16);
  const [fastenersPerCrossing, setFastenersPerCrossing] = useState(2);
  const [fastenersPerBox, setFastenersPerBox] = useState(350);
  const [costPerBoard, setCostPerBoard] = useState(35);
  const [costPerFastenerBox, setCostPerFastenerBox] = useState(45);
  const [substructureAndHardwareCost, setSubstructureAndHardwareCost] = useState(600);
  const [laborCost, setLaborCost] = useState(1200);
  const [additionalExpenses, setAdditionalExpenses] = useState(50);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(10);
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateDeckMaterialCost({
    deckLengthFt,
    deckWidthFt,
    boardWidthIn,
    boardLengthFt,
    boardSpacingIn,
    boardOrientation,
    wasteAllowancePct,
    joistSpacingIn,
    fastenersPerCrossing,
    fastenersPerBox,
    costPerBoard,
    costPerFastenerBox,
    substructureAndHardwareCost,
    laborCost,
    additionalExpenses,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const settings = loadSharedSettings();
    setOverheadMode('percentage');
    setOverheadValue(settings.defaultOverheadPercent);
    setTargetMarginPct(settings.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setDeckLengthFt(16);
    setDeckWidthFt(12);
    setBoardWidthIn(5.5);
    setBoardLengthFt(16);
    setBoardSpacingIn(0.125);
    setBoardOrientation('along-length');
    setWasteAllowancePct(10);
    setJoistSpacingIn(16);
    setFastenersPerCrossing(2);
    setFastenersPerBox(350);
    setCostPerBoard(35);
    setCostPerFastenerBox(45);
    setSubstructureAndHardwareCost(600);
    setLaborCost(1200);
    setAdditionalExpenses(50);
    setOverheadMode('percentage');
    setOverheadValue(10);
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="grid"
        title="Deck Surface Material & Job Cost"
        subtitle="Illustrative starter values shown — enter your actual lumber, fastener, labor, and margin figures."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Deck Length (ft)" hint="Primary deck span" value={deckLengthFt} onChange={setDeckLengthFt} min={0.1} unitLabel="ft" id="deck-length" />
            <NumberInput label="Deck Width (ft)" hint="Depth out from structure" value={deckWidthFt} onChange={setDeckWidthFt} min={0.1} unitLabel="ft" id="deck-width" />
            <SelectInput
              label="Board Orientation"
              hint="Diagonal layouts generate more angled offcuts"
              value={boardOrientation}
              onChange={v => setBoardOrientation(v as DeckBoardOrientation)}
              id="deck-orientation"
              options={[
                { value: 'along-length', label: 'Parallel to Length' },
                { value: 'along-width', label: 'Parallel to Width' },
                { value: 'diagonal', label: '45° Diagonal Pattern' },
              ]}
            />
            <PercentageInput label="Waste Allowance (%)" hint="Cut ends, defects, diagonal waste" value={wasteAllowancePct} onChange={setWasteAllowancePct} max={100} id="deck-waste" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              Decking Board &amp; Fastener Specifications
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <NumberInput label="Actual Board Width" hint="e.g. 5.5 in for 5/4x6" value={boardWidthIn} onChange={setBoardWidthIn} min={0.5} unitLabel="in" id="deck-board-width" />
              <NumberInput label="Board Stock Length" hint="Length purchased" value={boardLengthFt} onChange={setBoardLengthFt} min={1} unitLabel="ft" id="deck-board-length" />
              <NumberInput label="Board Gap / Spacing" hint="Drainage gap" value={boardSpacingIn} onChange={setBoardSpacingIn} min={0} step="0.0625" unitLabel="in" id="deck-board-gap" />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <NumberInput label="Joist Spacing (Fasteners)" hint="Fastener count basis only" value={joistSpacingIn} onChange={setJoistSpacingIn} min={4} unitLabel="in OC" id="deck-joist-spacing" />
              <NumberInput label="Fasteners / Crossing" hint="Usually 2 screws or 1 clip" value={fastenersPerCrossing} onChange={setFastenersPerCrossing} min={0} step={1} id="deck-fasteners-crossing" />
              <NumberInput label="Fasteners per Box" hint="Package count" value={fastenersPerBox} onChange={setFastenersPerBox} min={1} step={1} id="deck-fasteners-box" />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Price per Deck Board ($)" hint="Supplier cost per board" value={costPerBoard} onChange={setCostPerBoard} id="deck-board-cost" />
            <CurrencyInput label="Price per Fastener Box ($)" hint="Screws or hidden clips" value={costPerFastenerBox} onChange={setCostPerFastenerBox} id="deck-fastener-cost" />
            <CurrencyInput label="Framing, Posts &amp; Railing ($)" hint="User-entered substructure allowance" value={substructureAndHardwareCost} onChange={setSubstructureAndHardwareCost} id="deck-substructure-cost" />
            <CurrencyInput label="Installation Labor ($)" hint="Total crew labor cost" value={laborCost} onChange={setLaborCost} id="deck-labor-cost" />
            <CurrencyInput label="Permits, Disposal &amp; Other ($)" hint="Additional direct job expenses" value={additionalExpenses} onChange={setAdditionalExpenses} id="deck-extra-cost" />
            <PercentageInput
              label="Target Profit Margin (%)"
              hint="Gross margin on selling price"
              value={targetMarginPct}
              onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }}
              max={99}
              id="deck-margin"
            />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <SegmentedToggle
              label="Overhead Allocation"
              value={overheadMode}
              onChange={v => { setOverheadMode(v); setSettingsSource('override'); }}
              options={[
                { value: 'fixed', label: 'Fixed Dollar ($)' },
                { value: 'percentage', label: 'Direct Cost %' },
              ]}
            />
            {overheadMode === 'fixed' ? (
              <CurrencyInput label="Fixed Overhead Allocation ($)" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} id="deck-oh-fixed" />
            ) : (
              <PercentageInput label="Overhead % of Direct Cost" value={overheadValue} onChange={v => { setOverheadValue(v); setSettingsSource('override'); }} max={200} id="deck-oh-pct" />
            )}
          </div>

          <div className="p-3.5 rounded bg-canvas border border-border-default text-xs text-text-secondary leading-relaxed">
            <strong>Material Estimate vs. Structural Engineering:</strong> This tool estimates decking boards, fasteners, and pricing only. It does not specify structural joist spans, beam sizes, footing depths, or guardrail code compliance.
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
                  <CurrencyAmount
                    value={result.recommendedSellingPrice}
                    aria-live="polite"
                    aria-atomic="true"
                    className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums"
                  />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Gross Profit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.expectedGrossProfit)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Boards to Purchase</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.boardsToPurchase}</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.wasteAdjustedLinearFt)} LF incl. waste</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Deck Surface Area</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.deckAreaSqFt)} sq ft</span>
                    <span className="text-[11px] text-text-muted">{formatCurrency(result.pricePerSqFt)} / sq ft</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Deck Boards ({result.boardsToPurchase} × {formatCurrency(costPerBoard)}):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.deckingMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Fasteners (~{result.estimatedFasteners.toLocaleString('en-US')} / {result.fastenerBoxesToPurchase} boxes):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.fastenerMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Total Material Expenditure:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMaterialCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Total Direct Job Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.directJobCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Allocated Overhead:</span><span className="font-semibold text-text-primary tabular-nums">+{formatCurrency(result.allocatedOverhead)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Job Cost:</span><span className="tabular-nums">{formatCurrency(result.totalCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.recommendedSellingPrice} items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'Deck Material & Cost Calculator',
                    sourceRoute: '/calculators/deck-material-cost/',
                    laborCost: result.laborCost,
                    materialCost: result.totalMaterialCost,
                    otherCost: result.additionalExpenses,
                    suggestedOverheadMode: overheadMode,
                    suggestedOverheadValue: overheadValue,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'deck-boards', category: 'materials', description: `Decking boards (${result.boardsToPurchase} pcs @ ${boardLengthFt}ft)`, quantity: result.boardsToPurchase, unit: 'boards', unitCost: costPerBoard },
                      { id: 'deck-fasteners', category: 'materials', description: `Deck fasteners (${result.fastenerBoxesToPurchase} boxes)`, quantity: result.fastenerBoxesToPurchase, unit: 'boxes', unitCost: costPerFastenerBox },
                      ...(substructureAndHardwareCost > 0 ? [{ id: 'deck-sub', category: 'materials' as const, description: 'Substructure, framing & hardware allowance', quantity: 1, unit: 'lump', unitCost: substructureAndHardwareCost }] : []),
                      ...(result.laborCost > 0 ? [{ id: 'deck-labor', category: 'labor' as const, description: 'Deck installation labor', quantity: 1, unit: 'lump', unitCost: result.laborCost }] : []),
                      ...(result.additionalExpenses > 0 ? [{ id: 'deck-other', category: 'other' as const, description: 'Additional deck job expenses', quantity: 1, unit: 'lump', unitCost: result.additionalExpenses }] : []),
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
            <ScenarioComparisonCard directCost={result.directJobCost} overhead={result.allocatedOverhead} targetMarginPct={targetMarginPct} />
          </div>
          <EstimateExportBar
            calculatorTitle="Deck Material & Cost Estimate"
            finalPrice={result.recommendedSellingPrice}
            customerLineItems={[
              { label: 'Decking & Fastener Materials Package', quantityDisplay: `${formatQuantity(result.deckAreaSqFt)} sq ft (${result.boardsToPurchase} boards incl. ${wasteAllowancePct}% waste)`, amount: roundCustomerSplit(result.recommendedSellingPrice, result.totalMaterialCost, result.directJobCost) },
              { label: 'Installation Labor & Project Execution', amount: roundCustomerRemainder(result.recommendedSellingPrice, result.totalMaterialCost, result.directJobCost) },
            ]}
            assumptions={[
              `Deck dimensions: ${deckLengthFt} ft × ${deckWidthFt} ft (${formatQuantity(result.deckAreaSqFt)} sq ft), ${boardWidthIn}" board width, ${boardSpacingIn}" gap, ${wasteAllowancePct}% waste allowance.`,
              'Surface material and installation estimate only; structural framing engineering and local permit approvals must be verified separately.',
            ]}
          />
        </>
      )}
    </div>
  );
};

function roundCustomerSplit(sellingPrice: number, partCost: number, directCost: number): number {
  if (directCost <= 0) return 0;
  return Math.round((sellingPrice * (partCost / directCost)) * 100) / 100;
}
function roundCustomerRemainder(sellingPrice: number, partCost: number, directCost: number): number {
  return Math.round((sellingPrice - roundCustomerSplit(sellingPrice, partCost, directCost)) * 100) / 100;
}
