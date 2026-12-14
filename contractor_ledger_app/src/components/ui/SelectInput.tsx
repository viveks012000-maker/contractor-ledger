import React, { useId } from 'react';

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectInputProps {
  label: string;
  value: string;
  onChange: (val: string) => void;
  options: SelectOption[];
  hint?: string;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export const SelectInput: React.FC<SelectInputProps> = ({
  label,
  value,
  onChange,
  options,
  hint,
  id: customId,
  disabled = false,
  className = '',
}) => {
  const generatedId = useId();
  const selectId = customId || generatedId;

  return (
    <div className={`flex flex-col gap-1 ${className}`}>
      <div className="flex flex-col gap-0.5">
        <label htmlFor={selectId} className="text-sm font-semibold leading-snug text-text-primary">
          {label}
        </label>
        {hint && <span className="text-xs leading-snug text-text-secondary">{hint}</span>}
      </div>

      <select
        id={selectId}
        value={value}
        onChange={e => onChange(e.target.value)}
        disabled={disabled}
        className={`h-11 w-full rounded bg-surface border border-border-default shadow-field px-3 text-sm font-medium text-text-primary transition-colors focus:outline-none focus:ring-2 focus:ring-brand-copper focus:border-brand-copper ${
          disabled ? 'opacity-60 cursor-not-allowed bg-canvas' : ''
        }`}
      >
        {options.map(option => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  );
};
