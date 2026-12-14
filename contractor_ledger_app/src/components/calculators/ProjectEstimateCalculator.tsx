import React, { useEffect, useState } from 'react';
import type { EstimateCategory, EstimateLineItem, OverheadMode } from '../../lib/financial/types';
import { calculateProjectEstimate } from '../../lib/financial/projectEstimate';
import { formatCurrency, formatPercent, MAX_SAFE_CURRENCY } from '../../lib/financial/formatters';
import { clearEstimateTransfer, loadEstimateTransfer } from '../../lib/financial/transfer';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { ScenarioComparisonCard } from '../ui/ScenarioComparisonCard';
import { ReceiptIcon, PlusIcon, TrashIcon } from '../ui/Icons';

const INITIAL_ITEMS: EstimateLineItem[] = [
  {
    id: 'item-1',
    category: 'labor',
    description: 'Framing & structural rough-in carpentry',
    quantity: 44,
    unit: 'hrs',
    unitCost: 70,
  },
  {
    id: 'item-2',
    category: 'materials',
    description: 'Structural framing lumber, engineered beams & hardware',
    quantity: 1,
    unit: 'lump',
    unitCost: 2111,
  },
  {
    id: 'item-3',
    category: 'subcontractors',
    description: 'Electrical rough-in subcontract',
    quantity: 1,
    unit: 'lump',
    unitCost: 1650,
  },
];

const CATEGORIES: { id: EstimateCategory; label: string }[] = [
  { id: 'labor', label: 'Direct Labor' },
  { id: 'materials', label: 'Materials' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'subcontractors', label: 'Subcontractors' },
  { id: 'other', label: 'Other Direct' },
];

function updateValidNumberInput(input: HTMLInputElement, onChange: (value: number) => void) {
  const value = input.value === '' ? 0 : input.valueAsNumber;
  if (input.validity.valid && Number.isFinite(value)) onChange(value);
}

