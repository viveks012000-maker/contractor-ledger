import { formatCurrency } from '../../../lib/financial/formatters';
import { bool, num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcConduitFill,
  calcGasPipeSizing,
  calcGeneratorFuelPropane,
  calcNeutralBondMatcher,
  calcPhaseConverterSizing,
  calcServerUpsRuntime,
  calcSpdSizer,
  calcSumpPumpRuntime,
  calcRvAcSizing,
} from '../../../lib/calculators/domains/generatorsBackup';

const GEN_SAFETY = {
  title: 'Carbon Monoxide, Gas & Electrical Safety Warning',
  variant: 'critical' as const,
  points: [
    'CPSC: Operate portable generators outdoors at least 20 feet away from doors, windows, and vents; NEVER backfeed a wall outlet.',
    'Gas piping, neutral bonding, transfer switches, and SPDs must be sized and verified by a licensed plumber/electrician.',
  ],
};

const THHN_SIZES = ['14 AWG', '12 AWG', '10 AWG', '8 AWG', '6 AWG', '4 AWG', '3 AWG', '2 AWG', '1 AWG', '1/0 AWG', '2/0 AWG', '3/0 AWG', '4/0 AWG', '250 kcmil', '300 kcmil', '350 kcmil', '400 kcmil', '500 kcmil'].map(s => ({ value: s, label: s }));

