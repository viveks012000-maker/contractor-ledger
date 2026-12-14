import type { EstimateLineItem } from './types';
import { roundCurrency, MAX_SAFE_CURRENCY } from './formatters';

export interface EstimateTransferPayload {
  version: 1;
  sourceName: string;
  sourceRoute: string;
  createdAt: string;
  laborCost: number;
  materialCost: number;
  otherCost: number;
  suggestedOverheadMode?: 'fixed' | 'percentage';
  suggestedOverheadValue?: number;
  suggestedMarginPct?: number;
  lineItems: EstimateLineItem[];
}

const TRANSFER_STORAGE_KEY = 'contractor_ledger_estimate_transfer_v1';

function safeCost(value: number): number {
  if (!Number.isFinite(value) || value < 0 || value > MAX_SAFE_CURRENCY) return 0;
  return roundCurrency(value);
}

export function saveEstimateTransfer(payload: Omit<EstimateTransferPayload, 'version' | 'createdAt'>): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const cleanPayload: EstimateTransferPayload = {
      version: 1,
      sourceName: payload.sourceName,
      sourceRoute: payload.sourceRoute,
      createdAt: new Date().toISOString(),
      laborCost: safeCost(payload.laborCost),
      materialCost: safeCost(payload.materialCost),
      otherCost: safeCost(payload.otherCost),
      suggestedOverheadMode: payload.suggestedOverheadMode,
      suggestedOverheadValue: payload.suggestedOverheadValue !== undefined ? safeCost(payload.suggestedOverheadValue) : undefined,
      suggestedMarginPct: payload.suggestedMarginPct !== undefined && Number.isFinite(payload.suggestedMarginPct)
        ? Math.min(Math.max(payload.suggestedMarginPct, 0), 99)
        : undefined,
      lineItems: (payload.lineItems || []).map((item, idx) => ({
        id: item.id || `transfer-${idx + 1}`,
        category: item.category,
        description: item.description,
        quantity: Number.isFinite(item.quantity) && item.quantity >= 0 ? item.quantity : 0,
        unit: item.unit || 'ea',
        unitCost: safeCost(item.unitCost),
      })),
    };
    window.sessionStorage.setItem(TRANSFER_STORAGE_KEY, JSON.stringify(cleanPayload));
    return true;
  } catch {
    return false;
  }
}

export function loadEstimateTransfer(): EstimateTransferPayload | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.sessionStorage.getItem(TRANSFER_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.version !== 1) return null;
    return parsed as EstimateTransferPayload;
  } catch {
    return null;
  }
}

export function clearEstimateTransfer(): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.removeItem(TRANSFER_STORAGE_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function navigateWithEstimateTransfer(
  target: 'job-pricing' | 'project-estimate',
  payload: Omit<EstimateTransferPayload, 'version' | 'createdAt'>
): void {
  if (typeof window === 'undefined') return;
  saveEstimateTransfer(payload);
  window.location.assign(`/calculators/${target}/?import=1`);
}
