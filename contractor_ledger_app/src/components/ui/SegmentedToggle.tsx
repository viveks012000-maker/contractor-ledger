export interface ToggleOption<T extends string> {
  value: T;
  label: string;
}

interface SegmentedToggleProps<T extends string> {
  label: string;
  value: T;
  onChange: (value: T) => void;
  options: ToggleOption<T>[];
  className?: string;
}

export function SegmentedToggle<T extends string>({
  label,
  value,
  onChange,
  options,
  className = '',
}: SegmentedToggleProps<T>) {
  return (
    <div className={`flex flex-wrap items-center justify-between gap-2 ${className}`}>
      <span className="text-xs font-bold uppercase tracking-wider text-text-primary">
        {label}
      </span>
      <div className="inline-flex flex-wrap rounded border border-border-default bg-surface p-0.5 text-xs font-semibold">
        {options.map(opt => {
          const active = opt.value === value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(opt.value)}
              className={`min-h-9 px-3 py-1 rounded-sm transition-colors ${
                active
                  ? 'bg-brand-copper text-white shadow-xs'
                  : 'text-text-secondary hover:text-text-primary'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}