export const GENERATORS_BACKUP_SPECS: Record<string, CalculatorSpec> = {
  'conduit-fill-raceway-sizing': {
    id: 'conduit-fill-raceway-sizing',
    iconName: 'cable',
    headerTitle: 'Conduit Fill & Raceway Sizing (NEC Chapter 9)',
    headerSubtitle: 'Compute THHN/THWN-2 wire area fill against NEC Chapter 9 Table 1/4 limits for EMT and PVC Schedule 40.',
    exportTitle: 'Conduit Fill Calculation',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'racewayType', kind: 'toggle', label: 'Raceway Type', defaultValue: 'emt', options: [
            { value: 'emt', label: 'EMT' },
            { value: 'pvc40', label: 'PVC Sch 40' },
          ] },
          { key: 'wire1Size', kind: 'select', label: 'Conductor Group 1 Size', defaultValue: '6 AWG', options: THHN_SIZES },
          { key: 'wire1Count', kind: 'number', label: 'Group 1 Count', defaultValue: 3, min: 0, step: 1 },
          { key: 'wire2Size', kind: 'select', label: 'Conductor Group 2 Size', defaultValue: '10 AWG', options: THHN_SIZES },
          { key: 'wire2Count', kind: 'number', label: 'Group 2 Count (e.g., EGC)', defaultValue: 1, min: 0, step: 1 },
          { key: 'isNipple24InOrLess', kind: 'checkbox', label: 'Short Conduit Nipple (≤ 24 inches)', hint: 'Applies 60% NEC Chapter 9 Note 4 fill limit', defaultValue: false },
        ],
      },
    ],
    compute: v => {
      const r = calcConduitFill({
        racewayType: str(v, 'racewayType') === 'pvc40' ? 'pvc40' : 'emt',
        wire1Size: str(v, 'wire1Size'),
        wire1Count: num(v, 'wire1Count'),
        wire2Size: str(v, 'wire2Size'),
        wire2Count: num(v, 'wire2Count'),
        isNipple24InOrLess: bool(v, 'isNipple24InOrLess'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Minimum Trade Size Raceway',
          textValue: r.recommendedTradeSize,
          subLabel: 'Actual Fill / NEC Limit:',
          subValue: `${r.actualFillPct}% / ${r.maxFillPct}% max`,
        },
        subKpis: [
          { label: 'Total Wire Area', value: `${r.totalWireAreaSqIn} in²` },
          { label: 'Conductors', value: `${r.totalConductors}` },
        ],
        rows: [
          { label: 'Min Required Conduit 100% Area', value: `${r.minRequiredConduitAreaSqIn} in²` },
        ],
      };
    },
  },

  'generator-fuel-burn-propane': {
    id: 'generator-fuel-burn-propane',
    iconName: 'flame',
    headerTitle: 'Generator Fuel Burn & Propane Cold-Weather Runtime',
    headerSubtitle: 'Estimate hours of backup fuel runtime and check cold-weather propane tank vaporization capacity.',
    safetyBanner: GEN_SAFETY,
    exportTitle: 'Generator Fuel & Propane Runtime',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'fuelType', kind: 'toggle', label: 'Fuel Type', defaultValue: 'propane', options: [
            { value: 'propane', label: 'Propane (LP)' },
            { value: 'gasoline', label: 'Gasoline' },
          ] },
          { key: 'tankGallonsUsable', kind: 'number', label: 'Usable Fuel on Hand', defaultValue: 100, min: 1, unitLabel: 'gal' },
          { key: 'fuelBurnGalPerHourAtLoad', kind: 'number', label: 'Burn Rate at Target Load', hint: 'From generator spec sheet', defaultValue: 1.6, min: 0.1, unitLabel: 'gal/hr' },
          { key: 'tankWaterCapGal', kind: 'number', label: 'LP Tank Water Capacity', hint: 'e.g. 250 / 500 gal tank', defaultValue: 250, min: 5, unitLabel: 'gal', showWhen: v => v.fuelType === 'propane' },
          { key: 'ambientTempF', kind: 'number', label: 'Ambient Temperature', defaultValue: 25, min: -40, max: 120, unitLabel: '°F', showWhen: v => v.fuelType === 'propane' },
          { key: 'fuelPricePerGal', kind: 'currency', label: 'Fuel Price ($/gal)', defaultValue: 3.10 },
        ],
      },
    ],
    compute: v => {
      const r = calcGeneratorFuelPropane({
        fuelType: str(v, 'fuelType') === 'gasoline' ? 'gasoline' : 'propane',
        tankGallonsUsable: num(v, 'tankGallonsUsable'),
        fuelBurnGalPerHourAtLoad: num(v, 'fuelBurnGalPerHourAtLoad'),
        ambientTempF: num(v, 'ambientTempF'),
        tankWaterCapGal: num(v, 'tankWaterCapGal'),
        fuelPricePerGal: num(v, 'fuelPricePerGal'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.vaporizationOk,
        primary: {
          label: 'Estimated Fuel Runtime',
          textValue: `${r.runtimeHours}`,
          unitSuffix: 'hrs',
          subLabel: 'Runtime in Days:',
          subValue: `${r.runtimeDays} days`,
        },
        subKpis: [
          { label: 'Est. Daily Fuel Cost', value: formatCurrency(r.dailyCost) },
          { label: 'Required BTU/hr', value: r.btuRequiredPerHr.toLocaleString('en-US') },
        ],
        rows: str(v, 'fuelType') === 'propane' ? [
          { label: 'Approx. Cold LP Vaporization', value: `${r.approxVaporBtuPerHr.toLocaleString('en-US')} BTU/hr` },
          { label: 'Vaporization Check', value: r.vaporizationOk ? 'Likely OK' : 'LOW — Tank may frost/freeze!', tone: r.vaporizationOk ? 'positive' : 'negative' },
        ] : [],
      };
    },
  },

  'generator-natural-gas-pipe-sizing': {
    id: 'generator-natural-gas-pipe-sizing',
    iconName: 'activity',
    headerTitle: 'Standby Generator Natural Gas Pipe Sizing',
    headerSubtitle: 'Preliminary Schedule 40 black-iron pressure drop check across generator plus existing connected gas appliances.',
    safetyBanner: GEN_SAFETY,
    exportTitle: 'Natural Gas Pipe Sizing Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'generatorBtuPerHr', kind: 'number', label: 'Generator Demand (Max)', defaultValue: 250000, min: 10000, unitLabel: 'BTU/hr' },
          { key: 'otherConnectedBtuPerHr', kind: 'number', label: 'Other Appliances on Line', defaultValue: 100000, min: 0, unitLabel: 'BTU/hr' },
          { key: 'equivalentRunLengthFt', kind: 'number', label: 'Equiv. Run Length (incl. fittings)', defaultValue: 60, min: 1, unitLabel: 'ft' },
          { key: 'pipeSizeIn', kind: 'select', label: 'Proposed Sch 40 Pipe Size', defaultValue: '1.25', options: [
            { value: '0.5', label: '1/2"' }, { value: '0.75', label: '3/4"' }, { value: '1', label: '1"' },
            { value: '1.25', label: '1-1/4"' }, { value: '1.5', label: '1-1/2"' }, { value: '2', label: '2"' },
          ] },
          { key: 'specificGravity', kind: 'number', label: 'Gas Specific Gravity', hint: 'Natural gas typical = 0.60', defaultValue: 0.60, min: 0.5, max: 2.0, step: 0.05 },
        ],
      },
    ],
    compute: v => {
      const r = calcGasPipeSizing({
        generatorBtuPerHr: num(v, 'generatorBtuPerHr'),
        otherConnectedBtuPerHr: num(v, 'otherConnectedBtuPerHr'),
        equivalentRunLengthFt: num(v, 'equivalentRunLengthFt'),
        pipeSizeIn: str(v, 'pipeSizeIn') as '0.5' | '0.75' | '1' | '1.25' | '1.5' | '2',
        specificGravity: num(v, 'specificGravity'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.meetsHalfInchWc,
        primary: {
          label: 'Estimated Pressure Drop',
          textValue: `${r.estimatedDropInWc}`,
          unitSuffix: 'in. WC',
          subLabel: 'Min. Pipe for ≤0.5 in. WC:',
          subValue: r.recommendedMinPipe,
          subTone: r.meetsHalfInchWc ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Total Demand', value: `${r.totalCfh} CFH` },
          { label: 'Total BTU/hr', value: r.totalBtu.toLocaleString('en-US') },
        ],
      };
    },
  },

  'bonded-vs-floating-neutral-matcher': {
    id: 'bonded-vs-floating-neutral-matcher',
    iconName: 'zap',
    headerTitle: 'Bonded vs. Floating Neutral Generator Matcher',
    headerSubtitle: 'Verify whether your portable generator neutral bond matches your transfer switch, interlock kit, or extension cord setup.',
    safetyBanner: GEN_SAFETY,
    exportTitle: 'Neutral Bond Compatibility Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'generatorNeutral', kind: 'toggle', label: 'Generator Neutral Configuration', defaultValue: 'floating', options: [
            { value: 'floating', label: 'Floating Neutral' },
            { value: 'bonded', label: 'Bonded to Frame' },
          ] },
          { key: 'transferSwitchType', kind: 'select', label: 'Connection / Transfer Switch Type', defaultValue: 'interlock-kit', colSpan: 2, options: [
            { value: 'interlock-kit', label: 'Main Panel Interlock Kit (non-switching neutral)' },
            { value: 'non-switching-2pole', label: 'Standard 2-Pole Transfer Switch (non-switching neutral)' },
            { value: 'switching-3pole-sds', label: '3-Pole Neutral-Switching Transfer Switch (SDS)' },
            { value: 'cord-direct', label: 'Direct Extension Cords Only (standalone)' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcNeutralBondMatcher({
        generatorNeutral: str(v, 'generatorNeutral') === 'bonded' ? 'bonded' : 'floating',
        transferSwitchType: str(v, 'transferSwitchType') as 'non-switching-2pole' | 'switching-3pole-sds' | 'interlock-kit' | 'cord-direct',
      });
      return {
        isValid: true,
        isAlert: r.status === 'conflict',
        primary: {
          label: 'Compatibility Result',
          textValue: r.status === 'compatible' ? 'MATCH' : 'CONFLICT',
          subLabel: 'Assessment:',
          subValue: r.headline,
          subTone: r.status === 'compatible' ? 'positive' : 'negative',
        },
        alerts: [{ level: r.status === 'compatible' ? 'info' : 'critical', text: r.action }],
      };
    },
  },

  'sump-pump-battery-backup-runtime': {
    id: 'sump-pump-battery-backup-runtime',
    iconName: 'droplet',
    headerTitle: 'Sump Pump Battery Backup Runtime',
    headerSubtitle: 'Estimate total pump cycles and storm-outage runtime hours from deep-cycle battery capacity and cycle duty.',
    exportTitle: 'Sump Pump Battery Runtime',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'batteryAh', kind: 'number', label: 'Battery Capacity', defaultValue: 100, min: 10, unitLabel: 'Ah' },
          { key: 'batteryVoltageV', kind: 'select', label: 'Battery Voltage', defaultValue: '12', options: [
            { value: '12', label: '12V' }, { value: '24', label: '24V' },
          ] },
          { key: 'usableDodPct', kind: 'percent', label: 'Usable DoD (%)', hint: '50% Lead-Acid/AGM, 80–90% LiFePO4', defaultValue: 50, max: 100 },
          { key: 'inverterEffPct', kind: 'percent', label: 'Inverter Efficiency (%)', hint: 'Enter 100% for native 12V DC pump', defaultValue: 85, max: 100 },
          { key: 'pumpWatts', kind: 'number', label: 'Pump Running Draw', defaultValue: 400, min: 20, unitLabel: 'W' },
          { key: 'secondsPerCycle', kind: 'number', label: 'Seconds per Pump Cycle', defaultValue: 20, min: 2, unitLabel: 'sec' },
          { key: 'cyclesPerHour', kind: 'number', label: 'Cycles per Hour', defaultValue: 12, min: 0.5, unitLabel: 'cyc/hr', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcSumpPumpRuntime({
        batteryAh: num(v, 'batteryAh'),
        batteryVoltageV: Number(str(v, 'batteryVoltageV')) || 12,
        usableDodPct: num(v, 'usableDodPct'),
        inverterEffPct: num(v, 'inverterEffPct'),
        pumpWatts: num(v, 'pumpWatts'),
        secondsPerCycle: num(v, 'secondsPerCycle'),
        cyclesPerHour: num(v, 'cyclesPerHour'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Estimated Backup Runtime',
          textValue: `${r.runtimeHours}`,
          unitSuffix: 'hrs',
          subLabel: 'Total Pump Cycles:',
          subValue: `${r.totalCycles.toLocaleString('en-US')} cycles`,
        },
        subKpis: [
          { label: 'Effective Energy', value: `${r.effectiveWh} Wh` },
          { label: 'Energy / Cycle', value: `${r.whPerCycle} Wh`, note: `Avg: ${r.avgDrawWatts} W` },
        ],
      };
    },
  },

  'rv-ac-inverter-generator-sizing': {
    id: 'rv-ac-inverter-generator-sizing',
    iconName: 'truck',
    headerTitle: 'RV Air Conditioner Inverter & Generator Sizing',
    headerSubtitle: 'Compare continuous and locked-rotor startup demand with or without a manufacturer-rated soft-start module.',
    exportTitle: 'RV AC Inverter & Generator Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'acRunningWatts', kind: 'number', label: 'AC Running Watts', defaultValue: 1500, min: 200, unitLabel: 'W' },
          { key: 'acSurgeWatts', kind: 'number', label: 'AC Starting Surge Watts', defaultValue: 3400, min: 500, unitLabel: 'W' },
          { key: 'hasSoftStart', kind: 'checkbox', label: 'Soft-Start Installed', hint: 'Enter manufacturer-documented % reduction below', defaultValue: true },
          { key: 'softStartReductionPct', kind: 'percent', label: 'Startup Excess Reduction (%)', defaultValue: 60, max: 90, showWhen: v => Boolean(v.hasSoftStart) },
          { key: 'otherConcurrentWatts', kind: 'number', label: 'Other Concurrent RV Loads', defaultValue: 350, min: 0, unitLabel: 'W' },
          { key: 'inverterEfficiencyPct', kind: 'percent', label: 'Inverter Efficiency (%)', defaultValue: 88, max: 100 },
          { key: 'batteryVoltageV', kind: 'select', label: 'Coach Battery Bank', defaultValue: '12', options: [
            { value: '12', label: '12V' }, { value: '24', label: '24V' }, { value: '48', label: '48V' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcRvAcSizing({
        acRunningWatts: num(v, 'acRunningWatts'),
        acSurgeWatts: num(v, 'acSurgeWatts'),
        hasSoftStart: bool(v, 'hasSoftStart'),
        softStartReductionPct: num(v, 'softStartReductionPct'),
        otherConcurrentWatts: num(v, 'otherConcurrentWatts'),
        inverterEfficiencyPct: num(v, 'inverterEfficiencyPct'),
        batteryVoltageV: Number(str(v, 'batteryVoltageV')) || 12,
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Recommended Inverter (Cont.)',
          textValue: `${r.recInverterContW.toLocaleString('en-US')}`,
          unitSuffix: 'W',
          subLabel: 'Peak Generator Sizing:',
          subValue: `${r.recGeneratorW.toLocaleString('en-US')} W surge`,
        },
        subKpis: [
          { label: 'Total Running', value: `${r.totalRunningW} W` },
          { label: 'Est. Peak Startup', value: `${r.totalPeakW} W` },
        ],
        rows: [
          { label: 'Continuous DC Draw from Bank', value: `${r.dcBatteryAmpsRunning} A DC` },
        ],
      };
    },
  },

  'whole-house-surge-protector-sizer': {
    id: 'whole-house-surge-protector-sizer',
    iconName: 'zap',
    headerTitle: 'Whole-House Surge Protector (Type 1 vs. Type 2) Sizer',
    headerSubtitle: 'Select UL 1449 SPD type, minimum surge current (kA/phase), and VPR targets by service location and exposure.',
    safetyBanner: GEN_SAFETY,
    exportTitle: 'Whole-House SPD Specification',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'installLocation', kind: 'select', label: 'Installation Location', defaultValue: 'main-panel-load', colSpan: 2, options: [
            { value: 'meter-service', label: 'Line side of main disconnect / meter' },
            { value: 'main-panel-load', label: 'Load side of main breaker (main panel)' },
            { value: 'subpanel', label: 'Downstream subpanel' },
          ] },
          { key: 'exposureRisk', kind: 'select', label: 'Lightning / Utility Surge Exposure', defaultValue: 'moderate', options: [
            { value: 'low', label: 'Low (underground urban)' },
            { value: 'moderate', label: 'Moderate (mixed suburban)' },
            { value: 'high-lightning', label: 'High (overhead / lightning-prone)' },
          ] },
          { key: 'systemVoltage', kind: 'select', label: 'System Voltage', defaultValue: '120-240-1p', options: [
            { value: '120-240-1p', label: '120/240V Split-Phase' },
            { value: '120-208-3p', label: '120/208V 3-Phase' },
            { value: '277-480-3p', label: '277/480V 3-Phase' },
          ] },
          { key: 'hasSensitiveElectronics', kind: 'checkbox', label: 'High-value HVAC inverters, EVSE, servers, or medical electronics', defaultValue: true },
        ],
      },
    ],
    compute: v => {
      const r = calcSpdSizer({
        installLocation: str(v, 'installLocation') as 'meter-service' | 'main-panel-load' | 'subpanel',
        exposureRisk: str(v, 'exposureRisk') as 'low' | 'moderate' | 'high-lightning',
        systemVoltage: str(v, 'systemVoltage') as '120-240-1p' | '120-208-3p' | '277-480-3p',
        hasSensitiveElectronics: bool(v, 'hasSensitiveElectronics'),
      });
      return {
        isValid: true,
        primary: {
          label: 'Minimum Surge Rating',
          textValue: r.recommendedKaPerPhase,
          subLabel: 'UL 1449 Classification:',
          subValue: r.spdType,
        },
        rows: [
          { label: 'Target VPR Clamping', value: r.vprTarget },
          { label: 'Nominal Discharge (Inom)', value: r.inomTarget },
          { label: 'Layering Recommendation', value: r.recommendedLayers },
        ],
      };
    },
  },

  'phase-converter-sizing': {
    id: 'phase-converter-sizing',
    iconName: 'wrench',
    headerTitle: 'Single-Phase to 3-Phase Converter Sizing',
    headerSubtitle: 'Preliminary sizing for rotary phase converters or VFDs running 230V/460V 3-phase shop equipment from single-phase power.',
    safetyBanner: GEN_SAFETY,
    exportTitle: 'Phase Converter Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'converterType', kind: 'toggle', label: 'Converter Type', defaultValue: 'rotary', options: [
            { value: 'rotary', label: 'Rotary Converter' },
            { value: 'vfd', label: 'VFD (Single Motor)' },
          ] },
          { key: 'largestMotorHp', kind: 'number', label: 'Largest Motor HP', defaultValue: 5, min: 0.5, unitLabel: 'HP' },
          { key: 'otherConcurrentHp', kind: 'number', label: 'Other Concurrent Motors', defaultValue: 2, min: 0, unitLabel: 'HP' },
          { key: 'motorStartType', kind: 'select', label: 'Starting Load Difficulty', defaultValue: 'standard', options: [
            { value: 'easy-fan', label: 'Easy (fan / centrifugal pump)' },
            { value: 'standard', label: 'Standard (lathe / mill / saw)' },
            { value: 'heavy-compressor', label: 'Heavy (air compressor / high inertia)' },
          ] },
          { key: 'voltageV', kind: 'number', label: 'Single-Phase Supply Voltage', defaultValue: 240, min: 200, max: 480, unitLabel: 'V' },
        ],
      },
    ],
    compute: v => {
      const r = calcPhaseConverterSizing({
        largestMotorHp: num(v, 'largestMotorHp'),
        otherConcurrentHp: num(v, 'otherConcurrentHp'),
        motorStartType: str(v, 'motorStartType') as 'easy-fan' | 'standard' | 'heavy-compressor',
        converterType: str(v, 'converterType') === 'vfd' ? 'vfd' : 'rotary',
        voltageV: num(v, 'voltageV'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Recommended Converter Rating',
          textValue: `${r.recommendedRatingHp}`,
          unitSuffix: 'HP',
          subLabel: 'Est. 1-Phase Breaker:',
          subValue: `${r.requiredBreakerAmps} A`,
        },
        rows: [
          { label: 'Est. 1-Phase Supply Amps', value: `${r.minSinglePhaseFeedAmps} A` },
        ],
        alerts: [{ level: 'info', text: r.converterNote }],
      };
    },
  },

  'server-rack-ups-runtime': {
    id: 'server-rack-ups-runtime',
    iconName: 'battery',
    headerTitle: 'Home Lab / Server Rack UPS Runtime & VA-to-Watts',
    headerSubtitle: 'Check VA vs. real Watts capacity using true power factor and estimate UPS runtime minutes.',
    exportTitle: 'UPS Runtime & Power Factor Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'upsRatedVa', kind: 'number', label: 'UPS Rated VA', defaultValue: 1500, min: 100, unitLabel: 'VA' },
          { key: 'upsPowerFactor', kind: 'number', label: 'UPS Output Power Factor', hint: 'Typical 0.6–0.9 (check spec sheet)', defaultValue: 0.67, min: 0.1, max: 1, step: 0.01 },
          { key: 'upsBatteryWh', kind: 'number', label: 'Internal Battery Energy', hint: 'e.g. 24V × 9Ah = 216 Wh', defaultValue: 216, min: 20, unitLabel: 'Wh' },
          { key: 'usableEfficiencyPct', kind: 'percent', label: 'Discharge + Inverter Eff. (%)', defaultValue: 75, min: 30, max: 100 },
          { key: 'rackLoadWatts', kind: 'number', label: 'Measured Rack Load', defaultValue: 320, min: 10, unitLabel: 'W' },
          { key: 'loadPowerFactor', kind: 'number', label: 'Server PSU Power Factor', hint: 'Active PFC typical 0.90–0.98', defaultValue: 0.92, min: 0.4, max: 1, step: 0.01 },
        ],
      },
    ],
    compute: v => {
      const r = calcServerUpsRuntime({
        upsRatedVa: num(v, 'upsRatedVa'),
        upsPowerFactor: num(v, 'upsPowerFactor'),
        upsBatteryWh: num(v, 'upsBatteryWh'),
        usableEfficiencyPct: num(v, 'usableEfficiencyPct'),
        rackLoadWatts: num(v, 'rackLoadWatts'),
        loadPowerFactor: num(v, 'loadPowerFactor'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.overloaded,
        primary: {
          label: 'Estimated Runtime',
          textValue: `${r.runtimeMinutes}`,
          unitSuffix: 'min',
          subLabel: 'Capacity Status:',
          subValue: r.overloaded ? 'OVERLOADED' : `${r.loadPctW}% W / ${r.loadPctVa}% VA`,
          subTone: r.overloaded ? 'negative' : 'positive',
        },
        subKpis: [
          { label: 'UPS Max Real Watts', value: `${r.upsMaxWatts} W` },
          { label: 'Apparent Rack Load', value: `${r.loadVa} VA` },
        ],
      };
    },
  },
};