export const ProjectEstimateCalculator: React.FC = () => {
  const [items, setItems] = useState<EstimateLineItem[]>(INITIAL_ITEMS);
  const [overheadMode, setOverheadMode] = useState<OverheadMode>('percentage');
  const [overheadValue, setOverheadValue] = useState(12);
  const [targetMarginPct, setTargetMarginPct] = useState(22);
  const [importedFrom, setImportedFrom] = useState<string | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('import') !== '1') return;
    const transfer = loadEstimateTransfer();
    if (!transfer || !transfer.lineItems || transfer.lineItems.length === 0) return;
    setItems(transfer.lineItems);
    if (transfer.suggestedOverheadMode) setOverheadMode(transfer.suggestedOverheadMode);
    if (transfer.suggestedOverheadValue !== undefined) setOverheadValue(transfer.suggestedOverheadValue);
    if (transfer.suggestedMarginPct !== undefined) setTargetMarginPct(transfer.suggestedMarginPct);
    setImportedFrom(transfer.sourceName);
  }, []);

  // New item draft state
  const [newDesc, setNewDesc] = useState('');
  const [newCategory, setNewCategory] = useState<EstimateCategory>('materials');
  const [newQty, setNewQty] = useState(1);
  const [newUnit, setNewUnit] = useState('ea');
  const [newCost, setNewCost] = useState(100);

  const result = calculateProjectEstimate({
    items,
    overheadMode,
    overheadValue,
    targetMarginPct,
  });

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDesc.trim()) return;

    const newItem: EstimateLineItem = {
      id: `item-${Date.now()}`,
      category: newCategory,
      description: newDesc.trim(),
      quantity: Math.max(0, newQty),
      unit: newUnit.trim() || 'ea',
      unitCost: Math.max(0, newCost),
    };

    setItems([...items, newItem]);
    setNewDesc('');
    setNewQty(1);
    setNewCost(100);
  };

  const handleRemoveItem = (id: string) => {
    setItems(items.filter(item => item.id !== id));
  };

  const handleUpdateItem = (
    id: string,
    field: keyof EstimateLineItem,
    value: string | number
  ) => {
    setItems(
      items.map(item => {
        if (item.id === id) {
          return { ...item, [field]: value };
        }
        return item;
      })
    );
  };

  const handleResetToSample = () => {
    clearEstimateTransfer();
    setImportedFrom(null);
    setItems(INITIAL_ITEMS);
    setOverheadMode('percentage');
    setOverheadValue(12);
    setTargetMarginPct(22);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-border-default gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-brand-copper-light flex items-center justify-center text-brand-copper shrink-0">
            <ReceiptIcon size={22} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-text-primary tracking-tight font-headline">
              Project Estimate &amp; Itemized Bid Ledger
            </h2>
            <p className="text-xs text-text-secondary mt-0.5">
              Build a multi-category cost sheet across labor, supplies, subs, and markup
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleResetToSample}
          className="text-xs font-medium text-text-muted hover:text-text-primary px-2.5 py-1.5 rounded hover:bg-canvas transition-colors self-start sm:self-auto"
        >
          Reset Sample Estimate
        </button>
      </div>

      {/* Main Grid: Ledger & Add Form on Left, Output Rail on Right */}
      {importedFrom && (
        <div role="status" className="p-3 rounded-lg bg-brand-copper-light border border-brand-copper-border flex flex-wrap items-center justify-between gap-2 text-xs">
          <span className="text-text-primary font-medium">
            Imported itemized costs from <strong>{importedFrom}</strong>. Add or edit line items below.
          </span>
          <button type="button" onClick={handleResetToSample} className="font-semibold text-brand-copper hover:underline">
            Restore Sample Bid
          </button>
        </div>
      )}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Itemized Line Items & Categories */}
        <div className="order-2 lg:order-1 lg:col-span-8 space-y-6">
          {/* Add Line Item Form */}
          <form
            onSubmit={handleAddItem}
            className="p-4 rounded-lg bg-canvas border border-border-default space-y-3"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Add Line Item
              </span>
              <span className="text-xs text-text-muted">Real-time subtotal updates</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
              <div className="sm:col-span-3">
                <select
                  aria-label="Line item category"
                  value={newCategory}
                  onChange={e => setNewCategory(e.target.value as EstimateCategory)}
                  className="w-full h-10 px-2 rounded bg-surface border border-border-default shadow-field text-xs font-semibold text-text-primary focus:outline-none focus:border-brand-copper"
                >
                  {CATEGORIES.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-5">
                <input
                  type="text"
                  aria-label="Line item description"
                  placeholder="Item description (e.g., Drywall hang & tape)"
                  value={newDesc}
                  onChange={e => setNewDesc(e.target.value)}
                  className="w-full h-10 px-3 rounded bg-surface border border-border-default shadow-field text-xs font-medium text-text-primary focus:outline-none focus:border-brand-copper"
                  required
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex h-10 rounded bg-surface border border-border-default shadow-field overflow-hidden">
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label="Line item quantity"
                    min="0"
                    max={Number.MAX_SAFE_INTEGER}
                    step="any"
                    placeholder="Qty"
                    value={newQty}
                    onChange={e => updateValidNumberInput(e.currentTarget, setNewQty)}
                    className="w-full px-2 text-xs font-semibold tabular-nums focus:outline-none text-right"
                  />
                  <input
                    type="text"
                    aria-label="Line item unit"
                    placeholder="unit"
                    value={newUnit}
                    onChange={e => setNewUnit(e.target.value)}
                    className="w-12 px-1 text-[11px] font-medium text-text-muted bg-canvas border-l border-border-default text-center focus:outline-none"
                  />
                </div>
              </div>

              <div className="sm:col-span-2 flex items-center gap-1.5">
                <div className="flex h-10 w-full rounded bg-surface border border-border-default shadow-field items-center px-2">
                  <span className="text-xs text-text-muted mr-1">$</span>
                  <input
                    type="number"
                    inputMode="decimal"
                    aria-label="Line item unit cost"
                    min="0"
                    max={MAX_SAFE_CURRENCY}
                    step="any"
                    placeholder="Cost"
                    value={newCost}
                    onChange={e => updateValidNumberInput(e.currentTarget, setNewCost)}
                    className="w-full text-xs font-semibold tabular-nums focus:outline-none text-right"
                  />
                </div>
                <button
                  type="submit"
                  aria-label="Add line item"
                  className="h-11 w-11 rounded bg-brand-copper text-white hover:bg-brand-copper-hover transition-colors flex items-center justify-center shrink-0"
                  title="Add Line Item"
                >
                  <PlusIcon size={16} />
                </button>
              </div>
            </div>
          </form>

          {/* Desktop Table / Mobile Stacked Item List */}
          <div className="rounded-lg border border-border-default overflow-hidden">
            <div className="bg-canvas px-4 py-2.5 border-b border-border-default flex items-center justify-between text-xs font-bold text-text-secondary uppercase tracking-wider">
              <span>Itemized Scope of Work</span>
              <span>{items.length} Line Items</span>
            </div>

            {items.length === 0 ? (
              <div className="p-8 text-center text-sm text-text-muted bg-surface">
                No line items added yet. Use the form above to add your first scope item.
              </div>
            ) : (
              <div className="divide-y divide-border-default bg-surface">
                {items.map(item => {
                  const rowTotal = item.quantity * item.unitCost;
                  return (
                    <div
                      key={item.id}
                      className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-canvas/40 transition-colors"
                    >
                      <div className="flex items-start sm:items-center gap-3 flex-1 min-w-0">
                        <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-canvas border border-border-default text-text-secondary shrink-0">
                          {item.category}
                        </span>
                        <input
                          type="text"
                          aria-label={`${item.description} description`}
                          value={item.description}
                          onChange={e => handleUpdateItem(item.id, 'description', e.target.value)}
                          className="w-full text-xs font-medium text-text-primary bg-transparent border-b border-transparent hover:border-border-default focus:border-brand-copper focus:outline-none py-0.5"
                        />
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="flex items-center gap-1.5 text-xs">
                          <input
                            type="number"
                            inputMode="decimal"
                            aria-label={`${item.description} quantity`}
                            min="0"
                            max={Number.MAX_SAFE_INTEGER}
                            step="any"
                            value={item.quantity}
                            onChange={e => updateValidNumberInput(e.currentTarget, value =>
                              handleUpdateItem(item.id, 'quantity', value)
                            )}
                            className="min-h-8 w-14 text-right px-1.5 py-0.5 rounded border border-border-default shadow-field text-xs font-semibold tabular-nums focus:outline-none focus:border-brand-copper"
                          />
                          <span className="text-text-muted w-8">{item.unit}</span>
                          <span className="text-text-muted">@</span>
                          <div className="flex items-center rounded border border-border-default shadow-field px-1.5 py-0.5 w-20">
                            <span className="text-text-muted text-[11px] mr-1">$</span>
                            <input
                              type="number"
                              inputMode="decimal"
                              aria-label={`${item.description} unit cost`}
                              min="0"
                              max={MAX_SAFE_CURRENCY}
                              step="any"
                              value={item.unitCost}
                              onChange={e => updateValidNumberInput(e.currentTarget, value =>
                                handleUpdateItem(item.id, 'unitCost', value)
                              )}
                              className="min-h-8 w-full text-right text-xs font-semibold tabular-nums focus:outline-none"
                            />
                          </div>
                        </div>

                        <span className="font-bold text-text-primary tabular-nums text-xs sm:w-20 text-right">
                          {formatCurrency(rowTotal)}
                        </span>

                        <button
                          type="button"
                          onClick={() => handleRemoveItem(item.id)}
                          className="min-h-11 min-w-11 flex items-center justify-center text-text-muted hover:text-error-text p-1 transition-colors"
                          aria-label={`Remove ${item.description}`}
                          title="Remove item"
                        >
                          <TrashIcon size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Category Subtotals Summary */}
          {result.isValid && <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 pt-2">
            {CATEGORIES.map(c => {
              const sub = result.categorySummaries[c.id];
              return (
                <div
                  key={c.id}
                  className="p-3 rounded-lg bg-canvas border border-border-default text-center"
                >
                  <span className="text-[11px] font-bold uppercase tracking-wider text-text-muted block">
                    {c.label}
                  </span>
                  <span className="text-sm font-bold text-text-primary tabular-nums block mt-1">
                    {formatCurrency(sub.subtotal)}
                  </span>
                  <span className="text-[10px] text-text-secondary block mt-0.5">
                    {sub.itemCount} item{sub.itemCount === 1 ? '' : 's'} ({formatPercent(sub.pctOfDirect, 0)})
                  </span>
                </div>
              );
            })}
          </div>}

          {/* Overhead & Profit Margin Controls */}
          <div className="p-4 rounded-lg bg-surface border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label htmlFor="estimate-overhead" className="text-xs font-bold uppercase tracking-wider text-text-primary">
                  Overhead Allocation
                </label>
                <div className="flex text-xs font-semibold">
                  <button
                    type="button"
                    onClick={() => setOverheadMode('percentage')}
                    className={`px-2 py-0.5 rounded-l text-[11px] ${
                      overheadMode === 'percentage'
                        ? 'bg-brand-copper text-white'
                        : 'bg-canvas text-text-secondary border border-border-default'
                    }`}
                  >
                    Direct %
                  </button>
                  <button
                    type="button"
                    onClick={() => setOverheadMode('fixed')}
                    className={`px-2 py-0.5 rounded-r text-[11px] ${
                      overheadMode === 'fixed'
                        ? 'bg-brand-copper text-white'
                        : 'bg-canvas text-text-secondary border border-border-default'
                    }`}
                  >
                    Fixed $
                  </button>
                </div>
              </div>

              {overheadMode === 'percentage' ? (
                <div className="h-10 rounded bg-canvas border border-border-default shadow-field flex items-center px-3">
                  <input
                    id="estimate-overhead"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max="100"
                    value={overheadValue}
                    onChange={e => updateValidNumberInput(e.currentTarget, setOverheadValue)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                  <span className="text-xs text-text-muted ml-1">%</span>
                </div>
              ) : (
                <div className="h-10 rounded bg-canvas border border-border-default shadow-field flex items-center px-3">
                  <span className="text-xs text-text-muted mr-1">$</span>
                  <input
                    id="estimate-overhead"
                    type="number"
                    inputMode="decimal"
                    min="0"
                    max={MAX_SAFE_CURRENCY}
                    value={overheadValue}
                    onChange={e => updateValidNumberInput(e.currentTarget, setOverheadValue)}
                    className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="estimate-margin" className="text-xs font-bold uppercase tracking-wider text-text-primary block mb-1.5">
                Target Gross Profit Margin (%)
              </label>
              <div className="h-10 rounded bg-canvas border border-border-default shadow-field flex items-center px-3">
                <input
                  id="estimate-margin"
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="99"
                  value={targetMarginPct}
                  onChange={e => updateValidNumberInput(e.currentTarget, setTargetMarginPct)}
                  className="w-full bg-transparent text-sm font-semibold tabular-nums focus:outline-none"
                />
                <span className="text-xs text-text-muted ml-1">%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Right: Final Estimate Rail */}
        <div className="order-1 lg:order-2 lg:col-span-4">
          <div className="result-panel p-6 space-y-5 lg:sticky lg:top-24">
            {!result.isValid && (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                Estimate unavailable: {result.errorMessage}
              </p>
            )}
            {result.isValid && <>
            <div>
              <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                Estimated Client Bid
              </span>
              <CurrencyAmount
                value={result.sellingPrice}
                aria-live="polite"
                aria-atomic="true"
                className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums"
              />
              <p className="text-xs text-text-secondary mt-1">
                Target margin {formatPercent(result.targetMarginPct)}; actual after cent rounding: <strong className="text-text-primary">{formatPercent(result.actualMarginPct)}</strong>
              </p>
            </div>

            {/* Subtotal Ledgers */}
            <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">Direct Project Costs:</span>
                <span className="font-semibold text-text-primary tabular-nums">
                  {formatCurrency(result.directCosts)}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-text-secondary">
                  Allocated Overhead ({overheadMode === 'percentage' ? `${overheadValue}%` : 'Fixed'}):
                </span>
                <span className="font-semibold text-text-primary tabular-nums">
                  +{formatCurrency(result.allocatedOverhead)}
                </span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary">
                <span>Total Estimated Cost:</span>
                <span className="tabular-nums">{formatCurrency(result.totalCost)}</span>
              </div>
              <div className="flex justify-between items-center text-profit-inverse font-bold pt-1">
                <span>Estimated Gross Profit:</span>
                <span className="tabular-nums">+{formatCurrency(result.profit)}</span>
              </div>
              <div className="flex justify-between items-center text-text-muted">
                <span>Markup Equivalent on Cost:</span>
                <span className="tabular-nums">{formatPercent(result.markupEquivalentPct)}</span>
              </div>
            </div>

            {/* Visual Breakdown Bar */}
            <ProfitBreakdownBar
              totalAmount={result.sellingPrice}
              items={result.breakdown}
              className="pt-2"
            />
            </>}
          </div>
        </div>
      </div>

      {/* Side-by-Side Comparison for Estimate */}
      {result.isValid && (
        <div className="pt-6 border-t border-border-default">
          <ScenarioComparisonCard
            directCost={result.directCosts}
            overhead={result.allocatedOverhead}
            targetMarginPct={result.targetMarginPct}
          />
        </div>
      )}
    </div>
  );
};
