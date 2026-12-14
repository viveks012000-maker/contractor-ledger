import React, { useState } from 'react';
import { NumberInput } from '../ui/NumberInput';
import { PercentageInput } from '../ui/PercentageInput';
import { SelectInput } from '../ui/SelectInput';
import { SegmentedToggle } from '../ui/SegmentedToggle';
import { CalculatorHeader } from '../ui/CalculatorHeader';
import { SafetyNoticeBanner } from '../ui/SafetyNoticeBanner';
import { EstimateExportBar } from '../ui/EstimateExportBar';
import {
  AWG_SIZES_ORDERED,
  calculateOffGridWireBattery,
  type AwgSize,
  type CircuitCurrentMode,
  type ConductorMaterial,
  type DailyLoadEntryMode,
} from '../../lib/calculators/offGridWireBattery';
import { formatQuantity } from '../../lib/financial/formatters';

export const OffGridWireBatteryCalculator: React.FC = () => {
  const [systemVoltage, setSystemVoltage] = useState<12 | 24 | 48>(24);
  const [dailyLoadMode, setDailyLoadMode] = useState<DailyLoadEntryMode>('watts-hours');
  const [averageLoadWatts, setAverageLoadWatts] = useState(125);
  const [dailyHoursOfUse, setDailyHoursOfUse] = useState(24);
  const [directDailyLoadWh, setDirectDailyLoadWh] = useState(3000);
  const [inverterEfficiencyPct, setInverterEfficiencyPct] = useState(88);
  const [backupDays, setBackupDays] = useState(2);
  const [usableBatteryCapacityPct, setUsableBatteryCapacityPct] = useState(80);
  const [reserveMarginPct, setReserveMarginPct] = useState(10);

  const [circuitCurrentMode, setCircuitCurrentMode] = useState<CircuitCurrentMode>('from-watts');
  const [circuitLoadWatts, setCircuitLoadWatts] = useState(1800);
  const [circuitDirectAmps, setCircuitDirectAmps] = useState(85);
  const [oneWayCableLengthFt, setOneWayCableLengthFt] = useState(12);
  const [conductorMaterial, setConductorMaterial] = useState<ConductorMaterial>('copper-uncoated');
  const [wireGaugeAwg, setWireGaugeAwg] = useState<AwgSize>('2');
  const [targetMaxVoltageDropPct, setTargetMaxVoltageDropPct] = useState(3);

  const result = calculateOffGridWireBattery({
    systemVoltage,
    dailyLoadMode,
    averageLoadWatts,
    dailyHoursOfUse,
    directDailyLoadWh,
    inverterEfficiencyPct,
    backupDays,
    usableBatteryCapacityPct,
    reserveMarginPct,
    circuitCurrentMode,
    circuitLoadWatts,
    circuitDirectAmps,
    oneWayCableLengthFt,
    conductorMaterial,
    wireGaugeAwg,
    targetMaxVoltageDropPct,
  });

  const handleReset = () => {
    setSystemVoltage(24);
    setDailyLoadMode('watts-hours');
    setAverageLoadWatts(125);
    setDailyHoursOfUse(24);
    setDirectDailyLoadWh(3000);
    setInverterEfficiencyPct(88);
    setBackupDays(2);
    setUsableBatteryCapacityPct(80);
    setReserveMarginPct(10);
    setCircuitCurrentMode('from-watts');
    setCircuitLoadWatts(1800);
    setCircuitDirectAmps(85);
    setOneWayCableLengthFt(12);
    setConductorMaterial('copper-uncoated');
    setWireGaugeAwg('2');
    setTargetMaxVoltageDropPct(3);
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8 space-y-6">
      <CalculatorHeader
        iconName="cable"
        title="12V / 24V / 48V Off-Grid &amp; RV Battery + DC Wire Planner"
        subtitle="Uses NEC Chapter 9 Table 8 75°C DC conductor resistances and doubles one-way cable length for round-trip voltage drop."
        onReset={handleReset}
      />

      <SafetyNoticeBanner
        variant="critical"
        title="DC Wiring Safety &amp; Ampacity Limitations"
        points={[
          'Voltage drop alone NEVER establishes safe wire gauge or fuse/breaker sizing. High-current DC circuits carry severe arc-flash and fire risks.',
          'All conductor selections must separately satisfy conductor ampacity (NEC Table 310.16 / ABYC E-11), terminal temperature ratings, bundling/ambient derating, continuous duty (125%), and high-AIC overcurrent protection near battery terminals.',
          'Consult manufacturer installation manuals and a qualified marine/RV/solar electrical professional before building or fusing any battery bank.',
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <SegmentedToggle
              label="Nominal DC System Voltage"
              value={String(systemVoltage)}
              onChange={v => setSystemVoltage(Number(v) as 12 | 24 | 48)}
              options={[
                { value: '12', label: '12V System' },
                { value: '24', label: '24V System' },
                { value: '48', label: '48V System' },
              ]}
            />

            <SegmentedToggle
              label="Daily Load Entry"
              value={dailyLoadMode}
              onChange={setDailyLoadMode}
              options={[
                { value: 'watts-hours', label: 'Average Watts × Hours/Day' },
                { value: 'direct-wh', label: 'Direct Daily Watt-Hours (Wh)' },
              ]}
            />

            {dailyLoadMode === 'watts-hours' ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <NumberInput label="Average Load Power" value={averageLoadWatts} onChange={setAverageLoadWatts} min={0} unitLabel="W" id="og-watts" />
                <NumberInput label="Hours per Day" value={dailyHoursOfUse} onChange={setDailyHoursOfUse} min={0} max={24} unitLabel="hrs/day" id="og-hrs" />
              </div>
            ) : (
              <NumberInput label="Daily Energy Consumption" value={directDailyLoadWh} onChange={setDirectDailyLoadWh} min={0} unitLabel="Wh/day" id="og-dwh" />
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <PercentageInput label="Inverter Efficiency (%)" hint="Enter 100% for pure DC loads" value={inverterEfficiencyPct} onChange={setInverterEfficiencyPct} min={1} max={100} id="og-eff" />
              <NumberInput label="Backup Autonomy Days" value={backupDays} onChange={setBackupDays} min={0} step="0.5" unitLabel="days" id="og-days" />
              <PercentageInput label="Usable Battery Capacity / DoD (%)" hint="Varies by chemistry (e.g. 80% LiFePO4, 50% AGM)" value={usableBatteryCapacityPct} onChange={setUsableBatteryCapacityPct} min={1} max={100} id="og-dod" />
              <PercentageInput label="Battery Reserve Margin (%)" value={reserveMarginPct} onChange={setReserveMarginPct} min={0} max={200} id="og-res" />
            </div>
          </div>

          <div className="p-4 rounded-lg bg-canvas border border-border-default space-y-4">
            <span className="text-xs font-bold uppercase tracking-wider text-text-primary block">
              DC Conductor Voltage Drop Check (NEC Chapter 9 Table 8 @ 75°C)
            </span>
            <SegmentedToggle
              label="Circuit Current Entry"
              value={circuitCurrentMode}
              onChange={setCircuitCurrentMode}
              options={[
                { value: 'from-watts', label: 'From Peak Load Watts (W)' },
                { value: 'direct-amps', label: 'Direct DC Current (A)' },
              ]}
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {circuitCurrentMode === 'from-watts' ? (
                <NumberInput label="Peak Circuit Load Power" hint="Converted via V_sys × Inverter Eff." value={circuitLoadWatts} onChange={setCircuitLoadWatts} min={0} unitLabel="W" id="og-cw" />
              ) : (
                <NumberInput label="Circuit Design Current" value={circuitDirectAmps} onChange={setCircuitDirectAmps} min={0} unitLabel="A" id="og-ca" />
              )}
              <NumberInput label="One-Way Cable Run Length" hint="Distance from source to load (doubled internally)" value={oneWayCableLengthFt} onChange={setOneWayCableLengthFt} min={0} unitLabel="ft (1-way)" id="og-len" />
              <SelectInput
                label="Conductor Material (NEC Table 8)"
                value={conductorMaterial}
                onChange={v => setConductorMaterial(v as ConductorMaterial)}
                id="og-mat"
                options={[
                  { value: 'copper-uncoated', label: 'Uncoated / Bare Copper (75°C DC)' },
                  { value: 'copper-coated', label: 'Coated / Tinned Marine Copper (75°C DC)' },
                  { value: 'aluminum', label: 'Aluminum Conductor (75°C DC)' },
                ]}
              />
              <SelectInput
                label="Wire Gauge (AWG)"
                value={wireGaugeAwg}
                onChange={v => setWireGaugeAwg(v as AwgSize)}
                id="og-awg"
                options={AWG_SIZES_ORDERED.map(sz => ({ value: sz, label: `${sz} AWG` }))}
              />
              <PercentageInput label="Target Max Voltage Drop (%)" hint="Common planning targets: 2%–3% (crit.) or 10%" value={targetMaxVoltageDropPct} onChange={setTargetMaxVoltageDropPct} min={0.1} max={50} id="og-vdrop-max" />
            </div>
          </div>
        </div>

        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${result.isValid && !result.meetsTargetVoltageDrop ? 'result-panel--loss' : ''}`}>
            {!result.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {result.errorMessage}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    Preliminary Battery Bank Sizing ({systemVoltage}V)
                  </span>
                  <div className="text-4xl font-bold font-sans tracking-tight text-white tabular-nums mt-1" aria-live="polite" aria-atomic="true">
                    {formatQuantity(result.requiredGrossBankAh)} <span className="text-lg font-medium text-text-secondary">Ah</span>
                  </div>
                  <div className="flex justify-between items-center mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                    <span className="text-text-secondary">Gross Bank Energy Required:</span>
                    <span className="font-bold text-profit-inverse tabular-nums">{formatQuantity(result.requiredGrossBankWh)} Wh</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Conductor Voltage Drop</span>
                    <span className={`text-2xl font-bold tabular-nums block mt-0.5 ${result.meetsTargetVoltageDrop ? 'text-profit-inverse' : 'text-error-text'}`}>
                      {result.voltageDropPct}%
                    </span>
                    <span className="text-[11px] text-text-muted">-{result.voltageDropVolts} V (delivers {result.deliveredVoltage} V)</span>
                  </div>
                  <div className="p-3.5 rounded-lg bg-surface border border-border-default">
                    <span className="text-xs text-text-secondary block">Conductor Power Loss</span>
                    <span className="text-2xl font-bold text-text-primary tabular-nums block mt-0.5">{result.conductorPowerLossWatts} W</span>
                    <span className="text-[11px] text-text-muted">@ {result.estimatedCircuitAmps} A DC</span>
                  </div>
                </div>

                {!result.meetsTargetVoltageDrop && (
                  <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-xs font-medium text-error-text">
                    Estimated voltage drop ({result.voltageDropPct}%) exceeds your {targetMaxVoltageDropPct}% planning target. Consider increasing conductor gauge or shortening cable length, and verify ampacity separately.
                  </p>
                )}

                <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                  <div className="flex justify-between"><span className="text-text-secondary">Daily Load (Gross Battery Draw):</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.grossDailyBatteryWh)} Wh/day</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Round-Trip Circuit Length (2 × {result.oneWayCableLengthFt} ft):</span><span className="font-semibold text-text-primary tabular-nums">{formatQuantity(result.totalCircuitLengthFt)} ft</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">NEC Table 8 Resistance ({wireGaugeAwg} AWG):</span><span className="font-semibold text-text-primary tabular-nums">{result.resistanceOhmsPer1000Ft} Ω/1000ft</span></div>
                  <div className="flex justify-between"><span className="text-text-secondary">Total Circuit Loop Resistance:</span><span className="font-semibold text-text-primary tabular-nums">{result.totalCircuitResistanceOhms} Ω</span></div>
                </div>

                <div className="p-3 rounded border border-error-border bg-error-bg/20 text-xs text-error-text leading-relaxed">
                  <strong>Ampacity Check Required:</strong> This calculation evaluates voltage drop only. Verify wire ampacity, insulation temperature rating, and overcurrent fuse/breaker sizing before installation.
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {result.isValid && (
        <EstimateExportBar
          calculatorTitle="Off-Grid / RV DC Battery &amp; Wire Plan"
          isElectricalPlanning={true}
          planningSummaryRows={[
            { label: 'Nominal System Voltage', value: `${systemVoltage} V DC` },
            { label: 'Required Gross Bank Capacity', value: `${formatQuantity(result.requiredGrossBankWh)} Wh (${formatQuantity(result.requiredGrossBankAh)} Ah)` },
            { label: 'Circuit Current & Round-Trip Length', value: `${result.estimatedCircuitAmps} A across ${formatQuantity(result.totalCircuitLengthFt)} ft (${result.oneWayCableLengthFt} ft one-way)` },
            { label: 'Conductor & Voltage Drop', value: `${wireGaugeAwg} AWG ${conductorMaterial}: ${result.voltageDropVolts} V (${result.voltageDropPct}%), ${result.conductorPowerLossWatts} W heat loss` },
          ]}
          assumptions={[
            `NEC Chapter 9 Table 8 (75°C DC): ${result.resistanceOhmsPer1000Ft} Ω per 1,000 ft.`,
            'Preliminary planning estimate only — does not validate conductor ampacity, terminal ratings, or fuse/breaker AIC ratings.',
          ]}
        />
      )}
    </div>
  );
};
