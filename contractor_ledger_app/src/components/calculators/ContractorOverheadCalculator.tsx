import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  calculateContractorOverhead,
  type ExpenseFrequency,
  type OverheadExpenseItem,
} from '../../lib/calculators/contractorOverhead';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';

const INITIAL_EXPENSES: OverheadExpenseItem[] = [
  { id: 'rent', label: 'Shop / Office Rent & Storage', amount: 1200, frequency: 'monthly' },
  { id: 'insurance', label: 'General Liability & Commercial Auto Insurance', amount: 4800, frequency: 'annual' },
  { id: 'software', label: 'Estimating, Accounting & Scheduling Software', amount: 180, frequency: 'monthly' },
  { id: 'utilities', label: 'Phones, Internet & Shop Utilities', amount: 260, frequency: 'monthly' },
  { id: 'vehicles', label: 'Unbilled Vehicle Payments & Registration', amount: 650, frequency: 'monthly' },
  { id: 'admin', label: 'Office / Non-Billable Admin Salaries', amount: 12000, frequency: 'annual' },
  { id: 'licensing', label: 'Contractor Licensing, Bonds & Dues', amount: 900, frequency: 'annual' },
  { id: 'marketing', label: 'Website, Lead Gen & Vehicle Graphics', amount: 250, frequency: 'monthly' },
  { id: 'equipment', label: 'Shop Tool Replacement & Maintenance', amount: 2400, frequency: 'annual' },
  { id: 'other', label: 'Accounting, Legal & Other Indirect Costs', amount: 1800, frequency: 'annual' },
];

export const ContractorOverheadCalculator: React.FC = () => {
  const [expenses, setExpenses] = useState<OverheadExpenseItem[]>(INITIAL_EXPENSES);
  const [annualBillableHours, setAnnualBillableHours] = useState(3200);
  const [annualRevenue, setAnnualRevenue] = useState(420000);

  const result = calculateContractorOverhead({
    expenses,
    annualBillableHours,
    annualRevenue,
  });

  const handleUpdateExpense = (id: string, amount: number, frequency?: ExpenseFrequency) => {
    setExpenses(prev =>
      prev.map(item =>
        item.id === id
          ? { ...item, amount, frequency: frequency ?? item.frequency }
          : item
      )
    );
  };

  const handleReset = () => {
    setExpenses(INITIAL_EXPENSES);
    setAnnualBillableHours(3200);
    setAnnualRevenue(420000);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="building"
        title="Contractor Annual &amp; Hourly Overhead Calculator"
        subtitle="Enter indirect business overhead only — do not duplicate direct field wages or workers' comp already inside labor burden."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-8 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput
              label="Total Annual Billable Crew Hours"
              hint="Sum of billable field hours across all productive staff"
              value={annualBillableHours}
              onChange={setAnnualBillableHours}
              min={1}
              unitLabel="hrs/yr"
              id="oh-billable-hrs"
            />
            <CurrencyInput
              label="Expected Annual Gross Revenue ($)"
              hint="Used to calculate overhead % of revenue (enter 0 to omit)"
              value={annualRevenue}
              onChange={setAnnualRevenue}
              id="oh-revenue"
            />
          </div>

          <div className="rounded-lg border border-border-default overflow-hidden">
            <div className="bg-canvas px-4 py-2.5 border-b border-border-default flex items-center justify-between text-xs font-bold text-text-secondary uppercase tracking-wider">
              <span>Indirect Business Overhead Items</span>
              <span>Monthly or Annual Input</span>
            </div>
            <div className="divide-y divide-border-default bg-surface">
              {expenses.map(item => {
                const normalized = result.normalizedExpenses.find(n => n.id === item.id);
                return (
                  <div key={item.id} className="p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex-1 min-w-0">
                      <label htmlFor={`oh-amt-${item.id}`} className="text-xs sm:text-sm font-semibold text-text-primary block">
                        {item.label}
                      </label>
                      {normalized && (
                        <span className="text-[11px] text-text-muted tabular-nums">
                          Annualized: {formatCurrency(normalized.annualAmount)} ({formatPercent(normalized.pctOfTotal)})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="flex items-center h-10 rounded border border-border-default shadow-field bg-surface px-2.5 w-32 focus-within:border-brand-copper">
                        <span className="text-xs text-text-muted mr-1">$</span>
                        <input
                          id={`oh-amt-${item.id}`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={item.amount}
                          onChange={e => handleUpdateExpense(item.id, e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0)}
                          className="w-full bg-transparent text-xs font-semibold tabular-nums focus:outline-none text-right"
                        />
                      </div>

                      <select
                        aria-label={`${item.label} frequency`}
                        value={item.frequency}
                        onChange={e => handleUpdateExpense(item.id, item.amount, e.target.value as ExpenseFrequency)}
                        className="h-10 px-2 rounded border border-border-default bg-canvas text-xs font-semibold text-text-primary focus:outline-none focus:border-brand-copper"
                      >
                        <option value="monthly">/ month</option>
                        <option value="annual">/ year</option>
                      </select>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="p-3.5 rounded bg-canvas border border-border-default text-xs text-text-secondary leading-relaxed">
            <strong>Prevent Double-Counting:</strong> Include only indirect company overhead here. If your <em>Labor Cost</em> burden rate already covers workers' compensation or payroll taxes, or if your <em>Service Call</em> calculator already charges per-mile vehicle costs, do not enter those same dollars twice.
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-4">
          <div className="result-panel p-6 space-y-5 lg:sticky lg:top-24">
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Overhead per Billable Hour
                  </span>
                  <CurrencyAmount value={result.overheadPerBillableHour} suffix="/hr" aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Monthly Overhead Burn:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.totalMonthlyOverhead)}/mo</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Annual Overhead</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.totalAnnualOverhead)}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">% of Revenue</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">
                      {result.overheadPctOfRevenue !== null ? formatPercent(result.overheadPctOfRevenue) : 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Billable Hours Basis:</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(annualBillableHours)} hrs/yr</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Monthly Fixed Recovery:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalMonthlyOverhead)}</span></div>
                </div>

                <ProfitBreakdownBar title="Top Indirect Cost Drivers" totalAmount={result.totalAnnualOverhead} totalLabel="Annual Overhead" items={result.breakdown} className="pt-2" />
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Contractor Annual Overhead Summary"
          finalPrice={result.totalAnnualOverhead}
          customerLineItems={result.normalizedExpenses.filter(e => e.annualAmount > 0).map(e => ({
            label: e.label,
            quantityDisplay: `${formatCurrency(e.monthlyAmount)}/mo`,
            amount: e.annualAmount,
          }))}
          assumptions={[
            `Allocated across ${formatQuantity(annualBillableHours)} billable crew hours/year (${formatCurrency(result.overheadPerBillableHour)}/hr).`,
            result.overheadPctOfRevenue !== null ? `Represents ${formatPercent(result.overheadPctOfRevenue)} of ${formatCurrency(annualRevenue)} expected annual revenue.` : 'Annual revenue set to $0; percentage of revenue omitted.',
          ]}
        />
      )}
    </div>
  );
};
