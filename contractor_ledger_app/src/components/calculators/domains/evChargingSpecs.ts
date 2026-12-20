import { formatCurrency, formatPercent } from '../../../lib/financial/formatters';
import { num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcColdWeatherEvLoss,
  calcDcfcTimePenalty,
  calcDualEvSplitter,
  calcEvContinuousLoadBreaker,
  calcEvLoadShedVsPanelUpgrade,
  calcExcessSolarEvThreshold,
  calcLevel1CommuteRecovery,
  calcPhevGasVsPublicL2,
  calcTouEvWindow,
  calcV2hOutageRuntime,
} from '../../../lib/calculators/domains/evCharging';

const NEC_SAFETY = {
  title: 'Preliminary Planning Estimate — Licensed Electrician Required',
  points: [
    'Electrical load, breaker, and wire sizing outputs are educational planning estimates only — not NEC-certified or permit-ready.',
    'Confirm equipment ratings, adopted NEC edition (2020/2023/2026), and local AHJ rules with a licensed electrician before installation.',
  ],
};

export const EV_CHARGING_SPECS: Record<string, CalculatorSpec> = {
  'ev-load-shed-vs-panel-upgrade': {
    id: 'ev-load-shed-vs-panel-upgrade',
    iconName: 'zap',
    headerTitle: 'EV Load-Shedding Device vs. 200A Panel Upgrade ROI',
    headerSubtitle: 'Compare upfront capex, maintenance, and present-value savings of an Energy Management System vs. a full 200A service upgrade.',
    safetyBanner: NEC_SAFETY,
    exportTitle: 'EV Load-Shedding vs. 200A Panel Upgrade ROI',
    exportMode: 'planning',
    sections: [
      {
        title: 'Upfront Cost Comparison',
        fields: [
          { key: 'loadShedDeviceCost', kind: 'currency', label: 'Load-Shedding Device Cost ($)', defaultValue: 950 },
          { key: 'loadShedInstallCost', kind: 'currency', label: 'EMS Installation Labor ($)', defaultValue: 750 },
          { key: 'panelUpgradeCost', kind: 'currency', label: '200A Panel Upgrade Quote ($)', defaultValue: 3800 },
          { key: 'utilityServiceUpgradeCost', kind: 'currency', label: 'Utility Trench / Meter Base ($)', defaultValue: 1200 },
        ],
      },
      {
        title: 'Ownership & Discount Assumptions',
        fields: [
          { key: 'annualMaintenanceDiff', kind: 'currency', label: 'Annual EMS Subscription / Maint. ($/yr)', defaultValue: 0 },
          { key: 'evFutureAddOnsAvoidedValue', kind: 'currency', label: 'Value of Future Capacity (Heat Pump/ADU)', hint: 'Optional credit toward 200A upgrade', defaultValue: 0 },
          { key: 'discountRatePct', kind: 'percent', label: 'Discount Rate (%)', defaultValue: 5, max: 30 },
          { key: 'horizonYears', kind: 'number', label: 'Ownership Horizon', defaultValue: 10, min: 1, max: 40, step: 1, unitLabel: 'yrs' },
        ],
      },
    ],
    compute: v => {
      const r = calcEvLoadShedVsPanelUpgrade({
        loadShedDeviceCost: num(v, 'loadShedDeviceCost'),
        loadShedInstallCost: num(v, 'loadShedInstallCost'),
        panelUpgradeCost: num(v, 'panelUpgradeCost'),
        utilityServiceUpgradeCost: num(v, 'utilityServiceUpgradeCost'),
        annualMaintenanceDiff: num(v, 'annualMaintenanceDiff'),
        discountRatePct: num(v, 'discountRatePct'),
        horizonYears: num(v, 'horizonYears'),
        evFutureAddOnsAvoidedValue: num(v, 'evFutureAddOnsAvoidedValue'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: r.netBenefitVsPanel < 0,
        primary: {
          label: 'Net Benefit: Load-Shedding vs. 200A Upgrade',
          currencyValue: r.netBenefitVsPanel,
          subLabel: 'Recommendation:',
          subValue: r.recommendation,
          subTone: r.netBenefitVsPanel >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Load-Shed Upfront', value: formatCurrency(r.loadShedUpfront) },
          { label: '200A Panel Upfront', value: formatCurrency(r.panelUpfront) },
        ],
        rows: [
          { label: 'Gross Capex Savings', value: formatCurrency(r.grossCapexSavings) },
          { label: 'Present Value of Savings', value: formatCurrency(r.pvSavings), bold: true },
          { label: 'Simple Annualized Return', value: formatPercent(r.simpleAnnualizedRoiPct) },
        ],
        exportAssumptions: ['Compare actual licensed contractor quotes before choosing between NEC 625.42 EMS and a service upgrade.'],
      };
    },
  },

  'cold-weather-ev-charging-loss': {
    id: 'cold-weather-ev-charging-loss',
    iconName: 'activity',
    headerTitle: 'Cold-Weather EV Charging & Preconditioning Loss',
    headerSubtitle: 'Estimate wall-to-battery energy loss, preconditioning kWh, cold range, and real charging cost per 100 winter miles.',
    exportTitle: 'Cold-Weather EV Charging Loss',
    exportMode: 'planning',
    sections: [
      {
        title: 'Vehicle & Session Parameters',
        fields: [
          { key: 'batteryCapacityKwh', kind: 'number', label: 'Usable Battery Size', defaultValue: 75, min: 1, unitLabel: 'kWh' },
          { key: 'chargerPowerKw', kind: 'number', label: 'EVSE Wall Power', defaultValue: 9.6, min: 0.5, unitLabel: 'kW' },
          { key: 'startSocPct', kind: 'percent', label: 'Starting SOC (%)', defaultValue: 20, max: 100 },
          { key: 'targetSocPct', kind: 'percent', label: 'Target SOC (%)', defaultValue: 80, max: 100 },
        ],
      },
      {
        title: 'Cold Weather & Efficiency',
        fields: [
          { key: 'ambientTempF', kind: 'number', label: 'Ambient Temperature', defaultValue: 20, min: -40, max: 120, unitLabel: '°F' },
          { key: 'baseEfficiencyPct', kind: 'percent', label: 'Mild-Weather Charge Eff. (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'preconditionMinutes', kind: 'number', label: 'Cabin/Pack Preconditioning', defaultValue: 20, min: 0, unitLabel: 'min' },
          { key: 'preconditionPowerKw', kind: 'number', label: 'Precondition Power Draw', defaultValue: 3.5, min: 0, unitLabel: 'kW' },
          { key: 'rangeLossPct', kind: 'percent', label: 'Winter Driving Range Loss (%)', defaultValue: 25, max: 75 },
          { key: 'baseMilesPerKwh', kind: 'number', label: 'Mild-Weather Efficiency', defaultValue: 3.5, min: 0.5, unitLabel: 'mi/kWh' },
          { key: 'electricityRatePerKwh', kind: 'currency', label: 'Electricity Rate ($/kWh)', defaultValue: 0.16, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcColdWeatherEvLoss({
        batteryCapacityKwh: num(v, 'batteryCapacityKwh'),
        startSocPct: num(v, 'startSocPct'),
        targetSocPct: num(v, 'targetSocPct'),
        chargerPowerKw: num(v, 'chargerPowerKw'),
        baseEfficiencyPct: num(v, 'baseEfficiencyPct'),
        ambientTempF: num(v, 'ambientTempF'),
        preconditionMinutes: num(v, 'preconditionMinutes'),
        preconditionPowerKw: num(v, 'preconditionPowerKw'),
        rangeLossPct: num(v, 'rangeLossPct'),
        baseMilesPerKwh: num(v, 'baseMilesPerKwh'),
        electricityRatePerKwh: num(v, 'electricityRatePerKwh'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total Wall Energy Drawn',
          textValue: `${r.totalWallKwh}`,
          unitSuffix: 'kWh',
          subLabel: 'Estimated Session Cost:',
          subValue: formatCurrency(r.sessionCost),
        },
        subKpis: [
          { label: 'Total Energy Loss', value: `${r.totalLossKwh} kWh`, note: `Eff: ${r.effectiveEffPct}%` },
          { label: 'Winter Range Added', value: `${r.coldRangeMiles} mi`, note: `${formatCurrency(r.costPer100ColdMiles)} / 100 mi` },
        ],
        rows: [
          { label: 'Energy Stored in Battery Pack', value: `${r.energyToPackKwh} kWh` },
          { label: 'Cold-Weather Efficiency Penalty', value: `-${r.coldPenaltyPct}%` },
          { label: 'Preconditioning Wall Energy', value: `${r.preconditionWallKwh} kWh` },
          { label: 'Estimated Total Time', value: `${r.chargeHours} hrs`, bold: true },
        ],
        exportAssumptions: ['Cold-weather losses vary heavily by EV heat pump vs. resistive cabin/battery heater design.'],
      };
    },
  },

  'level-1-commute-recovery': {
    id: 'level-1-commute-recovery',
    iconName: 'battery',
    headerTitle: 'Level 1 (120V) Daily Commute Recovery',
    headerSubtitle: 'Check whether a standard 120V 15A or 20A household outlet covers your daily round-trip commute overnight.',
    exportTitle: 'Level 1 Commute Recovery',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'dailyCommuteMiles', kind: 'number', label: 'Daily Commute Distance', defaultValue: 40, min: 1, unitLabel: 'mi' },
          { key: 'milesPerKwh', kind: 'number', label: 'Vehicle Efficiency', defaultValue: 3.4, min: 0.5, unitLabel: 'mi/kWh' },
          { key: 'circuitAmps', kind: 'select', label: 'Continuous L1 Amps', defaultValue: '12', options: [
            { value: '12', label: '12A (15A circuit, 80% rule)' },
            { value: '16', label: '16A (20A circuit, 80% rule)' },
            { value: '8', label: '8A (shared/reduced setting)' },
          ] },
          { key: 'voltageV', kind: 'number', label: 'Outlet Voltage', defaultValue: 120, min: 100, max: 130, unitLabel: 'V' },
          { key: 'chargingEfficiencyPct', kind: 'percent', label: 'L1 Charging Efficiency (%)', defaultValue: 82, min: 50, max: 100 },
          { key: 'overnightPlugHours', kind: 'number', label: 'Overnight Plug-In Hours', defaultValue: 12, min: 1, max: 24, unitLabel: 'hrs' },
          { key: 'electricityRatePerKwh', kind: 'currency', label: 'Electricity Rate ($/kWh)', defaultValue: 0.16, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcLevel1CommuteRecovery({
        dailyCommuteMiles: num(v, 'dailyCommuteMiles'),
        milesPerKwh: num(v, 'milesPerKwh'),
        circuitAmps: Number(str(v, 'circuitAmps')) || 12,
        voltageV: num(v, 'voltageV'),
        chargingEfficiencyPct: num(v, 'chargingEfficiencyPct'),
        overnightPlugHours: num(v, 'overnightPlugHours'),
        electricityRatePerKwh: num(v, 'electricityRatePerKwh'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.coversDailyCommute,
        primary: {
          label: 'Overnight Range Recovered',
          textValue: `${r.recoveredMiles}`,
          unitSuffix: 'mi',
          subLabel: 'Daily Surplus / Shortfall:',
          subValue: `${r.dailySurplusMiles >= 0 ? '+' : ''}${r.dailySurplusMiles} mi`,
          subTone: r.coversDailyCommute ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Charge Speed', value: `${r.milesPerHour} mi/hr`, note: `${r.kwWall} kW wall` },
          { label: 'Hours Needed', value: `${r.hoursNeeded} hrs`, note: `${r.neededWallKwh} kWh wall` },
        ],
        rows: [
          { label: 'Est. Monthly Commute Cost (22 days)', value: formatCurrency(r.monthlyCost), bold: true },
        ],
        alerts: !r.coversDailyCommute ? [{ level: 'warning', text: 'Overnight L1 window falls short of your daily commute. Consider Level 2 charging.' }] : undefined,
        exportAssumptions: ['NEC requires continuous loads on 120V outlets not to exceed 80% of breaker rating (12A on 15A, 16A on 20A).'],
      };
    },
  },

  'tou-ev-charging-window': {
    id: 'tou-ev-charging-window',
    iconName: 'clock',
    headerTitle: 'Time-of-Use (TOU) Super-Off-Peak EV Window',
    headerSubtitle: 'See whether your EVSE finishes inside the utility super-off-peak window and quantify annual peak-spillover cost.',
    exportTitle: 'TOU Super-Off-Peak EV Charging',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'dailyEnergyNeededKwh', kind: 'number', label: 'Daily Battery Energy Needed', defaultValue: 18, min: 1, unitLabel: 'kWh' },
          { key: 'chargerPowerKw', kind: 'number', label: 'Charger Power', defaultValue: 7.7, min: 1, unitLabel: 'kW' },
          { key: 'chargingEfficiencyPct', kind: 'percent', label: 'Charging Efficiency (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'windowHours', kind: 'number', label: 'Super-Off-Peak Window', defaultValue: 6, min: 0.5, max: 24, unitLabel: 'hrs' },
          { key: 'superOffPeakRate', kind: 'currency', label: 'Super-Off-Peak Rate ($/kWh)', defaultValue: 0.08 },
          { key: 'peakRate', kind: 'currency', label: 'Peak / Mid-Peak Rate ($/kWh)', defaultValue: 0.34 },
          { key: 'drivingDaysPerYear', kind: 'number', label: 'Charging Days / Year', defaultValue: 260, min: 1, max: 366, step: 1, unitLabel: 'days', colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcTouEvWindow({
        dailyEnergyNeededKwh: num(v, 'dailyEnergyNeededKwh'),
        chargerPowerKw: num(v, 'chargerPowerKw'),
        chargingEfficiencyPct: num(v, 'chargingEfficiencyPct'),
        windowHours: num(v, 'windowHours'),
        superOffPeakRate: num(v, 'superOffPeakRate'),
        peakRate: num(v, 'peakRate'),
        drivingDaysPerYear: num(v, 'drivingDaysPerYear'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.windowFits100Pct,
        primary: {
          label: 'Annual Savings vs. All-Peak Charging',
          currencyValue: r.annualSavings,
          subLabel: 'Fits Window 100%:',
          subValue: r.windowFits100Pct ? 'Yes' : `No (${r.spilloverPeakKwh} kWh spillover)`,
          subTone: r.windowFits100Pct ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Annual TOU Cost', value: formatCurrency(r.annualTouCost) },
          { label: 'Min. Charger kW', value: `${r.minKwToFit} kW`, note: 'To fit window' },
        ],
        rows: [
          { label: 'Wall kWh Needed / Day', value: `${r.wallKwhNeeded} kWh` },
          { label: 'Off-Peak / Spillover Split', value: `${r.offPeakKwh} / ${r.spilloverPeakKwh} kWh` },
          { label: 'Daily TOU Cost / Savings', value: `${formatCurrency(r.dailyTouCost)} / +${formatCurrency(r.dailySavings)}` },
        ],
      };
    },
  },

  'dual-ev-circuit-splitter': {
    id: 'dual-ev-circuit-splitter',
    iconName: 'zap',
    headerTitle: 'Dual-EV Charger Circuit Splitter & Queue Time',
    headerSubtitle: 'Compare dynamic 50/50 load sharing vs. sequential queuing on one shared 240V EV branch circuit.',
    safetyBanner: NEC_SAFETY,
    exportTitle: 'Dual-EV Circuit Splitter Plan',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'mode', kind: 'toggle', label: 'Sharing Mode', defaultValue: 'dynamic-split', options: [
            { value: 'dynamic-split', label: 'Dynamic 50/50 Split' },
            { value: 'sequential-queue', label: 'Sequential Queue' },
          ] },
          { key: 'ev1KwhNeeded', kind: 'number', label: 'EV #1 Energy Needed', defaultValue: 20, min: 0, unitLabel: 'kWh' },
          { key: 'ev2KwhNeeded', kind: 'number', label: 'EV #2 Energy Needed', defaultValue: 25, min: 0, unitLabel: 'kWh' },
          { key: 'circuitAmps', kind: 'select', label: 'Shared Breaker Size', defaultValue: '50', options: [
            { value: '30', label: '30A Breaker (24A cont.)' },
            { value: '40', label: '40A Breaker (32A cont.)' },
            { value: '50', label: '50A Breaker (40A cont.)' },
            { value: '60', label: '60A Breaker (48A cont.)' },
          ] },
          { key: 'voltageV', kind: 'number', label: 'Service Voltage', defaultValue: 240, min: 200, max: 250, unitLabel: 'V' },
          { key: 'efficiencyPct', kind: 'percent', label: 'Charge Efficiency (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'availableWindowHours', kind: 'number', label: 'Overnight Window', defaultValue: 10, min: 1, max: 24, unitLabel: 'hrs' },
        ],
      },
    ],
    compute: v => {
      const r = calcDualEvSplitter({
        ev1KwhNeeded: num(v, 'ev1KwhNeeded'),
        ev2KwhNeeded: num(v, 'ev2KwhNeeded'),
        circuitAmps: Number(str(v, 'circuitAmps')) || 50,
        voltageV: num(v, 'voltageV'),
        efficiencyPct: num(v, 'efficiencyPct'),
        mode: str(v, 'mode') === 'sequential-queue' ? 'sequential-queue' : 'dynamic-split',
        availableWindowHours: num(v, 'availableWindowHours'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.bothCompleteInWindow,
        primary: {
          label: 'Total Time for Both EVs',
          textValue: `${r.totalHours}`,
          unitSuffix: 'hrs',
          subLabel: 'Fits Overnight Window:',
          subValue: r.bothCompleteInWindow ? 'Yes' : `Short ${r.shortfallKwh} kWh`,
          subTone: r.bothCompleteInWindow ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'EV #1 Finishes', value: `${r.ev1FinishHrs} hrs` },
          { label: 'EV #2 Finishes', value: `${r.ev2FinishHrs} hrs` },
        ],
        rows: [
          { label: 'Continuous Circuit Capacity (80%)', value: `${r.continuousAmps} A (${r.fullKw} kW)` },
          { label: 'Per-EV Split Power', value: `${r.sharedPerCarKw} kW each` },
        ],
      };
    },
  },

  'ev-continuous-load-breaker-wire': {
    id: 'ev-continuous-load-breaker-wire',
    iconName: 'cable',
    headerTitle: 'EV Continuous Load (80% Rule) Breaker & Wire Derating',
    headerSubtitle: 'Apply NEC 625.41 (125% continuous load factor) plus ambient and bundle derating for preliminary wire screening.',
    safetyBanner: NEC_SAFETY,
    exportTitle: 'EV Continuous Load Breaker & Wire',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'chargerContinuousAmps', kind: 'number', label: 'EVSE Continuous Output', defaultValue: 48, min: 8, max: 100, unitLabel: 'A' },
          { key: 'voltageV', kind: 'number', label: 'Circuit Voltage', defaultValue: 240, min: 110, max: 250, unitLabel: 'V' },
          { key: 'wiringType', kind: 'toggle', label: 'Cable Insulation Column', defaultValue: 'thhn-75', options: [
            { value: 'thhn-75', label: 'THHN / Conduit (75°C)' },
            { value: 'nm-60', label: 'NM-B Romex (60°C)' },
          ] },
          { key: 'ambientDerateFactor', kind: 'number', label: 'Ambient Temp Factor', hint: '1.00 up to 30°C (86°F)', defaultValue: 1, min: 0.3, max: 1.1, step: 0.01 },
          { key: 'bundleDerateFactor', kind: 'number', label: 'Bundle / Conduit Factor', hint: '1.00 for ≤3 CCC; 0.80 for 4–6', defaultValue: 1, min: 0.35, max: 1, step: 0.05 },
        ],
      },
    ],
    compute: v => {
      const r = calcEvContinuousLoadBreaker({
        chargerContinuousAmps: num(v, 'chargerContinuousAmps'),
        voltageV: num(v, 'voltageV'),
        wiringType: str(v, 'wiringType') === 'nm-60' ? 'nm-60' : 'thhn-75',
        ambientDerateFactor: num(v, 'ambientDerateFactor'),
        bundleDerateFactor: num(v, 'bundleDerateFactor'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Minimum Standard Breaker (125% Rule)',
          textValue: `${r.breakerAmps}`,
          unitSuffix: 'A',
          subLabel: 'Preliminary Copper Size:',
          subValue: r.recommendedWire,
        },
        subKpis: [
          { label: '125% Required Amps', value: `${r.requiredMinAmps} A` },
          { label: 'EVSE Power Output', value: `${r.evseKw} kW` },
        ],
        rows: [
          { label: 'Base Table Ampacity Required', value: `${r.requiredBaseTableAmps} A` },
          { label: 'Derated Selected Wire Ampacity', value: r.deratedAmpacity > 0 ? `${r.deratedAmpacity} A` : 'Check AHJ' },
        ],
        exportAssumptions: ['NEC 625.41 treats EVSE as a continuous load (125%). Check terminal temperature rating (NEC 110.14(C)) and voltage drop.'],
      };
    },
  },

  'phev-gas-vs-public-l2-breakeven': {
    id: 'phev-gas-vs-public-l2-breakeven',
    iconName: 'percent',
    headerTitle: 'PHEV Gas vs. Public Level 2 Charging Breakeven',
    headerSubtitle: 'Compare per-mile cost of gasoline versus metered ($/kWh) or timed ($/hr) public Level 2 stations including idle fees.',
    exportTitle: 'PHEV Gas vs. Public L2 Breakeven',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'gasPricePerGal', kind: 'currency', label: 'Gasoline Price ($/gal)', defaultValue: 3.60 },
          { key: 'phevGasMpg', kind: 'number', label: 'PHEV Hybrid MPG', defaultValue: 42, min: 5, unitLabel: 'MPG' },
          { key: 'evMilesPerKwh', kind: 'number', label: 'EV Efficiency', defaultValue: 3.3, min: 0.5, unitLabel: 'mi/kWh' },
          { key: 'publicL2Mode', kind: 'toggle', label: 'Station Billing Model', defaultValue: 'per-kwh', options: [
            { value: 'per-kwh', label: 'Per kWh ($/kWh)' },
            { value: 'per-hour', label: 'Per Hour ($/hr)' },
          ] },
          { key: 'publicRate', kind: 'currency', label: 'Public Station Rate', defaultValue: 0.35 },
          { key: 'sessionIdleFee', kind: 'currency', label: 'Session / Idle Fee ($)', defaultValue: 0 },
          { key: 'sessionKwh', kind: 'number', label: 'Battery Energy Added', defaultValue: 14, min: 1, unitLabel: 'kWh' },
          { key: 'chargerPowerKw', kind: 'number', label: 'Onboard Charger Limit', defaultValue: 3.7, min: 1, unitLabel: 'kW' },
          { key: 'chargingEfficiencyPct', kind: 'percent', label: 'Charging Efficiency (%)', defaultValue: 88, min: 50, max: 100, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcPhevGasVsPublicL2({
        gasPricePerGal: num(v, 'gasPricePerGal'),
        phevGasMpg: num(v, 'phevGasMpg'),
        evMilesPerKwh: num(v, 'evMilesPerKwh'),
        publicL2Mode: str(v, 'publicL2Mode') === 'per-hour' ? 'per-hour' : 'per-kwh',
        publicRate: num(v, 'publicRate'),
        sessionIdleFee: num(v, 'sessionIdleFee'),
        sessionKwh: num(v, 'sessionKwh'),
        chargerPowerKw: num(v, 'chargerPowerKw'),
        chargingEfficiencyPct: num(v, 'chargingEfficiencyPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Cheaper Option Right Now',
          textValue: r.cheaperOption,
          subLabel: 'Breakeven Public L2 Rate:',
          subValue: `${formatCurrency(r.breakevenPerKwh)}/kWh (${formatCurrency(r.breakevenPerHour)}/hr)`,
        },
        subKpis: [
          { label: 'Gas Cost / Mile', value: `$${r.gasCostPerMile.toFixed(3)}` },
          { label: 'Public L2 / Mile', value: `$${r.evCostPerMile.toFixed(3)}` },
        ],
        rows: [
          { label: 'Total Session Bill', value: formatCurrency(r.totalPublicCost) },
          { label: 'EV Miles Added', value: `${r.evMilesAdded} mi` },
          { label: 'Savings per 100 Miles (EV vs Gas)', value: formatCurrency(r.costPer100MilesDiff), bold: true, tone: r.costPer100MilesDiff >= 0 ? 'positive' : 'negative' },
        ],
      };
    },
  },

  'dcfc-time-penalty-calculator': {
    id: 'dcfc-time-penalty-calculator',
    iconName: 'clock',
    headerTitle: 'DC Fast Charging 10%–80% vs. 80%–100% Time Penalty',
    headerSubtitle: 'Quantify the charging-curve slowdown above 80% SOC so you can plan faster road-trip stops.',
    exportTitle: 'DCFC 10–80% vs. 80–100% Comparison',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'batteryCapacityKwh', kind: 'number', label: 'Usable Battery Pack', defaultValue: 80, min: 10, unitLabel: 'kWh' },
          { key: 'epaRangeMiles', kind: 'number', label: 'EPA Full Range', defaultValue: 300, min: 50, unitLabel: 'mi' },
          { key: 'avgKw10to80', kind: 'number', label: 'Avg Power (10%→80%)', defaultValue: 130, min: 20, unitLabel: 'kW' },
          { key: 'avgKw80to100', kind: 'number', label: 'Avg Power (80%→100%)', defaultValue: 32, min: 5, unitLabel: 'kW' },
          { key: 'highwayEfficiencyFactorPct', kind: 'percent', label: 'Highway Range Factor (%)', hint: 'Typical 70 mph = 80–90% of EPA', defaultValue: 85, min: 40, max: 110 },
          { key: 'dcfcRatePerKwh', kind: 'currency', label: 'DCFC Rate ($/kWh)', defaultValue: 0.48 },
        ],
      },
    ],
    compute: v => {
      const r = calcDcfcTimePenalty({
        batteryCapacityKwh: num(v, 'batteryCapacityKwh'),
        avgKw10to80: num(v, 'avgKw10to80'),
        avgKw80to100: num(v, 'avgKw80to100'),
        epaRangeMiles: num(v, 'epaRangeMiles'),
        dcfcRatePerKwh: num(v, 'dcfcRatePerKwh'),
        highwayEfficiencyFactorPct: num(v, 'highwayEfficiencyFactorPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Time Penalty Ratio (80→100% vs 10→80%)',
          textValue: `${r.penaltyRatio}×`,
          unitSuffix: 'slower',
          subLabel: 'Extra Stop Time (80→100%):',
          subValue: `${r.min80to100} min`,
        },
        subKpis: [
          { label: '10% → 80% Stop', value: `${r.min10to80} min`, note: `${r.milesPerMin10to80} mi/min` },
          { label: '80% → 100% Tail', value: `${r.min80to100} min`, note: `${r.milesPerMin80to100} mi/min` },
        ],
        rows: [
          { label: 'Total 10% → 100% Time', value: `${r.totalMin10to100} min`, bold: true },
          { label: 'Cost of Top 20% (80→100%)', value: formatCurrency(r.extraCost80to100) },
        ],
      };
    },
  },

  'v2h-outage-runtime-reserve': {
    id: 'v2h-outage-runtime-reserve',
    iconName: 'battery',
    headerTitle: 'V2H Bidirectional Outage Runtime & Reserve',
    headerSubtitle: 'Estimate multi-day home backup autonomy from your EV battery while keeping a driving reserve margin.',
    safetyBanner: NEC_SAFETY,
    exportTitle: 'V2H Outage Runtime Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'evBatteryKwh', kind: 'number', label: 'EV Usable Battery Size', defaultValue: 98, min: 10, unitLabel: 'kWh' },
          { key: 'currentSocPct', kind: 'percent', label: 'Starting EV SOC (%)', defaultValue: 85, max: 100 },
          { key: 'reserveSocPct', kind: 'percent', label: 'Driving Reserve Kept (%)', defaultValue: 20, max: 95 },
          { key: 'inverterEfficiencyPct', kind: 'percent', label: 'Bidirectional Inverter Eff. (%)', defaultValue: 90, min: 50, max: 100 },
          { key: 'averageHomeLoadKw', kind: 'number', label: 'Avg Critical Home Load', defaultValue: 1.2, min: 0.1, unitLabel: 'kW' },
          { key: 'dailySolarRechargeKwh', kind: 'number', label: 'Daily Solar Recharge', hint: 'Optional rooftop offset during outage', defaultValue: 8, min: 0, unitLabel: 'kWh/day' },
        ],
      },
    ],
    compute: v => {
      const r = calcV2hOutageRuntime({
        evBatteryKwh: num(v, 'evBatteryKwh'),
        currentSocPct: num(v, 'currentSocPct'),
        reserveSocPct: num(v, 'reserveSocPct'),
        inverterEfficiencyPct: num(v, 'inverterEfficiencyPct'),
        averageHomeLoadKw: num(v, 'averageHomeLoadKw'),
        dailySolarRechargeKwh: num(v, 'dailySolarRechargeKwh'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Backup Runtime (No Solar)',
          textValue: `${r.daysNoSolar}`,
          unitSuffix: 'days',
          subLabel: 'Hours at Avg Load:',
          subValue: `${r.runtimeHoursNoSolar} hrs`,
        },
        subKpis: [
          { label: 'Deliverable AC Energy', value: `${r.acDeliverableKwh} kWh`, note: `${r.usableSocPct}% SOC span` },
          { label: 'With Solar Offset', value: r.selfSustainingWithSolar ? 'Self-Sustaining' : `${r.daysWithSolar} days` },
        ],
        rows: [
          { label: 'Daily Home Consumption', value: `${r.dailyHomeDemandKwh} kWh/day` },
        ],
      };
    },
  },

  'excess-solar-ev-charging-threshold': {
    id: 'excess-solar-ev-charging-threshold',
    iconName: 'zap',
    headerTitle: 'Excess-Solar-Only EV Charging Threshold',
    headerSubtitle: 'Find the minimum solar surplus (kW) required to start J1772/NACS charging (typically 6A) without pulling from the grid.',
    exportTitle: 'Excess-Solar EV Threshold',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'solarArrayKwDc', kind: 'number', label: 'Solar Array DC Size', defaultValue: 8, min: 1, unitLabel: 'kW' },
          { key: 'dcToAcRatioPct', kind: 'percent', label: 'Typical Peak AC Output (%)', defaultValue: 80, min: 40, max: 100 },
          { key: 'homeBaseLoadKw', kind: 'number', label: 'Midday Home Base Load', defaultValue: 1.5, min: 0, unitLabel: 'kW' },
          { key: 'evVoltageV', kind: 'number', label: 'EVSE Voltage', defaultValue: 240, min: 120, max: 250, unitLabel: 'V' },
          { key: 'evMinStartAmps', kind: 'number', label: 'Minimum EV Start Current', hint: 'J1772 minimum is typically 6A', defaultValue: 6, min: 4, max: 16, unitLabel: 'A' },
          { key: 'evMaxAmps', kind: 'number', label: 'Max EVSE Current', defaultValue: 40, min: 6, max: 80, unitLabel: 'A' },
          { key: 'sunHoursAboveThreshold', kind: 'number', label: 'Daily Surplus Sun Hours', defaultValue: 4, min: 0, max: 14, unitLabel: 'hrs' },
          { key: 'evMilesPerKwh', kind: 'number', label: 'EV Efficiency', defaultValue: 3.5, min: 0.5, unitLabel: 'mi/kWh' },
          { key: 'chargingEfficiencyPct', kind: 'percent', label: 'Charge Efficiency (%)', defaultValue: 90, min: 50, max: 100, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcExcessSolarEvThreshold({
        solarArrayKwDc: num(v, 'solarArrayKwDc'),
        dcToAcRatioPct: num(v, 'dcToAcRatioPct'),
        homeBaseLoadKw: num(v, 'homeBaseLoadKw'),
        evVoltageV: num(v, 'evVoltageV'),
        evMinStartAmps: num(v, 'evMinStartAmps'),
        evMaxAmps: num(v, 'evMaxAmps'),
        sunHoursAboveThreshold: num(v, 'sunHoursAboveThreshold'),
        evMilesPerKwh: num(v, 'evMilesPerKwh'),
        chargingEfficiencyPct: num(v, 'chargingEfficiencyPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.meetsThreshold,
        primary: {
          label: 'Daily Free Solar Miles Added',
          textValue: `${r.dailyMilesAdded}`,
          unitSuffix: 'mi/day',
          subLabel: 'Threshold Met:',
          subValue: r.meetsThreshold ? `Yes (${r.usableEvAmps} A available)` : `No (need ${r.requiredSolarAcKw} kW AC)`,
          subTone: r.meetsThreshold ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Min EV Start Power', value: `${r.minEvStartKw} kW` },
          { label: 'Available Surplus', value: `${r.availableSurplusKw} kW` },
        ],
        rows: [
          { label: 'Solar AC Needed w/ Base Load', value: `${r.requiredSolarAcKw} kW` },
          { label: 'Daily Surplus Energy to EVSE', value: `${r.dailyWallKwh} kWh` },
        ],
      };
    },
  },
};
