import { MAX_SAFE_CURRENCY, roundPrecision } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type PanelCalcMethod = 'nec-220-83-existing' | 'nec-220-82-optional' | 'preliminary-transparent';
export type EvseOptionalTreatment = 'optional-pool-40pct' | 'full-100pct-conservative';
export type HvacAuxHeatMode = 'heat-pump-only' | 'heat-pump-plus-aux-non-interlocked' | 'electric-resistance-under-4' | 'electric-resistance-4-or-more';

export interface ElectricalPanelLoadInput {
  method: PanelCalcMethod;
  serviceRatingAmps: number;
  serviceVoltage: 240 | 208;
  dwellingAreaSqFt: number; // General lighting @ 3 VA/sq ft (NEC 2020/2023)
  smallApplianceCircuits: number; // @ 1,500 VA each (minimum 2 per NEC 220.52)
  laundryCircuits: number; // @ 1,500 VA each (minimum 1 per NEC 220.52)
  electricRangeVA: number;
  electricDryerVA: number; // Minimum 5,000 VA per NEC 220.54 when electric dryer exists
  existingWaterHeaterVA: number;
  otherFixedAppliancesVA: number;
  existingCoolingVA: number;
  existingHeatingVA: number;
  // Proposed additions
  proposedEvseAmpsAtServiceVolts: number; // e.g., 48A charger -> 48 * 240 = 11,520 VA
  evseHasEmsLoadLimit: boolean; // NEC 625.42 Energy Management System limit
  evseEmsLimitVA: number;
  evseOptionalTreatment: EvseOptionalTreatment;
  isAddingNewHeatPumpOrHvac: boolean;
  replacesExistingHvac: boolean;
  proposedHeatPumpCompressorVA: number;
  proposedAuxHeatStripVA: number;
  hvacAuxMode: HvacAuxHeatMode;
  proposedWaterHeaterOrOtherVA: number;
}

export interface ElectricalPanelLoadResult {
  panelRatedCapacityVA: number;
  existingGeneralLoadsVA: number;
  existingDemandVA: number;
  existingDemandAmps: number;
  proposedEvseEvaluatedVA: number;
  proposedHvacEvaluatedVA: number;
  combinedDemandVA: number;
  combinedDemandAmps: number;
  proposedAdditionalDemandVA: number;
  estimatedHeadroomAmps: number;
  utilizationPct: number;
  preliminaryStatus: 'within-preliminary-rating' | 'near-rating' | 'exceeds-rating';
  missingInfoFlags: string[];
  methodDescription: string;
  isValid: boolean;
  errorMessage?: string;
}

function invalidPanelResult(errorMessage: string): ElectricalPanelLoadResult {
  return {
    panelRatedCapacityVA: 0,
    existingGeneralLoadsVA: 0,
    existingDemandVA: 0,
    existingDemandAmps: 0,
    proposedEvseEvaluatedVA: 0,
    proposedHvacEvaluatedVA: 0,
    combinedDemandVA: 0,
    combinedDemandAmps: 0,
    proposedAdditionalDemandVA: 0,
    estimatedHeadroomAmps: 0,
    utilizationPct: 0,
    preliminaryStatus: 'within-preliminary-rating',
    missingInfoFlags: [],
    methodDescription: '',
    isValid: false,
    errorMessage,
  };
}

function computeOptionalTierDemand(totalGeneralVA: number, tierThresholdVA: number): number {
  if (totalGeneralVA <= tierThresholdVA) return totalGeneralVA;
  return tierThresholdVA + (totalGeneralVA - tierThresholdVA) * 0.4;
}

function compute22082HvacDemand(
  coolingVA: number,
  compressorVA: number,
  auxHeatVA: number,
  mode: HvacAuxHeatMode
): number {
  let heatingDemand = 0;
  if (mode === 'heat-pump-only') {
    heatingDemand = compressorVA;
  } else if (mode === 'heat-pump-plus-aux-non-interlocked') {
    heatingDemand = compressorVA + auxHeatVA * 0.65;
  } else if (mode === 'electric-resistance-under-4') {
    heatingDemand = (compressorVA + auxHeatVA) * 0.65;
  } else {
    heatingDemand = (compressorVA + auxHeatVA) * 0.4;
  }
  return Math.max(coolingVA, heatingDemand);
}

