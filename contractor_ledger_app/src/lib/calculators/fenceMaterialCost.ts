import { MAX_SAFE_CURRENCY, roundCurrency, roundPrecision } from '../financial/formatters';
import type { CurrencyBreakdownItem, OverheadMode } from '../financial/types';
import { computeOverheadAndPrice, hasInvalidFiniteNumbers } from './shared';

export type FenceStyle = 'panel' | 'picket';

export interface FenceRunInput {
  id: string;
  label: string;
  lengthFt: number;
}

export interface FenceMaterialInput {
  runs: FenceRunInput[];
  sharedCornersCount: number; // Number of corners where runs share a corner post (0..runs.length)
  postSpacingFt: number;
  gatesCount: number;
  gateWidthFt: number;
  fenceStyle: FenceStyle;
  panelWidthFt: number;
  picketWidthIn: number;
  picketSpacingIn: number;
  railsPerBay: number;
  railLengthFt: number;
  wasteAllowancePct: number;
  costPerPost: number;
  concreteCostPerPost: number;
  costPerPanelOrPicket: number;
  costPerRail: number;
  costPerGatePackage: number;
  laborCost: number;
  overheadMode: OverheadMode;
  overheadValue: number;
  targetMarginPct: number;
}

export interface FenceMaterialResult {
  totalRunLengthFt: number;
  totalGateWidthFt: number;
  netFencingLengthFt: number;
  totalBays: number;
  lineAndCornerPosts: number;
  additionalGatePosts: number;
  totalPosts: number;
  panelsNeeded: number;
  picketsNeeded: number;
  railsNeeded: number;
  postAndConcreteCost: number;
  panelsOrPicketsCost: number;
  railsCost: number;
  gatesCost: number;
  totalMaterialCost: number;
  laborCost: number;
  directCost: number;
  allocatedOverhead: number;
  totalCost: number;
  recommendedSellingPrice: number;
  expectedProfit: number;
  breakdown: CurrencyBreakdownItem[];
  isValid: boolean;
  errorMessage?: string;
}

function invalidFenceResult(errorMessage: string): FenceMaterialResult {
  return {
    totalRunLengthFt: 0,
    totalGateWidthFt: 0,
    netFencingLengthFt: 0,
    totalBays: 0,
    lineAndCornerPosts: 0,
    additionalGatePosts: 0,
    totalPosts: 0,
    panelsNeeded: 0,
    picketsNeeded: 0,
    railsNeeded: 0,
    postAndConcreteCost: 0,
    panelsOrPicketsCost: 0,
    railsCost: 0,
    gatesCost: 0,
    totalMaterialCost: 0,
    laborCost: 0,
    directCost: 0,
    allocatedOverhead: 0,
    totalCost: 0,
    recommendedSellingPrice: 0,
    expectedProfit: 0,
    breakdown: [],
    isValid: false,
    errorMessage,
  };
}

/**
 * Calculator 13: Fence Material & Cost Calculator
 * Properly accounts for multiple independent runs, shared corner posts, and gate openings.
 */
