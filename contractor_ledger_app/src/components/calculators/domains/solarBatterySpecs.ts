import { formatCurrency, formatPercent } from '../../../lib/financial/formatters';
import { num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcAcVoltageDrop,
  calcBatteryCycleCostPerKwh,
  calcDemandChargePeakShaving,
  calcNem3SolarBatteryPayback,
  calcOffGridWinterOversizing,
  calcPartialShadingLoss,
  calcPowerStationSolarMax,
  calcSolarInverterClipping,
  calcSolarNetCostIncentives,
  calcSolarStringVoc,
} from '../../../lib/calculators/domains/solarBattery';

const PV_SAFETY = {
  title: 'Preliminary Solar & Electrical Planning Tool',
  points: [
    'Solar voltage, conductor resistance, and code limits depend on actual panel datasheets, ambient extremes, and adopted NEC edition.',
    'Have a licensed solar/electrical professional verify equipment ratings, overcurrent protection, and AHJ permitting before installation.',
  ],
};

const WIRE_SIZES = ['14 AWG', '12 AWG', '10 AWG', '8 AWG', '6 AWG', '4 AWG', '3 AWG', '2 AWG', '1 AWG', '1/0 AWG', '2/0 AWG', '3/0 AWG', '4/0 AWG', '250 kcmil', '350 kcmil', '500 kcmil'].map(s => ({ value: s, label: s }));

