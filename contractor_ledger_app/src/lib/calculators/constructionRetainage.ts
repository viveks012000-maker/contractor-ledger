import { MAX_SAFE_CURRENCY, roundCurrency } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export interface RetainageInput {
  originalContractValue: number;
  approvedChangeOrders: number; // Can be positive or negative
  workCompletedToDate: number;
  storedMaterialsToDate: number;
  workRetainagePct: number;
  storedMaterialsRetainagePct: number;
  priorPaymentsReceived: number;
  previouslyWithheldRetainage: number;
  retainageReleasedToDate: number;
}

export interface RetainageResult {
  revisedContractValue: number;
  grossEarnedAmount: number;
  retainageOnWork: number;
  retainageOnStoredMaterials: number;
  grossRetainageCalculated: number;
  remainingRetainageHeld: number;
  netEarnedLessRetainage: number;
  currentPaymentDue: number;
  retainageChangeThisPeriod: number;
  remainingBalanceToFinish: number;
  exceedsContractWarning: boolean;
  releaseExceedsWithheldWarning: boolean;
  isValid: boolean;
  errorMessage?: string;
}

function invalidRetainageResult(errorMessage: string): RetainageResult {
  return {
    revisedContractValue: 0,
    grossEarnedAmount: 0,
    retainageOnWork: 0,
    retainageOnStoredMaterials: 0,
    grossRetainageCalculated: 0,
    remainingRetainageHeld: 0,
    netEarnedLessRetainage: 0,
    currentPaymentDue: 0,
    retainageChangeThisPeriod: 0,
    remainingBalanceToFinish: 0,
    exceedsContractWarning: false,
    releaseExceedsWithheldWarning: false,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 20: Construction Retainage Calculator
 * Follows standard progress-billing reconciliation so prior payments and prior retainage are never subtracted twice.
 */
export function calculateRetainage(input: RetainageInput): RetainageResult {
  const values = [
    input.originalContractValue,
    input.approvedChangeOrders,
    input.workCompletedToDate,
    input.storedMaterialsToDate,
    input.workRetainagePct,
    input.storedMaterialsRetainagePct,
    input.priorPaymentsReceived,
    input.previouslyWithheldRetainage,
    input.retainageReleasedToDate,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidRetainageResult('One or more inputs exceed the safe currency range.');
  }
  if (
    input.originalContractValue < 0 ||
    input.workCompletedToDate < 0 ||
    input.storedMaterialsToDate < 0 ||
    input.workRetainagePct < 0 ||
    input.workRetainagePct > 100 ||
    input.storedMaterialsRetainagePct < 0 ||
    input.storedMaterialsRetainagePct > 100 ||
    input.priorPaymentsReceived < 0 ||
    input.previouslyWithheldRetainage < 0 ||
    input.retainageReleasedToDate < 0
  ) {
    return invalidRetainageResult('Contract, completion, payment, and retainage rates (0–100%) cannot be negative.');
  }

  const revisedContractValue = roundCurrency(input.originalContractValue + input.approvedChangeOrders);
  if (revisedContractValue < 0) {
    return invalidRetainageResult('Revised contract value cannot be negative.');
  }

  const grossEarnedAmount = roundCurrency(input.workCompletedToDate + input.storedMaterialsToDate);
  const retainageOnWork = roundCurrency(input.workCompletedToDate * (input.workRetainagePct / 100));
  const retainageOnStoredMaterials = roundCurrency(input.storedMaterialsToDate * (input.storedMaterialsRetainagePct / 100));
  const grossRetainageCalculated = roundCurrency(retainageOnWork + retainageOnStoredMaterials);

  const releaseExceedsWithheldWarning = input.retainageReleasedToDate > grossRetainageCalculated;
  const remainingRetainageHeld = roundCurrency(Math.max(0, grossRetainageCalculated - input.retainageReleasedToDate));
  const netEarnedLessRetainage = roundCurrency(grossEarnedAmount - remainingRetainageHeld);
  const currentPaymentDue = roundCurrency(netEarnedLessRetainage - input.priorPaymentsReceived);
  const retainageChangeThisPeriod = roundCurrency(remainingRetainageHeld - input.previouslyWithheldRetainage);
  const remainingBalanceToFinish = roundCurrency(revisedContractValue - netEarnedLessRetainage);
  const exceedsContractWarning = grossEarnedAmount > revisedContractValue;

  return {
    revisedContractValue,
    grossEarnedAmount,
    retainageOnWork,
    retainageOnStoredMaterials,
    grossRetainageCalculated,
    remainingRetainageHeld,
    netEarnedLessRetainage,
    currentPaymentDue,
    retainageChangeThisPeriod,
    remainingBalanceToFinish,
    exceedsContractWarning,
    releaseExceedsWithheldWarning,
    isValid: true,
  };
}
