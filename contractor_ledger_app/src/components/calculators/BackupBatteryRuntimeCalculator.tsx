import React, { useState } from 'react';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { SafetyNoticeBanner } from '../ui/SafetyNoticeBanner';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { PlusIcon, TrashIcon } from '../ui/Icons';
import {
  calculateBackupBatteryRuntime,
  type BackupDeviceInput,
  type BatteryCapacityMode,
  type DeviceCategory,
  type WattageMeasurementBasis,
} from '../../lib/calculators/backupBatteryRuntime';
import { formatQuantity } from '../../lib/financial/formatters';

const INITIAL_DEVICES: BackupDeviceInput[] = [
  { id: 'dev-1', name: 'Wi-Fi Router & Cable Modem', category: 'communications', runningWatts: 18, startingWatts: 18, dutyCyclePct: 100, quantity: 1, isDcDirect: false, measurementBasis: 'measured' },
  { id: 'dev-2', name: 'LED Task Light', category: 'lighting', runningWatts: 12, startingWatts: 12, dutyCyclePct: 100, quantity: 1, isDcDirect: false, measurementBasis: 'measured' },
];

export const BackupBatteryRuntimeCalculator: React.FC = () => {
  const [capacityMode, setCapacityMode] = useState<BatteryCapacityMode>('wh');
  const [batteryCapacityWh, setBatteryCapacityWh] = useState(1024);
  const [batteryCapacityAh, setBatteryCapacityAh] = useState(100);
  const [batteryVoltageV, setBatteryVoltageV] = useState(12.8);
  const [usableCapacityPct, setUsableCapacityPct] = useState(85);
  const [reserveBufferPct, setReserveBufferPct] = useState(10);
  const [inverterContinuousWatts, setInverterContinuousWatts] = useState(1200);
  const [inverterSurgeWatts, setInverterSurgeWatts] = useState(2400);
  const [acInverterEfficiencyPct, setAcInverterEfficiencyPct] = useState(85);
  const [dcConverterEfficiencyPct, setDcConverterEfficiencyPct] = useState(95);
  const [devices, setDevices] = useState<BackupDeviceInput[]>(INITIAL_DEVICES);

  const result = calculateBackupBatteryRuntime({
    capacityMode,
    batteryCapacityWh,
    batteryCapacityAh,
    batteryVoltageV,
    usableCapacityPct,
    reserveBufferPct,
    inverterContinuousWatts,
    inverterSurgeWatts,
    acInverterEfficiencyPct,
    dcConverterEfficiencyPct,
    devices,
  });

  const addDevice = (category: DeviceCategory = 'other') => {
    setDevices(prev => [
      ...prev,
      {
        id: `dev-${Date.now()}`,
        name: category === 'medical' ? 'Medical Device (Enter Actual Watts)' : `Device ${prev.length + 1}`,
        category,
        runningWatts: category === 'medical' ? 0 : 40,
        startingWatts: category === 'medical' ? 0 : 40,
        dutyCyclePct: 100,
        quantity: 1,
        isDcDirect: false,
        measurementBasis: 'nameplate-max',
      },
    ]);
  };

  const updateDevice = (id: string, patch: Partial<BackupDeviceInput>) => {
    setDevices(prev => prev.map(d => (d.id === id ? { ...d, ...patch } : d)));
  };

  const removeDevice = (id: string) => {
    setDevices(prev => prev.filter(d => d.id !== id));
  };

  const handleReset = () => {
    setCapacityMode('wh');
    setBatteryCapacityWh(1024);
    setBatteryCapacityAh(100);
    setBatteryVoltageV(12.8);
    setUsableCapacityPct(85);
    setReserveBufferPct(10);
    setInverterContinuousWatts(1200);
    setInverterSurgeWatts(2400);
    setAcInverterEfficiencyPct(85);
    setDcConverterEfficiencyPct(95);
    setDevices(INITIAL_DEVICES);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="battery"
        title="Outage &amp; Medical Equipment Battery Runtime Estimator"
        subtitle="Separates battery energy (Wh), inverter continuous/surge capacity (W), conversion losses, and measured vs. nameplate loads."
        onReset={handleReset}
      />

      <SafetyNoticeBanner
        variant="critical"
        title="Critical Medical Equipment &amp; Life-Safety Limitations"
        points={[
          'Never rely on an unverified battery runtime estimate for CPAP, oxygen concentrators, ventilators, or other life-sustaining medical devices.',
          'Estimated runtime is NOT a clinical guarantee or safe treatment duration. Heated humidifiers, tubing heaters, aging batteries, and cold temperatures dramatically alter power draw.',
          'Per FDA outage preparedness guidance, obtain exact wattage from your device manual or a wattmeter, verify manufacturer-approved DC/battery adapters, register with your local electric utility medical priority program, and maintain clinical emergency backups.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Battery Capacity Input"
              value={capacityMode}
              onChange={setCapacityMode}
              options={[
                { value: 'wh', label: 'Watt-Hours (Wh)' },
                { value: 'ah-volts', label: 'Amp-Hours (Ah) × Voltage (V)' },
              ]}
            />
            {capacityMode === 'wh' ? (
              <NumberInput label="Rated Battery Capacity" hint="Check portable power station specs" value={batteryCapacityWh} onChange={setBatteryCapacityWh} min={1} unitLabel="Wh" id="bat-wh" />
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Battery Capacity (Ah)" value={batteryCapacityAh} onChange={setBatteryCapacityAh} min={1} unitLabel="Ah" id="bat-ah" />
                <NumberInput label="Nominal Voltage (V)" hint="e.g. 12.8V LiFePO4, 24V, 48V" value={batteryVoltageV} onChange={setBatteryVoltageV} min={1} unitLabel="V" id="bat-v" />
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PercentageInput label="Usable Battery Capacity / DoD (%)" hint="e.g. 80–90% LiFePO4, 50% Lead-Acid" value={usableCapacityPct} onChange={setUsableCapacityPct} min={1} max={100} id="bat-dod" />
              <PercentageInput label="Safety Reserve Kept Unused (%)" hint="Emergency buffer excluded from runtime" value={reserveBufferPct} onChange={setReserveBufferPct} min={0} max={99} id="bat-res" />
              <NumberInput label="Inverter Continuous Rating" value={inverterContinuousWatts} onChange={setInverterContinuousWatts} min={0} unitLabel="W" id="bat-inv-cont" />
              <NumberInput label="Inverter Surge / Peak Rating" value={inverterSurgeWatts} onChange={setInverterSurgeWatts} min={0} unitLabel="W" id="bat-inv-surge" />
              <PercentageInput label="AC Inverter Efficiency (%)" hint="Typical 80–90% incl. idle draw" value={acInverterEfficiencyPct} onChange={setAcInverterEfficiencyPct} min={1} max={100} id="bat-ac-eff" />
              <PercentageInput label="DC-to-DC Output Efficiency (%)" hint="When running approved DC adapter" value={dcConverterEfficiencyPct} onChange={setDcConverterEfficiencyPct} min={1} max={100} id="bat-dc-eff" />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Connected Outage Loads ({devices.length})
              </span>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => addDevice('medical')}
                  className="min-h-9 px-3 py-1 rounded border border-brand-copper-border bg-brand-copper-light hover:bg-surface-tint-hover text-brand-copper text-xs font-semibold inline-flex items-center gap-1"
                >
                  <PlusIcon size={14} />
                  <span>Add Medical Load (0W Prompt)</span>
                </button>
                <button
                  type="button"
                  onClick={() => addDevice('other')}
                  className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
                >
                  <PlusIcon size={14} />
                  <span>Add Device</span>
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {devices.map((dev, idx) => (
                <div key={dev.id} className="p-3 rounded-lg border border-border-default bg-surface space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`Device ${idx + 1} name`}
                      value={dev.name}
                      onChange={e => updateDevice(dev.id, { name: e.target.value })}
                      className="flex-1 min-w-[160px] h-9 px-2.5 rounded border border-border-default text-xs font-semibold text-text-primary focus:outline-none focus:border-brand-copper"
                    />
                    <select
                      aria-label={`${dev.name} category`}
                      value={dev.category}
                      onChange={e => updateDevice(dev.id, { category: e.target.value as DeviceCategory })}
                      className="h-9 px-2 rounded border border-border-default bg-canvas text-xs font-medium text-text-primary"
                    >
                      <option value="communications">Router / Starlink / Comms</option>
                      <option value="medical">Medical Equipment</option>
                      <option value="refrigeration">Refrigeration / Freezer</option>
                      <option value="lighting">Lighting</option>
                      <option value="pump">Sump / Transfer Pump</option>
                      <option value="other">Other Appliance</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => removeDevice(dev.id)}
                      aria-label={`Remove ${dev.name}`}
                      className="min-h-9 min-w-9 flex items-center justify-center rounded text-text-muted hover:text-error-text hover:bg-canvas"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
                    <div>
                      <label htmlFor={`bat-rw-${dev.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Run Watts</label>
                      <input
                        id={`bat-rw-${dev.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={dev.runningWatts}
                        onChange={e => {
                          const rw = e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0;
                          updateDevice(dev.id, { runningWatts: rw, startingWatts: Math.max(dev.startingWatts, rw) });
                        }}
                        className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                      />
                    </div>
                    <div>
                      <label htmlFor={`bat-sw-${dev.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Surge Watts</label>
                      <input
                        id={`bat-sw-${dev.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        value={dev.startingWatts}
                        onChange={e => updateDevice(dev.id, { startingWatts: e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0 })}
                        className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                      />
                    </div>
                    <div>
                      <label htmlFor={`bat-dc-${dev.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Duty %</label>
                      <input
                        id={`bat-dc-${dev.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        max="100"
                        value={dev.dutyCyclePct}
                        onChange={e => updateDevice(dev.id, { dutyCyclePct: e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0 })}
                        className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                      />
                    </div>
                    <div>
                      <label htmlFor={`bat-basis-${dev.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Watt Basis</label>
                      <select
                        id={`bat-basis-${dev.id}`}
                        value={dev.measurementBasis}
                        onChange={e => updateDevice(dev.id, { measurementBasis: e.target.value as WattageMeasurementBasis })}
                        className="h-9 w-full px-1.5 rounded border border-border-default bg-canvas text-[11px] font-medium"
                      >
                        <option value="measured">Measured</option>
                        <option value="nameplate-max">Nameplate Max</option>
                      </select>
                    </div>
                    <label className="flex items-center gap-1.5 pt-4 text-[11px] font-semibold text-text-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={dev.isDcDirect}
                        onChange={e => updateDevice(dev.id, { isDcDirect: e.target.checked })}
                        className="w-4 h-4 accent-brand-copper rounded"
                      />
                      <span>DC Direct</span>
                    </label>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${(result.continuousCapacityExceeded || result.surgeCapacityExceeded) ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Estimated Battery Runtime
                  </span>
                  <div className="text-4xl font-bold font-sans tracking-tight text-white tabular-nums mt-1" aria-live="polite" aria-atomic="true">
                    {formatQuantity(result.estimatedRuntimeHours)} <span className="text-lg font-medium text-text-secondary">hrs</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Net Available Energy (after reserve):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatQuantity(result.netAvailableWh)} Wh</span>
                  </div>
                </div>

                {(result.continuousCapacityExceeded || result.surgeCapacityExceeded) && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-xs font-medium text-error-text">
                    {result.continuousCapacityExceeded && `Simultaneous running load (${result.totalPeakSimultaneousRunningWatts}W) exceeds inverter continuous rating (${inverterContinuousWatts}W). `}
                    {result.surgeCapacityExceeded && `Worst-case motor/compressor startup (${result.worstCaseSingleStartupWatts}W) exceeds inverter surge rating (${inverterSurgeWatts}W).`}
                  </p>
                )}

                {result.hasMedicalDevices && (
                  <div role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-xs text-error-text leading-relaxed">
                    <strong>Medical Load Warning:</strong> Do NOT treat {formatQuantity(result.estimatedRuntimeHours)} hours as a safe treatment guarantee. Confirm manufacturer battery compatibility and clinical emergency backup plans independently.
                  </div>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Avg. Battery Draw</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.totalBatteryDrawWatts} W</span>
                    <span className="text-[11px] text-text-muted">Device avg: {result.totalAverageOutputWatts} W</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Peak / Startup Load</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.worstCaseSingleStartupWatts} W</span>
                    <span className="text-[11px] text-text-muted">Running peak: {result.totalPeakSimultaneousRunningWatts} W</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Gross Battery Capacity:</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.grossBatteryWh)} Wh</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Usable Capacity ({usableCapacityPct}% DoD):</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.usableBatteryWh)} Wh</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">After {reserveBufferPct}% Reserve Buffer:</span><span className="font-semibold text-profit-inverse tabular-nums">{formatQuantity(result.netAvailableWh)} Wh</span></div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Backup Battery Runtime Planning Estimate"
          isElectricalPlanning={true}
          planningSummaryRows={[
            { label: 'Net Usable Battery Energy (after reserve)', value: `${formatQuantity(result.netAvailableWh)} Wh` },
            { label: 'Average Battery Draw (incl. inverter loss)', value: `${result.totalBatteryDrawWatts} W` },
            { label: 'Estimated Runtime', value: `${formatQuantity(result.estimatedRuntimeHours)} hours` },
            { label: 'Peak Simultaneous / Startup Load', value: `${result.totalPeakSimultaneousRunningWatts} W running / ${result.worstCaseSingleStartupWatts} W startup` },
          ]}
          assumptions={[
            'Preliminary outage runtime estimate only — NOT a safe medical treatment duration or life-support guarantee.',
            'Verify actual device wattages using a wattmeter or manufacturer documentation, including humidifier/heater settings.',
          ]}
        />
      )}
    </div>
  );
};
