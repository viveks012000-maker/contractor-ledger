import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type DeckBoardOrientation = 'along-length' | 'along-width' | 'diagonal';

export interface DeckMaterialInput {
  deckLengthFt: number;
  deckWidthFt: number;
  boardWidthIn: number;
  boardLengthFt: number;
  boardSpacingIn: number;
  boardOrientation: DeckBoardOrientation;
  wasteAllowancePct: number;
  joistSpacingIn: number; // Used strictly for fastener count estimation, not structural span engineering
  fastenersPerCrossing: number;
  fastenersPerBox: number;
  costPerBoard: number;
  costPerFastenerBox: number;
  substructureAndHardwareCost: number;
  laborCost: number;
  additionalExpenses: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface DeckMaterialResult {
  deckAreaSqFt: number;
  estimatedRows: number;
  netLinearFt: number;
  wasteAdjustedLinearFt: number;
  netBoards: number;
  boardsToPurchase: number;
  estimatedFasteners: number;
  fastenerBoxesToPurchase: number;
  deckingMaterialCost: number;
  fastenerMaterialCost: number;
  totalMaterialCost: number;
  laborCost: number;
  additionalExpenses: number;
  directJobCost: number;
  allocatedOverhead: number;
  totalCost: number;
  recommendedSellingPrice: number;
  expectedGrossProfit: number;
  actualMarginPct: number;
  markupEquivalentPct: number;
  costPerSqFt: number;
  pricePerSqFt: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidDeckResult(errorMessage: string): DeckMaterialResult {
  return {
    deckAreaSqFt: 0,
    estimatedRows: 0,
    netLinearFt: 0,
    wasteAdjustedLinearFt: 0,
    netBoards: 0,
    boardsToPurchase: 0,
    estimatedFasteners: 0,
    fastenerBoxesToPurchase: 0,
    deckingMaterialCost: 0,
    fastenerMaterialCost: 0,
    totalMaterialCost: 0,
    laborCost: 0,
    additionalExpenses: 0,
    directJobCost: 0,
    allocatedOverhead: 0,
    totalCost: 0,
    recommendedSellingPrice: 0,
    expectedGrossProfit: 0,
    actualMarginPct: 0,
    markupEquivalentPct: 0,
    costPerSqFt: 0,
    pricePerSqFt: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 7: Deck Material & Cost Calculator
 * Surface material & job-pricing estimate only; does NOT perform structural framing or load-bearing engineering.
 */
export function calculateDeckMaterialCost(input: DeckMaterialInput): DeckMaterialResult {
  const numericInputs = [
    input.deckLengthFt,
    input.deckWidthFt,
    input.boardWidthIn,
    input.boardLengthFt,
    input.boardSpacingIn,
    input.wasteAllowancePct,
    input.joistSpacingIn,
    input.fastenersPerCrossing,
    input.fastenersPerBox,
    input.costPerBoard,
    input.costPerFastenerBox,
    input.substructureAndHardwareCost,
    input.laborCost,
    input.additionalExpenses,
    input.overheadValue,
    input.targetMarginPct,
  ];

  if (hasInvalidFiniteNumbers(numericInputs, MAX_SAFE_CURRENCY)) {
    return invalidDeckResult('One or more inputs exceed the supported calculation range.');
  }

  if (input.deckLengthFt <= 0 || input.deckWidthFt <= 0) {
    return invalidDeckResult('Deck length and width must be greater than zero.');
  }
  if (input.boardWidthIn <= 0 || input.boardLengthFt <= 0) {
    return invalidDeckResult('Board width and board length must be greater than zero.');
  }
  if (input.boardSpacingIn < 0 || input.wasteAllowancePct < 0) {
    return invalidDeckResult('Board spacing and waste allowance cannot be negative.');
  }
  if (input.joistSpacingIn <= 0) {
    return invalidDeckResult('Joist spacing for fastener estimation must be greater than zero.');
  }
  if (input.fastenersPerCrossing < 0 || input.fastenersPerBox < 0) {
    return invalidDeckResult('Fastener counts cannot be negative.');
  }

  const deckAreaSqFt = roundPrecision(input.deckLengthFt * input.deckWidthFt, 2);
  const pitchIn = input.boardWidthIn + input.boardSpacingIn;
  const pitchFt = pitchIn / 12;

  let estimatedRows = 0;
  let netLinearFt = 0;

  if (input.boardOrientation === 'along-length') {
    estimatedRows = Math.ceil((input.deckWidthFt * 12) / pitchIn);
    netLinearFt = estimatedRows * input.deckLengthFt;
  } else if (input.boardOrientation === 'along-width') {
    estimatedRows = Math.ceil((input.deckLengthFt * 12) / pitchIn);
    netLinearFt = estimatedRows * input.deckWidthFt;
  } else {
    // Diagonal 45-degree deck boards: area divided by effective board module width
    netLinearFt = deckAreaSqFt / pitchFt;
    estimatedRows = Math.ceil(Math.sqrt(input.deckLengthFt * input.deckLengthFt + input.deckWidthFt * input.deckWidthFt) / pitchFt);
  }

  const wasteFactor = 1 + input.wasteAllowancePct / 100;
  const wasteAdjustedLinearFt = roundPrecision(netLinearFt * wasteFactor, 2);
  const netBoards = roundPrecision(netLinearFt / input.boardLengthFt, 2);
  const boardsToPurchase = Math.ceil(wasteAdjustedLinearFt / input.boardLengthFt);

  // Fastener estimate across joist crossings
  const runLengthFtForJoists = input.boardOrientation === 'along-width' ? input.deckWidthFt : input.deckLengthFt;
  const joistLines = input.boardOrientation === 'diagonal'
    ? Math.floor(((input.deckLengthFt + input.deckWidthFt) * 6) / input.joistSpacingIn) + 1
    : Math.floor((runLengthFtForJoists * 12) / input.joistSpacingIn) + 1;
  const netCrossings = input.boardOrientation === 'diagonal'
    ? (netLinearFt * 12) / input.joistSpacingIn + estimatedRows
    : estimatedRows * joistLines;

  const estimatedFasteners = Math.ceil(netCrossings * input.fastenersPerCrossing * wasteFactor);
  const fastenerBoxesToPurchase = input.fastenersPerBox > 0 && estimatedFasteners > 0
    ? Math.ceil(estimatedFasteners / input.fastenersPerBox)
    : 0;

  const deckingMaterialCost = roundCurrency(boardsToPurchase * Math.max(0, input.costPerBoard));
  const fastenerMaterialCost = roundCurrency(fastenerBoxesToPurchase * Math.max(0, input.costPerFastenerBox));
  const substructure = roundCurrency(Math.max(0, input.substructureAndHardwareCost));
  const totalMaterialCost = roundCurrency(deckingMaterialCost + fastenerMaterialCost + substructure);

  const laborCost = roundCurrency(Math.max(0, input.laborCost));
  const additionalExpenses = roundCurrency(Math.max(0, input.additionalExpenses));
  const directJobCost = roundCurrency(totalMaterialCost + laborCost + additionalExpenses);

  const pricing = computeOverheadAndPrice({
    directCost: directJobCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });

  if (!pricing.isValid) {
    return invalidDeckResult(pricing.errorMessage ?? 'Unable to calculate job price.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({
      id: 'materials',
      label: 'Decking, Fasteners & Hardware',
      amount: totalMaterialCost,
      percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100),
      color: 'var(--color-chart-materials)',
    });
  }
  if (laborCost > 0) {
    breakdown.push({
      id: 'labor',
      label: 'Installation Labor',
      amount: laborCost,
      percentageOfTotal: roundCurrency((laborCost / denominator) * 100),
      color: 'var(--color-chart-labor)',
    });
  }
  if (additionalExpenses > 0) {
    breakdown.push({
      id: 'other',
      label: 'Additional Job Expenses',
      amount: additionalExpenses,
      percentageOfTotal: roundCurrency((additionalExpenses / denominator) * 100),
      color: 'var(--color-chart-other)',
    });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({
      id: 'overhead',
      label: 'Allocated Overhead',
      amount: pricing.allocatedOverhead,
      percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100),
      color: 'var(--color-chart-overhead)',
    });
  }
  if (pricing.profit > 0) {
    breakdown.push({
      id: 'profit',
      label: 'Gross Profit',
      amount: pricing.profit,
      percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100),
      color: 'var(--color-chart-profit)',
    });
  }

  return {
    deckAreaSqFt,
    estimatedRows,
    netLinearFt: roundPrecision(netLinearFt, 2),
    wasteAdjustedLinearFt,
    netBoards,
    boardsToPurchase,
    estimatedFasteners,
    fastenerBoxesToPurchase,
    deckingMaterialCost,
    fastenerMaterialCost,
    totalMaterialCost,
    laborCost,
    additionalExpenses,
    directJobCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedGrossProfit: pricing.profit,
    actualMarginPct: pricing.actualMarginPct,
    markupEquivalentPct: pricing.markupEquivalentPct,
    costPerSqFt: roundCurrency(pricing.totalCost / deckAreaSqFt),
    pricePerSqFt: roundCurrency(pricing.sellingPrice / deckAreaSqFt),
    breakdown,
    isValid: true,
  };
}
