import React, { useState } from 'react';
import { NumberInput } from '../ui/NumberInput';
import { SelectInput } from '../ui/SelectInput';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { SafetyNoticeBanner } from '../ui/SafetyNoticeBanner';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import { PlusIcon, TrashIcon } from '../ui/Icons';
import {
  calculateGeneratorSurgeSizing,
  type GeneratorLoadItemInput,
  type RunningPowerInputMode,
  type StartupInputMode,
} from '../../lib/calculators/generatorSurgeSizing';

const INITIAL_LOADS: GeneratorLoadItemInput[] = [
  {
    id: 'g-1',
    name: 'Refrigerator (Nameplate Spec)',
    quantity: 1,
    runningMode: 'watts',
    runningWatts: 180,
    runningAmps: 0,
    runningPowerFactor: 0.85,
    powerFactorConfirmed: false,
    startupMode: 'watts',
    startupWatts: 900,
    lockedRotorAmps: 0,
    startingPowerFactor: 0.7,
    startingPowerFactorConfirmed: false,
  },
  {
    id: 'g-2',
    name: 'Gas Furnace Blower / Controls',
    quantity: 1,
    runningMode: 'watts',
    runningWatts: 650,
    runningAmps: 0,
    runningPowerFactor: 0.85,
    powerFactorConfirmed: false,
    startupMode: 'watts',
    startupWatts: 1400,
    lockedRotorAmps: 0,
    startingPowerFactor: 0.7,
    startingPowerFactorConfirmed: false,
  },
  {
    id: 'g-3',
    name: 'LED Lighting & Electronics',
    quantity: 1,
    runningMode: 'watts',
    runningWatts: 250,
    runningAmps: 0,
    runningPowerFactor: 1.0,
    powerFactorConfirmed: true,
    startupMode: 'none',
    startupWatts: 0,
    lockedRotorAmps: 0,
    startingPowerFactor: 1.0,
    startingPowerFactorConfirmed: true,
  },
];

