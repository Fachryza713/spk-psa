import { ChevronDown } from 'lucide-react';
import { forwardRef, type SelectHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';
import { useFieldControl } from './field-context';
import { fieldBase, fieldState } from './field-styles';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}

export interface SelectProps extends Omit<SelectHTMLAttributes<HTMLSelectElement>, 'children'> {
  options: SelectOption[];
  /** Opsi kosong di atas, misal "Pilih dokter" atau "Semua dokter". */
  placeholder?: string;
  invalid?: boolean;
}

/**
 * Select native bergaya field (§B10.2). Native dipakai supaya keyboard, pembaca layar,
 * dan daftar pilihan bawaan perangkat langsung berfungsi.
 */
export const Select = forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, options, placeholder, ...props },
  ref,
) {
  const { invalid, controlProps } = useFieldControl(props);
  return (
    <div className={cn('relative', className)}>
      <select
        ref={ref}
        className={cn(fieldBase, fieldState(invalid), 'h-10 appearance-none pl-3 pr-10')}
        {...controlProps}
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => (
          <option key={o.value} value={o.value} disabled={o.disabled}>
            {o.label}
          </option>
        ))}
      </select>
      <ChevronDown
        aria-hidden="true"
        strokeWidth={1.75}
        className="pointer-events-none absolute right-3 top-1/2 size-[18px] -translate-y-1/2 text-ink-muted"
      />
    </div>
  );
});
