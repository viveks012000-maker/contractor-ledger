import React, { useMemo, useState } from 'react';
import { CurrencyInput } from './CurrencyInput';
import { NumberInput } from './NumberInput';
import { PercentageInput } from './PercentageInput';
import { SelectInput } from './SelectInput';
import { SegmentedToggle } from './SegmentedToggle';
import { CurrencyAmount } from './CurrencyAmount';
import { ProfitBreakdownBar } from './ProfitBreakdownBar';
import { CalculatorHeader } from './CalculatorHeader';
import { SafetyNoticeBanner } from './SafetyNoticeBanner';
import { EstimateExportBar } from './EstimateExportBar';
import {
  getDefaultValues,
  type CalculatorSpec,
  type FieldSpec,
  type SpecValue,
  type SpecValues,
} from '../../lib/spec/types';

interface SpecCalculatorProps {
  spec: CalculatorSpec;
}

export const SpecCalculator: React.FC<SpecCalculatorProps> = ({ spec }) => {
  const defaults = useMemo(() => getDefaultValues(spec), [spec]);
  const [values, setValues] = useState<SpecValues>(defaults);

  const setField = (key: string, value: SpecValue) => {
    setValues(prev => ({ ...prev, [key]: value }));
  };

  const handleReset = () => {
    setValues(getDefaultValues(spec));
  };

  const output = spec.compute(values);

  const planningSummaryRows = useMemo(() => {
    if (!output.isValid) return [];
    const list: Array<{ label: string; value: string }> = [];
    const primaryVal =
      output.primary.currencyValue !== undefined
        ? output.primary.currencyValue.toLocaleString('en-US', { style: 'currency', currency: 'USD' })
        : `${output.primary.textValue ?? ''}${output.primary.unitSuffix ? ` ${output.primary.unitSuffix}` : ''}`;
    list.push({ label: output.primary.label, value: primaryVal.trim() });
    if (output.primary.subLabel && output.primary.subValue) {
      list.push({ label: output.primary.subLabel, value: output.primary.subValue });
    }
    for (const kpi of output.subKpis ?? []) {
      list.push({ label: kpi.label, value: kpi.note ? `${kpi.value} (${kpi.note})` : kpi.value });
    }
    for (const row of output.rows ?? []) {
      list.push({ label: row.label, value: row.value });
    }
    return list;
  }, [output]);

  const renderField = (field: FieldSpec) => {
    if (field.showWhen && !field.showWhen(values)) return null;
    const fieldId = `${spec.id}-${field.key}`;
    const spanClass = field.colSpan === 2 || field.kind === 'toggle' || field.kind === 'checkbox'
      ? 'sm:col-span-2'
      : '';

    if (field.kind === 'currency') {
      return (
        <CurrencyInput
          key={field.key}
          id={fieldId}
          label={field.label}
          hint={field.hint}
          value={Number(values[field.key] ?? field.defaultValue)}
          onChange={v => setField(field.key, v)}
          min={field.min ?? 0}
          max={field.max}
          step={field.step ?? 'any'}
          className={spanClass}
        />
      );
    }

    if (field.kind === 'percent') {
      return (
        <PercentageInput
          key={field.key}
          id={fieldId}
          label={field.label}
          hint={field.hint}
          value={Number(values[field.key] ?? field.defaultValue)}
          onChange={v => setField(field.key, v)}
          min={field.min ?? 0}
          max={field.max ?? 100}
          step={field.step ?? 'any'}
          className={spanClass}
        />
      );
    }

    if (field.kind === 'number') {
      return (
        <NumberInput
          key={field.key}
          id={fieldId}
          label={field.label}
          hint={field.hint}
          value={Number(values[field.key] ?? field.defaultValue)}
          onChange={v => setField(field.key, v)}
          min={field.min ?? 0}
          max={field.max}
          step={field.step ?? 'any'}
          unitLabel={field.unitLabel}
          className={spanClass}
        />
      );
    }

    if (field.kind === 'select') {
      return (
        <SelectInput
          key={field.key}
          id={fieldId}
          label={field.label}
          hint={field.hint}
          value={String(values[field.key] ?? field.defaultValue)}
          onChange={v => setField(field.key, v)}
          options={field.options}
          className={spanClass}
        />
      );
    }

    if (field.kind === 'toggle') {
      return (
        <div key={field.key} className={spanClass}>
          <SegmentedToggle
            label={field.label}
            value={String(values[field.key] ?? field.defaultValue)}
            onChange={v => setField(field.key, v)}
            options={field.options}
          />
          {field.hint && <p className="text-xs text-text-secondary mt-1">{field.hint}</p>}
        </div>
      );
    }

    return (
      <div key={field.key} className={spanClass}>
        <label htmlFor={fieldId} className="flex items-start gap-2.5 text-sm font-medium text-text-primary cursor-pointer py-1">
          <input
            id={fieldId}
            type="checkbox"
            checked={Boolean(values[field.key])}
            onChange={e => setField(field.key, e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-border-default accent-brand-copper shrink-0"
          />
          <span className="min-w-0">
            <span className="block font-semibold leading-snug">{field.label}</span>
            {field.hint && <span className="block text-xs text-text-secondary font-normal mt-0.5">{field.hint}</span>}
          </span>
        </label>
      </div>
    );
  };

  return (
    <div className="calculator-workspace bg-surface rounded-xl border border-border-default shadow-card p-6 md:p-8">
      <CalculatorHeader
        iconName={spec.iconName}
        title={spec.headerTitle}
        subtitle={spec.headerSubtitle}
        onReset={handleReset}
      />

      {spec.safetyBanner && (
        <SafetyNoticeBanner
          title={spec.safetyBanner.title}
          points={spec.safetyBanner.points}
          variant={spec.safetyBanner.variant ?? 'warning'}
          className="mb-6"
        />
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Inputs Column (Below results on mobile/tablet, Left on desktop) */}
        <div className="order-2 lg:order-1 lg:col-span-7 space-y-5">
          {spec.sections.map((section, idx) => {
            const visibleFields = section.fields.filter(f => !f.showWhen || f.showWhen(values));
            if (visibleFields.length === 0) return null;
            const boxed = Boolean(section.title);
            return (
              <div
                key={section.title ?? `section-${idx}`}
                className={boxed ? 'p-4 rounded-lg bg-canvas border border-border-default space-y-4' : 'space-y-4'}
              >
                {section.title && (
                  <div>
                    <div className="text-xs font-bold uppercase tracking-wider text-text-primary">
                      {section.title}
                    </div>
                    {section.subtitle && (
                      <p className="text-xs text-text-secondary mt-0.5">{section.subtitle}</p>
                    )}
                  </div>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {visibleFields.map(renderField)}
                </div>
              </div>
            );
          })}
        </div>

        {/* Live Result Panel (Top on mobile/tablet, Sticky Right on desktop) */}
        <div className="order-1 lg:order-2 lg:col-span-5">
          <div className={`result-panel p-6 space-y-5 lg:sticky lg:top-24 ${output.isAlert ? 'result-panel--loss' : ''}`}>
            {!output.isValid ? (
              <p role="alert" className="rounded border border-error-border bg-error-bg/20 p-3 text-sm font-medium text-error-text">
                {output.errorMessage ?? 'Enter valid finite values to calculate.'}
              </p>
            ) : (
              <>
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-text-secondary block">
                    {output.primary.label}
                  </span>
                  {output.primary.currencyValue !== undefined ? (
                    <CurrencyAmount
                      value={output.primary.currencyValue}
                      aria-live="polite"
                      aria-atomic="true"
                      className="leading-tight font-bold font-sans tracking-tight text-white tabular-nums"
                    />
                  ) : (
                    <div
                      aria-live="polite"
                      aria-atomic="true"
                      className="mt-1 flex flex-wrap items-baseline gap-2"
                    >
                      <span className="text-3xl sm:text-4xl font-bold font-sans tracking-tight text-white tabular-nums break-words">
                        {output.primary.textValue}
                      </span>
                      {output.primary.unitSuffix && (
                        <span className="text-base font-semibold text-text-secondary">
                          {output.primary.unitSuffix}
                        </span>
                      )}
                    </div>
                  )}
                  {output.primary.subLabel && output.primary.subValue && (
                    <div className="flex flex-wrap justify-between items-start gap-2 mt-2 pt-2 border-t border-brand-copper-border/40 text-xs">
                      <span className="text-text-secondary min-w-0">{output.primary.subLabel}</span>
                      <span
                        className={`font-bold tabular-nums text-right min-w-0 max-w-full break-words ${
                          output.primary.subTone === 'positive'
                            ? 'text-profit-inverse'
                            : output.primary.subTone === 'negative'
                              ? 'text-error-text'
                              : 'text-white'
                        }`}
                      >
                        {output.primary.subValue}
                      </span>
                    </div>
                  )}
                </div>

                {output.subKpis && output.subKpis.length > 0 && (
                  <div className="grid grid-cols-2 gap-3">
                    {output.subKpis.map(kpi => (
                      <div key={kpi.label} className="p-3.5 rounded-lg bg-surface border border-border-default min-w-0">
                        <span className="text-xs text-text-secondary block leading-snug">{kpi.label}</span>
                        <span className="text-lg sm:text-xl font-bold text-text-primary tabular-nums block mt-0.5 break-words">
                          {kpi.value}
                        </span>
                        {kpi.note && (
                          <span className="text-[11px] text-text-muted block mt-0.5 leading-snug break-words">
                            {kpi.note}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {output.rows && output.rows.length > 0 && (
                  <div className="space-y-2 text-xs border-t border-brand-copper-border/60 pt-3">
                    {output.rows.map((row, idx) => (
                      <div
                        key={`${row.label}-${idx}`}
                        className={`flex flex-wrap justify-between items-start gap-x-3 gap-y-0.5 ${
                          row.bold ? 'pt-1.5 border-t border-brand-copper-border/40 font-bold text-text-primary' : ''
                        }`}
                      >
                        <span className={`min-w-0 break-words ${row.bold ? 'text-text-primary' : 'text-text-secondary'}`}>{row.label}</span>
                        <span
                          className={`tabular-nums text-right min-w-0 max-w-full break-words ${
                            row.tone === 'positive'
                              ? 'font-bold text-profit-inverse'
                              : row.tone === 'negative'
                                ? 'font-bold text-error-text'
                                : row.bold
                                  ? 'text-white'
                                  : 'font-semibold text-text-primary'
                          }`}
                        >
                          {row.value}
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {output.breakdown && output.breakdown.items.length > 0 && (
                  <ProfitBreakdownBar
                    totalAmount={output.breakdown.totalAmount}
                    totalLabel={output.breakdown.totalLabel}
                    items={output.breakdown.items}
                    className="pt-2"
                  />
                )}

                {output.alerts && output.alerts.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {output.alerts.map((alert, idx) => (
                      <div
                        key={idx}
                        role={alert.level === 'critical' ? 'alert' : 'note'}
                        className={`rounded-md border p-3 text-xs leading-relaxed ${
                          alert.level === 'critical'
                            ? 'border-error-border bg-error-bg/20 text-white'
                            : alert.level === 'warning'
                              ? 'border-brand-copper-border bg-brand-copper/15 text-white'
                              : 'border-border-default bg-surface text-text-secondary'
                        }`}
                      >
                        {alert.title && <strong className="block mb-0.5 text-white">{alert.title}</strong>}
                        <span>{alert.text}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {output.isValid && (
        <EstimateExportBar
          calculatorTitle={spec.exportTitle}
          isElectricalPlanning={spec.exportMode === 'planning'}
          customerLineItems={output.exportLineItems}
          finalPrice={output.exportFinalPrice}
          planningSummaryRows={planningSummaryRows}
          assumptions={output.exportAssumptions ?? []}
        />
      )}
    </div>
  );
};
