import React from 'react';
import { IconCheck, IconChevronDown, IconChevronUp } from '@tabler/icons-react';

interface UiCheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label: string;
  description?: string;
  compact?: boolean;
  className?: string;
}

export function UiCheckbox({
  checked,
  onChange,
  label,
  description,
  compact = false,
  className = '',
}: UiCheckboxProps) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className={`inline-flex items-center gap-2.5 text-left transition-colors cursor-pointer select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5865f2] ${
        description
          ? `w-full px-3 py-2 rounded-lg border ${
              checked
                ? 'bg-[#5865f2]/10 border-[#5865f2]/50 text-[#eceef2]'
                : 'bg-[#111215] border-[#2c303a] hover:border-[#3d4352] text-[#c5cad3]'
            }`
          : compact
            ? 'py-0.5 text-xs text-[#c5cad3] hover:text-[#eceef2]'
            : 'h-9 px-3 rounded-lg border bg-[#111215] border-[#2c303a] hover:border-[#3d4352] text-xs text-[#c5cad3] hover:text-[#eceef2]'
      } ${className}`}
    >
      <span
        className={`${
          compact ? 'w-4 h-4 rounded-[4px]' : 'w-[18px] h-[18px] rounded-[5px]'
        } border flex items-center justify-center shrink-0 transition-colors ${
          checked
            ? 'bg-[#5865f2] border-[#5865f2] text-white'
            : 'bg-[#0e0f11] border-[#3d4352]'
        }`}
      >
        {checked && <IconCheck size={compact ? 11 : 12} stroke={2.75} />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-xs font-medium leading-tight">{label}</span>
        {description && (
          <span className="block text-[11px] text-[#7c838e] leading-tight mt-0.5">
            {description}
          </span>
        )}
      </span>
    </button>
  );
}

interface UiNumberInputProps {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (next: number) => void;
  ariaLabel?: string;
}

export function UiNumberInput({
  value,
  min = 0,
  max = 3600,
  step = 1,
  onChange,
  ariaLabel,
}: UiNumberInputProps) {
  const clamp = (n: number) => Math.min(max, Math.max(min, n));

  return (
    <div className="flex items-stretch h-9 rounded-lg border border-[#2c303a] bg-[#111215] focus-within:border-[#5865f2] transition-colors overflow-hidden">
      <input
        type="number"
        min={min}
        max={max}
        step={step}
        value={value}
        aria-label={ariaLabel}
        onChange={(e) => {
          const parsed = Number(e.target.value);
          if (Number.isNaN(parsed)) {
            onChange(min);
          } else {
            onChange(clamp(parsed));
          }
        }}
        className="flex-1 min-w-0 bg-transparent px-3 text-sm font-mono tabular-nums text-[#eceef2] placeholder:text-[#5c626d] focus:outline-none no-number-spinner"
      />
      <div className="flex flex-col w-7 border-l border-[#2c303a] shrink-0">
        <button
          type="button"
          tabIndex={-1}
          aria-label="Increase value"
          disabled={value >= max}
          onClick={() => onChange(clamp(value + step))}
          className="flex-1 flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#1c1f26] border-b border-[#2c303a] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
        >
          <IconChevronUp size={12} stroke={2} />
        </button>
        <button
          type="button"
          tabIndex={-1}
          aria-label="Decrease value"
          disabled={value <= min}
          onClick={() => onChange(clamp(value - step))}
          className="flex-1 flex items-center justify-center text-[#949ba4] hover:text-[#eceef2] hover:bg-[#1c1f26] transition-colors cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
        >
          <IconChevronDown size={12} stroke={2} />
        </button>
      </div>
    </div>
  );
}

interface UiSelectProps {
  value: string;
  onChange: (e: React.ChangeEvent<HTMLSelectElement>) => void;
  disabled?: boolean;
  id?: string;
  name?: string;
  'aria-label'?: string;
  className?: string;
  wrapperClassName?: string;
  children?: React.ReactNode;
}

export function UiSelect({ className = '', wrapperClassName = '', children, ...props }: UiSelectProps) {
  return (
    <div className={`relative ${wrapperClassName}`}>
      <select
        {...props}
        className={`w-full appearance-none bg-[#111215] border border-[#2c303a] hover:border-[#3d4352] rounded-lg pl-3 pr-9 text-[#eceef2] focus:outline-none focus:border-[#5865f2] transition-colors cursor-pointer ${className}`}
      >
        {children}
      </select>
      <IconChevronDown
        size={15}
        stroke={1.75}
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-[#8b929d]"
      />
    </div>
  );
}
