import { bool, num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcAmpacityDerating,
  calcArcFlashScreening,
  calcGarageSubpanelFeeder,
  calcGecAndEgc,
  calcLedClass2Driver,
  calcMotorNec430,
  calcNec705Busbar120,
  calcNecBoxFill,
  calcNemaMatcher,
  calcTransformerFla,
} from '../../../lib/calculators/domains/necEngineering';

const CODE_WARNING = {
  title: 'NEC / NFPA Code Screening — Not Permit-Ready',
  variant: 'warning' as const,
  points: [
    'Code lookup values are preliminary educational tools referencing common NFPA 70 (NEC) tables — local amendments apply.',
    'Confirm final conductor sizing, OCPD settings, grounding, and arc-flash studies with a licensed electrician or PE.',
  ],
};

const ALL_CU_SIZES = ['14 AWG', '12 AWG', '10 AWG', '8 AWG', '6 AWG', '4 AWG', '3 AWG', '2 AWG', '1 AWG', '1/0 AWG', '2/0 AWG', '3/0 AWG', '4/0 AWG', '250 kcmil', '350 kcmil', '500 kcmil'].map(s => ({ value: s, label: s }));

export const NEC_ENGINEERING_SPECS: Record<string, CalculatorSpec> = {
  'nec-box-fill-calculator': {
    id: 'nec-box-fill-calculator',
    iconName: 'cube',
    headerTitle: 'NEC 314.16 Box Fill Volume & Gang-Box Sizing',
    headerSubtitle: 'Total conductor, yoke/device, clamp, and grounding allowances in cubic inches against listed box capacity.',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEC 314.16 Box Fill Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'wireGauge', kind: 'select', label: 'Conductor Gauge (Largest)', defaultValue: '12 AWG', options: ['18 AWG', '16 AWG', '14 AWG', '12 AWG', '10 AWG', '8 AWG', '6 AWG'].map(s => ({ value: s, label: s })) },
          { key: 'boxListedCubicIn', kind: 'number', label: 'Listed Box Volume', defaultValue: 21, min: 4, unitLabel: 'cu in' },
          { key: 'currentCarryingConductors', kind: 'number', label: 'Current-Carrying Conductors', hint: 'Hots + Neutrals terminating in box', defaultValue: 4, min: 0, step: 1 },
          { key: 'deviceYokes', kind: 'number', label: 'Device Yokes (Switches/Outlets)', hint: 'Counts as 2 allowances each', defaultValue: 1, min: 0, step: 1 },
          { key: 'hasInternalClamps', kind: 'checkbox', label: 'Internal Cable Clamps Present (+1 allowance)', defaultValue: true },
          { key: 'hasEquipmentGrounds', kind: 'checkbox', label: 'Equipment Grounding Conductors (+1 up to 4 EGCs)', defaultValue: true },
          { key: 'hasFixtureStudOrHickey', kind: 'checkbox', label: 'Support Fitting / Fixture Stud (+1 allowance)', defaultValue: false },
        ],
      },
    ],
    compute: v => {
      const r = calcNecBoxFill({
        wireGauge: str(v, 'wireGauge'),
        currentCarryingConductors: num(v, 'currentCarryingConductors'),
        deviceYokes: num(v, 'deviceYokes'),
        hasInternalClamps: bool(v, 'hasInternalClamps'),
        hasEquipmentGrounds: bool(v, 'hasEquipmentGrounds'),
        hasFixtureStudOrHickey: bool(v, 'hasFixtureStudOrHickey'),
        boxListedCubicIn: num(v, 'boxListedCubicIn'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.passes,
        primary: {
          label: 'Required Box Volume',
          textValue: `${r.requiredCuIn}`,
          unitSuffix: 'cu in',
          subLabel: 'Box Fill Check:',
          subValue: r.passes ? `PASS (+${r.headroomCuIn} cu in spare)` : `OVERFILLED (${r.headroomCuIn} cu in)`,
          subTone: r.passes ? 'positive' : 'negative',
        },
        rows: [
          { label: 'Volume per Conductor (314.16(B))', value: `${r.volPerConductor} cu in` },
          { label: 'Suggested Box Class', value: r.suggestedBox },
        ],
      };
    },
  },

  'nec-gec-egc-upsizing': {
    id: 'nec-gec-egc-upsizing',
    iconName: 'cable',
    headerTitle: 'NEC GEC (250.66) & EGC (250.122) Upsizing',
    headerSubtitle: 'Look up minimum copper/aluminum grounding conductors and apply proportional EGC upsizing when ungrounded conductors increase.',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEC GEC & EGC Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'ocpdAmps', kind: 'number', label: 'Circuit / Feeder Breaker Rating', defaultValue: 100, min: 15, max: 1200, unitLabel: 'A' },
          { key: 'serviceIndex', kind: 'select', label: 'Service-Entrance Conductor Size (Cu)', defaultValue: '2', options: [
            { value: '0', label: '2 AWG or smaller' }, { value: '1', label: '1 or 1/0 AWG' },
            { value: '2', label: '2/0 or 3/0 AWG' }, { value: '3', label: 'Over 3/0 – 350 kcmil' },
            { value: '4', label: 'Over 350 – 600 kcmil' }, { value: '5', label: 'Over 600 – 1100 kcmil' },
            { value: '6', label: 'Over 1100 kcmil' },
          ] },
          { key: 'electrodeType', kind: 'select', label: 'Grounding Electrode Type', defaultValue: 'structural-or-water', colSpan: 2, options: [
            { value: 'structural-or-water', label: 'Metal Water Pipe / Building Steel (Full Table 250.66)' },
            { value: 'concrete-encased', label: 'Concrete-Encased / Ufer Only (4 AWG Cu max)' },
            { value: 'rod-pipe-plate', label: 'Ground Rod / Pipe / Plate Only (6 AWG Cu max)' },
          ] },
          { key: 'minUngroundedCm', kind: 'number', label: 'Baseline Min Ungrounded (cmil)', hint: 'Optional for 250.122(B) upsize ratio (0 skips)', defaultValue: 0, min: 0 },
          { key: 'actualUngroundedCm', kind: 'number', label: 'Actual Installed Ungrounded (cmil)', hint: 'Match units with baseline', defaultValue: 0, min: 0 },
        ],
      },
    ],
    compute: v => {
      const r = calcGecAndEgc({
        ocpdAmps: num(v, 'ocpdAmps'),
        serviceIndex: Number(str(v, 'serviceIndex')) || 0,
        electrodeType: str(v, 'electrodeType') as 'rod-pipe-plate' | 'concrete-encased' | 'structural-or-water',
        minUngroundedCm: num(v, 'minUngroundedCm'),
        actualUngroundedCm: num(v, 'actualUngroundedCm'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Final Copper EGC (NEC 250.122)',
          textValue: r.finalCopperEgc,
          unitSuffix: 'Cu',
          subLabel: 'GEC (Table 250.66):',
          subValue: r.gecCopperSize,
        },
        subKpis: [
          { label: 'Base Copper EGC', value: r.baseCopperEgc },
          { label: 'Base Aluminum EGC', value: r.baseAluminumEgc },
        ],
        rows: [
          { label: '250.122(B) Upsize Multiplier', value: `${r.upsizeRatio}×` },
          { label: 'Uncapped Table 250.66 GEC', value: r.rawTableGec },
        ],
      };
    },
  },

  'nec-ampacity-derating': {
    id: 'nec-ampacity-derating',
    iconName: 'activity',
    headerTitle: 'NEC Ambient Temp & Bundle Ampacity Derating',
    headerSubtitle: 'Derate Table 310.16 copper conductors using Tables 310.15(B)(1) and 310.15(C)(1), capped at terminal rating (110.14(C)).',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEC Ampacity Derating',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'wireSize', kind: 'select', label: 'Copper Conductor Size', defaultValue: '8 AWG', options: ALL_CU_SIZES },
          { key: 'insulationRating', kind: 'select', label: 'Insulation Rating Column', defaultValue: '90', options: [
            { value: '60', label: '60°C (TW / UF / NM-B)' },
            { value: '75', label: '75°C (THWN / XHHW)' },
            { value: '90', label: '90°C (THHN / THWN-2 / XHHW-2)' },
          ] },
          { key: 'terminalRating', kind: 'toggle', label: 'Lowest Terminal Rating', defaultValue: '75', options: [
            { value: '60', label: '60°C Terminal' },
            { value: '75', label: '75°C Terminal' },
          ] },
          { key: 'ambientTempC', kind: 'number', label: 'Ambient Temperature', hint: '30°C = 86°F baseline', defaultValue: 45, min: 0, max: 60, unitLabel: '°C' },
          { key: 'currentCarryingCount', kind: 'number', label: 'Current-Carrying Conductors', defaultValue: 6, min: 1, max: 60, step: 1 },
        ],
      },
    ],
    compute: v => {
      const r = calcAmpacityDerating({
        wireSize: str(v, 'wireSize'),
        insulationRating: str(v, 'insulationRating') as '60' | '75' | '90',
        terminalRating: str(v, 'terminalRating') === '60' ? '60' : '75',
        ambientTempC: num(v, 'ambientTempC'),
        currentCarryingCount: num(v, 'currentCarryingCount'),
      });
      return {
        isValid: true,
        isAlert: r.exceedsAmbientRating,
        primary: {
          label: 'Final Allowable Ampacity',
          textValue: `${r.finalAllowableAmpacity}`,
          unitSuffix: 'A',
          subLabel: 'Base Table 310.16 / Terminal Cap:',
          subValue: `${r.baseAmpacity} A / ${r.terminalLimitAmpacity} A cap`,
        },
        subKpis: [
          { label: 'Temp Factor (B)(1)', value: `${r.tempCorrectionFactor}×` },
          { label: 'Bundle Factor (C)(1)', value: `${r.bundleAdjustmentFactor}×` },
        ],
        rows: [
          { label: 'Raw Derated Value (Before Cap)', value: `${r.deratedAmpacity} A` },
        ],
      };
    },
  },

  'detached-garage-subpanel-feeder': {
    id: 'detached-garage-subpanel-feeder',
    iconName: 'building',
    headerTitle: 'Detached Garage / Workshop Subpanel Feeder',
    headerSubtitle: 'Screen 4-wire feeder size, EGC copper gauge, voltage drop, and isolated neutral grounding rules (NEC 225 / 250.32).',
    safetyBanner: CODE_WARNING,
    exportTitle: 'Detached Garage Subpanel Feeder',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'feederAmps', kind: 'number', label: 'Subpanel Breaker Rating', defaultValue: 60, min: 20, max: 200, unitLabel: 'A' },
          { key: 'oneWayDistanceFt', kind: 'number', label: 'One-Way Feeder Distance', defaultValue: 85, min: 5, unitLabel: 'ft' },
          { key: 'conductorMaterial', kind: 'toggle', label: 'Conductor Material', defaultValue: 'aluminum', options: [
            { value: 'aluminum', label: 'Aluminum (e.g. MHF/SER)' },
            { value: 'copper', label: 'Copper' },
          ] },
          { key: 'systemVoltageV', kind: 'number', label: 'Feeder Voltage', defaultValue: 240, min: 120, max: 250, unitLabel: 'V' },
          { key: 'maxVoltageDropPct', kind: 'percent', label: 'Target Max Voltage Drop (%)', defaultValue: 3, max: 10 },
        ],
      },
    ],
    compute: v => {
      const r = calcGarageSubpanelFeeder({
        feederAmps: num(v, 'feederAmps'),
        oneWayDistanceFt: num(v, 'oneWayDistanceFt'),
        conductorMaterial: str(v, 'conductorMaterial') === 'copper' ? 'copper' : 'aluminum',
        systemVoltageV: num(v, 'systemVoltageV'),
        maxVoltageDropPct: num(v, 'maxVoltageDropPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Preliminary Feeder Conductor',
          textValue: r.recommendedFeeder,
          subLabel: 'Min Copper EGC:',
          subValue: `${r.minCopperEgc} Cu`,
        },
        rows: [
          { label: 'Conductor Layout', value: r.wireConfig },
          { label: 'Est. Voltage Drop', value: `${r.voltageDropPct}%` },
          { label: 'Detached Grounding Rule', value: r.groundingReq },
        ],
      };
    },
  },

  'transformer-fla-ocpd-nec-450': {
    id: 'transformer-fla-ocpd-nec-450',
    iconName: 'zap',
    headerTitle: 'Transformer FLA & Overcurrent Protection (NEC 450.3)',
    headerSubtitle: 'Compute primary/secondary full-load amps and Table 450.3(B) maximum overcurrent percentages (≤ 1,000V).',
    safetyBanner: CODE_WARNING,
    exportTitle: 'Transformer FLA & OCPD',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'kvaRating', kind: 'number', label: 'Transformer Size', defaultValue: 45, min: 0.5, unitLabel: 'kVA' },
          { key: 'phase', kind: 'toggle', label: 'Phase', defaultValue: '3-phase', options: [
            { value: '1-phase', label: 'Single-Phase' },
            { value: '3-phase', label: 'Three-Phase' },
          ] },
          { key: 'primaryVoltageV', kind: 'number', label: 'Primary Voltage', defaultValue: 480, min: 12, unitLabel: 'V' },
          { key: 'secondaryVoltageV', kind: 'number', label: 'Secondary Voltage', defaultValue: 208, min: 12, unitLabel: 'V' },
          { key: 'protectionScheme', kind: 'toggle', label: 'OCPD Scheme', defaultValue: 'primary-only', options: [
            { value: 'primary-only', label: 'Primary Only' },
            { value: 'primary-and-secondary', label: 'Primary + Secondary' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcTransformerFla({
        kvaRating: num(v, 'kvaRating'),
        phase: str(v, 'phase') === '1-phase' ? '1-phase' : '3-phase',
        primaryVoltageV: num(v, 'primaryVoltageV'),
        secondaryVoltageV: num(v, 'secondaryVoltageV'),
        protectionScheme: str(v, 'protectionScheme') === 'primary-and-secondary' ? 'primary-and-secondary' : 'primary-only',
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Primary / Secondary FLA',
          textValue: `${r.primaryFla} / ${r.secondaryFla}`,
          unitSuffix: 'A',
          subLabel: `Max Primary OCPD (${r.primaryRulePct}):`,
          subValue: `${r.maxPrimaryOcpdAmps} A`,
        },
        rows: [
          { label: `Max Secondary OCPD (${r.secondaryRulePct})`, value: r.maxSecondaryOcpdAmps > 0 ? `${r.maxSecondaryOcpdAmps} A` : r.secondaryRulePct },
        ],
      };
    },
  },

  'motor-flc-nec-430-sizing': {
    id: 'motor-flc-nec-430-sizing',
    iconName: 'wrench',
    headerTitle: 'Motor FLC, Breaker & Overload Sizing (NEC 430)',
    headerSubtitle: 'Use NEC Tables 430.248 / 430.250 FLC for conductors and breakers, and nameplate FLA for thermal overloads.',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEC Article 430 Motor Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'phaseVolt', kind: 'select', label: 'Phase & Voltage', defaultValue: '3p-460', options: [
            { value: '1p-115', label: '1-Phase 115V (Table 430.248)' },
            { value: '1p-230', label: '1-Phase 230V (Table 430.248)' },
            { value: '3p-230', label: '3-Phase 230V (Table 430.250)' },
            { value: '3p-460', label: '3-Phase 460V (Table 430.250)' },
          ] },
          { key: 'hp', kind: 'select', label: 'Motor Horsepower', defaultValue: '10', options: ['0.5', '0.75', '1', '1.5', '2', '3', '5', '7.5', '10', '15', '20', '25', '30', '40', '50', '60', '75', '100'].map(h => ({ value: h, label: `${h} HP` })) },
          { key: 'nameplateFla', kind: 'number', label: 'Nameplate FLA (for Overload)', defaultValue: 13.5, min: 0.5, step: 0.1, unitLabel: 'A' },
          { key: 'ocpdType', kind: 'select', label: 'Branch-Circuit OCPD Type', defaultValue: 'inverse-time-breaker', options: [
            { value: 'inverse-time-breaker', label: 'Inverse-Time Breaker (250% max)' },
            { value: 'dual-element-fuse', label: 'Dual-Element Time-Delay Fuse (175% max)' },
          ] },
          { key: 'serviceFactor115OrTemp40C', kind: 'checkbox', label: 'Motor Service Factor ≥ 1.15 or Temp Rise ≤ 40°C (125% overload vs 115%)', defaultValue: true },
        ],
      },
    ],
    compute: v => {
      const r = calcMotorNec430({
        phaseVolt: str(v, 'phaseVolt') as '1p-115' | '1p-230' | '3p-230' | '3p-460',
        hp: str(v, 'hp'),
        nameplateFla: num(v, 'nameplateFla'),
        serviceFactor115OrTemp40C: bool(v, 'serviceFactor115OrTemp40C'),
        ocpdType: str(v, 'ocpdType') === 'dual-element-fuse' ? 'dual-element-fuse' : 'inverse-time-breaker',
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'NEC Table FLC (430.248 / 430.250)',
          textValue: `${r.tableFlc}`,
          unitSuffix: 'A',
          subLabel: 'Min Conductor (125% FLC):',
          subValue: `${r.minConductorAmps} A`,
        },
        subKpis: [
          { label: 'Max Branch OCPD', value: `${r.maxOcpdAmps} A` },
          { label: 'Max Overload Setting', value: `${r.maxOverloadAmps} A`, note: r.overloadPct },
        ],
      };
    },
  },

  'nec-120-busbar-solar-backfeed': {
    id: 'nec-120-busbar-solar-backfeed',
    iconName: 'zap',
    headerTitle: 'NEC 120% Busbar Rule Solar Backfeed Limit',
    headerSubtitle: 'Check maximum load-side solar/storage backfeed breaker allowed under NEC 705.12(B)(3)(2) opposite-end feeding.',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEC 705.12 120% Busbar Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'busbarRatingAmps', kind: 'number', label: 'Panel Busbar Rating', defaultValue: 200, min: 60, max: 1200, unitLabel: 'A' },
          { key: 'mainBreakerAmps', kind: 'number', label: 'Main Breaker Rating', defaultValue: 200, min: 60, max: 1200, unitLabel: 'A' },
          { key: 'proposedSolarBreakerAmps', kind: 'number', label: 'Proposed Solar/Battery Breaker', defaultValue: 40, min: 15, max: 400, unitLabel: 'A' },
          { key: 'isOppositeEndFed', kind: 'checkbox', label: 'Solar breaker located at opposite end of busbar from main breaker', defaultValue: true },
        ],
      },
    ],
    compute: v => {
      const r = calcNec705Busbar120({
        busbarRatingAmps: num(v, 'busbarRatingAmps'),
        mainBreakerAmps: num(v, 'mainBreakerAmps'),
        proposedSolarBreakerAmps: num(v, 'proposedSolarBreakerAmps'),
        isOppositeEndFed: bool(v, 'isOppositeEndFed'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.compliant,
        primary: {
          label: 'Max Allowed Backfeed Breaker',
          textValue: `${r.maxSolarBreakerAmps}`,
          unitSuffix: 'A',
          subLabel: 'NEC 705.12 Status:',
          subValue: r.reason,
          subTone: r.compliant ? 'positive' : 'negative',
        },
        subKpis: [
          { label: '120% Busbar Allowance', value: `${r.busbar120LimitAmps} A` },
          { label: 'Max Continuous Export', value: `${r.maxContinuousBackfeedA} A` },
        ],
        rows: [
          { label: 'Main + Proposed Backfeed', value: `${r.totalAppliedAmps} A` },
        ],
      };
    },
  },

  'arc-flash-incident-energy-ppe': {
    id: 'arc-flash-incident-energy-ppe',
    iconName: 'activity',
    headerTitle: 'Arc-Flash Incident Energy & PPE Screening',
    headerSubtitle: 'Educational preliminary energy & NFPA 70E PPE category screening — NOT a certified IEEE 1584 engineering study.',
    safetyBanner: {
      title: 'CRITICAL ARC-FLASH LIFE-SAFETY WARNING',
      variant: 'critical',
      points: [
        'This simplified screening tool is NOT a substitute for a licensed PE IEEE 1584-2018 incident energy study or NFPA 70E arc-flash label.',
        'ALWAYS de-energize equipment and perform Lockout/Tagout (LOTO) whenever feasible before working on electrical gear.',
      ],
    },
    exportTitle: 'Arc-Flash Preliminary Screening',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'systemVoltageKv', kind: 'number', label: 'System Voltage', hint: '0.48 kV = 480V, 0.208 kV = 208V', defaultValue: 0.48, min: 0.1, max: 15, step: 0.01, unitLabel: 'kV' },
          { key: 'boltedFaultCurrentKa', kind: 'number', label: 'Available Fault Current', defaultValue: 18, min: 0.5, max: 100, unitLabel: 'kA' },
          { key: 'clearingTimeSec', kind: 'number', label: 'OCPD Clearing Time', defaultValue: 0.05, min: 0.01, max: 2, step: 0.01, unitLabel: 'sec' },
          { key: 'workingDistanceIn', kind: 'number', label: 'Working Distance', defaultValue: 18, min: 6, max: 72, unitLabel: 'in' },
          { key: 'enclosureType', kind: 'toggle', label: 'Configuration', defaultValue: 'enclosed-box', options: [
            { value: 'enclosed-box', label: 'Enclosed Panel / Gear' },
            { value: 'open-air', label: 'Open Air' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcArcFlashScreening({
        systemVoltageKv: num(v, 'systemVoltageKv'),
        boltedFaultCurrentKa: num(v, 'boltedFaultCurrentKa'),
        clearingTimeSec: num(v, 'clearingTimeSec'),
        workingDistanceIn: num(v, 'workingDistanceIn'),
        enclosureType: str(v, 'enclosureType') === 'open-air' ? 'open-air' : 'enclosed-box',
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.estimatedEnergyCalCm2 > 8,
        primary: {
          label: 'Screening Incident Energy',
          textValue: `${r.estimatedEnergyCalCm2}`,
          unitSuffix: 'cal/cm²',
          subLabel: 'NFPA 70E Band:',
          subValue: r.ppeCategory,
        },
        rows: [
          { label: 'Est. Arc-Flash Boundary (1.2 cal/cm²)', value: `${r.estimatedBoundaryFt} ft` },
        ],
      };
    },
  },

  'led-class-2-driver-splitter': {
    id: 'led-class-2-driver-splitter',
    iconName: 'zap',
    headerTitle: 'Low-Voltage LED Class-2 Driver Splitter',
    headerSubtitle: 'Split long 12V (60W max) or 24V (96W max) LED strip or landscape runs across NEC Class-2 compliant power supplies.',
    exportTitle: 'Class-2 LED Driver Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'voltageV', kind: 'toggle', label: 'LED System Voltage', defaultValue: '24', options: [
            { value: '12', label: '12V DC (60W Class 2 max)' },
            { value: '24', label: '24V DC (96W Class 2 max)' },
          ] },
          { key: 'wattsPerFoot', kind: 'number', label: 'Strip Power Density', defaultValue: 4.4, min: 0.5, step: 0.1, unitLabel: 'W/ft' },
          { key: 'totalRunLengthFt', kind: 'number', label: 'Total Run Length', defaultValue: 45, min: 1, unitLabel: 'ft' },
          { key: 'driverHeadroomPct', kind: 'percent', label: 'Driver Derating Buffer (%)', hint: 'Typical 15–20% headroom', defaultValue: 20, max: 50 },
        ],
      },
    ],
    compute: v => {
      const r = calcLedClass2Driver({
        voltageV: str(v, 'voltageV') === '12' ? 12 : 24,
        wattsPerFoot: num(v, 'wattsPerFoot'),
        totalRunLengthFt: num(v, 'totalRunLengthFt'),
        driverHeadroomPct: num(v, 'driverHeadroomPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Class-2 Drivers Required',
          textValue: `${r.driversRequired}`,
          unitSuffix: 'drivers',
          subLabel: 'Load per Driver Zone:',
          subValue: `${r.wattsPerDriverZone} W (${r.usableWattsPerDriver} W usable)`,
        },
        subKpis: [
          { label: 'Total LED Load', value: `${r.totalWatts} W` },
          { label: 'Total DC Current', value: `${r.totalAmps} A` },
        ],
      };
    },
  },

  'nema-plug-receptacle-matcher': {
    id: 'nema-plug-receptacle-matcher',
    iconName: 'cube',
    headerTitle: 'NEMA Plug, Receptacle & Twist-Lock Matcher',
    headerSubtitle: 'Match common U.S. straight-blade, RV, EV, and twist-lock generator configurations to voltage, ampacity, and copper gauge.',
    safetyBanner: CODE_WARNING,
    exportTitle: 'NEMA Configuration Lookup',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'configKey', kind: 'select', label: 'Select Plug / Receptacle Use Case', defaultValue: '240-50-straight', colSpan: 2, options: [
            { value: '120-15-straight', label: '120V / 15A — Standard Straight Blade (5-15)' },
            { value: '120-20-straight', label: '120V / 20A — Dedicated T-Slot (5-20)' },
            { value: '120-30-rv', label: '120V / 30A — RV Travel Trailer (TT-30)' },
            { value: '120-30-lock', label: '120V / 30A — Generator Twist-Lock (L5-30)' },
            { value: '240-30-straight', label: '125/250V / 30A — Dryer / EV (14-30)' },
            { value: '240-30-lock', label: '125/250V / 30A — Generator Inlet Twist-Lock (L14-30)' },
            { value: '240-50-straight', label: '125/250V / 50A — Range / EV / RV (14-50)' },
            { value: '240-50-240only', label: '250V / 50A — Welder / EV No Neutral (6-50)' },
            { value: '240-50-lock', label: '125/250V / 50A — Generator Inlet (CS6369 / SS2-50)' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcNemaMatcher({ configKey: str(v, 'configKey') });
      return {
        isValid: true,
        primary: {
          label: 'Matched NEMA / Inlet Standard',
          textValue: r.code,
          subLabel: 'Typical Min. Copper:',
          subValue: r.minWire,
        },
        rows: [
          { label: 'Electrical Spec', value: r.desc },
          { label: 'Common Applications', value: r.typicalUse },
        ],
      };
    },
  },
};
