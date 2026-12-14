import React, { useState } from 'react';
import { CurrencyInput } from '../ui/CurrencyInput';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { CurrencyAmount } from '../ui/CurrencyAmount';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { SafetyNoticeBanner } from '../ui/SafetyNoticeBanner';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { calculateHeatPumpInductionPayback } from '../../lib/calculators/heatPumpInductionPayback';
import { formatCurrency, formatQuantity } from '../../lib/financial/formatters';

export const HeatPumpPaybackCalculator: React.FC = () => {
  const [electricityRatePerKwh, setElectricityRatePerKwh] = useState(0.16);
  const [gasRatePerTherm, setGasRatePerTherm] = useState(1.45);
  const [annualElectricityEscalationPct, setAnnualElectricityEscalationPct] = useState(2);
  const [annualGasEscalationPct, setAnnualGasEscalationPct] = useState(2);
  const [analysisHorizonYears, setAnalysisHorizonYears] = useState(15);

  const [includeSpaceHeating, setIncludeSpaceHeating] = useState(true);
  const [spaceHeatingGasThermsPerYear, setSpaceHeatingGasThermsPerYear] = useState(600);
  const [gasFurnaceAfuePct, setGasFurnaceAfuePct] = useState(80);
  const [heatPumpSeasonalCop, setHeatPumpSeasonalCop] = useState(3.0);
  const [spaceHeatingInstallCost, setSpaceHeatingInstallCost] = useState(14500);
  const [spaceHeatingBaselineGasReplaceCost, setSpaceHeatingBaselineGasReplaceCost] = useState(6500);

  const [includeWaterHeating, setIncludeWaterHeating] = useState(true);
  const [waterHeatingGasThermsPerYear, setWaterHeatingGasThermsPerYear] = useState(200);
  const [gasWaterHeaterUef, setGasWaterHeaterUef] = useState(0.62);
  const [heatPumpWaterHeaterUef, setHeatPumpWaterHeaterUef] = useState(3.3);
  const [waterHeaterInstallCost, setWaterHeaterInstallCost] = useState(3800);
  const [waterHeaterBaselineGasReplaceCost, setWaterHeaterBaselineGasReplaceCost] = useState(1800);

  const [includeCooking, setIncludeCooking] = useState(true);
  const [cookingGasThermsPerYear, setCookingGasThermsPerYear] = useState(35);
  const [gasCooktopEfficiencyPct, setGasCooktopEfficiencyPct] = useState(38);
  const [inductionCooktopEfficiencyPct, setInductionCooktopEfficiencyPct] = useState(85);
  const [cookingInstallCost, setCookingInstallCost] = useState(2600);
  const [cookingBaselineGasReplaceCost, setCookingBaselineGasReplaceCost] = useState(1400);

  const [annualMaintenanceDifference, setAnnualMaintenanceDifference] = useState(0);
  const [userConfirmedRebates, setUserConfirmedRebates] = useState(0);

  const result = calculateHeatPumpInductionPayback({
    electricityRatePerKwh,
    gasRatePerTherm,
    annualElectricityEscalationPct,
    annualGasEscalationPct,
    analysisHorizonYears,
    includeSpaceHeating,
    spaceHeatingGasThermsPerYear,
    gasFurnaceAfuePct,
    heatPumpSeasonalCop,
    spaceHeatingInstallCost,
    spaceHeatingBaselineGasReplaceCost,
    includeWaterHeating,
    waterHeatingGasThermsPerYear,
    gasWaterHeaterUef,
    heatPumpWaterHeaterUef,
    waterHeaterInstallCost,
    waterHeaterBaselineGasReplaceCost,
    includeCooking,
    cookingGasThermsPerYear,
    gasCooktopEfficiencyPct,
    inductionCooktopEfficiencyPct,
    cookingInstallCost,
    cookingBaselineGasReplaceCost,
    annualMaintenanceDifference,
    userConfirmedRebates,
  });

  const handleReset = () => {
    setElectricityRatePerKwh(0.16);
    setGasRatePerTherm(1.45);
    setAnnualElectricityEscalationPct(2);
    setAnnualGasEscalationPct(2);
    setAnalysisHorizonYears(15);
    setIncludeSpaceHeating(true);
    setSpaceHeatingGasThermsPerYear(600);
    setGasFurnaceAfuePct(80);
    setHeatPumpSeasonalCop(3.0);
    setSpaceHeatingInstallCost(14500);
    setSpaceHeatingBaselineGasReplaceCost(6500);
    setIncludeWaterHeating(true);
    setWaterHeatingGasThermsPerYear(200);
    setGasWaterHeaterUef(0.62);
    setHeatPumpWaterHeaterUef(3.3);
    setWaterHeaterInstallCost(3800);
    setWaterHeaterBaselineGasReplaceCost(1800);
    setIncludeCooking(true);
    setCookingGasThermsPerYear(35);
    setGasCooktopEfficiencyPct(38);
    setInductionCooktopEfficiencyPct(85);
    setCookingInstallCost(2600);
    setCookingBaselineGasReplaceCost(1400);
    setAnnualMaintenanceDifference(0);
    setUserConfirmedRebates(0);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="flame"
        title="Gas-to-Heat-Pump &amp; Induction Payback Estimator"
        subtitle="Separates space heating (COP), water heating (UEF), and induction cooking thermal efficiency using exact 100,000 BTU/therm and 3,412.14 BTU/kWh conversions."
        onReset={handleReset}
      />

      <SafetyNoticeBanner
        variant="warning"
        title="Climate Performance &amp; 2026 Federal Tax Credit Notice"
        points={[
          'Seasonal heat pump COP depends heavily on U.S. climate zone, winter design temperatures, ductwork, and sizing (roughly COP = HSPF2 ÷ 3.412).',
          'Under federal legislation enacted in 2025 (OBBBA), the Section 25C Energy Efficient Home Improvement Credit expired for property placed in service after December 31, 2025. Only enter utility, state, or local rebates you have confirmed as active for your installation date.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-3 gap-4">
            <CurrencyInput label="Electricity Rate ($/kWh)" value={electricityRatePerKwh} onChange={setElectricityRatePerKwh} id="hp-elec-rate" />
            <CurrencyInput label="Natural Gas Rate ($/therm)" value={gasRatePerTherm} onChange={setGasRatePerTherm} id="hp-gas-rate" />
            <NumberInput label="Analysis Horizon" value={analysisHorizonYears} onChange={setAnalysisHorizonYears} min={1} max={40} step={1} unitLabel="yrs" id="hp-years" />
            <PercentageInput label="Elec. Rate Escalation (%/yr)" value={annualElectricityEscalationPct} onChange={setAnnualElectricityEscalationPct} min={-20} max={30} id="hp-elec-esc" />
            <PercentageInput label="Gas Rate Escalation (%/yr)" value={annualGasEscalationPct} onChange={setAnnualGasEscalationPct} min={-20} max={30} id="hp-gas-esc" />
            <CurrencyInput label="User-Confirmed Rebates ($)" hint="Enter $0 unless verified active" value={userConfirmedRebates} onChange={setUserConfirmedRebates} id="hp-rebates" />
          </div>

          {/* Segment 1: Space Heating */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-primary cursor-pointer">
              <input type="checkbox" checked={includeSpaceHeating} onChange={e => setIncludeSpaceHeating(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
              <span>1. Space Heating (Gas Furnace → Heat Pump)</span>
            </label>
            {includeSpaceHeating && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <NumberInput label="Annual Space Heating Gas" value={spaceHeatingGasThermsPerYear} onChange={setSpaceHeatingGasThermsPerYear} min={0} unitLabel="therms" id="hp-sp-therms" />
                <PercentageInput label="Gas Furnace AFUE (%)" value={gasFurnaceAfuePct} onChange={setGasFurnaceAfuePct} min={1} max={100} id="hp-sp-afue" />
                <NumberInput label="Heat Pump Seasonal COP" hint="Varies by climate (HSPF2 ÷ 3.412)" value={heatPumpSeasonalCop} onChange={setHeatPumpSeasonalCop} min={0.5} step="0.1" id="hp-sp-cop" />
                <CurrencyInput label="Heat Pump Install Cost ($)" value={spaceHeatingInstallCost} onChange={setSpaceHeatingInstallCost} id="hp-sp-cost" />
                <CurrencyInput label="Avoided Gas Furnace Cost ($)" hint="If replacing aging unit anyway" value={spaceHeatingBaselineGasReplaceCost} onChange={setSpaceHeatingBaselineGasReplaceCost} id="hp-sp-base" />
              </div>
            )}
          </div>

          {/* Segment 2: Water Heating */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-primary cursor-pointer">
              <input type="checkbox" checked={includeWaterHeating} onChange={e => setIncludeWaterHeating(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
              <span>2. Water Heating (Gas WH → Heat Pump Water Heater)</span>
            </label>
            {includeWaterHeating && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <NumberInput label="Annual Water Heat Gas" value={waterHeatingGasThermsPerYear} onChange={setWaterHeatingGasThermsPerYear} min={0} unitLabel="therms" id="hp-wh-therms" />
                <NumberInput label="Gas WH UEF" value={gasWaterHeaterUef} onChange={setGasWaterHeaterUef} min={0.1} max={1.5} step="0.01" id="hp-wh-guef" />
                <NumberInput label="HPWH UEF" value={heatPumpWaterHeaterUef} onChange={setHeatPumpWaterHeaterUef} min={0.5} step="0.1" id="hp-wh-euef" />
                <CurrencyInput label="HPWH Install Cost ($)" value={waterHeaterInstallCost} onChange={setWaterHeaterInstallCost} id="hp-wh-cost" />
                <CurrencyInput label="Avoided Gas WH Cost ($)" value={waterHeaterBaselineGasReplaceCost} onChange={setWaterHeaterBaselineGasReplaceCost} id="hp-wh-base" />
              </div>
            )}
          </div>

          {/* Segment 3: Cooking */}
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <label className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-text-primary cursor-pointer">
              <input type="checkbox" checked={includeCooking} onChange={e => setIncludeCooking(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
              <span>3. Cooking (Gas Stove → Induction Cooktop/Range)</span>
            </label>
            {includeCooking && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <NumberInput label="Annual Cooking Gas" value={cookingGasThermsPerYear} onChange={setCookingGasThermsPerYear} min={0} unitLabel="therms" id="hp-ck-therms" />
                <PercentageInput label="Gas Burner Efficiency (%)" hint="DOE typical ~32–40%" value={gasCooktopEfficiencyPct} onChange={setGasCooktopEfficiencyPct} min={1} max={100} id="hp-ck-geff" />
                <PercentageInput label="Induction Efficiency (%)" hint="DOE typical ~84–90% (no COP)" value={inductionCooktopEfficiencyPct} onChange={setInductionCooktopEfficiencyPct} min={1} max={100} id="hp-ck-ieff" />
                <CurrencyInput label="Induction Install Cost ($)" value={cookingInstallCost} onChange={setCookingInstallCost} id="hp-ck-cost" />
                <CurrencyInput label="Avoided Gas Range Cost ($)" value={cookingBaselineGasReplaceCost} onChange={setCookingBaselineGasReplaceCost} id="hp-ck-base" />
              </div>
            )}
          </div>

          <CurrencyInput label="Annual Maintenance Cost Difference ($/yr)" hint="Positive if electric servicing costs more/yr; negative if less" min={-5000} value={annualMaintenanceDifference} onChange={setAnnualMaintenanceDifference} id="hp-maint" />
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.isValid && !result.hasPositivePayback ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Year-1 Net Annual Operating Savings
                  </span>
                  <CurrencyAmount
                    value={result.year1AnnualOperatingSavings}
                    aria-live="polite"
                    aria-atomic="true"
                    className={`leading-tight font-bold font-sans tracking-tight tabular-nums ${result.hasPositivePayback ? 'text-profit-inverse' : 'text-error-text'}`}
                  />
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Simple Payback Period:</span>
                    <span className={`font-bold tabular-nums ${result.hasPositivePayback ? 'text-white' : 'text-error-text'}`}>
                      {result.simplePaybackYears !== null ? `${result.simplePaybackYears} years` : 'No positive payback'}
                    </span>
                  </div>
                  {!result.hasPositivePayback && (
                    <p className="text-xs text-error-text mt-1.5">
                      At these utility rates and efficiencies, the modeled switch does not reduce annual operating cost, so it does not produce a positive simple payback.
                    </p>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Incremental Investment</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{formatCurrency(result.netIncrementalInvestment)}</span>
                    <span className="text-[11px] text-text-muted">Gross {formatCurrency(result.grossProjectInstallCost)}</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">{analysisHorizonYears}-Yr Net Cash Flow</span>
                    <span className={`text-xl font-bold tabular-nums block mt-0.5 ${result.horizonCumulativeNetSavings >= 0 ? 'text-profit-inverse' : 'text-error-text'}`}>
                      {formatCurrency(result.horizonCumulativeNetSavings)}
                    </span>
                    <span className="text-[11px] text-text-muted">After investment</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Displaced Gas Usage:</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.totalAnnualGasThermsDisplaced)} therms/yr ({formatCurrency(result.year1BaselineGasCost)})</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Added Electricity Usage:</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.totalNewAnnualElectricKwh)} kWh/yr ({formatCurrency(result.year1NewElectricCost)})</span></div>
                  {result.segments.map(seg => (
                    <div key={seg.id} className="flex justify-between text-[11px] pt-1 border-t border-graphite-border/40">
                      <span className="text-text-muted">{seg.label}:</span>
                      <span className="font-semibold text-text-primary tabular-nums">{formatCurrency(seg.year1OperatingSavings)}/yr ({formatQuantity(seg.newElectricKwh)} kWh)</span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Electrification &amp; Heat Pump Payback Summary"
          isElectricalPlanning={true}
          planningSummaryRows={[
            { label: 'Net Incremental Investment', value: formatCurrency(result.netIncrementalInvestment) },
            { label: 'Year-1 Gas Cost Displaced', value: formatCurrency(result.year1BaselineGasCost) },
            { label: 'Year-1 Added Electric Cost', value: formatCurrency(result.year1NewElectricCost) },
            { label: 'Year-1 Operating Savings', value: formatCurrency(result.year1AnnualOperatingSavings) },
            { label: 'Simple Payback', value: result.simplePaybackYears !== null ? `${result.simplePaybackYears} years` : 'Does not pay back positively at entered rates' },
          ]}
          assumptions={[
            'Conversions: 1 therm = 100,000 BTU; 1 kWh = 3,412.14 BTU.',
            'Preliminary financial & energy comparison only — actual utility bills depend on climate, rate tariffs/TOU tiers, building envelope, and installation quality.',
          ]}
        />
      )}
    </div>
  );
};
