import type { ContractorSharedSettings } from './types';
import { MAX_SAFE_CURRENCY } from './formatters';

export const DEFAULT_SHARED_SETTINGS: ContractorSharedSettings = {
  version: 2,
  defaultLaborRate: 65, // Editable starter assumption; not a verified market rate
  defaultBurdenPercent: 22, // Editable starter assumption; not a statutory tax rate
  defaultOverheadPercent: 15, // Editable starter assumption
  defaultTargetMarginPercent: 25, // Editable starter assumption
  defaultVehicleCostPerMile: 0.70, // Editable starter assumption; not an IRS or verified fleet cost guarantee
  defaultMaterialMarkupPercent: 25, // Editable starter assumption
  preferredUnit: 'hrs',
  updatedAt: new Date().toISOString(),
};

const STORAGE_KEY_V1 = 'contractor_ledger_user_defaults_v1';
const STORAGE_KEY_V2 = 'contractor_ledger_user_defaults_v2';

function readNonNegativeNumber(value: unknown, fallback: number, max = MAX_SAFE_CURRENCY): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) return fallback;
  return Math.min(value, max);
}

export function isStorageAvailable(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    const testKey = '__test_storage__';
    window.localStorage.setItem(testKey, '1');
    window.localStorage.removeItem(testKey);
    return true;
  } catch {
    return false;
  }
}

function parseSharedSettingsRecord(parsed: Record<string, unknown>): ContractorSharedSettings | null {
  const version = parsed.version;
  if (version !== 1 && version !== 2) {
    return null;
  }

  return {
    version: 2,
    defaultLaborRate: readNonNegativeNumber(
      parsed.defaultLaborRate,
      DEFAULT_SHARED_SETTINGS.defaultLaborRate,
    ),
    defaultBurdenPercent: readNonNegativeNumber(
      parsed.defaultBurdenPercent,
      DEFAULT_SHARED_SETTINGS.defaultBurdenPercent,
      100,
    ),
    defaultOverheadPercent: readNonNegativeNumber(
      parsed.defaultOverheadPercent,
      DEFAULT_SHARED_SETTINGS.defaultOverheadPercent,
      100,
    ),
    defaultTargetMarginPercent: readNonNegativeNumber(
      parsed.defaultTargetMarginPercent,
      DEFAULT_SHARED_SETTINGS.defaultTargetMarginPercent,
      99,
    ),
    defaultVehicleCostPerMile: version === 2
      ? readNonNegativeNumber(
          parsed.defaultVehicleCostPerMile,
          DEFAULT_SHARED_SETTINGS.defaultVehicleCostPerMile,
          100,
        )
      : DEFAULT_SHARED_SETTINGS.defaultVehicleCostPerMile,
    defaultMaterialMarkupPercent: version === 2
      ? readNonNegativeNumber(
          parsed.defaultMaterialMarkupPercent,
          DEFAULT_SHARED_SETTINGS.defaultMaterialMarkupPercent,
          300,
        )
      : DEFAULT_SHARED_SETTINGS.defaultMaterialMarkupPercent,
    preferredUnit: typeof parsed.preferredUnit === 'string' ? parsed.preferredUnit : DEFAULT_SHARED_SETTINGS.preferredUnit,
    updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : new Date().toISOString(),
  };
}

export function loadSharedSettings(): ContractorSharedSettings {
  if (!isStorageAvailable()) {
    return { ...DEFAULT_SHARED_SETTINGS };
  }

  try {
    const rawV2 = window.localStorage.getItem(STORAGE_KEY_V2);
    if (rawV2) {
      const parsedV2 = JSON.parse(rawV2);
      if (parsedV2 && typeof parsedV2 === 'object') {
        const normalized = parseSharedSettingsRecord(parsedV2 as Record<string, unknown>);
        if (normalized) return normalized;
      }
      return { ...DEFAULT_SHARED_SETTINGS };
    }

    // Safe v1 -> v2 migration: preserve existing user preferences without erasing them
    const rawV1 = window.localStorage.getItem(STORAGE_KEY_V1);
    if (!rawV1) return { ...DEFAULT_SHARED_SETTINGS };

    const parsedV1 = JSON.parse(rawV1);
    if (parsedV1 && typeof parsedV1 === 'object') {
      const migrated = parseSharedSettingsRecord(parsedV1 as Record<string, unknown>);
      if (migrated) {
        try {
          window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(migrated));
        } catch {
          // Ignore write errors during read migration
        }
        return migrated;
      }
    }
    return { ...DEFAULT_SHARED_SETTINGS };
  } catch (err) {
    console.warn('Could not read Contractor Ledger settings from localStorage, falling back to defaults.', err);
    return { ...DEFAULT_SHARED_SETTINGS };
  }
}

export function saveSharedSettings(settings: Partial<ContractorSharedSettings>): boolean {
  if (!isStorageAvailable()) return false;

  try {
    const current = loadSharedSettings();
    const candidate = { ...current, ...settings };
    if (
      !Number.isFinite(candidate.defaultLaborRate) ||
      candidate.defaultLaborRate < 0 || candidate.defaultLaborRate > MAX_SAFE_CURRENCY ||
      !Number.isFinite(candidate.defaultBurdenPercent) ||
      candidate.defaultBurdenPercent < 0 || candidate.defaultBurdenPercent > 100 ||
      !Number.isFinite(candidate.defaultOverheadPercent) ||
      candidate.defaultOverheadPercent < 0 || candidate.defaultOverheadPercent > 100 ||
      !Number.isFinite(candidate.defaultTargetMarginPercent) ||
      candidate.defaultTargetMarginPercent < 0 || candidate.defaultTargetMarginPercent > 99 ||
      !Number.isFinite(candidate.defaultVehicleCostPerMile) ||
      candidate.defaultVehicleCostPerMile < 0 || candidate.defaultVehicleCostPerMile > 100 ||
      !Number.isFinite(candidate.defaultMaterialMarkupPercent) ||
      candidate.defaultMaterialMarkupPercent < 0 || candidate.defaultMaterialMarkupPercent > 300
    ) {
      return false;
    }

    const updated: ContractorSharedSettings = {
      ...candidate,
      version: 2,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(STORAGE_KEY_V2, JSON.stringify(updated));
    return true;
  } catch (err) {
    console.warn('Could not save Contractor Ledger settings to localStorage.', err);
    return false;
  }
}

export function resetSharedSettings(): ContractorSharedSettings {
  if (isStorageAvailable()) {
    try {
      window.localStorage.removeItem(STORAGE_KEY_V2);
      window.localStorage.removeItem(STORAGE_KEY_V1);
    } catch (err) {
      console.warn('Could not reset localStorage.', err);
    }
  }
  return { ...DEFAULT_SHARED_SETTINGS };
}