/**
 * Calculator 27: Electrical Panel Capacity & EV/Heat Pump Load Check
 * Preliminary planning estimator implementing NEC 220.82 (Optional Dwelling) and NEC 220.83 (Existing Dwelling)
 * plus a transparent non-reduced summation mode. Never mixes methods or sums breaker ratings.
 * Source: NFPA 70 (NEC) Article 220 (220.57, 220.82, 220.83) & Article 625 (625.42).
 */
export function calculateElectricalPanelLoad(input: ElectricalPanelLoadInput): ElectricalPanelLoadResult {
  const values = [
    input.serviceRatingAmps,
    input.dwellingAreaSqFt,
    input.smallApplianceCircuits,
    input.laundryCircuits,
    input.electricRangeVA,
    input.electricDryerVA,
    input.existingWaterHeaterVA,
    input.otherFixedAppliancesVA,
    input.existingCoolingVA,
    input.existingHeatingVA,
    input.proposedEvseAmpsAtServiceVolts,
    input.evseEmsLimitVA,
    input.proposedHeatPumpCompressorVA,
    input.proposedAuxHeatStripVA,
    input.proposedWaterHeaterOrOtherVA,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidPanelResult('One or more electrical load inputs exceed the supported calculation range.');
  }
  if (input.serviceRatingAmps <= 0) {
    return invalidPanelResult('Existing service panel rating (Amps) must be greater than zero.');
  }
  if (values.some(v => v < 0)) {
    return invalidPanelResult('Area, circuit counts, and load values cannot be negative.');
  }

  const panelRatedCapacityVA = input.serviceRatingAmps * input.serviceVoltage;

  // General lighting & small appliance/laundry loads (3 VA/sq ft under NEC 2020/2023)
  const generalLightingVA = input.dwellingAreaSqFt * 3;
  const smallApplianceVA = input.smallApplianceCircuits * 1500;
  const laundryVA = input.laundryCircuits * 1500;

  // NEC 220.54 minimum 5,000 VA if electric dryer present (> 0)
  const normalizedDryerVA = input.electricDryerVA > 0 ? Math.max(input.electricDryerVA, 5000) : 0;

  const existingGeneralLoadsVA =
    generalLightingVA +
    smallApplianceVA +
    laundryVA +
    input.electricRangeVA +
    normalizedDryerVA +
    input.existingWaterHeaterVA +
    input.otherFixedAppliancesVA;

  // EVSE per NEC 220.57 (greater of nameplate or 7,200 VA) or NEC 625.42 EMS limit
  let proposedEvseEvaluatedVA = 0;
  if (input.proposedEvseAmpsAtServiceVolts > 0) {
    const rawEvseNameplateVA = input.proposedEvseAmpsAtServiceVolts * input.serviceVoltage;
    proposedEvseEvaluatedVA = input.evseHasEmsLoadLimit
      ? input.evseEmsLimitVA
      : Math.max(rawEvseNameplateVA, 7200);
  }

  let existingDemandVA = 0;
  let combinedDemandVA = 0;
  let proposedHvacEvaluatedVA = 0;
  let methodDescription = '';

  if (input.method === 'nec-220-83-existing') {
    // Existing Dwelling Optional Method (NEC 220.83) — 8,000 VA @ 100%, remainder @ 40%
    const existingLargestHvac = Math.max(input.existingCoolingVA, input.existingHeatingVA);
    // Existing baseline (using 220.83(A) baseline before proposed additions)
    existingDemandVA = computeOptionalTierDemand(existingGeneralLoadsVA + existingLargestHvac, 8000);

    if (!input.isAddingNewHeatPumpOrHvac) {
      // NEC 220.83(A): No new HVAC added -> existing HVAC stays in 8k / 40% pool
      const combinedPool = existingGeneralLoadsVA + existingLargestHvac + input.proposedWaterHeaterOrOtherVA +
        (input.evseOptionalTreatment === 'optional-pool-40pct' ? proposedEvseEvaluatedVA : 0);
      const evseDirectAdd = input.evseOptionalTreatment === 'full-100pct-conservative' ? proposedEvseEvaluatedVA : 0;
      combinedDemandVA = computeOptionalTierDemand(combinedPool, 8000) + evseDirectAdd;
      methodDescription = 'NEC 220.83(A) Existing Dwelling Optional (no new HVAC): first 8,000 VA at 100%, remainder at 40%.';
    } else {
      // NEC 220.83(B): New HVAC added -> largest of cooling/heating added at 100% outside the 40% pool
      const remainingExistingCool = input.replacesExistingHvac ? 0 : input.existingCoolingVA;
      const remainingExistingHeat = input.replacesExistingHvac ? 0 : input.existingHeatingVA;
      const activeCooling = Math.max(remainingExistingCool, input.proposedHeatPumpCompressorVA);
      const activeHeating = remainingExistingHeat + input.proposedHeatPumpCompressorVA + (input.proposedAuxHeatStripVA * 0.65);
      // Compare non-coincident cooling vs heating (per 220.83(B) largest of AC or heating at 100%, with heat pump + 65% aux heat)
      proposedHvacEvaluatedVA = Math.max(activeCooling, activeHeating);

      const combinedGeneralPool = existingGeneralLoadsVA + input.proposedWaterHeaterOrOtherVA +
        (input.evseOptionalTreatment === 'optional-pool-40pct' ? proposedEvseEvaluatedVA : 0);
      const evseDirectAdd = input.evseOptionalTreatment === 'full-100pct-conservative' ? proposedEvseEvaluatedVA : 0;

      combinedDemandVA = computeOptionalTierDemand(combinedGeneralPool, 8000) + proposedHvacEvaluatedVA + evseDirectAdd;
      methodDescription = 'NEC 220.83(B) Existing Dwelling Optional (new HVAC added): first 8,000 VA general at 100%, remainder at 40%, plus largest HVAC load at 100%.';
    }
  } else if (input.method === 'nec-220-82-optional') {
    // Dwelling Unit Optional Calculation (NEC 220.82) — 10,000 VA @ 100%, remainder @ 40%
    const existingHvacDemand = compute22082HvacDemand(input.existingCoolingVA, input.existingHeatingVA, 0, 'heat-pump-only');
    existingDemandVA = computeOptionalTierDemand(existingGeneralLoadsVA, 10000) + existingHvacDemand;

    const totalCoolingVA = input.isAddingNewHeatPumpOrHvac
      ? (input.replacesExistingHvac ? input.proposedHeatPumpCompressorVA : Math.max(input.existingCoolingVA, input.proposedHeatPumpCompressorVA))
      : input.existingCoolingVA;
    const totalCompressorVA = input.isAddingNewHeatPumpOrHvac
      ? (input.replacesExistingHvac ? input.proposedHeatPumpCompressorVA : input.existingHeatingVA + input.proposedHeatPumpCompressorVA)
      : input.existingHeatingVA;
    const totalAuxVA = input.isAddingNewHeatPumpOrHvac ? input.proposedAuxHeatStripVA : 0;

    const combinedHvacDemand = compute22082HvacDemand(
      totalCoolingVA,
      totalCompressorVA,
      totalAuxVA,
      input.isAddingNewHeatPumpOrHvac ? input.hvacAuxMode : 'heat-pump-only'
    );
    proposedHvacEvaluatedVA = combinedHvacDemand;

    const combinedGeneralPool = existingGeneralLoadsVA + input.proposedWaterHeaterOrOtherVA +
      (input.evseOptionalTreatment === 'optional-pool-40pct' ? proposedEvseEvaluatedVA : 0);
    const evseDirectAdd = input.evseOptionalTreatment === 'full-100pct-conservative' ? proposedEvseEvaluatedVA : 0;

    combinedDemandVA = computeOptionalTierDemand(combinedGeneralPool, 10000) + combinedHvacDemand + evseDirectAdd;
    methodDescription = 'NEC 220.82 Dwelling Optional Calculation: first 10,000 VA general at 100%, remainder at 40%, plus governing HVAC load per 220.82(C).';
  } else {
    // Transparent Preliminary Mode: no automated NEC demand credit applied
    const existingHvacSum = Math.max(input.existingCoolingVA, input.existingHeatingVA);
    existingDemandVA = existingGeneralLoadsVA + existingHvacSum;

    const proposedHvacSum = input.isAddingNewHeatPumpOrHvac
      ? input.proposedHeatPumpCompressorVA + input.proposedAuxHeatStripVA
      : 0;
    proposedHvacEvaluatedVA = proposedHvacSum;
    const netExistingHvac = input.isAddingNewHeatPumpOrHvac && input.replacesExistingHvac ? 0 : existingHvacSum;

    combinedDemandVA = existingGeneralLoadsVA + netExistingHvac + proposedHvacSum + proposedEvseEvaluatedVA + input.proposedWaterHeaterOrOtherVA;
    methodDescription = 'Preliminary Unreduced Summation Mode: adds entered nameplates without applying automated NEC demand factors.';
  }

  const proposedAdditionalDemandVA = combinedDemandVA - existingDemandVA;
  const existingDemandAmps = existingDemandVA / input.serviceVoltage;
  const combinedDemandAmps = combinedDemandVA / input.serviceVoltage;
  const estimatedHeadroomAmps = input.serviceRatingAmps - combinedDemandAmps;
  const utilizationPct = (combinedDemandVA / panelRatedCapacityVA) * 100;

  let preliminaryStatus: ElectricalPanelLoadResult['preliminaryStatus'] = 'within-preliminary-rating';
  if (combinedDemandAmps > input.serviceRatingAmps) {
    preliminaryStatus = 'exceeds-rating';
  } else if (utilizationPct >= 80) {
    preliminaryStatus = 'near-rating';
  }

  const missingInfoFlags: string[] = [];
  if (input.dwellingAreaSqFt === 0) {
    missingInfoFlags.push('Conditioned dwelling square footage is $0 / 0 sq ft — general lighting/receptacle load (3 VA/sq ft under NEC 2020/2023) is omitted.');
  }
  if (input.smallApplianceCircuits < 2) {
    missingInfoFlags.push('NEC 210.11(C)(1) / 220.52 typically requires at least two 20A small-appliance branch circuits (3,000 VA).');
  }
  if (input.laundryCircuits < 1) {
    missingInfoFlags.push('NEC 220.52(B) includes at least one 1,500 VA laundry branch circuit where present.');
  }
  if (input.electricDryerVA > 0 && input.electricDryerVA < 5000) {
    missingInfoFlags.push('Entered electric dryer rating was raised to the 5,000 VA NEC 220.54 minimum.');
  }
  if (input.proposedEvseAmpsAtServiceVolts > 0 && !input.evseHasEmsLoadLimit) {
    missingInfoFlags.push('Verify local Authority Having Jurisdiction (AHJ) treatment of EVSE (40% optional pool vs. 100% unreduced) and 125% continuous branch-circuit sizing (NEC 625.41).');
  }
  if (input.isAddingNewHeatPumpOrHvac && input.proposedAuxHeatStripVA > 0) {
    missingInfoFlags.push('Confirm whether auxiliary electric heat strips are interlocked against simultaneous compressor operation per manufacturer/NEC 220.82(C).');
  }
  missingInfoFlags.push('Verify your municipality’s adopted NEC edition (e.g., 2020, 2023, or 2026) and physical panel busbar/breaker space with a licensed electrician.');

  return {
    panelRatedCapacityVA: Math.round(panelRatedCapacityVA),
    existingGeneralLoadsVA: Math.round(existingGeneralLoadsVA),
    existingDemandVA: Math.round(existingDemandVA),
    existingDemandAmps: roundPrecision(existingDemandAmps, 1),
    proposedEvseEvaluatedVA: Math.round(proposedEvseEvaluatedVA),
    proposedHvacEvaluatedVA: Math.round(proposedHvacEvaluatedVA),
    combinedDemandVA: Math.round(combinedDemandVA),
    combinedDemandAmps: roundPrecision(combinedDemandAmps, 1),
    proposedAdditionalDemandVA: Math.round(proposedAdditionalDemandVA),
    estimatedHeadroomAmps: roundPrecision(estimatedHeadroomAmps, 1),
    utilizationPct: roundPrecision(utilizationPct, 1),
    preliminaryStatus,
    missingInfoFlags,
    methodDescription,
    isValid: true,
  };
}
