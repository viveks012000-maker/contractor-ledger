import React, { useState } from 'react';
import { PrinterIcon } from './Icons';
import { formatCurrency } from '../../lib/financial/formatters';

export interface CustomerQuoteLineItem {
  label: string;
  quantityDisplay?: string;
  amount: number;
}

interface EstimateExportBarProps {
  calculatorTitle: string;
  isElectricalPlanning?: boolean;
  customerLineItems?: CustomerQuoteLineItem[];
  finalPrice?: number;
  assumptions: string[];
  planningSummaryRows?: Array<{ label: string; value: string }>;
}

export const EstimateExportBar: React.FC<EstimateExportBarProps> = ({
  calculatorTitle,
  isElectricalPlanning = false,
  customerLineItems = [],
  finalPrice,
  assumptions,
  planningSummaryRows = [],
}) => {
  const [projectDescription, setProjectDescription] = useState('');
  const [copiedNotice, setCopiedNotice] = useState(false);

  const handlePrint = (mode: 'customer' | 'internal' | 'planning') => {
    if (typeof document === 'undefined' || typeof window === 'undefined') return;
    document.body.setAttribute('data-print-mode', mode);
    const cleanup = () => {
      document.body.removeAttribute('data-print-mode');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
  };

  const handleCopySummary = async () => {
    const today = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
    const lines: string[] = [
      isElectricalPlanning
        ? `PRELIMINARY PLANNING ESTIMATE — ${calculatorTitle}`
        : `CUSTOMER ESTIMATE — ${calculatorTitle}`,
      `Date: ${today}`,
    ];
    if (projectDescription.trim()) {
      lines.push(`Project: ${projectDescription.trim()}`);
    }
    lines.push('');

    if (isElectricalPlanning) {
      lines.push('NOTICE: Preliminary planning estimate only. Not an engineering design, NEC permit calculation, or medical guarantee.');
      lines.push('');
      for (const row of planningSummaryRows) {
        lines.push(`- ${row.label}: ${row.value}`);
      }
    } else {
      for (const item of customerLineItems) {
        const qtyPart = item.quantityDisplay ? ` (${item.quantityDisplay})` : '';
        lines.push(`- ${item.label}${qtyPart}: ${formatCurrency(item.amount)}`);
      }
      if (finalPrice !== undefined) {
        lines.push(`Total Estimated Price: ${formatCurrency(finalPrice)}`);
      }
    }

    if (assumptions.length > 0) {
      lines.push('');
      lines.push('Assumptions & Limitations:');
      for (const assumption of assumptions) {
        lines.push(`* ${assumption}`);
      }
    }

    try {
      await navigator.clipboard.writeText(lines.join('\n'));
      setCopiedNotice(true);
      setTimeout(() => setCopiedNotice(false), 1800);
    } catch {
      // Fallback ignored in environments without clipboard API
    }
  };

  const todayDisplay = new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });

  return (
    <>
      <div className="no-print mt-6 pt-5 border-t border-border-default flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex-1 min-w-0">
          <label htmlFor="export-project-desc" className="text-xs font-semibold text-text-secondary block mb-1">
            Project / Note for Print &amp; Summary (Optional)
          </label>
          <input
            id="export-project-desc"
            type="text"
            value={projectDescription}
            onChange={e => setProjectDescription(e.target.value)}
            placeholder={isElectricalPlanning ? 'e.g., Main panel upgrade preliminary check' : 'e.g., Smith residence cedar deck replacement'}
            className="w-full h-10 px-3 rounded bg-canvas border border-border-default shadow-field text-xs font-medium text-text-primary focus:outline-none focus:border-brand-copper"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-end">
          {isElectricalPlanning ? (
            <button
              type="button"
              onClick={() => handlePrint('planning')}
              className="min-h-10 px-3.5 py-2 rounded border border-border-default bg-surface hover:bg-canvas text-xs font-semibold text-text-primary transition-colors inline-flex items-center gap-1.5"
            >
              <PrinterIcon size={15} />
              <span>Print Preliminary Summary</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handlePrint('customer')}
                className="min-h-10 px-3.5 py-2 rounded bg-brand-copper hover:bg-brand-copper-hover text-xs font-semibold text-white transition-colors inline-flex items-center gap-1.5"
              >
                <PrinterIcon size={15} />
                <span>Print Customer Quote</span>
              </button>
              <button
                type="button"
                onClick={() => handlePrint('internal')}
                className="min-h-10 px-3.5 py-2 rounded border border-border-default bg-surface hover:bg-canvas text-xs font-semibold text-text-primary transition-colors inline-flex items-center gap-1.5"
              >
                <PrinterIcon size={15} />
                <span>Print Internal Cost Sheet</span>
              </button>
            </>
          )}
          <button
            type="button"
            onClick={handleCopySummary}
            className="min-h-10 px-3 py-2 rounded border border-border-default bg-canvas hover:bg-surface text-xs font-semibold text-text-secondary hover:text-text-primary transition-colors"
          >
            {copiedNotice ? 'Summary Copied!' : 'Copy Summary'}
          </button>
        </div>
      </div>

      {/* Print-only clean Customer Quote / Preliminary Planning Sheet */}
      <div className="print-only-sheet mt-6 p-6 border border-border-default rounded-lg bg-surface text-text-primary space-y-4">
        <div className="flex items-start justify-between border-b border-border-default pb-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-brand-copper">
              {isElectricalPlanning ? 'Preliminary Planning Estimate — Not Certified' : 'Contractor Customer Estimate'}
            </p>
            <h3 className="text-xl font-bold font-headline">{calculatorTitle}</h3>
            {projectDescription.trim() && (
              <p className="text-sm text-text-secondary mt-1">Project: {projectDescription.trim()}</p>
            )}
          </div>
          <div className="text-right text-xs text-text-secondary">
            <div>Date: {todayDisplay}</div>
            <div>Contractor Ledger (felnixa.com)</div>
          </div>
        </div>

        {isElectricalPlanning ? (
          <div className="space-y-2 text-xs">
            <p className="font-bold text-error-text">
              PRELIMINARY EDUCATIONAL ESTIMATE ONLY — NOT AN ENGINEERED DESIGN, PERMIT SUBMISSION, OR MEDICAL EQUIPMENT GUARANTEE.
            </p>
            {planningSummaryRows.map((row, idx) => (
              <div key={idx} className="flex justify-between py-1 border-b border-border-default/60">
                <span className="text-text-secondary">{row.label}</span>
                <span className="font-semibold tabular-nums">{row.value}</span>
              </div>
            ))}
          </div>
        ) : (
          <div className="space-y-2 text-sm">
            {customerLineItems.map((item, idx) => (
              <div key={idx} className="flex justify-between py-1.5 border-b border-border-default/60">
                <span>
                  {item.label}
                  {item.quantityDisplay && <span className="text-xs text-text-secondary ml-1.5">({item.quantityDisplay})</span>}
                </span>
                <span className="font-semibold tabular-nums">{formatCurrency(item.amount)}</span>
              </div>
            ))}
            {finalPrice !== undefined && (
              <div className="flex justify-between pt-2 text-base font-bold">
                <span>Total Estimated Price</span>
                <span className="tabular-nums">{formatCurrency(finalPrice)}</span>
              </div>
            )}
          </div>
        )}

        {assumptions.length > 0 && (
          <div className="pt-3 border-t border-border-default text-xs text-text-secondary space-y-1">
            <div className="font-bold text-text-primary">Assumptions &amp; Scope Notes:</div>
            <ul className="list-disc list-inside space-y-0.5">
              {assumptions.map((a, idx) => (
                <li key={idx}>{a}</li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </>
  );
};
