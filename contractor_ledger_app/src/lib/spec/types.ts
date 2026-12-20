import type { CurrencyBreakdownItem } from '../financial/types';

export type SpecValue = number | string | boolean;
export type SpecValues = Record<string, SpecValue>;

export interface FieldOption {
  value: string;
  label: string;
}

export interface BaseFieldSpec {
  key: string;
  label: string;
  hint?: string;
  colSpan?: 1 | 2;
  showWhen?: (values: SpecValues) => boolean;
}

export interface NumberFieldSpec extends BaseFieldSpec {
  kind: 'number' | 'currency' | 'percent';
  defaultValue: number;
  min?: number;
  max?: number;
  step?: number | string;
  unitLabel?: string;
}

export interface SelectFieldSpec extends BaseFieldSpec {
  kind: 'select';
  defaultValue: string;
  options: FieldOption[];
}

export interface ToggleFieldSpec extends BaseFieldSpec {
  kind: 'toggle';
  defaultValue: string;
  options: FieldOption[];
}

export interface CheckboxFieldSpec extends BaseFieldSpec {
  kind: 'checkbox';
  defaultValue: boolean;
}

export type FieldSpec =
  | NumberFieldSpec
  | SelectFieldSpec
  | ToggleFieldSpec
  | CheckboxFieldSpec;

export interface FieldSectionSpec {
  title?: string;
  subtitle?: string;
  fields: FieldSpec[];
}

export interface ResultPrimary {
  label: string;
  /** Numeric dollar value rendered with CurrencyAmount, or formatted text string. */
  currencyValue?: number;
  textValue?: string;
  unitSuffix?: string;
  subLabel?: string;
  subValue?: string;
  subTone?: 'neutral' | 'positive' | 'negative';
}

export interface ResultSubKpi {
  label: string;
  value: string;
  note?: string;
}

export interface ResultRow {
  label: string;
  value: string;
  bold?: boolean;
  tone?: 'neutral' | 'positive' | 'negative';
}

export interface ResultAlert {
  level: 'info' | 'warning' | 'critical';
  title?: string;
  text: string;
}

export interface ComputeOutput {
  isValid: boolean;
  errorMessage?: string;
  isAlert?: boolean;
  primary: ResultPrimary;
  subKpis?: ResultSubKpi[];
  rows?: ResultRow[];
  breakdown?: {
    totalAmount: number;
    totalLabel: string;
    items: CurrencyBreakdownItem[];
  };
  alerts?: ResultAlert[];
  exportAssumptions?: string[];
  exportLineItems?: Array<{ label: string; quantityDisplay?: string; amount: number }>;
  exportFinalPrice?: number;
}

export interface CalculatorSpec {
  id: string;
  iconName: string;
  headerTitle: string;
  headerSubtitle: string;
  safetyBanner?: {
    title: string;
    points: string[];
    variant?: 'warning' | 'critical';
  };
  exportTitle: string;
  exportMode: 'planning' | 'quote';
  sections: FieldSectionSpec[];
  compute: (values: SpecValues) => ComputeOutput;
}

export interface CalculatorPageDoc {
  calculatorId: string;
  slug: string;
  categoryId: string;
  number: number;
  cardTitle: string;
  shortTitle: string;
  cardDescription: string;
  breadcrumbLabel: string;
  keywords: string[];
  iconName: string;
  isSafetySensitive?: boolean;
  title: string;
  description: string;
  h1: string;
  lead: string;
  instructions: string;
  formulaHeading: string;
  formulaIntro: string;
  formulas: Array<{ text: string; highlight?: boolean }>;
  formulaNote: string;
  exampleIntro: string;
  exampleInputs: string[];
  exampleOutputs: Array<{ text: string; tone?: 'normal' | 'copper' | 'profit' }>;
  exampleDisclaimer: string;
  limitations: string[];
  sources: Array<{ label: string; detail: string }>;
  related: Array<{ href: string; title: string; description: string }>;
}

export function num(values: SpecValues, key: string): number {
  const v = values[key];
  return typeof v === 'number' && Number.isFinite(v) ? v : 0;
}

export function str(values: SpecValues, key: string): string {
  const v = values[key];
  return typeof v === 'string' ? v : '';
}

export function bool(values: SpecValues, key: string): boolean {
  return Boolean(values[key]);
}

export function getDefaultValues(spec: CalculatorSpec): SpecValues {
  const out: SpecValues = {};
  for (const section of spec.sections) {
    for (const field of section.fields) {
      out[field.key] = field.defaultValue;
    }
  }
  return out;
}
