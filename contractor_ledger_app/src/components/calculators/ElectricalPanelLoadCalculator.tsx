import React, { useState } from 'react';
import { NumberInput } from '../ui/NumberInput';
import { SelectInput } from '../ui/SelectInput';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { SafetyNoticeBanner } from '../ui/SafetyNoticeBanner';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  calculateElectricalPanelLoad,
  type EvseOptionalTreatment,
  type HvacAuxHeatMode,
  type PanelCalcMethod,
} from '../../lib/calculators/electricalPanelLoad';
import { formatQuantity } from '../../lib/financial/formatters';

export const ElectricalPanelLoadCalculator: React.FC = () => {
  const [method, setMethod] = useState<PanelCalcMethod>('nec-220-83-existing');
  const [serviceRatingAmps, setServiceRatingAmps] = useState(200);
  const [serviceVoltage, setServiceVoltage] = useState<240 | 208>(240);
  const [dwellingAreaSqFt, setDwellingAreaSqFt] = useState(2000);
  const [smallApplianceCircuits, setSmallApplianceCircuits] = useState(2);
  const [laundryCircuits, setLaundryCircuits] = useState(1);
  const [electricRangeVA, setElectricRangeVA] = useState(12000);
  const [electricDryerVA, setElectricDryerVA] = useState(5000);
  const [existingWaterHeaterVA, setExistingWaterHeaterVA] = useState(4500);
  const [otherFixedAppliancesVA, setOtherFixedAppliancesVA] = useState(1500);
  const [existingCoolingVA, setExistingCoolingVA] = useState(3600);
  const [existingHeatingVA, setExistingHeatingVA] = useState(0);

  const [proposedEvseAmpsAtServiceVolts, setProposedEvseAmpsAtServiceVolts] = useState(48);
  const [evseHasEmsLoadLimit, setEvseHasEmsLoadLimit] = useState(false);
  const [evseEmsLimitVA, setEvseEmsLimitVA] = useState(7200);
  const [evseOptionalTreatment, setEvseOptionalTreatment] = useState<EvseOptionalTreatment>('optional-pool-40pct');
  const [isAddingNewHeatPumpOrHvac, setIsAddingNewHeatPumpOrHvac] = useState(true);
  const [replacesExistingHvac, setReplacesExistingHvac] = useState(true);
  const [proposedHeatPumpCompressorVA, setProposedHeatPumpCompressorVA] = useState(4800);
  const [proposedAuxHeatStripVA, setProposedAuxHeatStripVA] = useState(10000);
  const [hvacAuxMode, setHvacAuxMode] = useState<HvacAuxHeatMode>('heat-pump-plus-aux-non-interlocked');
  const [proposedWaterHeaterOrOtherVA, setProposedWaterHeaterOrOtherVA] = useState(0);

  const result = calculateElectricalPanelLoad({
    method,
    serviceRatingAmps,
    serviceVoltage,
    dwellingAreaSqFt,
    smallApplianceCircuits,
    laundryCircuits,
    electricRangeVA,
    electricDryerVA,
    existingWaterHeaterVA,
    otherFixedAppliancesVA,
    existingCoolingVA,
    existingHeatingVA,
    proposedEvseAmpsAtServiceVolts,
    evseHasEmsLoadLimit,
    evseEmsLimitVA,
    evseOptionalTreatment,
    isAddingNewHeatPumpOrHvac,
    replacesExistingHvac,
    proposedHeatPumpCompressorVA,
    proposedAuxHeatStripVA,
    hvacAuxMode,
    proposedWaterHeaterOrOtherVA,
  });

  const handleReset = () => {
    setMethod('nec-220-83-existing');
    setServiceRatingAmps(200);
    setServiceVoltage(240);
    setDwellingAreaSqFt(2000);
    setSmallApplianceCircuits(2);
    setLaundryCircuits(1);
    setElectricRangeVA(12000);
    setElectricDryerVA(5000);
    setExistingWaterHeaterVA(4500);
    setOtherFixedAppliancesVA(1500);
    setExistingCoolingVA(3600);
    setExistingHeatingVA(0);
    setProposedEvseAmpsAtServiceVolts(48);
    setEvseHasEmsLoadLimit(false);
    setEvseEmsLimitVA(7200);
    setEvseOptionalTreatment('optional-pool-40pct');
    setIsAddingNewHeatPumpOrHvac(true);
    setReplacesExistingHvac(true);
    setProposedHeatPumpCompressorVA(4800);
    setProposedAuxHeatStripVA(10000);
    setHvacAuxMode('heat-pump-plus-aux-non-interlocked');
    setProposedWaterHeaterOrOtherVA(0);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="zap"
        title="Preliminary Electrical Panel Capacity &amp; EV / Heat Pump Check"
        subtitle="Educational load screening using NFPA 70 (NEC) Article 220 Optional Method rules — never sums branch-circuit breakers."
        onReset={handleReset}
      />

      <SafetyNoticeBanner
        variant="critical"
        title="Preliminary Educational Estimate — Not NEC-Certified or Permit-Ready"
        points={[
          'This tool does not declare any electrical panel safe, code-compliant, or exempt from a service upgrade.',
          'Never open a live panel cover or modify service equipment yourself. Consult a licensed electrician and your local Authority Having Jurisdiction (AHJ) for an official permit-ready load calculation.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SelectInput
              label="Load Calculation Method &amp; Applicability"
              hint="Choose the NEC Article 220 method matching your situation or Preliminary Mode"
              value={method}
              onChange={v => setMethod(v as PanelCalcMethod)}
              id="ep-method"
              options={[
                { value: 'nec-220-83-existing', label: 'NEC 220.83 Optional — Existing Dwelling Unit (8,000 VA @ 100%, 40% rem.)' },
                { value: 'nec-220-82-optional', label: 'NEC 220.82 Optional — Dwelling Unit (10,000 VA @ 100%, 40% rem.)' },
                { value: 'preliminary-transparent', label: 'Preliminary Unreduced Sum (No automated demand factor credit)' },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <NumberInput label="Main Service Rating" value={serviceRatingAmps} onChange={setServiceRatingAmps} min={30} step={5} unitLabel="A" id="ep-amps" />
              <SelectInput
                label="Service Voltage"
                value={String(serviceVoltage)}
                onChange={v => setServiceVoltage(Number(v) as 240 | 208)}
                id="ep-volts"
                options={[
                  { value: '240', label: '240V (Single-Family 120/240V)' },
                  { value: '208', label: '208V (208Y/120V Multifamily)' },
                ]}
              />
              <NumberInput label="Conditioned Area" hint="3 VA/sq ft (NEC 2020/2023)" value={dwellingAreaSqFt} onChange={setDwellingAreaSqFt} min={0} unitLabel="sq ft" id="ep-sqft" />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              Existing Dwelling Loads (Nameplate VA — Not Breaker Ratings)
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberInput label="20A Small-Appliance Circuits" hint="1,500 VA each (NEC min 2)" value={smallApplianceCircuits} onChange={setSmallApplianceCircuits} min={0} step={1} id="ep-sa" />
              <NumberInput label="20A Laundry Circuits" hint="1,500 VA each (NEC min 1)" value={laundryCircuits} onChange={setLaundryCircuits} min={0} step={1} id="ep-laun" />
              <NumberInput label="Electric Range / Oven (VA)" hint="Enter 0 if gas range" value={electricRangeVA} onChange={setElectricRangeVA} min={0} unitLabel="VA" id="ep-range" />
              <NumberInput label="Electric Dryer (VA)" hint="NEC min 5,000 VA if present; 0 if gas" value={electricDryerVA} onChange={setElectricDryerVA} min={0} unitLabel="VA" id="ep-dryer" />
              <NumberInput label="Existing Electric Water Heater" hint="Enter 0 if gas" value={existingWaterHeaterVA} onChange={setExistingWaterHeaterVA} min={0} unitLabel="VA" id="ep-wh" />
              <NumberInput label="Other Fixed Appliances" hint="Dishwasher, disposal, microwave, etc." value={otherFixedAppliancesVA} onChange={setOtherFixedAppliancesVA} min={0} unitLabel="VA" id="ep-other" />
              <NumberInput label="Existing Air Conditioning (VA)" value={existingCoolingVA} onChange={setExistingCoolingVA} min={0} unitLabel="VA" id="ep-cool" />
              <NumberInput label="Existing Electric Space Heat (VA)" hint="Enter 0 if gas/oil furnace" value={existingHeatingVA} onChange={setExistingHeatingVA} min={0} unitLabel="VA" id="ep-heat" />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              Proposed New EVSE, Heat Pump &amp; Electrification Loads
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <NumberInput label="Proposed EV Charger (EVSE) Load" hint="Continuous output amps (e.g., 32A, 40A, 48A)" value={proposedEvseAmpsAtServiceVolts} onChange={setProposedEvseAmpsAtServiceVolts} min={0} unitLabel="A" id="ep-ev-amps" />
              <SelectInput
                label="Local AHJ EVSE Optional Treatment"
                value={evseOptionalTreatment}
                onChange={v => setEvseOptionalTreatment(v as EvseOptionalTreatment)}
                id="ep-ev-treat"
                options={[
                  { value: 'optional-pool-40pct', label: 'Include EVSE in 40% optional general pool' },
                  { value: 'full-100pct-conservative', label: 'Add EVSE at 100% (strict AHJ interpretation)' },
                ]}
              />
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
              <input type="checkbox" checked={evseHasEmsLoadLimit} onChange={e => setEvseHasEmsLoadLimit(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
              <span>EVSE Controlled by NEC 625.42 Energy Management System (EMS)</span>
            </label>
            {evseHasEmsLoadLimit && (
              <NumberInput label="EMS Maximum Setpoint Load (VA)" hint="NEC 625.42 listed EMS limit" value={evseEmsLimitVA} onChange={setEvseEmsLimitVA} min={0} unitLabel="VA" id="ep-ems-va" />
            )}

            <div className="pt-2 border-t border-border-default space-y-3">
              <label className="inline-flex items-center gap-2 text-xs font-semibold text-text-primary cursor-pointer">
                <input type="checkbox" checked={isAddingNewHeatPumpOrHvac} onChange={e => setIsAddingNewHeatPumpOrHvac(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
                <span>Adding or Upgrading Heat Pump / HVAC Equipment</span>
              </label>

              {isAddingNewHeatPumpOrHvac && (
                <>
                  <label className="inline-flex items-center gap-2 text-xs font-medium text-text-secondary cursor-pointer ml-4">
                    <input type="checkbox" checked={replacesExistingHvac} onChange={e => setReplacesExistingHvac(e.target.checked)} className="w-4 h-4 accent-brand-copper rounded" />
                    <span>Replaces existing AC / electric heat listed above</span>
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <NumberInput label="New Heat Pump Compressor (VA)" value={proposedHeatPumpCompressorVA} onChange={setProposedHeatPumpCompressorVA} min={0} unitLabel="VA" id="ep-hp-comp" />
                    <NumberInput label="Proposed Aux Electric Heat Strips (VA)" value={proposedAuxHeatStripVA} onChange={setProposedAuxHeatStripVA} min={0} unitLabel="VA" id="ep-hp-aux" />
                    {method === 'nec-220-82-optional' && (
                      <SelectInput
                        label="NEC 220.82(C) Heating Mode"
                        value={hvacAuxMode}
                        onChange={v => setHvacAuxMode(v as HvacAuxHeatMode)}
                        id="ep-hvac-mode"
                        className="sm:col-span-2"
                        options={[
                          { value: 'heat-pump-only', label: 'Heat Pump Only / Interlocked Aux Heat (100%)' },
                          { value: 'heat-pump-plus-aux-non-interlocked', label: 'Heat Pump + 65% Non-Interlocked Aux Heat' },
                          { value: 'electric-resistance-under-4', label: '≤3 Separately Controlled Space Heaters (65%)' },
                          { value: 'electric-resistance-4-or-more', label: '≥4 Separately Controlled Space Heaters (40%)' },
                        ]}
                      />
                    )}
                  </div>
                </>
              )}
              <NumberInput label="Other Proposed Load (HPWH / Induction Range VA)" value={proposedWaterHeaterOrOtherVA} onChange={setProposedWaterHeaterOrOtherVA} min={0} unitLabel="VA" id="ep-other-new" />
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.preliminaryStatus === 'exceeds-rating' ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Estimated Combined Service Demand
                  </span>
                  <div className="text-4xl font-bold font-sans tracking-tight text-white tabular-nums mt-1" aria-live="polite" aria-atomic="true">
                    {formatQuantity(result.combinedDemandAmps)} <span className="text-lg font-medium text-text-secondary">A @ {serviceVoltage}V</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Preliminary Rating Comparison:</span>
                    <span className={`font-bold tabular-nums ${
                      result.preliminaryStatus === 'exceeds-rating'
                        ? 'text-error-text'
                        : result.preliminaryStatus === 'near-rating'
                          ? 'text-brand-copper'
                          : 'text-profit-inverse'
                    }`}>
                      {result.utilizationPct}% of {serviceRatingAmps}A ({result.estimatedHeadroomAmps >= 0 ? `${result.estimatedHeadroomAmps}A headroom` : `${Math.abs(result.estimatedHeadroomAmps)}A over`})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Existing Demand</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.existingDemandAmps} A</span>
                    <span className="text-[11px] text-text-muted">{result.existingDemandVA.toLocaleString('en-US')} VA</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Proposed Added</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">+{result.proposedAdditionalDemandVA.toLocaleString('en-US')} VA</span>
                    <span className="text-[11px] text-text-muted">EVSE: {result.proposedEvseEvaluatedVA.toLocaleString('en-US')} VA</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Panel Capacity ({serviceRatingAmps}A × {serviceVoltage}V):</span><span className="font-semibold text-text-primary tabular-nums">{result.panelRatedCapacityVA.toLocaleString('en-US')} VA</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Combined Calculated Demand:</span><span className="font-semibold text-text-primary tabular-nums">{result.combinedDemandVA.toLocaleString('en-US')} VA</span></div>
                  {result.proposedHvacEvaluatedVA > 0 && (
                    <div className="flex justify-between"><span className="text-text-secondary">Governing HVAC Load @ 100%:</span><span className="font-semibold text-text-primary tabular-nums">{result.proposedHvacEvaluatedVA.toLocaleString('en-US')} VA</span></div>
                  )}
                </div>

                <div className="p-3 rounded bg-surface border border-border-default text-xs space-y-1.5">
                  <div className="font-bold text-text-primary">Method &amp; Missing Info Check</div>
                  <p className="text-text-secondary">{result.methodDescription}</p>
                  <ul className="list-disc list-inside space-y-1 text-text-muted">
                    {result.missingInfoFlags.map((flag, idx) => (
                      <li key={idx}>{flag}</li>
                    ))}
                  </ul>
                </div>

                <div className="p-3 rounded border border-error-border bg-error-bg/20 text-xs text-error-text leading-relaxed">
                  <strong>Licensed Electrician Required:</strong> Preliminary planning screening only — NOT permit-ready. Must be verified on site by a licensed electrician before adding EVSE or HVAC loads.
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Preliminary Residential Electrical Load Check"
          isElectricalPlanning={true}
          planningSummaryRows={[
            { label: 'Service Panel Rating', value: `${serviceRatingAmps} A @ ${serviceVoltage}V (${result.panelRatedCapacityVA.toLocaleString('en-US')} VA)` },
            { label: 'Existing Estimated Demand', value: `${result.existingDemandVA.toLocaleString('en-US')} VA (${result.existingDemandAmps} A)` },
            { label: 'Combined Preliminary Demand', value: `${result.combinedDemandVA.toLocaleString('en-US')} VA (${result.combinedDemandAmps} A)` },
            { label: 'Preliminary Utilization', value: `${result.utilizationPct}% (${result.estimatedHeadroomAmps} A headroom)` },
          ]}
          assumptions={[
            result.methodDescription,
            ...result.missingInfoFlags,
          ]}
        />
      )}
    </div>
  );
};