export const SOLAR_BATTERY_SPECS: Record<string, CalculatorSpec> = {
  'nem-3-solar-battery-payback': {
    id: 'nem-3-solar-battery-payback',
    iconName: 'trending',
    headerTitle: 'NEM 3.0 / Low-Export Tariff Solar + Battery Payback',
    headerSubtitle: 'Compare solar-only payback vs. adding battery self-consumption under low export credit tariffs.',
    exportTitle: 'NEM 3.0 Solar + Battery Payback',
    exportMode: 'planning',
    sections: [
      {
        title: 'System Cost & Generation',
        fields: [
          { key: 'solarCostNet', kind: 'currency', label: 'Net Solar Cost ($)', defaultValue: 22000 },
          { key: 'batteryCostNet', kind: 'currency', label: 'Net Battery Add-On Cost ($)', defaultValue: 11000 },
          { key: 'annualSolarKwh', kind: 'number', label: 'Annual Solar Production', defaultValue: 11000, min: 100, unitLabel: 'kWh' },
          { key: 'annualHomeKwh', kind: 'number', label: 'Annual Home Usage', defaultValue: 10500, min: 100, unitLabel: 'kWh' },
        ],
      },
      {
        title: 'Tariff & Self-Consumption',
        fields: [
          { key: 'retailImportRate', kind: 'currency', label: 'Avg Retail Import Rate ($/kWh)', defaultValue: 0.36 },
          { key: 'exportCreditRate', kind: 'currency', label: 'Avg Export Credit ($/kWh)', hint: 'NEM 3.0 / NBT avg ~$0.05–$0.08', defaultValue: 0.06 },
          { key: 'selfConsumeSolarOnlyPct', kind: 'percent', label: 'Self-Consumption Solar Only (%)', defaultValue: 35, max: 100 },
          { key: 'selfConsumeWithBatteryPct', kind: 'percent', label: 'Self-Consumption w/ Battery (%)', defaultValue: 78, max: 100 },
          { key: 'batteryRoundTripEffPct', kind: 'percent', label: 'Battery Round-Trip Eff. (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'annualRateEscalationPct', kind: 'percent', label: 'Annual Utility Escalation (%)', defaultValue: 4, max: 20 },
        ],
      },
    ],
    compute: v => {
      const r = calcNem3SolarBatteryPayback({
        solarCostNet: num(v, 'solarCostNet'),
        batteryCostNet: num(v, 'batteryCostNet'),
        annualSolarKwh: num(v, 'annualSolarKwh'),
        annualHomeKwh: num(v, 'annualHomeKwh'),
        retailImportRate: num(v, 'retailImportRate'),
        exportCreditRate: num(v, 'exportCreditRate'),
        selfConsumeSolarOnlyPct: num(v, 'selfConsumeSolarOnlyPct'),
        selfConsumeWithBatteryPct: num(v, 'selfConsumeWithBatteryPct'),
        batteryRoundTripEffPct: num(v, 'batteryRoundTripEffPct'),
        annualRateEscalationPct: num(v, 'annualRateEscalationPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Solar + Battery Payback',
          textValue: r.paybackWithBatt > 0 ? `${r.paybackWithBatt}` : 'N/A',
          unitSuffix: r.paybackWithBatt > 0 ? 'yrs' : '',
          subLabel: '20-Yr Net Cash Gain:',
          subValue: formatCurrency(r.net20YrProfitWithBatt),
          subTone: r.net20YrProfitWithBatt >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Yr-1 Solar+Battery', value: formatCurrency(r.savingsWithBattYr1) },
          { label: 'Solar-Only Payback', value: r.paybackSolarOnly > 0 ? `${r.paybackSolarOnly} yrs` : 'N/A' },
        ],
        rows: [
          { label: 'Yr-1 Solar-Only Savings', value: formatCurrency(r.savingsSolarOnlyYr1) },
          { label: 'Incremental Battery Value (Yr-1)', value: `+${formatCurrency(r.batteryIncrementalYr1)}` },
          { label: 'Battery Standalone Payback', value: r.batteryIncrementalPayback > 0 ? `${r.batteryIncrementalPayback} yrs` : 'None' },
        ],
      };
    },
  },

  'solar-inverter-clipping-loss': {
    id: 'solar-inverter-clipping-loss',
    iconName: 'activity',
    headerTitle: 'Solar Inverter Clipping Loss (DC-to-AC Ratio)',
    headerSubtitle: 'Estimate annual clipping percentage and dollar loss for oversized DC arrays on string or micro-inverters.',
    exportTitle: 'Solar Inverter Clipping Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'arrayDcKw', kind: 'number', label: 'Array Nameplate DC', defaultValue: 10, min: 0.5, unitLabel: 'kW DC' },
          { key: 'inverterAcKw', kind: 'number', label: 'Inverter Max Continuous AC', defaultValue: 7.6, min: 0.5, unitLabel: 'kW AC' },
          { key: 'annualYieldKwhPerKwDc', kind: 'number', label: 'Specific Annual Yield', defaultValue: 1450, min: 500, unitLabel: 'kWh/kW' },
          { key: 'electricityValuePerKwh', kind: 'currency', label: 'Value of Clipped kWh ($/kWh)', defaultValue: 0.16 },
          { key: 'siteClimateProfile', kind: 'select', label: 'Site Irradiance Profile', defaultValue: 'moderate', colSpan: 2, options: [
            { value: 'cool-sunny', label: 'Cool / High-Altitude Sunny (more clipping)' },
            { value: 'moderate', label: 'Moderate Temperate Climate' },
            { value: 'hot-hazy', label: 'Hot / Humid / Hazy (less clipping)' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcSolarInverterClipping({
        arrayDcKw: num(v, 'arrayDcKw'),
        inverterAcKw: num(v, 'inverterAcKw'),
        annualYieldKwhPerKwDc: num(v, 'annualYieldKwhPerKwDc'),
        electricityValuePerKwh: num(v, 'electricityValuePerKwh'),
        siteClimateProfile: str(v, 'siteClimateProfile') as 'cool-sunny' | 'moderate' | 'hot-hazy',
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Estimated Annual Clipping Loss',
          textValue: `${r.clippingLossPct}`,
          unitSuffix: '%',
          subLabel: 'DC-to-AC Ratio (ILR):',
          subValue: `${r.dcToAcRatio} (${r.statusLabel})`,
        },
        subKpis: [
          { label: 'Clipped Energy', value: `${r.clippedKwh.toLocaleString('en-US')} kWh/yr` },
          { label: 'Est. Annual Loss', value: formatCurrency(r.annualClippedValue) },
        ],
        rows: [
          { label: 'Unclipped Annual Output', value: `${r.unclippedAnnualKwh.toLocaleString('en-US')} kWh` },
          { label: 'Net Delivered Output', value: `${r.netAnnualKwh.toLocaleString('en-US')} kWh`, bold: true },
        ],
        exportAssumptions: ['Illustrative clipping curve — verify exact hourly clipping with PVWatts / SAM / inverter manufacturer modeling.'],
      };
    },
  },

  'solar-string-voc-sizing': {
    id: 'solar-string-voc-sizing',
    iconName: 'zap',
    headerTitle: 'Solar String Sizing & Cold-Weather Voc Limit',
    headerSubtitle: 'Calculate maximum modules in series before exceeding inverter DC voltage limits on the coldest expected morning (NEC 690.7).',
    safetyBanner: PV_SAFETY,
    exportTitle: 'Solar String Voc Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'panelVocAtStc', kind: 'number', label: 'Module Voc (STC 25°C)', defaultValue: 37.2, min: 5, unitLabel: 'V' },
          { key: 'panelVmpAtStc', kind: 'number', label: 'Module Vmp (STC 25°C)', defaultValue: 31.4, min: 5, unitLabel: 'V' },
          { key: 'vocTempCoeffPctPerC', kind: 'number', label: 'Voc Temp. Coefficient', hint: 'Negative %, e.g. -0.28', defaultValue: -0.28, min: -1, max: 0, step: 0.01, unitLabel: '%/°C' },
          { key: 'recordLowTempC', kind: 'number', label: 'Record Design Low Temp', hint: 'e.g., -10°C = 14°F', defaultValue: -10, min: -50, max: 30, unitLabel: '°C' },
          { key: 'inverterMaxDcV', kind: 'number', label: 'Inverter Max DC Input', defaultValue: 600, min: 50, unitLabel: 'V' },
          { key: 'mpptMinV', kind: 'number', label: 'MPPT Min Start Voltage', defaultValue: 120, min: 10, unitLabel: 'V' },
          { key: 'mpptMaxV', kind: 'number', label: 'MPPT Max Operating Voltage', defaultValue: 500, min: 50, unitLabel: 'V' },
          { key: 'hotCellTempC', kind: 'number', label: 'Hot Summer Cell Temp', defaultValue: 65, min: 25, max: 95, unitLabel: '°C' },
        ],
      },
    ],
    compute: v => {
      const r = calcSolarStringVoc({
        panelVocAtStc: num(v, 'panelVocAtStc'),
        panelVmpAtStc: num(v, 'panelVmpAtStc'),
        vocTempCoeffPctPerC: num(v, 'vocTempCoeffPctPerC'),
        recordLowTempC: num(v, 'recordLowTempC'),
        inverterMaxDcV: num(v, 'inverterMaxDcV'),
        mpptMinV: num(v, 'mpptMinV'),
        mpptMaxV: num(v, 'mpptMaxV'),
        hotCellTempC: num(v, 'hotCellTempC'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.validWindowExists,
        primary: {
          label: 'Max Modules in Series (NEC 690.7)',
          textValue: `${r.maxPanelsInSeries}`,
          unitSuffix: 'panels/string',
          subLabel: 'Cold String Voc at Max:',
          subValue: `${r.stringColdVocAtMax} V`,
        },
        subKpis: [
          { label: 'Cold Voc / Panel', value: `${r.coldVocPerPanel} V` },
          { label: 'Min for Hot MPPT', value: `${r.minPanelsMppt} panels`, note: `Hot Vmp: ${r.hotVmpPerPanel} V` },
        ],
        rows: [
          { label: 'Max Panels inside MPPT Window', value: `${r.maxPanelsMppt}` },
          { label: 'Valid String Range', value: r.validWindowExists ? `${r.minPanelsMppt} – ${r.maxPanelsInSeries} panels` : 'Incompatible!' },
        ],
      };
    },
  },

  'partial-roof-shading-bypass-diode': {
    id: 'partial-roof-shading-bypass-diode',
    iconName: 'layers',
    headerTitle: 'Partial Roof Shading & Bypass-Diode Loss',
    headerSubtitle: 'Compare estimated annual shading loss between a standard string inverter and module-level power electronics (MLPE).',
    exportTitle: 'Partial Shading Loss Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'systemKwDc', kind: 'number', label: 'Array Size', defaultValue: 8, min: 0.5, unitLabel: 'kW DC' },
          { key: 'annualYieldKwhPerKw', kind: 'number', label: 'Unshaded Specific Yield', defaultValue: 1400, min: 400, unitLabel: 'kWh/kW' },
          { key: 'totalPanels', kind: 'number', label: 'Total Panels', defaultValue: 20, min: 1, step: 1 },
          { key: 'shadedPanels', kind: 'number', label: 'Panels Experiencing Shade', defaultValue: 4, min: 0, step: 1 },
          { key: 'diodesPerPanel', kind: 'number', label: 'Bypass Diodes / Panel', defaultValue: 3, min: 1, max: 6, step: 1 },
          { key: 'shadedSubstringsPerPanel', kind: 'number', label: 'Shaded Substrings / Panel', defaultValue: 1, min: 1, max: 6, step: 1 },
          { key: 'shadedHoursSharePct', kind: 'percent', label: 'Daily Sun Share Shaded (%)', defaultValue: 25, max: 100 },
          { key: 'inverterTopology', kind: 'toggle', label: 'Inverter Architecture', defaultValue: 'string', options: [
            { value: 'string', label: 'String Inverter' },
            { value: 'micro-or-optimizer', label: 'Microinverter / Optimizer' },
          ] },
          { key: 'electricityRate', kind: 'currency', label: 'Electricity Value ($/kWh)', defaultValue: 0.18, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcPartialShadingLoss({
        systemKwDc: num(v, 'systemKwDc'),
        annualYieldKwhPerKw: num(v, 'annualYieldKwhPerKw'),
        totalPanels: num(v, 'totalPanels'),
        shadedPanels: num(v, 'shadedPanels'),
        diodesPerPanel: num(v, 'diodesPerPanel'),
        shadedSubstringsPerPanel: num(v, 'shadedSubstringsPerPanel'),
        shadedHoursSharePct: num(v, 'shadedHoursSharePct'),
        inverterTopology: str(v, 'inverterTopology') === 'micro-or-optimizer' ? 'micro-or-optimizer' : 'string',
        electricityRate: num(v, 'electricityRate'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Estimated Shading Loss',
          textValue: `${r.estimatedLossPct}`,
          unitSuffix: '%',
          subLabel: 'Annual Dollar Impact:',
          subValue: formatCurrency(r.annualDollarLoss),
          subTone: 'negative',
        },
        subKpis: [
          { label: 'Lost Generation', value: `${r.lostAnnualKwh.toLocaleString('en-US')} kWh` },
          { label: 'Net Generation', value: `${r.netAnnualKwh.toLocaleString('en-US')} kWh` },
        ],
        rows: [
          { label: 'Unshaded Baseline Output', value: `${r.annualNoShadeKwh.toLocaleString('en-US')} kWh/yr` },
        ],
      };
    },
  },

  'battery-dod-cycle-cost-kwh': {
    id: 'battery-dod-cycle-cost-kwh',
    iconName: 'battery',
    headerTitle: 'Home Battery DoD & Cycle-Life Cost-Per-kWh',
    headerSubtitle: 'Calculate true amortized storage cost per delivered kWh including depth-of-discharge, cycle rating, and round-trip loss.',
    exportTitle: 'Battery Cost-Per-kWh Analysis',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'installedBatteryCost', kind: 'currency', label: 'Net Installed Battery Cost ($)', defaultValue: 11000 },
          { key: 'nameplateKwh', kind: 'number', label: 'Nameplate Capacity', defaultValue: 13.5, min: 0.5, unitLabel: 'kWh' },
          { key: 'usableDodPct', kind: 'percent', label: 'Depth of Discharge (DoD %)', defaultValue: 90, min: 10, max: 100 },
          { key: 'ratedCyclesAtDod', kind: 'number', label: 'Warranty Cycle Life', defaultValue: 4000, min: 100, step: 100, unitLabel: 'cycles' },
          { key: 'roundTripEfficiencyPct', kind: 'percent', label: 'Round-Trip Efficiency (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'avgChargingRatePerKwh', kind: 'currency', label: 'Input Charging Cost ($/kWh)', hint: 'Enter $0.00 if pure clipped solar', defaultValue: 0.08 },
        ],
      },
    ],
    compute: v => {
      const r = calcBatteryCycleCostPerKwh({
        installedBatteryCost: num(v, 'installedBatteryCost'),
        nameplateKwh: num(v, 'nameplateKwh'),
        usableDodPct: num(v, 'usableDodPct'),
        ratedCyclesAtDod: num(v, 'ratedCyclesAtDod'),
        roundTripEfficiencyPct: num(v, 'roundTripEfficiencyPct'),
        avgChargingRatePerKwh: num(v, 'avgChargingRatePerKwh'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'All-In Levelized Cost per kWh',
          currencyValue: r.allInCostPerKwh,
          subLabel: 'Hardware Amortization Only:',
          subValue: `${formatCurrency(r.amortizedHardwareCostPerKwh)}/kWh`,
        },
        subKpis: [
          { label: 'Lifetime Delivered', value: `${r.lifetimeDeliveredKwh.toLocaleString('en-US')} kWh` },
          { label: 'Est. Life (1 cyc/day)', value: `${r.estimatedYearsAt1CycleDay} yrs` },
        ],
        rows: [
          { label: 'Usable kWh / Cycle', value: `${r.usableKwhPerCycle} kWh` },
          { label: 'Round-Trip Loss Penalty / kWh', value: formatCurrency(r.chargingLossPremiumPerKwh) },
        ],
      };
    },
  },

  'off-grid-winter-array-oversizing': {
    id: 'off-grid-winter-array-oversizing',
    iconName: 'battery',
    headerTitle: 'Off-Grid Winter Autonomy & Array Oversizing',
    headerSubtitle: 'Size battery autonomy days plus extra solar array wattage needed to recover after consecutive cloudy winter days.',
    safetyBanner: PV_SAFETY,
    exportTitle: 'Off-Grid Winter Oversizing Plan',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'dailyLoadWh', kind: 'number', label: 'Daily AC Load', defaultValue: 4000, min: 100, unitLabel: 'Wh/day' },
          { key: 'winterPeakSunHours', kind: 'number', label: 'Worst-Month Peak Sun Hours', defaultValue: 2.2, min: 0.5, max: 8, unitLabel: 'hrs' },
          { key: 'autonomyDays', kind: 'number', label: 'Cloudy Autonomy Days', defaultValue: 3, min: 1, max: 14, step: 0.5, unitLabel: 'days' },
          { key: 'daysToRechargeAfterOutage', kind: 'number', label: 'Target Days to Recharge Bank', defaultValue: 2, min: 0.5, max: 10, unitLabel: 'days' },
          { key: 'systemDerateFactorPct', kind: 'percent', label: 'Inverter + System Derate (%)', defaultValue: 78, min: 40, max: 100 },
          { key: 'batteryDodPct', kind: 'percent', label: 'Usable Battery DoD (%)', defaultValue: 80, min: 20, max: 100 },
          { key: 'systemVoltageV', kind: 'select', label: 'DC Battery Voltage', defaultValue: '48', colSpan: 2, options: [
            { value: '12', label: '12V' }, { value: '24', label: '24V' }, { value: '48', label: '48V' },
          ] },
        ],
      },
    ],
    compute: v => {
      const r = calcOffGridWinterOversizing({
        dailyLoadWh: num(v, 'dailyLoadWh'),
        winterPeakSunHours: num(v, 'winterPeakSunHours'),
        autonomyDays: num(v, 'autonomyDays'),
        systemDerateFactorPct: num(v, 'systemDerateFactorPct'),
        batteryDodPct: num(v, 'batteryDodPct'),
        systemVoltageV: Number(str(v, 'systemVoltageV')) || 48,
        daysToRechargeAfterOutage: num(v, 'daysToRechargeAfterOutage'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Oversized Solar Array (w/ Recovery)',
          textValue: `${r.arrayWithRechargeKw}`,
          unitSuffix: 'kW DC',
          subLabel: 'Oversize Above Base Load:',
          subValue: `+${r.oversizePct}%`,
        },
        subKpis: [
          { label: 'Gross Battery Bank', value: `${r.batteryBankGrossWh.toLocaleString('en-US')} Wh` },
          { label: 'Amp-Hours', value: `${r.batteryBankAh.toLocaleString('en-US')} Ah` },
        ],
        rows: [
          { label: 'Base Array (Steady Daily Load Only)', value: `${r.arrayBaseKw} kW DC` },
        ],
      };
    },
  },

  'power-station-solar-input-maxing': {
    id: 'power-station-solar-input-maxing',
    iconName: 'zap',
    headerTitle: 'Portable Power Station Solar Input Maxing',
    headerSubtitle: 'Test series/parallel solar panel strings against your power station Voc limit, max input amps, and max MPPT watts.',
    safetyBanner: PV_SAFETY,
    exportTitle: 'Power Station Solar Input Check',
    exportMode: 'planning',
    sections: [
      {
        title: 'Power Station MPPT Ratings',
        fields: [
          { key: 'stationMaxVoltsV', kind: 'number', label: 'Max Input Voltage (Voc)', defaultValue: 60, min: 12, unitLabel: 'V' },
          { key: 'stationMaxAmpsA', kind: 'number', label: 'Max Input Current', defaultValue: 15, min: 1, unitLabel: 'A' },
          { key: 'stationMaxWattsW', kind: 'number', label: 'Max Solar Wattage', defaultValue: 500, min: 50, unitLabel: 'W' },
        ],
      },
      {
        title: 'Solar Panel Configuration',
        fields: [
          { key: 'panelVocV', kind: 'number', label: 'Panel Voc', defaultValue: 22.4, min: 5, unitLabel: 'V' },
          { key: 'panelVmpV', kind: 'number', label: 'Panel Vmp', defaultValue: 18.6, min: 5, unitLabel: 'V' },
          { key: 'panelImpA', kind: 'number', label: 'Panel Imp', defaultValue: 10.7, min: 0.5, unitLabel: 'A' },
          { key: 'panelsInSeries', kind: 'number', label: 'Panels in Series (S)', defaultValue: 2, min: 1, step: 1 },
          { key: 'parallelStrings', kind: 'number', label: 'Parallel Strings (P)', defaultValue: 2, min: 1, step: 1 },
          { key: 'coldTempDerateMarginPct', kind: 'percent', label: 'Cold Weather Voc Margin (%)', defaultValue: 15, max: 40 },
        ],
      },
    ],
    compute: v => {
      const r = calcPowerStationSolarMax({
        stationMaxVoltsV: num(v, 'stationMaxVoltsV'),
        stationMaxAmpsA: num(v, 'stationMaxAmpsA'),
        stationMaxWattsW: num(v, 'stationMaxWattsW'),
        panelVocV: num(v, 'panelVocV'),
        panelVmpV: num(v, 'panelVmpV'),
        panelImpA: num(v, 'panelImpA'),
        panelsInSeries: num(v, 'panelsInSeries'),
        parallelStrings: num(v, 'parallelStrings'),
        coldTempDerateMarginPct: num(v, 'coldTempDerateMarginPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.vocExceeded,
        primary: {
          label: 'Estimated Accepted MPPT Power',
          textValue: `${r.acceptedWatts}`,
          unitSuffix: 'W',
          subLabel: 'Cold Voc Safety Check:',
          subValue: r.vocExceeded ? `OVER LIMIT (${r.stringColdVoc}V)` : `OK (${r.voltageHeadroomV}V margin)`,
          subTone: r.vocExceeded ? 'negative' : 'positive',
        },
        subKpis: [
          { label: 'Cold String Voc', value: `${r.stringColdVoc} V` },
          { label: 'Nominal Array', value: `${r.arrayNominalW} W`, note: `Clipped: ${r.clippedWatts} W` },
        ],
        rows: [
          { label: 'String Vmp / Array Imp', value: `${r.stringVmp} V / ${r.arrayImp} A` },
        ],
        alerts: r.vocExceeded ? [{ level: 'critical', text: 'Exceeding max Voc permanently damages MPPT charge controllers. Reduce panels in series!' }] : undefined,
      };
    },
  },

  'ac-voltage-drop-nec': {
    id: 'ac-voltage-drop-nec',
    iconName: 'cable',
    headerTitle: 'AC Voltage Drop & Wire Gauge Sizing (NEC Chapter 9)',
    headerSubtitle: 'Estimate single-phase or three-phase AC voltage drop and minimum conductor size for long feeder or branch runs.',
    safetyBanner: PV_SAFETY,
    exportTitle: 'AC Voltage Drop Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'phase', kind: 'toggle', label: 'System Phase', defaultValue: '1-phase', options: [
            { value: '1-phase', label: 'Single-Phase (K=2)' },
            { value: '3-phase', label: 'Three-Phase (√3)' },
          ] },
          { key: 'material', kind: 'toggle', label: 'Conductor Material', defaultValue: 'copper', options: [
            { value: 'copper', label: 'Copper' },
            { value: 'aluminum', label: 'Aluminum' },
          ] },
          { key: 'voltageV', kind: 'number', label: 'System Voltage', defaultValue: 240, min: 12, unitLabel: 'V' },
          { key: 'currentAmps', kind: 'number', label: 'Load Current', defaultValue: 40, min: 0.5, unitLabel: 'A' },
          { key: 'oneWayLengthFt', kind: 'number', label: 'One-Way Run Length', defaultValue: 120, min: 1, unitLabel: 'ft' },
          { key: 'wireSize', kind: 'select', label: 'Selected Wire Size', defaultValue: '6 AWG', options: WIRE_SIZES },
          { key: 'targetMaxDropPct', kind: 'percent', label: 'Target Max Drop (%)', hint: 'NEC recommends 3% branch / 5% total', defaultValue: 3, max: 15, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcAcVoltageDrop({
        phase: str(v, 'phase') === '3-phase' ? '3-phase' : '1-phase',
        material: str(v, 'material') === 'aluminum' ? 'aluminum' : 'copper',
        voltageV: num(v, 'voltageV'),
        currentAmps: num(v, 'currentAmps'),
        oneWayLengthFt: num(v, 'oneWayLengthFt'),
        wireSize: str(v, 'wireSize'),
        targetMaxDropPct: num(v, 'targetMaxDropPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.meetsTarget,
        primary: {
          label: 'Voltage Drop Percentage',
          textValue: `${r.voltageDropPct}`,
          unitSuffix: '%',
          subLabel: 'Voltage Drop / Load End:',
          subValue: `${r.voltageDropV} V (${r.endVoltageV} V at load)`,
          subTone: r.meetsTarget ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Min Size for Target', value: r.recommendedSize },
          { label: 'Conductor Heat Loss', value: `${r.powerLossWatts} W` },
        ],
        alerts: !r.meetsTarget ? [{ level: 'warning', text: 'Exceeds target voltage drop. Upsize wire gauge and independently confirm NEC 310.16 ampacity.' }] : undefined,
      };
    },
  },

  'solar-battery-rebates-srec-net-cost': {
    id: 'solar-battery-rebates-srec-net-cost',
    iconName: 'percent',
    headerTitle: 'Solar + Battery Net Cost After Rebates & SRECs',
    headerSubtitle: 'Stack state rebates, utility battery incentives, confirmed tax credits, and multi-year SREC revenue.',
    exportTitle: 'Solar Net Cost & Incentives',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'grossSystemCost', kind: 'currency', label: 'Gross Installed Cost ($)', defaultValue: 34000 },
          { key: 'stateRebateDollars', kind: 'currency', label: 'State Rebate ($)', defaultValue: 2000 },
          { key: 'utilityBatteryRebate', kind: 'currency', label: 'Utility Battery Incentive ($)', defaultValue: 3000 },
          { key: 'userConfirmedFederalCreditPct', kind: 'percent', label: 'Confirmed Tax Credit (%)', hint: 'Enter 0% unless eligible (e.g., commercial 48E)', defaultValue: 0, max: 70 },
          { key: 'annualGenerationMwh', kind: 'number', label: 'Annual Generation', defaultValue: 10.5, min: 0, unitLabel: 'MWh/yr' },
          { key: 'srecPricePerMwh', kind: 'currency', label: 'SREC Price ($/MWh)', defaultValue: 40 },
          { key: 'srecYears', kind: 'number', label: 'SREC Term', defaultValue: 10, min: 0, max: 20, step: 1, unitLabel: 'yrs', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcSolarNetCostIncentives({
        grossSystemCost: num(v, 'grossSystemCost'),
        stateRebateDollars: num(v, 'stateRebateDollars'),
        utilityBatteryRebate: num(v, 'utilityBatteryRebate'),
        userConfirmedFederalCreditPct: num(v, 'userConfirmedFederalCreditPct'),
        annualGenerationMwh: num(v, 'annualGenerationMwh'),
        srecPricePerMwh: num(v, 'srecPricePerMwh'),
        srecYears: num(v, 'srecYears'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Effective Net Cost After SRECs',
          currencyValue: r.effectiveNetAfterSrecs,
          subLabel: 'Total Stacked Incentives:',
          subValue: `${formatCurrency(r.totalIncentives)} (${formatPercent(r.effectiveDiscountPct)})`,
          subTone: 'positive',
        },
        subKpis: [
          { label: 'Net Upfront Cost', value: formatCurrency(r.netUpfrontCost) },
          { label: 'Cumulative SRECs', value: formatCurrency(r.totalSrecRevenue) },
        ],
        rows: [
          { label: 'After Direct State/Utility Rebates', value: formatCurrency(r.afterDirectRebates) },
          { label: 'Confirmed Tax Credit Dollars', value: formatCurrency(r.federalCreditDollars) },
        ],
        exportAssumptions: ['Tax credits are never auto-applied. Verify current IRS eligibility and state SREC program rules before contracting.'],
      };
    },
  },

  'utility-demand-charge-peak-shaving': {
    id: 'utility-demand-charge-peak-shaving',
    iconName: 'trending',
    headerTitle: 'Utility Demand-Charge Peak Shaving Battery',
    headerSubtitle: 'Estimate monthly peak-demand kW shaved, annual commercial bill savings, and simple payback.',
    exportTitle: 'Peak Shaving Battery Payback',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'baselinePeakKw', kind: 'number', label: 'Baseline Monthly Peak', defaultValue: 65, min: 1, unitLabel: 'kW' },
          { key: 'batteryMaxPowerKw', kind: 'number', label: 'Battery Inverter Max Power', defaultValue: 25, min: 1, unitLabel: 'kW' },
          { key: 'batteryUsableKwh', kind: 'number', label: 'Usable Battery Capacity', defaultValue: 60, min: 1, unitLabel: 'kWh' },
          { key: 'spikeDurationHours', kind: 'number', label: 'Peak Spike Duration', defaultValue: 2, min: 0.25, max: 12, unitLabel: 'hrs' },
          { key: 'monthlyDemandRatePerKw', kind: 'currency', label: 'Demand Charge ($/kW-mo)', defaultValue: 22 },
          { key: 'batterySystemCost', kind: 'currency', label: 'Net Installed Battery Cost ($)', defaultValue: 48000 },
          { key: 'roundTripEffPct', kind: 'percent', label: 'Round-Trip Efficiency (%)', defaultValue: 90, min: 50, max: 100, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcDemandChargePeakShaving({
        baselinePeakKw: num(v, 'baselinePeakKw'),
        batteryMaxPowerKw: num(v, 'batteryMaxPowerKw'),
        batteryUsableKwh: num(v, 'batteryUsableKwh'),
        spikeDurationHours: num(v, 'spikeDurationHours'),
        monthlyDemandRatePerKw: num(v, 'monthlyDemandRatePerKw'),
        batterySystemCost: num(v, 'batterySystemCost'),
        roundTripEffPct: num(v, 'roundTripEffPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Annual Demand-Charge Savings',
          currencyValue: r.annualSavings,
          subLabel: 'Simple Payback:',
          subValue: r.simplePaybackYears > 0 ? `${r.simplePaybackYears} yrs` : 'N/A',
        },
        subKpis: [
          { label: 'Max Shaved Peak', value: `${r.maxShavedKw} kW`, note: `New peak: ${r.newPeakKw} kW` },
          { label: 'Monthly Savings', value: formatCurrency(r.monthlySavings) },
        ],
        rows: [
          { label: 'Energy-Limited Max kW', value: `${r.energyLimitedKw} kW` },
        ],
      };
    },
  },
};