export function calculateFenceMaterialCost(input: FenceMaterialInput): FenceMaterialResult {
  const runs = input.runs || [];
  if (runs.length === 0) {
    return invalidFenceResult('Add at least one fence run.');
  }

  const values = [
    input.sharedCornersCount,
    input.postSpacingFt,
    input.gatesCount,
    input.gateWidthFt,
    input.panelWidthFt,
    input.picketWidthIn,
    input.picketSpacingIn,
    input.railsPerBay,
    input.railLengthFt,
    input.wasteAllowancePct,
    input.costPerPost,
    input.concreteCostPerPost,
    input.costPerPanelOrPicket,
    input.costPerRail,
    input.costPerGatePackage,
    input.laborCost,
    input.overheadValue,
    input.targetMarginPct,
    ...runs.map(r => r.lengthFt),
  ];
  if (hasInvalidFiniteNumbers(values, MAX_SAFE_CURRENCY)) {
    return invalidFenceResult('One or more inputs exceed the supported calculation range.');
  }
  if (input.postSpacingFt <= 0) {
    return invalidFenceResult('Post spacing must be greater than zero.');
  }
  if (runs.some(r => r.lengthFt < 0)) {
    return invalidFenceResult('Fence run lengths cannot be negative.');
  }
  const totalRunLengthFt = runs.reduce((sum, r) => sum + r.lengthFt, 0);
  if (totalRunLengthFt <= 0) {
    return invalidFenceResult('Total fence length must be greater than zero.');
  }
  if (input.gatesCount < 0 || input.gateWidthFt < 0 || input.sharedCornersCount < 0 || input.wasteAllowancePct < 0) {
    return invalidFenceResult('Gates, shared corners, and waste allowance cannot be negative.');
  }
  if (input.sharedCornersCount > runs.length) {
    return invalidFenceResult('Shared corners cannot exceed the number of fence runs.');
  }

  const totalGateWidthFt = input.gatesCount * input.gateWidthFt;
  if (totalGateWidthFt > totalRunLengthFt) {
    return invalidFenceResult('Total gate width cannot exceed total fence run length.');
  }

  const netFencingLengthFt = Math.max(0, totalRunLengthFt - totalGateWidthFt);

  // Allocate gate width proportionally across runs to avoid distorting post bay counts per run
  let totalBays = 0;
  let activeRuns = 0;
  const gateDeductionRatio = totalRunLengthFt > 0 ? netFencingLengthFt / totalRunLengthFt : 1;

  for (const run of runs) {
    if (run.lengthFt <= 0) continue;
    activeRuns += 1;
    const netRunLength = run.lengthFt * gateDeductionRatio;
    if (netRunLength > 0) {
      totalBays += Math.ceil(netRunLength / input.postSpacingFt);
    }
  }

  // Separate runs start with (bays + 1) posts each; each shared corner merges two corner posts into one (-1 post).
  const clampedSharedCorners = Math.min(input.sharedCornersCount, activeRuns);
  const lineAndCornerPosts = Math.max(0, totalBays + activeRuns - clampedSharedCorners);
  // Each mid-run gate opening splits a run into two segments, adding 1 terminal gate post
  const additionalGatePosts = input.gatesCount;
  const totalPosts = lineAndCornerPosts + additionalGatePosts;

  const wasteFactor = 1 + input.wasteAllowancePct / 100;
  let panelsNeeded = 0;
  let picketsNeeded = 0;
  let railsNeeded = 0;

  if (input.fenceStyle === 'panel') {
    if (input.panelWidthFt <= 0) {
      return invalidFenceResult('Panel width must be greater than zero.');
    }
    const netPanels = netFencingLengthFt > 0 ? Math.ceil(netFencingLengthFt / input.panelWidthFt) : 0;
    panelsNeeded = Math.ceil(netPanels * wasteFactor);
  } else {
    if (input.picketWidthIn <= 0 || input.picketSpacingIn < 0 || input.railsPerBay < 0 || input.railLengthFt <= 0) {
      return invalidFenceResult('Picket width and rail length must be greater than zero.');
    }
    const netPickets = netFencingLengthFt > 0
      ? Math.ceil((netFencingLengthFt * 12) / (input.picketWidthIn + input.picketSpacingIn))
      : 0;
    picketsNeeded = Math.ceil(netPickets * wasteFactor);
    const totalRailsLinearFt = netFencingLengthFt * input.railsPerBay;
    railsNeeded = totalRailsLinearFt > 0
      ? Math.ceil((totalRailsLinearFt * wasteFactor) / input.railLengthFt)
      : 0;
  }

  const postAndConcreteCost = roundCurrency(totalPosts * (Math.max(0, input.costPerPost) + Math.max(0, input.concreteCostPerPost)));
  const panelsOrPicketsCost = input.fenceStyle === 'panel'
    ? roundCurrency(panelsNeeded * Math.max(0, input.costPerPanelOrPicket))
    : roundCurrency(picketsNeeded * Math.max(0, input.costPerPanelOrPicket));
  const railsCost = roundCurrency(railsNeeded * Math.max(0, input.costPerRail));
  const gatesCost = roundCurrency(input.gatesCount * Math.max(0, input.costPerGatePackage));
  const totalMaterialCost = roundCurrency(postAndConcreteCost + panelsOrPicketsCost + railsCost + gatesCost);

  const laborCost = roundCurrency(Math.max(0, input.laborCost));
  const directCost = roundCurrency(totalMaterialCost + laborCost);

  const pricing = computeOverheadAndPrice({
    directCost,
    overheadMode: input.overheadMode,
    overheadValue: input.overheadValue,
    targetMarginPct: input.targetMarginPct,
  });
  if (!pricing.isValid) {
    return invalidFenceResult(pricing.errorMessage ?? 'Unable to compute fence pricing.');
  }

  const denominator = pricing.sellingPrice > 0 ? pricing.sellingPrice : Math.max(pricing.totalCost, 1);
  const breakdown: CurrencyBreakdownItem[] = [];
  if (totalMaterialCost > 0) {
    breakdown.push({ id: 'materials', label: 'Posts, Fencing & Gates', amount: totalMaterialCost, percentageOfTotal: roundCurrency((totalMaterialCost / denominator) * 100), color: 'var(--color-chart-materials)' });
  }
  if (laborCost > 0) {
    breakdown.push({ id: 'labor', label: 'Installation Labor', amount: laborCost, percentageOfTotal: roundCurrency((laborCost / denominator) * 100), color: 'var(--color-chart-labor)' });
  }
  if (pricing.allocatedOverhead > 0) {
    breakdown.push({ id: 'overhead', label: 'Allocated Overhead', amount: pricing.allocatedOverhead, percentageOfTotal: roundCurrency((pricing.allocatedOverhead / denominator) * 100), color: 'var(--color-chart-overhead)' });
  }
  if (pricing.profit > 0) {
    breakdown.push({ id: 'profit', label: 'Gross Profit', amount: pricing.profit, percentageOfTotal: roundCurrency((pricing.profit / denominator) * 100), color: 'var(--color-chart-profit)' });
  }

  return {
    totalRunLengthFt: roundPrecision(totalRunLengthFt, 2),
    totalGateWidthFt: roundPrecision(totalGateWidthFt, 2),
    netFencingLengthFt: roundPrecision(netFencingLengthFt, 2),
    totalBays,
    lineAndCornerPosts,
    additionalGatePosts,
    totalPosts,
    panelsNeeded,
    picketsNeeded,
    railsNeeded,
    postAndConcreteCost,
    panelsOrPicketsCost,
    railsCost,
    gatesCost,
    totalMaterialCost,
    laborCost,
    directCost,
    allocatedOverhead: pricing.allocatedOverhead,
    totalCost: pricing.totalCost,
    recommendedSellingPrice: pricing.sellingPrice,
    expectedProfit: pricing.profit,
    breakdown,
    isValid: true,
  };
}
