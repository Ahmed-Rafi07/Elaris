import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface CheckboxProps {
  checked: boolean;
  onChange: (checked: boolean) => void;
  label?: React.ReactNode;
  id?: string;
  disabled?: boolean;
  className?: string;
}

export const Checkbox: React.FC<CheckboxProps> = ({
  checked,
  onChange,
  label,
  id,
  disabled = false,
  className,
}) => {
  const generatedId = id || `check-${Math.random().toString(36).substr(2, 6)}`;

  return (
    <label
      htmlFor={generatedId}
      className={cn(
        'inline-flex items-center gap-2.5 cursor-pointer select-none group',
        disabled && 'cursor-not-allowed opacity-50',
        className
      )}
    >
      <input
        type="checkbox"
        id={generatedId}
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.target.checked)}
        className="sr-only"
      />
      <div
        className={cn(
          'w-5 h-5 rounded-md border flex items-center justify-center transition-all duration-150',
          checked
            ? 'bg-[#238636] border-[#238636] text-white shadow-[0_0_8px_rgba(35,134,54,0.35)]'
            : 'bg-[#101010] border-[#292929] group-hover:border-[#484848] text-transparent'
        )}
      >
        <Check className={cn('w-3.5 h-3.5 stroke-[3] text-white transition-transform duration-150', checked ? 'scale-100' : 'scale-0')} />
      </div>
      {label && <span className="text-sm text-[#A1A1A1] group-hover:text-[#F5F5F5] transition-colors">{label}</span>}
    </label>
  );
};
