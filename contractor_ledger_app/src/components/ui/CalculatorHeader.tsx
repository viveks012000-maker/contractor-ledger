import React from 'react';
import { CalculatorIconByName } from './CalculatorIconByName';

interface CalculatorHeaderProps {
  iconName: string;
  title: string;
  subtitle: React.ReactNode;
  onReset: () => void;
  resetLabel?: string;
  onApplySharedSettings?: () => void;
  sharedSettingsSource?: 'default' | 'shared' | 'override';
}

export const CalculatorHeader: React.FC<CalculatorHeaderProps> = ({
  iconName,
  title,
  subtitle,
  onReset,
  resetLabel = 'Reset Example',
  onApplySharedSettings,
  sharedSettingsSource,
}) => {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 mb-6 border-b border-border-default gap-3">
      <div className="flex items-center gap-3 min-w-0">
        <div className="w-10 h-10 rounded-lg bg-brand-copper-light flex items-center justify-center text-brand-copper shrink-0">
          <CalculatorIconByName name={iconName} size={22} />
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-text-primary tracking-tight font-headline">
              {title}
            </h2>
            {sharedSettingsSource === 'shared' && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-brand-copper-light border border-brand-copper-border text-brand-copper">
                Shared Settings Applied
              </span>
            )}
            {sharedSettingsSource === 'override' && (
              <span className="text-[11px] font-semibold px-2 py-0.5 rounded bg-canvas border border-border-default text-text-secondary">
                Custom Override
              </span>
            )}
          </div>
          <p className="text-xs text-text-secondary mt-0.5">{subtitle}</p>
        </div>
      </div>

      <div className="no-print flex flex-wrap items-center gap-2 self-start sm:self-auto shrink-0">
        {onApplySharedSettings && (
          <button
            type="button"
            onClick={onApplySharedSettings}
            className="min-h-9 text-xs font-semibold text-brand-copper hover:text-brand-copper-hover px-2.5 py-1.5 rounded border border-brand-copper-border hover:bg-brand-copper-light transition-colors"
            title="Apply your saved Contractor Cost Settings to compatible fields"
          >
            Apply Shared Settings
          </button>
        )}
        <button
          type="button"
          onClick={onReset}
          className="min-h-9 text-xs font-medium text-text-muted hover:text-text-primary px-2.5 py-1.5 rounded hover:bg-canvas transition-colors"
        >
          {resetLabel}
        </button>
      </div>
    </div>
  );
};
