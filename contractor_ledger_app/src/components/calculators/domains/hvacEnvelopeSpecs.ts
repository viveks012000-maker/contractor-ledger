import { formatCurrency } from '../../../lib/financial/formatters';
import { num, str, type CalculatorSpec } from '../../../lib/spec/types';
import {
  calcAtticInsulationBags,
  calcDuctworkFrictionRate,
  calcEconomicBalancePoint,
  calcElectricTankless,
  calcEnvelopeHeatLoss,
  calcErvHrvVentilation,
  calcManualJBlockLoad,
  calcMiniSplitRefrigerant,
  calcRadiantFloorHeating,
  calcSeer2Hspf2Savings,
} from '../../../lib/calculators/domains/hvacEnvelope';

const HVAC_NOTICE = {
  title: 'Preliminary HVAC Sizing Notice',
  points: [
    'These tools provide preliminary planning estimates — NOT official ACCA Manual J, Manual S, or Manual D engineering submittals.',
    'Refrigerant handling requires EPA Section 608 certification; electrical tankless circuits require licensed electrician verification.',
  ],
};

export const HVAC_ENVELOPE_SPECS: Record<string, CalculatorSpec> = {
  'gas-vs-heat-pump-balance-point': {
    id: 'gas-vs-heat-pump-balance-point',
    iconName: 'flame',
    headerTitle: 'Gas Furnace vs. Cold-Climate Heat Pump Balance Point',
    headerSubtitle: 'Find the outdoor temperature where heat pump heating cost crosses over your natural gas furnace cost per MMBtu.',
    exportTitle: 'Dual-Fuel Economic Balance Point',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'gasRatePerTherm', kind: 'currency', label: 'Natural Gas ($/therm)', defaultValue: 1.50 },
          { key: 'furnaceAfuePct', kind: 'percent', label: 'Furnace AFUE (%)', defaultValue: 80, min: 50, max: 99 },
          { key: 'electricityRatePerKwh', kind: 'currency', label: 'Electricity ($/kWh)', defaultValue: 0.16 },
          { key: 'hpCopAt47F', kind: 'number', label: 'Heat Pump COP @ 47°F', defaultValue: 3.8, min: 1, max: 6, step: 0.1 },
          { key: 'hpCopAt17F', kind: 'number', label: 'Heat Pump COP @ 17°F', defaultValue: 2.5, min: 1, max: 5, step: 0.1 },
          { key: 'hpCopAt5F', kind: 'number', label: 'Heat Pump COP @ 5°F', defaultValue: 1.85, min: 1, max: 4, step: 0.05 },
        ],
      },
    ],
    compute: v => {
      const r = calcEconomicBalancePoint({
        gasRatePerTherm: num(v, 'gasRatePerTherm'),
        furnaceAfuePct: num(v, 'furnaceAfuePct'),
        electricityRatePerKwh: num(v, 'electricityRatePerKwh'),
        hpCopAt47F: num(v, 'hpCopAt47F'),
        hpCopAt17F: num(v, 'hpCopAt17F'),
        hpCopAt5F: num(v, 'hpCopAt5F'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Economic Balance-Point Temp',
          textValue: r.economicBalanceTempF,
          subLabel: 'Breakeven COP vs. Gas:',
          subValue: `${r.breakevenCop} COP`,
        },
        subKpis: [
          { label: 'Gas Cost / MMBtu', value: formatCurrency(r.gasCostPerMmbtu) },
          { label: 'HP Cost @ 17°F', value: formatCurrency(r.hpCostPerMmbtu17F) },
        ],
        rows: [
          { label: 'Heat Pump Cost / MMBtu @ 47°F', value: formatCurrency(r.hpCostPerMmbtu47F) },
        ],
      };
    },
  },

  'ductwork-friction-rate-manual-d': {
    id: 'ductwork-friction-rate-manual-d',
    iconName: 'activity',
    headerTitle: 'Ductwork Friction Rate & Static Pressure (Manual D)',
    headerSubtitle: 'Calculate Available Static Pressure (ASP) and Friction Rate per 100 ft of Total Effective Length.',
    safetyBanner: HVAC_NOTICE,
    exportTitle: 'Manual D Friction Rate Check',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'blowerExternalStaticInWc', kind: 'number', label: 'Blower External Static', defaultValue: 0.50, min: 0.1, max: 1.5, step: 0.05, unitLabel: 'in. WC' },
          { key: 'coilLossInWc', kind: 'number', label: 'Evaporator Coil Loss', defaultValue: 0.18, min: 0, step: 0.01, unitLabel: 'in. WC' },
          { key: 'filterLossInWc', kind: 'number', label: 'Filter Pressure Drop', defaultValue: 0.10, min: 0, step: 0.01, unitLabel: 'in. WC' },
          { key: 'supplyDiffuserLossInWc', kind: 'number', label: 'Supply Register Loss', defaultValue: 0.03, min: 0, step: 0.01, unitLabel: 'in. WC' },
          { key: 'returnGrilleLossInWc', kind: 'number', label: 'Return Grille Loss', defaultValue: 0.03, min: 0, step: 0.01, unitLabel: 'in. WC' },
          { key: 'otherDeviceLossInWc', kind: 'number', label: 'Balancing / UV / Damper', defaultValue: 0, min: 0, step: 0.01, unitLabel: 'in. WC' },
          { key: 'totalEffectiveLengthFt', kind: 'number', label: 'Total Effective Length (TEL)', defaultValue: 220, min: 20, unitLabel: 'ft' },
          { key: 'airflowCfm', kind: 'number', label: 'Trunk Design Airflow', defaultValue: 1200, min: 50, unitLabel: 'CFM' },
        ],
      },
    ],
    compute: v => {
      const r = calcDuctworkFrictionRate({
        blowerExternalStaticInWc: num(v, 'blowerExternalStaticInWc'),
        coilLossInWc: num(v, 'coilLossInWc'),
        filterLossInWc: num(v, 'filterLossInWc'),
        supplyDiffuserLossInWc: num(v, 'supplyDiffuserLossInWc'),
        returnGrilleLossInWc: num(v, 'returnGrilleLossInWc'),
        otherDeviceLossInWc: num(v, 'otherDeviceLossInWc'),
        totalEffectiveLengthFt: num(v, 'totalEffectiveLengthFt'),
        airflowCfm: num(v, 'airflowCfm'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        isAlert: !r.withinManualDGuideline,
        primary: {
          label: 'Design Friction Rate',
          textValue: `${r.frictionRatePer100Ft}`,
          unitSuffix: 'in. WC / 100 ft',
          subLabel: 'Manual D Range (0.06–0.18):',
          subValue: r.withinManualDGuideline ? 'Within Range' : 'Outside Guideline',
          subTone: r.withinManualDGuideline ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Available Static (ASP)', value: `${r.availableStaticPressureInWc} in. WC` },
          { label: 'Est. Round Trunk Dia.', value: `${r.roughRoundTrunkIn}"` },
        ],
        rows: [
          { label: 'Total Component Losses', value: `${r.componentLossesInWc} in. WC` },
        ],
      };
    },
  },

  'mini-split-refrigerant-trim-charge': {
    id: 'mini-split-refrigerant-trim-charge',
    iconName: 'wrench',
    headerTitle: 'Mini-Split Multi-Zone Line-Set & Refrigerant Trim',
    headerSubtitle: 'Total multi-zone copper line-set length beyond factory pre-charge and estimate extra refrigerant ounces required.',
    safetyBanner: HVAC_NOTICE,
    exportTitle: 'Mini-Split Trim Charge Estimate',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'factoryPrechargeTotalFt', kind: 'number', label: 'Factory Pre-Charged Length', defaultValue: 98, min: 0, unitLabel: 'ft' },
          { key: 'ozPerExtraFt', kind: 'number', label: 'Manufacturer oz / Extra ft', hint: 'Check condenser install manual', defaultValue: 0.22, min: 0.01, step: 0.01, unitLabel: 'oz/ft' },
          { key: 'zone1Ft', kind: 'number', label: 'Zone 1 Run', defaultValue: 35, min: 0, unitLabel: 'ft' },
          { key: 'zone2Ft', kind: 'number', label: 'Zone 2 Run', defaultValue: 40, min: 0, unitLabel: 'ft' },
          { key: 'zone3Ft', kind: 'number', label: 'Zone 3 Run', defaultValue: 45, min: 0, unitLabel: 'ft' },
          { key: 'zone4Ft', kind: 'number', label: 'Zone 4 Run', defaultValue: 0, min: 0, unitLabel: 'ft' },
          { key: 'refrigerantCostPerLb', kind: 'currency', label: 'Refrigerant Cost ($/lb)', defaultValue: 32, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcMiniSplitRefrigerant({
        factoryPrechargeTotalFt: num(v, 'factoryPrechargeTotalFt'),
        zone1Ft: num(v, 'zone1Ft'),
        zone2Ft: num(v, 'zone2Ft'),
        zone3Ft: num(v, 'zone3Ft'),
        zone4Ft: num(v, 'zone4Ft'),
        ozPerExtraFt: num(v, 'ozPerExtraFt'),
        refrigerantCostPerLb: num(v, 'refrigerantCostPerLb'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Additional Refrigerant Trim Charge',
          textValue: `${r.additionalOz}`,
          unitSuffix: 'oz',
          subLabel: 'Weight in Pounds:',
          subValue: `${r.additionalLbs} lb`,
        },
        subKpis: [
          { label: 'Total Line-Set Length', value: `${r.totalLineSetFt} ft` },
          { label: 'Material Cost', value: formatCurrency(r.trimChargeMaterialCost) },
        ],
        rows: [
          { label: 'Length Exceeding Pre-Charge', value: `${r.excessFt} ft` },
        ],
      };
    },
  },

  'seer2-hspf2-upgrade-savings': {
    id: 'seer2-hspf2-upgrade-savings',
    iconName: 'trending',
    headerTitle: 'SEER2 / HSPF2 Upgrade Savings',
    headerSubtitle: 'Estimate annual cooling and heating electricity savings when stepping up to a higher-efficiency HVAC tier.',
    exportTitle: 'SEER2 / HSPF2 Savings',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'coolingTons', kind: 'number', label: 'System Size', defaultValue: 3, min: 0.5, step: 0.5, unitLabel: 'tons' },
          { key: 'annualCoolingHours', kind: 'number', label: 'Equiv. Full-Load Cool Hours', defaultValue: 1100, min: 100, unitLabel: 'hrs/yr' },
          { key: 'oldSeer2', kind: 'number', label: 'Baseline SEER2', defaultValue: 13.4, min: 6, step: 0.1 },
          { key: 'newSeer2', kind: 'number', label: 'Upgrade SEER2', defaultValue: 18.0, min: 6, step: 0.1 },
          { key: 'heatingKbtuPerYear', kind: 'number', label: 'Annual Heating Load', defaultValue: 35000, min: 0, unitLabel: 'kBTU' },
          { key: 'oldHspf2', kind: 'number', label: 'Baseline HSPF2', defaultValue: 7.5, min: 4, step: 0.1 },
          { key: 'newHspf2', kind: 'number', label: 'Upgrade HSPF2', defaultValue: 9.5, min: 4, step: 0.1 },
          { key: 'electricityRate', kind: 'currency', label: 'Electricity Rate ($/kWh)', defaultValue: 0.16 },
          { key: 'upgradePriceDiff', kind: 'currency', label: 'Incremental Upgrade Price ($)', defaultValue: 3200, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcSeer2Hspf2Savings({
        coolingTons: num(v, 'coolingTons'),
        annualCoolingHours: num(v, 'annualCoolingHours'),
        oldSeer2: num(v, 'oldSeer2'),
        newSeer2: num(v, 'newSeer2'),
        heatingKbtuPerYear: num(v, 'heatingKbtuPerYear'),
        oldHspf2: num(v, 'oldHspf2'),
        newHspf2: num(v, 'newHspf2'),
        electricityRate: num(v, 'electricityRate'),
        upgradePriceDiff: num(v, 'upgradePriceDiff'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Estimated Annual Savings',
          currencyValue: r.annualSavings,
          subLabel: 'Simple Payback:',
          subValue: r.simplePaybackYrs > 0 ? `${r.simplePaybackYrs} yrs` : 'No positive payback',
        },
        subKpis: [
          { label: 'Cooling kWh Saved', value: `${r.coolSavedKwh.toLocaleString('en-US')}` },
          { label: 'Heating kWh Saved', value: `${r.heatSavedKwh.toLocaleString('en-US')}` },
        ],
        rows: [
          { label: 'Total Saved', value: `${r.totalSavedKwh.toLocaleString('en-US')} kWh/yr`, bold: true },
        ],
      };
    },
  },

  'envelope-insulation-u-factor-heat-loss': {
    id: 'envelope-insulation-u-factor-heat-loss',
    iconName: 'home',
    headerTitle: 'Envelope Insulation & Window U-Factor Heat Loss',
    headerSubtitle: 'Quantify design BTU/hr peak load drop and annual heating savings from better walls, roofs, or windows.',
    exportTitle: 'Envelope Heat Loss Impact',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'metricMode', kind: 'toggle', label: 'Rating Metric', defaultValue: 'u-factor', options: [
            { value: 'u-factor', label: 'Window U-Factor' },
            { value: 'r-value', label: 'Wall / Roof R-Value' },
          ] },
          { key: 'areaSqFt', kind: 'number', label: 'Surface / Window Area', defaultValue: 300, min: 1, unitLabel: 'sq ft' },
          { key: 'oldRorU', kind: 'number', label: 'Existing U-Factor / R-Value', defaultValue: 0.48, min: 0.05, step: 0.01 },
          { key: 'newRorU', kind: 'number', label: 'New U-Factor / R-Value', defaultValue: 0.25, min: 0.05, step: 0.01 },
          { key: 'deltaTDesignF', kind: 'number', label: 'Design Temp Difference (ΔT)', defaultValue: 55, min: 5, unitLabel: '°F' },
          { key: 'heatingDegreeDays', kind: 'number', label: 'Annual HDD (base 65°F)', defaultValue: 4800, min: 0, unitLabel: 'HDD' },
          { key: 'costPerMmbtuHeat', kind: 'currency', label: 'Delivered Heat Cost ($/MMBtu)', defaultValue: 22, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcEnvelopeHeatLoss({
        areaSqFt: num(v, 'areaSqFt'),
        oldRorU: num(v, 'oldRorU'),
        newRorU: num(v, 'newRorU'),
        metricMode: str(v, 'metricMode') === 'r-value' ? 'r-value' : 'u-factor',
        deltaTDesignF: num(v, 'deltaTDesignF'),
        heatingDegreeDays: num(v, 'heatingDegreeDays'),
        costPerMmbtuHeat: num(v, 'costPerMmbtuHeat'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Peak Design Load Reduction',
          textValue: `${r.designBtuHrSaved.toLocaleString('en-US')}`,
          unitSuffix: 'BTU/hr',
          subLabel: 'Percent Reduction:',
          subValue: `${r.pctReduction}%`,
          subTone: r.designBtuHrSaved >= 0 ? 'positive' : 'negative',
        },
        subKpis: [
          { label: 'Annual Heat Saved', value: `${r.annualMmbtuSaved} MMBtu` },
          { label: 'Est. Annual Savings', value: formatCurrency(r.annualHeatingSavings) },
        ],
        rows: [
          { label: 'Old / New Peak Load', value: `${r.designBtuHrOld.toLocaleString('en-US')} → ${r.designBtuHrNew.toLocaleString('en-US')} BTU/hr` },
        ],
      };
    },
  },

  'erv-hrv-ventilation-cfm': {
    id: 'erv-hrv-ventilation-cfm',
    iconName: 'activity',
    headerTitle: 'ERV / HRV Whole-Home Fresh Air CFM & Moisture Load',
    headerSubtitle: 'Compute ASHRAE 62.2 continuous ventilation CFM plus recovered sensible and latent heat loads.',
    exportTitle: 'ERV / HRV Ventilation Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'conditionedAreaSqFt', kind: 'number', label: 'Conditioned Area', defaultValue: 2200, min: 200, unitLabel: 'sq ft' },
          { key: 'bedrooms', kind: 'number', label: 'Bedrooms', defaultValue: 3, min: 0, step: 1 },
          { key: 'sensibleRecoveryEffPct', kind: 'percent', label: 'Sensible Recovery Eff. (%)', defaultValue: 78, max: 95 },
          { key: 'latentRecoveryEffPct', kind: 'percent', label: 'Latent Recovery (ERV %)', hint: 'Enter 0% for HRV units', defaultValue: 55, max: 90 },
          { key: 'deltaTempF', kind: 'number', label: 'Outdoor-to-Indoor ΔT', defaultValue: 25, min: 0, unitLabel: '°F' },
          { key: 'deltaHumidityRatioGrainsPerLb', kind: 'number', label: 'Humidity Delta (gr/lb)', defaultValue: 35, min: 0, unitLabel: 'gr/lb' },
        ],
      },
    ],
    compute: v => {
      const r = calcErvHrvVentilation({
        conditionedAreaSqFt: num(v, 'conditionedAreaSqFt'),
        bedrooms: num(v, 'bedrooms'),
        sensibleRecoveryEffPct: num(v, 'sensibleRecoveryEffPct'),
        latentRecoveryEffPct: num(v, 'latentRecoveryEffPct'),
        deltaTempF: num(v, 'deltaTempF'),
        deltaHumidityRatioGrainsPerLb: num(v, 'deltaHumidityRatioGrainsPerLb'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'ASHRAE 62.2 Total Ventilation',
          textValue: `${r.requiredAshraeCfm}`,
          unitSuffix: 'CFM',
          subLabel: 'Total Load Recovered:',
          subValue: `${r.totalBtuHrSaved.toLocaleString('en-US')} BTU/hr`,
          subTone: 'positive',
        },
        subKpis: [
          { label: 'Net Sensible Load', value: `${r.netSensibleBtuHr.toLocaleString('en-US')} BTU/hr` },
          { label: 'Net Latent Load', value: `${r.netLatentBtuHr.toLocaleString('en-US')} BTU/hr` },
        ],
        rows: [
          { label: 'Unrecovered Sensible / Latent', value: `${r.rawSensibleBtuHr.toLocaleString('en-US')} / ${r.rawLatentBtuHr.toLocaleString('en-US')} BTU/hr` },
        ],
      };
    },
  },

  'hvac-manual-j-block-load': {
    id: 'hvac-manual-j-block-load',
    iconName: 'home',
    headerTitle: 'HVAC Manual J Block Load & Tonnage Estimator',
    headerSubtitle: 'Fast preliminary cooling/heating tonnage screening before ordering a full room-by-room Manual J report.',
    safetyBanner: HVAC_NOTICE,
    exportTitle: 'Preliminary HVAC Tonnage',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'conditionedSqFt', kind: 'number', label: 'Conditioned Area', defaultValue: 2200, min: 200, unitLabel: 'sq ft' },
          { key: 'climateZoneFactor', kind: 'select', label: 'Climate Load Profile', defaultValue: 'average-20', options: [
            { value: 'mild-15', label: 'Mild / Cool Coastal' },
            { value: 'average-20', label: 'Mixed Temperate' },
            { value: 'warm-25', label: 'Warm / Sunny' },
            { value: 'hot-humid-30', label: 'Hot & Humid South' },
          ] },
          { key: 'envelopeTightness', kind: 'select', label: 'Envelope Tightness', defaultValue: 'average', options: [
            { value: 'tight', label: 'Modern Tight / Spray Foam' },
            { value: 'average', label: 'Average Code Home' },
            { value: 'leaky', label: 'Older Unsealed / Leaky' },
          ] },
          { key: 'windowAreaPctOfWall', kind: 'percent', label: 'Window-to-Wall Ratio (%)', defaultValue: 18, max: 60 },
          { key: 'occupantsCount', kind: 'number', label: 'Occupants', defaultValue: 4, min: 1, step: 1 },
        ],
      },
    ],
    compute: v => {
      const r = calcManualJBlockLoad({
        conditionedSqFt: num(v, 'conditionedSqFt'),
        climateZoneFactor: str(v, 'climateZoneFactor') as 'mild-15' | 'average-20' | 'warm-25' | 'hot-humid-30',
        envelopeTightness: str(v, 'envelopeTightness') as 'tight' | 'average' | 'leaky',
        windowAreaPctOfWall: num(v, 'windowAreaPctOfWall'),
        occupantsCount: num(v, 'occupantsCount'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Preliminary Cooling Tonnage',
          textValue: `${r.preliminaryNominalTons}`,
          unitSuffix: 'tons',
          subLabel: 'Exact Block Calculation:',
          subValue: `${r.tonsExact} tons`,
        },
        subKpis: [
          { label: 'Cooling Load', value: `${r.estimatedCoolingBtuHr.toLocaleString('en-US')} BTU/hr` },
          { label: 'Heating Screening', value: `${r.estimatedHeatingBtuHr.toLocaleString('en-US')} BTU/hr` },
        ],
      };
    },
  },

  'electric-tankless-water-heater-sizing': {
    id: 'electric-tankless-water-heater-sizing',
    iconName: 'droplet',
    headerTitle: 'Electric Tankless Water Heater GPM & Breaker Load',
    headerSubtitle: 'Compute required kW, total amps at 240V, and number of 40A breaker poles from desired GPM and groundwater temperature.',
    safetyBanner: HVAC_NOTICE,
    exportTitle: 'Electric Tankless Sizing',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'flowRateGpm', kind: 'number', label: 'Peak Simultaneous Flow', defaultValue: 3.5, min: 0.5, step: 0.1, unitLabel: 'GPM' },
          { key: 'inletWaterTempF', kind: 'number', label: 'Cold Inlet Water Temp', defaultValue: 50, min: 34, max: 90, unitLabel: '°F' },
          { key: 'targetOutletTempF', kind: 'number', label: 'Target Hot Outlet Temp', defaultValue: 115, min: 80, max: 145, unitLabel: '°F' },
          { key: 'voltageV', kind: 'number', label: 'Supply Voltage', defaultValue: 240, min: 200, max: 250, unitLabel: 'V' },
          { key: 'efficiencyPct', kind: 'percent', label: 'Element Efficiency (%)', defaultValue: 99, min: 80, max: 100, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcElectricTankless({
        flowRateGpm: num(v, 'flowRateGpm'),
        inletWaterTempF: num(v, 'inletWaterTempF'),
        targetOutletTempF: num(v, 'targetOutletTempF'),
        voltageV: num(v, 'voltageV'),
        efficiencyPct: num(v, 'efficiencyPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Required Heating Power',
          textValue: `${r.requiredKw}`,
          unitSuffix: 'kW',
          subLabel: 'Est. Total Current Draw:',
          subValue: `${r.runningAmps} A @ ${num(v, 'voltageV')}V`,
        },
        subKpis: [
          { label: 'Temperature Rise (ΔT)', value: `${r.tempRiseF}°F` },
          { label: '40A Double-Pole Breakers', value: `${r.suggested40ABreakers} circuits` },
        ],
        rows: [
          { label: 'Thermal Output Required', value: `${r.btuPerHr.toLocaleString('en-US')} BTU/hr` },
        ],
      };
    },
  },

  'attic-insulation-bags-savings': {
    id: 'attic-insulation-bags-savings',
    iconName: 'home',
    headerTitle: 'Attic Insulation Upgrade Bags & Energy Savings',
    headerSubtitle: 'Estimate blown-in insulation bags, material cost, annual MMBtu reduction, and payback period.',
    exportTitle: 'Attic Insulation Upgrade',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'atticAreaSqFt', kind: 'number', label: 'Attic Floor Area', defaultValue: 1600, min: 100, unitLabel: 'sq ft' },
          { key: 'existingRValue', kind: 'number', label: 'Existing R-Value', defaultValue: 11, min: 1, unitLabel: 'R' },
          { key: 'targetRValue', kind: 'number', label: 'Target R-Value', defaultValue: 49, min: 5, unitLabel: 'R' },
          { key: 'sqFtPerBagAtTargetDeltaR', kind: 'number', label: 'Coverage / Bag (at ΔR)', hint: 'Read manufacturer bag chart', defaultValue: 22, min: 1, unitLabel: 'sq ft' },
          { key: 'pricePerBag', kind: 'currency', label: 'Price per Bag ($)', defaultValue: 18.50 },
          { key: 'heatingDegreeDays', kind: 'number', label: 'Annual HDD (base 65°F)', defaultValue: 4800, min: 0, unitLabel: 'HDD' },
          { key: 'costPerMmbtuHeat', kind: 'currency', label: 'Heat Cost ($/MMBtu)', defaultValue: 22, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcAtticInsulationBags({
        atticAreaSqFt: num(v, 'atticAreaSqFt'),
        existingRValue: num(v, 'existingRValue'),
        targetRValue: num(v, 'targetRValue'),
        sqFtPerBagAtTargetDeltaR: num(v, 'sqFtPerBagAtTargetDeltaR'),
        pricePerBag: num(v, 'pricePerBag'),
        heatingDegreeDays: num(v, 'heatingDegreeDays'),
        costPerMmbtuHeat: num(v, 'costPerMmbtuHeat'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Blown-In Bags to Purchase',
          textValue: `${r.bagsToBuy}`,
          unitSuffix: 'bags',
          subLabel: 'Material Cost (Excl. Blower):',
          subValue: formatCurrency(r.materialCost),
        },
        subKpis: [
          { label: 'Added R-Value', value: `R-${r.addedRValue}` },
          { label: 'Annual Savings', value: formatCurrency(r.annualSavings) },
        ],
        rows: [
          { label: 'Simple Material Payback', value: r.simplePaybackYrs > 0 ? `${r.simplePaybackYrs} yrs` : 'N/A' },
          { label: 'Annual Heat Saved', value: `${r.annualMmbtuSaved} MMBtu` },
        ],
      };
    },
  },

  'radiant-floor-heating-cost': {
    id: 'radiant-floor-heating-cost',
    iconName: 'flame',
    headerTitle: 'Radiant Floor Heating (Hydronic PEX vs. Electric Mat)',
    headerSubtitle: 'Estimate PEX tubing length, manifold loops, electric mat kW, and annual operating cost comparison.',
    exportTitle: 'Radiant Floor Heating Comparison',
    exportMode: 'planning',
    sections: [
      {
        fields: [
          { key: 'floorAreaSqFt', kind: 'number', label: 'Heated Floor Area', defaultValue: 600, min: 20, unitLabel: 'sq ft' },
          { key: 'tubeSpacingIn', kind: 'select', label: 'PEX Tube Spacing', defaultValue: '9', options: [
            { value: '6', label: '6" O.C. (2.0 LF/sq ft)' },
            { value: '9', label: '9" O.C. (1.33 LF/sq ft)' },
            { value: '12', label: '12" O.C. (1.0 LF/sq ft)' },
          ] },
          { key: 'wattsPerSqFtElectric', kind: 'number', label: 'Electric Mat Density', defaultValue: 12, min: 5, unitLabel: 'W/sq ft' },
          { key: 'heatOutputBtuPerHrSqFt', kind: 'number', label: 'Hydronic Design Output', defaultValue: 25, min: 5, unitLabel: 'BTU/ft²' },
          { key: 'heatingHoursPerDay', kind: 'number', label: 'Daily Run Hours', defaultValue: 6, min: 1, max: 24, unitLabel: 'hrs' },
          { key: 'heatingDaysPerYear', kind: 'number', label: 'Heating Days / Year', defaultValue: 150, min: 1, max: 365, unitLabel: 'days' },
          { key: 'electricityRatePerKwh', kind: 'currency', label: 'Electricity ($/kWh)', defaultValue: 0.16 },
          { key: 'gasRatePerTherm', kind: 'currency', label: 'Natural Gas ($/therm)', defaultValue: 1.50 },
          { key: 'boilerEffPct', kind: 'percent', label: 'Boiler Efficiency (%)', defaultValue: 92, min: 60, max: 99, colSpan: 2 },
        ],
      },
    ],
    compute: v => {
      const r = calcRadiantFloorHeating({
        floorAreaSqFt: num(v, 'floorAreaSqFt'),
        tubeSpacingIn: (Number(str(v, 'tubeSpacingIn')) as 6 | 9 | 12) || 9,
        wattsPerSqFtElectric: num(v, 'wattsPerSqFtElectric'),
        heatOutputBtuPerHrSqFt: num(v, 'heatOutputBtuPerHrSqFt'),
        heatingHoursPerDay: num(v, 'heatingHoursPerDay'),
        heatingDaysPerYear: num(v, 'heatingDaysPerYear'),
        electricityRatePerKwh: num(v, 'electricityRatePerKwh'),
        gasRatePerTherm: num(v, 'gasRatePerTherm'),
        boilerEffPct: num(v, 'boilerEffPct'),
      });
      if (!r.isValid) return { isValid: false, errorMessage: r.errorMessage, primary: { label: '' } };
      return {
        isValid: true,
        primary: {
          label: 'Total PEX Tubing Needed (+10% waste)',
          textValue: `${r.totalPexFt.toLocaleString('en-US')}`,
          unitSuffix: 'LF',
          subLabel: 'Suggested 300-ft Max Loops:',
          subValue: `${r.suggestedLoops} loops`,
        },
        subKpis: [
          { label: 'Electric Mat / Yr', value: formatCurrency(r.electricAnnualCost), note: `${r.electricTotalKw} kW peak` },
          { label: 'Hydronic Gas / Yr', value: formatCurrency(r.hydronicAnnualCost) },
        ],
        rows: [
          { label: 'Annual Operating Savings (Hydronic)', value: formatCurrency(r.annualSavingsWithHydronic), bold: true, tone: r.annualSavingsWithHydronic >= 0 ? 'positive' : 'negative' },
        ],
      };
    },
  },
};
