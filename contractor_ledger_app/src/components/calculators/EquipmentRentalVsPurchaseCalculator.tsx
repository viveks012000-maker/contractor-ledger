import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateEquipmentRentalVsPurchase } from '../../lib/calculators/equipmentRentalVsPurchase';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';

export const EquipmentRentalVsPurchaseCalculator: React.FC = () => {
  const [purchasePrice, setPurchasePrice] = useState(32000);
  const [isFinanced, setIsFinanced] = useState(true);
  const [downPaymentAmount, setDownPaymentAmount] = useState(6400);
  const [loanAprPct, setLoanAprPct] = useState(7.5);
  const [loanTermMonths, setLoanTermMonths] = useState(48);
  const [ownershipMonths, setOwnershipMonths] = useState(36);
  const [expectedUtilizationDaysPerMonth, setExpectedUtilizationDaysPerMonth] = useState(9);
  const [rentalRatePerDay, setRentalRatePerDay] = useState(215);
  const [rentalEventsPerMonth, setRentalEventsPerMonth] = useState(2);
  const [rentalDeliveryFeePerEvent, setRentalDeliveryFeePerEvent] = useState(95);
  const [estimatedResaleValue, setEstimatedResaleValue] = useState(14000);
  const [monthlyMaintenanceCost, setMonthlyMaintenanceCost] = useState(160);
  const [monthlyInsuranceAndStorageCost, setMonthlyInsuranceAndStorageCost] = useState(110);
  const [monthlyTransportCost, setMonthlyTransportCost] = useState(90);
  const [opportunityCostAprPct, setOpportunityCostAprPct] = useState(4.5);

  const result = calculateEquipmentRentalVsPurchase({
    purchasePrice,
    isFinanced,
    downPaymentAmount,
    loanAprPct,
    loanTermMonths,
    ownershipMonths,
    expectedUtilizationDaysPerMonth,
    rentalRatePerDay,
    rentalEventsPerMonth,
    rentalDeliveryFeePerEvent,
    estimatedResaleValue,
    monthlyMaintenanceCost,
    monthlyInsuranceAndStorageCost,
    monthlyTransportCost,
    opportunityCostAprPct,
  });

  const handleReset = () => {
    setPurchasePrice(32000);
    setIsFinanced(true);
    setDownPaymentAmount(6400);
    setLoanAprPct(7.5);
    setLoanTermMonths(48);
    setOwnershipMonths(36);
    setExpectedUtilizationDaysPerMonth(9);
    setRentalRatePerDay(215);
    setRentalEventsPerMonth(2);
    setRentalDeliveryFeePerEvent(95);
    setEstimatedResaleValue(14000);
    setMonthlyMaintenanceCost(160);
    setMonthlyInsuranceAndStorageCost(110);
    setMonthlyTransportCost(90);
    setOpportunityCostAprPct(4.5);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="truck"
        title="Equipment Rental vs. Purchase Comparison"
        subtitle="Compares net ownership depreciation (price minus resale), financing interest, operating expenses, and opportunity cost against rental fees."
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Equipment Purchase Price ($)" value={purchasePrice} onChange={setPurchasePrice} id="eq-price" />
            <CurrencyInput label="Estimated Resale Value ($)" hint="Expected trade/resale value at end of period" value={estimatedResaleValue} onChange={setEstimatedResaleValue} id="eq-resale" />
            <NumberInput label="Comparison Horizon (Months)" value={ownershipMonths} onChange={setOwnershipMonths} min={1} step={1} unitLabel="mo" id="eq-months" />
            <NumberInput label="Expected Utilization" hint="Working days used per month" value={expectedUtilizationDaysPerMonth} onChange={setExpectedUtilizationDaysPerMonth} min={0} max={31} unitLabel="days/mo" id="eq-util" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input
                type="checkbox"
                checked={isFinanced}
                onChange={e => setIsFinanced(e.target.checked)}
                className="w-4 h-4 accent-brand-copper rounded"
              />
              <span>Equipment Is Financed (Include Loan Interest)</span>
            </label>
            {isFinanced && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <CurrencyInput label="Down Payment ($)" value={downPaymentAmount} onChange={setDownPaymentAmount} id="eq-down" />
                <PercentageInput label="Loan APR (%)" value={loanAprPct} onChange={setLoanAprPct} max={100} id="eq-apr" />
                <NumberInput label="Loan Term (Months)" value={loanTermMonths} onChange={setLoanTermMonths} min={1} step={1} unitLabel="mo" id="eq-term" />
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CurrencyInput label="Daily Rental Rate ($/day)" value={rentalRatePerDay} onChange={setRentalRatePerDay} id="eq-rent-day" />
            <NumberInput label="Rental Deliveries / Month" value={rentalEventsPerMonth} onChange={setRentalEventsPerMonth} min={0} step="0.5" id="eq-rent-events" />
            <CurrencyInput label="Rental Delivery &amp; Pickup Fee ($)" value={rentalDeliveryFeePerEvent} onChange={setRentalDeliveryFeePerEvent} id="eq-rent-deliv" />
            <PercentageInput label="Time-Value Opportunity Rate (%)" hint="Annual % on tied-up cash equity (0% to ignore)" value={opportunityCostAprPct} onChange={setOpportunityCostAprPct} max={50} id="eq-opp" />
            <CurrencyInput label="Monthly Maintenance &amp; Repairs ($/mo)" value={monthlyMaintenanceCost} onChange={setMonthlyMaintenanceCost} id="eq-maint" />
            <CurrencyInput label="Monthly Insurance &amp; Storage ($/mo)" value={monthlyInsuranceAndStorageCost} onChange={setMonthlyInsuranceAndStorageCost} id="eq-ins" />
            <CurrencyInput label="Monthly Owned Transport / Fuel Diff ($/mo)" value={monthlyTransportCost} onChange={setMonthlyTransportCost} id="eq-trans" />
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
                    {result.recommendedOption === 'purchase'
                      ? 'Estimated Net Savings from Buying'
                      : result.recommendedOption === 'rental'
                        ? 'Estimated Net Savings from Renting'
                        : 'Break-Even Decision'}
                  </span>
                  <CurrencyAmount value={Math.abs(result.netAdvantageBuying)} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Break-Even Utilization:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">
                      {result.breakEvenDaysPerMonth !== null ? `${result.breakEvenDaysPerMonth} days/mo` : 'N/A'}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Total Net Ownership</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.totalNetOwnershipCost)}</span>
                    <span className="text-[11px] text-text-muted">Over {ownershipMonths} months</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Total Rental Cost</span>
                    <span className="text-lg font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.totalRentalCost)}</span>
                    <span className="text-[11px] text-text-muted">{formatQuantity(result.totalRentalDays)} total days</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Net Depreciation (Price − Resale):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.netDepreciationCost)}</span></div>
                  {isFinanced && (
                    <>
                      <div className="flex justify-between"><span className="text-text-secondary">Est. Monthly Loan Payment:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.monthlyLoanPayment)}/mo</span></div>
                      <div className="flex justify-between"><span className="text-text-secondary">Loan Interest Over {ownershipMonths} mo:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalInterestPaidInPeriod)}</span></div>
                    </>
                  )}
                  <div className="flex justify-between"><span className="text-text-secondary">Maintenance, Insurance &amp; Transport:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalOperatingOwnershipCost)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Time-Value Opportunity Cost:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.opportunityCostAmount)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Rental Fees + Delivery:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.totalRentalCost)}</span></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Equipment Rent vs. Buy Analysis"
          finalPrice={result.totalNetOwnershipCost}
          customerLineItems={[
            { label: 'Net Ownership Cost (Depreciation + Financing + Operating + TVM)', quantityDisplay: `${ownershipMonths} months`, amount: result.totalNetOwnershipCost },
            { label: 'Comparable Rental Cost (Rate + Delivery Fees)', quantityDisplay: `${formatQuantity(result.totalRentalDays)} days`, amount: result.totalRentalCost },
          ]}
          assumptions={[
            `Purchase price ${formatCurrency(purchasePrice)} minus resale ${formatCurrency(estimatedResaleValue)} = ${formatCurrency(result.netDepreciationCost)} net capital depreciation (never double-counted).`,
            `Financing: ${isFinanced ? `${loanAprPct}% APR over ${loanTermMonths} months` : 'Cash purchase'}. Opportunity rate: ${opportunityCostAprPct}% APR.`,
          ]}
        />
      )}
    </div>
  );
};
