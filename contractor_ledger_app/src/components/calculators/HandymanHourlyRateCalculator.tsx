import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateHandymanHourlyRate } from '../../lib/calculators/handymanHourlyRate';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';

export const HandymanHourlyRateCalculator: React.FC = () => {
  const [desiredAnnualOwnerPay, setDesiredAnnualOwnerPay] = useState(72000);
  const [workingWeeksPerYear, setWorkingWeeksPerYear] = useState(50);
  const [workingHoursPerWeek, setWorkingHoursPerWeek] = useState(40);
  const [billableUtilizationPct, setBillableUtilizationPct] = useState(60);
  const [insuranceAnnual, setInsuranceAnnual] = useState(2800);
  const [vehicleAnnual, setVehicleAnnual] = useState(8400);
  const [toolsAnnual, setToolsAnnual] = useState(2400);
  const [licensingAnnual, setLicensingAnnual] = useState(600);
  const [adminAnnual, setAdminAnnual] = useState(3200);
  const [otherOverheadAnnual, setOtherOverheadAnnual] = useState(1800);
  const [targetProfitMarginPct, setTargetProfitMarginPct] = useState(20);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateHandymanHourlyRate({
    desiredAnnualOwnerPay,
    workingWeeksPerYear,
    workingHoursPerWeek,
    billableUtilizationPct,
    insuranceAnnual,
    vehicleAnnual,
    toolsAnnual,
    licensingAnnual,
    adminAnnual,
    otherOverheadAnnual,
    targetProfitMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setTargetProfitMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setDesiredAnnualOwnerPay(72000);
    setWorkingWeeksPerYear(50);
    setWorkingHoursPerWeek(40);
    setBillableUtilizationPct(60);
    setInsuranceAnnual(2800);
    setVehicleAnnual(8400);
    setToolsAnnual(2400);
    setLicensingAnnual(600);
    setAdminAnnual(3200);
    setOtherOverheadAnnual(1800);
    setTargetProfitMarginPct(20);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="wrench"
        title="Solo Handyman Hourly Rate Planner"
        subtitle="Built for owner-operators: converts desired annual pay, unbilled admin/drive hours, and overhead into an hourly rate."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Desired Annual Owner Pay ($)" hint="Pre-tax owner compensation target" value={desiredAnnualOwnerPay} onChange={setDesiredAnnualOwnerPay} id="hm-owner-pay" />
            <PercentageInput label="Target Business Profit Margin (%)" hint="Retained profit above owner pay" value={targetProfitMarginPct} onChange={v => { setTargetProfitMarginPct(v); setSettingsSource('override'); }} max={99} id="hm-margin" />
            <NumberInput label="Working Weeks / Year" hint="Accounts for vacation & holidays" value={workingWeeksPerYear} onChange={setWorkingWeeksPerYear} min={1} max={52} step={1} unitLabel="wks" id="hm-weeks" />
            <NumberInput label="Total Hours / Week" hint="Total workweek incl. quoting & driving" value={workingHoursPerWeek} onChange={setWorkingHoursPerWeek} min={1} max={168} unitLabel="hrs" id="hm-hours" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <PercentageInput label="Billable Utilization (%)" hint="Share of working hours actually billed to clients (remaining goes to estimating, travel, supply runs, admin)" value={billableUtilizationPct} onChange={setBillableUtilizationPct} min={1} max={100} id="hm-util" />
            {result.isValid && (
              <p className="text-xs text-text-secondary">
                Out of <strong>{formatQuantity(result.totalAnnualWorkingHours)}</strong> annual working hours,{' '}
                <strong className="text-brand-copper">{formatQuantity(result.realisticBillableHours)} hours</strong> are billable and{' '}
                <strong>{formatQuantity(result.nonBillableHours)} hours</strong> cover unbilled travel, quoting, and admin.
              </p>
            )}
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              Annual Business Overhead Expenses ($/year)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <CurrencyInput label="Liability &amp; Business Insurance" value={insuranceAnnual} onChange={setInsuranceAnnual} id="hm-ins" />
              <CurrencyInput label="Vehicle, Fuel &amp; Maintenance" value={vehicleAnnual} onChange={setVehicleAnnual} id="hm-veh" />
              <CurrencyInput label="Tools &amp; Shop Equipment" value={toolsAnnual} onChange={setToolsAnnual} id="hm-tools" />
              <CurrencyInput label="Licensing, Bonds &amp; Permits" value={licensingAnnual} onChange={setLicensingAnnual} id="hm-lic" />
              <CurrencyInput label="Software, Phone &amp; Admin" value={adminAnnual} onChange={setAdminAnnual} id="hm-admin" />
              <CurrencyInput label="Marketing &amp; Other Overhead" value={otherOverheadAnnual} onChange={setOtherOverheadAnnual} id="hm-other" />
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
                    Recommended Profitable Hourly Rate
                  </span>
                  <CurrencyAmount value={result.profitableHourlyRate} suffix="/hr" aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Required Annual Revenue:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatCurrency(result.requiredAnnualRevenue)}</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Break-Even Rate</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.breakEvenHourlyRate)}</span>
                    <span className="text-[11px] text-text-muted">/ billable hr (0% profit)</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Billable Hours/Yr</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.realisticBillableHours)}</span>
                    <span className="text-[11px] text-text-muted">{formatPercent(billableUtilizationPct, 0)} utilization</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Owner Pay Recovery / Hr:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.ownerPayPerBillableHour)}/hr</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Overhead Recovery / Hr:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.overheadPerBillableHour)}/hr</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Business Profit / Hr:</span><span className="font-semibold text-profit-inverse tabular-nums">+{formatCurrency(result.profitPerBillableHour)}/hr</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Annual Operating Cost:</span><span className="tabular-nums">{formatCurrency(result.totalAnnualOperatingCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.requiredAnnualRevenue} totalLabel="Annual Revenue" items={result.breakdown} className="pt-2" />
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Handyman Annual Rate Plan"
          finalPrice={result.profitableHourlyRate}
          customerLineItems={[
            { label: 'Target Profitable Hourly Billing Rate', quantityDisplay: `${formatQuantity(result.realisticBillableHours)} billable hrs/yr`, amount: result.profitableHourlyRate },
          ]}
          assumptions={[
            `Assumes ${workingWeeksPerYear} working weeks × ${workingHoursPerWeek} hrs/week at ${billableUtilizationPct}% billable utilization.`,
            'Note: Billable materials and subcontractor pass-throughs are billed separately.',
          ]}
        />
      )}
    </div>
  );
};
