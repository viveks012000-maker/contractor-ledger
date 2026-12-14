import { MAX_SAFE_CURRENCY, roundCurrency } from '../financial/formatters';
import { hasInvalidFiniteNumbers } from './shared';

export type ChangeOrderMarkupMode = 'additive' | 'compounded';

export interface ChangeOrderInput {
  originalContractValue: number;
  previousChangeOrders: number; // Can be positive or negative
  additionalLabor: number;
  additionalMaterials: number;
  equipmentCost: number;
  subcontractorCost: number;
  creditsForRemovedWork: number; // Positive dollar credit subtracted from additions
  contractOverheadPct: number;
  contractMarkupPct: number;
  markupMode: ChangeOrderMarkupMode;
  applyMarkupToDeductiveCredit: boolean;
  applicableTaxPct: number;
}

export interface ChangeOrderResult {
  grossAdditions: number;
  creditsForRemovedWork: number;
  netDirectChange: number;
  overheadAmount: number;
  markupAmount: number;
  subtotalBeforeTax: number;
  taxAmount: number;
  netChangeOrderAmount: number;
  revisedContractValue: number;
  isDeductiveCredit: boolean;
  negativeRevisedContractWarning: boolean;
  isValid: boolean;
  errorMessage?: string;
}

function invalidChangeOrderResult(errorMessage: string): ChangeOrderResult {
  return {
    grossAdditions: 0,
    creditsForRemovedWork: 0,
    netDirectChange: 0,
    overheadAmount: 0,
    markupAmount: 0,
    subtotalBeforeTax: 0,
    taxAmount: 0,
    netChangeOrderAmount: 0,
    revisedContractValue: 0,
    isDeductiveCredit: false,
    negativeRevisedContractWarning: false,
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 19: Construction Change Order Calculator
 * Supports both positive additive changes and legitimate negative deductive credits.
 */
export function calculateChangeOrder(input: ChangeOrderInput): ChangeOrderResult {
  const values = [
    input.originalContractValue,
    input.previousChangeOrders,
    input.additionalLabor,
    input.additionalMaterials,
    input.equipmentCost,
    input.subcontractorCost,
    input.creditsForRemovedWork,
    input.contractOverheadPct,
    input.contractMarkupPct,
    input.applicableTaxPct,
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidChangeOrderResult('One or more inputs exceed the safe currency range.');
  }
  if (
    input.originalContractValue < 0 ||
    input.additionalLabor < 0 ||
    input.additionalMaterials < 0 ||
    input.equipmentCost < 0 ||
    input.subcontractorCost < 0 ||
    input.creditsForRemovedWork < 0 ||
    input.contractOverheadPct < 0 ||
    input.contractMarkupPct < 0 ||
    input.applicableTaxPct < 0
  ) {
    return invalidChangeOrderResult('Line costs, credits, and percentages must be zero or positive (previous change orders may be negative).');
  }

  const grossAdditions = roundCurrency(
    input.additionalLabor +
    input.additionalMaterials +
    input.equipmentCost +
    input.subcontractorCost
  );
  const creditsForRemovedWork = roundCurrency(input.creditsForRemovedWork);
  const netDirectChange = roundCurrency(grossAdditions - creditsForRemovedWork);
  const isDeductiveCredit = netDirectChange < 0;

  let overheadAmount = 0;
  let markupAmount = 0;

  if (netDirectChange >= 0 || input.applyMarkupToDeductiveCredit) {
    overheadAmount = roundCurrency(netDirectChange * (input.contractOverheadPct / 100));
    const markupBase = input.markupMode === 'compounded'
      ? netDirectChange + overheadAmount
      : netDirectChange;
    markupAmount = roundCurrency(markupBase * (input.contractMarkupPct / 100));
  }

  const subtotalBeforeTax = roundCurrency(netDirectChange + overheadAmount + markupAmount);
  const taxAmount = roundCurrency(subtotalBeforeTax * (input.applicableTaxPct / 100));
  const netChangeOrderAmount = roundCurrency(subtotalBeforeTax + taxAmount);

  const rawRevisedContractValue = input.originalContractValue + input.previousChangeOrders + netChangeOrderAmount;
  if (!Number.isFinite(rawRevisedContractValue) || Math.abs(rawRevisedContractValue) > MAX_SAFE_CURRENCY) {
    return invalidChangeOrderResult('Revised contract value exceeds the safe currency range.');
  }
  const revisedContractValue = roundCurrency(rawRevisedContractValue);

  return {
    grossAdditions,
    creditsForRemovedWork,
    netDirectChange,
    overheadAmount,
    markupAmount,
    subtotalBeforeTax,
    taxAmount,
    netChangeOrderAmount,
    revisedContractValue,
    isDeductiveCredit,
    negativeRevisedContractWarning: revisedContractValue < 0,
    isValid: true,
  };
}
