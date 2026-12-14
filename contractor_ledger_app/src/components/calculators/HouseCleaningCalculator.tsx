import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SelectInput } from '../ui/SelectInput';
import { ProfitBreakdownBar } from '../ui/ProfitBreakdownBar';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { CalculatorTransferBar } from '../ui/CalculatorTransferBar';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  calculateHouseCleaningPricing,
  type CleaningFrequency,
  type CleaningServiceType,
} from '../../lib/calculators/houseCleaningPricing';
import { formatCurrency, formatPercent, formatQuantity } from '../../lib/financial/formatters';
import { loadSharedSettings } from '../../lib/financial/storage';

export const HouseCleaningCalculator: React.FC = () => {
  const [propertyAreaSqFt, setPropertyAreaSqFt] = useState(2000);
  const [bedrooms, setBedrooms] = useState(3);
  const [bathrooms, setBathrooms] = useState(2.5);
  const [serviceType, setServiceType] = useState<CleaningServiceType>('standard');
  const [estimatedOnSiteHours, setEstimatedOnSiteHours] = useState(2.5);
  const [numberOfCleaners, setNumberOfCleaners] = useState(2);
  const [hourlyLaborRatePerCleaner, setHourlyLaborRatePerCleaner] = useState(32);
  const [suppliesCostPerVisit, setSuppliesCostPerVisit] = useState(14);
  const [travelCostPerVisit, setTravelCostPerVisit] = useState(10);
  const [serviceFrequency, setServiceFrequency] = useState<CleaningFrequency>('biweekly');
  const [targetMarginPct, setTargetMarginPct] = useState(25);
  const [settingsSource, setSettingsSource] = useState<'default' | 'shared' | 'override'>('default');

  const result = calculateHouseCleaningPricing({
    propertyAreaSqFt,
    bedrooms,
    bathrooms,
    serviceType,
    estimatedOnSiteHours,
    numberOfCleaners,
    hourlyLaborRatePerCleaner,
    suppliesCostPerVisit,
    travelCostPerVisit,
    serviceFrequency,
    targetMarginPct,
  });

  const handleApplySharedSettings = () => {
    const s = loadSharedSettings();
    setHourlyLaborRatePerCleaner(Math.round((s.defaultLaborRate * (1 + s.defaultBurdenPercent / 100)) * 100) / 100);
    setTargetMarginPct(s.defaultTargetMarginPercent);
    setSettingsSource('shared');
  };

  const handleReset = () => {
    setPropertyAreaSqFt(2000);
    setBedrooms(3);
    setBathrooms(2.5);
    setServiceType('standard');
    setEstimatedOnSiteHours(2.5);
    setNumberOfCleaners(2);
    setHourlyLaborRatePerCleaner(32);
    setSuppliesCostPerVisit(14);
    setTravelCostPerVisit(10);
    setServiceFrequency('biweekly');
    setTargetMarginPct(25);
    setSettingsSource('default');
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName="clock"
        title="House Cleaning Crew &amp; Recurring Revenue Estimator"
        subtitle="Enter your own expected cleaning time, crew headcount, supplies, and travel — no invented national averages."
        onApplySharedSettings={handleApplySharedSettings}
        sharedSettingsSource={settingsSource}
        onReset={handleReset}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <NumberInput label="Property Area" value={propertyAreaSqFt} onChange={setPropertyAreaSqFt} min={0} unitLabel="sq ft" id="hc-area" />
            <NumberInput label="Bedrooms" value={bedrooms} onChange={setBedrooms} min={0} step={1} id="hc-beds" />
            <NumberInput label="Bathrooms" hint="Supports 0.5 baths" value={bathrooms} onChange={setBathrooms} min={0} step={0.5} id="hc-baths" />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <SelectInput
              label="Cleaning Service Tier"
              value={serviceType}
              onChange={v => setServiceType(v as CleaningServiceType)}
              id="hc-tier"
              options={[
                { value: 'standard', label: 'Standard Maintenance Cleaning' },
                { value: 'deep', label: 'Deep Cleaning' },
                { value: 'move-in-out', label: 'Move-In / Move-Out Cleaning' },
              ]}
            />
            <SelectInput
              label="Service Frequency"
              value={serviceFrequency}
              onChange={v => setServiceFrequency(v as CleaningFrequency)}
              id="hc-freq"
              options={[
                { value: 'one-time', label: 'One-Time Cleaning (1x)' },
                { value: 'weekly', label: 'Weekly (52x / yr)' },
                { value: 'biweekly', label: 'Bi-Weekly (26x / yr)' },
                { value: 'monthly', label: 'Monthly (12x / yr)' },
              ]}
            />
            <NumberInput label="Estimated On-Site Duration" hint="Clock hours on property" value={estimatedOnSiteHours} onChange={setEstimatedOnSiteHours} min={0.25} step="0.25" unitLabel="hrs" id="hc-hrs" />
            <NumberInput label="Number of Cleaners" value={numberOfCleaners} onChange={setNumberOfCleaners} min={1} step={1} id="hc-cleaners" />
            <CurrencyInput label="Loaded Labor Cost / Cleaner ($/hr)" value={hourlyLaborRatePerCleaner} onChange={v => { setHourlyLaborRatePerCleaner(v); setSettingsSource('override'); }} id="hc-rate" />
            <CurrencyInput label="Supplies &amp; Consumables / Visit ($)" value={suppliesCostPerVisit} onChange={setSuppliesCostPerVisit} id="hc-supplies" />
            <CurrencyInput label="Travel / Vehicle Cost / Visit ($)" value={travelCostPerVisit} onChange={setTravelCostPerVisit} id="hc-travel" />
            <PercentageInput label="Target Profit Margin (%)" value={targetMarginPct} onChange={v => { setTargetMarginPct(v); setSettingsSource('override'); }} max={99} id="hc-margin" />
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
                    Suggested Customer Price / Visit
                  </span>
                  <CurrencyAmount value={result.suggestedCustomerPrice} aria-live="polite" aria-atomic="true" className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums" />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Expected Profit / Visit ({formatPercent(result.actualMarginPct)}):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">+{formatCurrency(result.expectedProfitPerVisit)}</span>
                  </div>
                  {propertyAreaSqFt > 0 && (
                    <div className="flex justify-between items-center mt-1 text-xs">
                      <span className="text-text-secondary">Effective Rate ({formatQuantity(propertyAreaSqFt)} sq ft):</span>
                      <span className="font-semibold text-text-secondary tabular-nums">${result.pricePerSqFt.toFixed(3)} / sq ft</span>
                    </div>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Total Person-Hours</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{formatQuantity(result.totalPersonHours)} hrs</span>
                    <span className="text-[11px] text-text-muted">{formatCurrency(result.pricePerPersonHour)} / person-hr</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Annual Recurring ({result.annualVisits}x)</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.projectedAnnualRevenue)}</span>
                    <span className="text-[11px] text-text-muted">Profit: {formatCurrency(result.projectedAnnualProfit)}</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Cleaner Labor ({formatQuantity(result.totalPersonHours)} person-hrs):</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(result.laborCostPerVisit)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Cleaning Supplies:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(suppliesCostPerVisit)}</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Travel Allocation:</span><span className="font-semibold text-text-primary tabular-nums">{formatCurrency(travelCostPerVisit)}</span></div>
                  <div className="flex justify-between pt-1 border-t border-brand-copper-border/40 font-bold text-text-primary"><span>Total Cost per Cleaning:</span><span className="tabular-nums">{formatCurrency(result.totalServiceCost)}</span></div>
                </div>

                <ProfitBreakdownBar totalAmount={result.suggestedCustomerPrice} totalLabel="Visit Price" items={result.breakdown} className="pt-2" />

                <CalculatorTransferBar
                  payload={{
                    sourceName: 'House Cleaning Pricing Calculator',
                    sourceRoute: '/calculators/house-cleaning-pricing/',
                    laborCost: result.laborCostPerVisit,
                    materialCost: suppliesCostPerVisit,
                    otherCost: travelCostPerVisit,
                    suggestedMarginPct: targetMarginPct,
                    lineItems: [
                      { id: 'hc-labor', category: 'labor', description: `Cleaning crew (${numberOfCleaners} cleaners × ${estimatedOnSiteHours} hrs)`, quantity: result.totalPersonHours, unit: 'hrs', unitCost: hourlyLaborRatePerCleaner },
                      ...(suppliesCostPerVisit > 0 ? [{ id: 'hc-sup', category: 'materials' as const, description: 'Cleaning supplies', quantity: 1, unit: 'visit', unitCost: suppliesCostPerVisit }] : []),
                      ...(travelCostPerVisit > 0 ? [{ id: 'hc-trv', category: 'other' as const, description: 'Travel allocation', quantity: 1, unit: 'visit', unitCost: travelCostPerVisit }] : []),
                    ],
                  }}
                />
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Residential Cleaning Estimate"
          finalPrice={result.suggestedCustomerPrice}
          customerLineItems={[
            { label: `${serviceType === 'deep' ? 'Deep' : serviceType === 'move-in-out' ? 'Move-In/Out' : 'Standard'} Cleaning (${bedrooms} Bed / ${bathrooms} Bath)`, quantityDisplay: `${serviceFrequency}`, amount: result.suggestedCustomerPrice },
          ]}
          assumptions={[
            `Estimated based on ${formatQuantity(propertyAreaSqFt)} sq ft, ${numberOfCleaners} cleaner(s) for ${estimatedOnSiteHours} clock hours (${formatQuantity(result.totalPersonHours)} person-hours).`,
          ]}
        />
      )}
    </div>
  );
};
