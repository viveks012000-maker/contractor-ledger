import React from 'react';
import { navigateWithEstimateTransfer, type EstimateTransferPayload } from '../../lib/financial/transfer';
import { OpenInNewIcon } from './Icons';

interface CalculatorTransferBarProps {
  payload: Omit<EstimateTransferPayload, 'version' | 'createdAt'>;
  disabled?: boolean;
}

export const CalculatorTransferBar: React.FC<CalculatorTransferBarProps> = ({
  payload,
  disabled = false,
}) => {
  return (
    <div className="no-print pt-3 border-t border-graphite-border space-y-2">
      <span className="text-[11px] font-semibold uppercase tracking-wider text-text-inverse-muted block">
        Carry Costs Forward (User-Triggered)
      </span>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <button
          type="button"
          disabled={disabled}
          onClick={() => navigateWithEstimateTransfer('job-pricing', payload)}
          className="min-h-10 px-3 py-2 rounded border border-graphite-border bg-graphite-raised hover:bg-graphite-hover text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>Send to Job Pricing</span>
          <OpenInNewIcon size={13} />
        </button>
        <button
          type="button"
          disabled={disabled}
          onClick={() => navigateWithEstimateTransfer('project-estimate', payload)}
          className="min-h-10 px-3 py-2 rounded border border-graphite-border bg-graphite-raised hover:bg-graphite-hover text-xs font-semibold text-white transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <span>Send to Project Estimate</span>
          <OpenInNewIcon size={13} />
        </button>
      </div>
    </div>
  );
};
