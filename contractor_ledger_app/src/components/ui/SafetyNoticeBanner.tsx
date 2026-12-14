import React from 'react';
import { AlertTriangleIcon } from './Icons';

interface SafetyNoticeBannerProps {
  title: string;
  points: string[];
  variant?: 'warning' | 'critical';
  className?: string;
}

export const SafetyNoticeBanner: React.FC<SafetyNoticeBannerProps> = ({
  title,
  points,
  variant = 'warning',
  className = '',
}) => {
  const isCritical = variant === 'critical';
  return (
    <div
      role="note"
      aria-label={title}
      className={`rounded-lg border p-4 text-xs leading-relaxed ${
        isCritical
          ? 'bg-error-bg border-error-border text-text-primary'
          : 'bg-brand-copper-light border-brand-copper-border text-text-primary'
      } ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <AlertTriangleIcon
          size={18}
          className={`shrink-0 mt-0.5 ${isCritical ? 'text-error-text' : 'text-brand-copper'}`}
          aria-hidden="true"
        />
        <div className="space-y-1.5 min-w-0">
          <div className={`font-bold text-sm font-headline ${isCritical ? 'text-error-text' : 'text-brand-copper'}`}>
            {title}
          </div>
          <ul className="list-disc list-inside space-y-1 text-text-secondary">
            {points.map((point, idx) => (
              <li key={idx}>{point}</li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
};