export const GeneratorSurgeSizingCalculator: React.FC = () => {
  const [generatorContinuousWatts, setGeneratorContinuousWatts] = useState(5500);
  const [generatorSurgeWatts, setGeneratorSurgeWatts] = useState(7000);
  const [generatorVoltage, setGeneratorVoltage] = useState<120 | 240>(240);
  const [surgeDurationSeconds, setSurgeDurationSeconds] = useState(0);
  const [loads, setLoads] = useState<GeneratorLoadItemInput[]>(INITIAL_LOADS);

  const result = calculateGeneratorSurgeSizing({
    generatorContinuousWatts,
    generatorSurgeWatts,
    generatorVoltage,
    surgeDurationSeconds,
    loads,
  });

  const addLoad = () => {
    setLoads(prev => [
      ...prev,
      {
        id: `g-${Date.now()}`,
        name: `Motor / Appliance ${prev.length + 1}`,
        quantity: 1,
        runningMode: 'watts',
        runningWatts: 500,
        runningAmps: 0,
        runningPowerFactor: 0.85,
        powerFactorConfirmed: false,
        startupMode: 'watts',
        startupWatts: 1200,
        lockedRotorAmps: 0,
        startingPowerFactor: 0.6,
        startingPowerFactorConfirmed: false,
      },
    ]);
  };

  const updateLoad = (id: string, patch: Partial<GeneratorLoadItemInput>) => {
    setLoads(prev => prev.map(l => (l.id === id ? { ...l, ...patch } : l)));
  };

  const removeLoad = (id: string) => {
    setLoads(prev => prev.filter(l => l.id !== id));
  };

  const handleReset = () => {
    setGeneratorContinuousWatts(5500);
    setGeneratorSurgeWatts(7000);
    setGeneratorVoltage(240);
    setSurgeDurationSeconds(0);
    setLoads(INITIAL_LOADS);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="activity"
        title="Generator Running Load, Inrush Surge &amp; Soft-Start Check"
        subtitle="Separates Watts, VA, and Amperes using manufacturer nameplate/LRA/soft-start figures — never invents fixed motor surge multipliers."
        onReset={handleReset}
      />

      <SafetyNoticeBanner
        variant="critical"
        title="Carbon Monoxide &amp; Backfeeding Life-Safety Warnings (CPSC)"
        points={[
          'CO Hazard: NEVER run a portable generator indoors, in a garage, basement, shed, or enclosed space. Place outside at least 20 feet away from doors, windows, and vents with exhaust directed away.',
          'Electrocution / Backfeeding Hazard: NEVER plug a generator into a wall outlet ("suicide cord"). Use outdoor-rated cords or a licensed electrician-installed transfer switch / interlock.',
          'Motor Starting Limits: Soft-start effectiveness varies by compressor/motor and manufacturer specs. Confirm compatibility with equipment and generator manufacturers before relying on a generator.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default grid grid-cols-1 sm:grid-cols-2 gap-4">
            <NumberInput label="Generator Continuous Output" value={generatorContinuousWatts} onChange={setGeneratorContinuousWatts} min={100} unitLabel="W" id="gen-cont" />
            <NumberInput label="Generator Peak / Surge Output" value={generatorSurgeWatts} onChange={setGeneratorSurgeWatts} min={100} unitLabel="W" id="gen-surge" />
            <SelectInput
              label="Generator System Voltage"
              value={String(generatorVoltage)}
              onChange={v => setGeneratorVoltage(Number(v) as 120 | 240)}
              id="gen-volts"
              options={[
                { value: '240', label: '240V Split-Phase (Standard Transfer Switch)' },
                { value: '120', label: '120V Single-Leg Portable' },
              ]}
            />
            <NumberInput label="Rated Surge Duration" hint="Enter 0 if manufacturer does not specify" value={surgeDurationSeconds} onChange={setSurgeDurationSeconds} min={0} unitLabel="sec" id="gen-dur" />
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
                Concurrent &amp; Motor Loads ({loads.length})
              </span>
              <button
                type="button"
                onClick={addLoad}
                className="min-h-9 px-3 py-1 rounded bg-brand-copper hover:bg-brand-copper-hover text-white text-xs font-semibold inline-flex items-center gap-1"
              >
                <PlusIcon size={14} />
                <span>Add Load</span>
              </button>
            </div>

            <div className="space-y-3">
              {loads.map((load, idx) => (
                <div key={load.id} className="p-3 rounded-lg border border-border-default bg-surface space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <input
                      type="text"
                      aria-label={`Load ${idx + 1} name`}
                      value={load.name}
                      onChange={e => updateLoad(load.id, { name: e.target.value })}
                      className="flex-1 min-w-[160px] h-9 px-2.5 rounded border border-border-default text-xs font-semibold text-text-primary focus:outline-none focus:border-brand-copper"
                    />
                    <button
                      type="button"
                      onClick={() => removeLoad(load.id)}
                      aria-label={`Remove ${load.name}`}
                      className="min-h-9 min-w-9 flex items-center justify-center rounded text-text-muted hover:text-error-text hover:bg-canvas"
                    >
                      <TrashIcon size={14} />
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div>
                      <label htmlFor={`gen-rm-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Running Entry</label>
                      <select
                        id={`gen-rm-${load.id}`}
                        value={load.runningMode}
                        onChange={e => updateLoad(load.id, { runningMode: e.target.value as RunningPowerInputMode })}
                        className="h-9 w-full px-1.5 rounded border border-border-default bg-canvas text-[11px] font-medium"
                      >
                        <option value="watts">Watts (W)</option>
                        <option value="amps">Nameplate Amps</option>
                      </select>
                    </div>
                    <div>
                      <label htmlFor={`gen-rv-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">
                        {load.runningMode === 'watts' ? 'Run Watts' : 'Run Amps'}
                      </label>
                      <input
                        id={`gen-rv-${load.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={load.runningMode === 'watts' ? load.runningWatts : load.runningAmps}
                        onChange={e => {
                          const v = e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0;
                          updateLoad(load.id, load.runningMode === 'watts' ? { runningWatts: v } : { runningAmps: v });
                        }}
                        className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                      />
                    </div>
                    <div>
                      <label htmlFor={`gen-pf-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Run PF (0.1–1)</label>
                      <input
                        id={`gen-pf-${load.id}`}
                        type="number"
                        inputMode="decimal"
                        min="0.1"
                        max="1"
                        step="0.05"
                        value={load.runningPowerFactor}
                        onChange={e => updateLoad(load.id, { runningPowerFactor: e.target.value === '' ? 1 : e.currentTarget.valueAsNumber || 1 })}
                        className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                      />
                    </div>
                    <div>
                      <label htmlFor={`gen-sm-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Startup Mode</label>
                      <select
                        id={`gen-sm-${load.id}`}
                        value={load.startupMode}
                        onChange={e => updateLoad(load.id, { startupMode: e.target.value as StartupInputMode })}
                        className="h-9 w-full px-1.5 rounded border border-border-default bg-canvas text-[11px] font-medium"
                      >
                        <option value="none">No Surge</option>
                        <option value="watts">Start Watts</option>
                        <option value="lra-amps">LRA Amps</option>
                        <option value="soft-start-watts">Mfr. Soft-Start W</option>
                      </select>
                    </div>
                  </div>

                  {load.startupMode !== 'none' && (
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                      <div>
                        <label htmlFor={`gen-sv-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">
                          {load.startupMode === 'lra-amps' ? 'Locked-Rotor Amps (LRA)' : 'Manufacturer Start Watts'}
                        </label>
                        <input
                          id={`gen-sv-${load.id}`}
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={load.startupMode === 'lra-amps' ? load.lockedRotorAmps : load.startupWatts}
                          onChange={e => {
                            const v = e.target.value === '' ? 0 : e.currentTarget.valueAsNumber || 0;
                            updateLoad(load.id, load.startupMode === 'lra-amps' ? { lockedRotorAmps: v } : { startupWatts: v });
                          }}
                          className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                        />
                      </div>
                      <div>
                        <label htmlFor={`gen-spf-${load.id}`} className="text-[11px] font-semibold text-text-secondary block mb-0.5">Starting PF (0.1–1)</label>
                        <input
                          id={`gen-spf-${load.id}`}
                          type="number"
                          inputMode="decimal"
                          min="0.1"
                          max="1"
                          step="0.05"
                          value={load.startingPowerFactor}
                          onChange={e => updateLoad(load.id, { startingPowerFactor: e.target.value === '' ? 0.7 : e.currentTarget.valueAsNumber || 0.7 })}
                          className="h-9 w-full px-2 rounded border border-border-default bg-canvas font-semibold tabular-nums text-right"
                        />
                      </div>
                      <label className="flex items-center gap-1.5 pt-4 text-[11px] font-semibold text-text-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={load.powerFactorConfirmed && load.startingPowerFactorConfirmed}
                          onChange={e => updateLoad(load.id, { powerFactorConfirmed: e.target.checked, startingPowerFactorConfirmed: e.target.checked })}
                          className="w-4 h-4 accent-brand-copper rounded"
                        />
                        <span>PF Verified from Spec</span>
                      </label>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${(result.exceedsContinuousRating || result.exceedsSurgeRating) ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Peak Staged Startup Demand
                  </span>
                  <div className="text-4xl font-bold font-sans tracking-tight text-white tabular-nums mt-1" aria-live="polite" aria-atomic="true">
                    {result.peakStagedStartupWatts.toLocaleString('en-US')} <span className="text-lg font-medium text-text-secondary">W</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Apparent Startup Power (VA):</span>
                    <span className="font-bold text-profit-inverse tabular-nums">
                      {result.peakStagedStartupVa.toLocaleString('en-US')} VA ({result.peakStagedStartupAmps} A @ {generatorVoltage}V)
                    </span>
                  </div>
                </div>

                {(result.exceedsContinuousRating || result.exceedsSurgeRating) && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-xs font-medium text-error-text">
                    {result.exceedsContinuousRating && `Running Watts or VA (${result.totalRunningVa.toLocaleString('en-US')} VA) exceeds continuous generator capacity (${generatorContinuousWatts.toLocaleString('en-US')} W). `}
                    {result.exceedsSurgeRating && `Peak startup Watts or VA (${result.peakStagedStartupVa.toLocaleString('en-US')} VA) exceeds surge capacity (${generatorSurgeWatts.toLocaleString('en-US')} W).`}
                  </p>
                )}

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Running Load</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.totalRunningWatts.toLocaleString('en-US')} W</span>
                    <span className="text-[11px] text-text-muted">{result.totalRunningVa.toLocaleString('en-US')} VA ({result.totalRunningAmps} A)</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Rating Utilization</span>
                    <span className="text-xl font-bold text-text-primary tabular-nums block mt-0.5">{result.surgeUtilizationPct}% surge</span>
                    <span className="text-[11px] text-text-muted">{result.continuousUtilizationPct}% continuous</span>
                  </div>
                </div>

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Largest Single Motor Surge (+):</span><span className="font-semibold text-text-primary tabular-nums">+{result.largestSurgeIncrementWatts.toLocaleString('en-US')} W / +{result.largestSurgeIncrementVa.toLocaleString('en-US')} VA</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Simultaneous All-Start Worst Case:</span><span className="font-semibold text-text-primary tabular-nums">{result.simultaneousAllSurgeWatts.toLocaleString('en-US')} W</span></div>
                </div>

                {result.missingInfoFlags.length > 0 && (
                  <div className="p-3 rounded bg-surface border border-border-default text-xs space-y-1">
                    <div className="font-bold text-text-primary">Missing Specification Flags</div>
                    <ul className="list-disc list-inside space-y-1 text-text-muted">
                      {result.missingInfoFlags.map((flag, i) => (
                        <li key={i}>{flag}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Generator Load &amp; Surge Planning Summary"
          isElectricalPlanning={true}
          planningSummaryRows={[
            { label: 'Generator Continuous / Surge Rating', value: `${generatorContinuousWatts.toLocaleString('en-US')} W / ${generatorSurgeWatts.toLocaleString('en-US')} W @ ${generatorVoltage}V` },
            { label: 'Concurrent Running Power', value: `${result.totalRunningWatts.toLocaleString('en-US')} W / ${result.totalRunningVa.toLocaleString('en-US')} VA (${result.totalRunningAmps} A)` },
            { label: 'Peak Staged Startup Power', value: `${result.peakStagedStartupWatts.toLocaleString('en-US')} W / ${result.peakStagedStartupVa.toLocaleString('en-US')} VA (${result.peakStagedStartupAmps} A)` },
          ]}
          assumptions={[
            'Preliminary planning estimate only — does not guarantee motor startup or safe operation.',
            'CPSC Safety: Operate portable generators outdoors at least 20 feet away from openings and connect via approved outdoor cords or a licensed-installed transfer switch.',
          ]}
        />
      )}
    </div>
  );
};
