import * as RadioGroup from '@radix-ui/react-radio-group';
import { forwardRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface RadioCardProps {
  value: string;
  label: ReactNode;
  /** Penjelasan singkat di bawah label, misal "Terasa sakit". */
  hint?: ReactNode;
  disabled?: boolean;
  className?: string;
}

/**
 * Kartu pilihan besar (UI-UX-DESIGN-SYSTEM §B10.3, Figma Radio Card 4:45).
 * Dipakai di dalam `RadioCardGroup`. Elemen `role="radio"` dengan `aria-checked` dari Radix.
 * Border terpilih 2 px dibuat dengan inset shadow supaya ukuran kartu tidak berubah.
 */
export const RadioCard = forwardRef<HTMLButtonElement, RadioCardProps>(function RadioCard(
  { value, label, hint, disabled, className },
  ref,
) {
  return (
    <RadioGroup.Item
      ref={ref}
      value={value}
      disabled={disabled}
      className={cn(
        'group flex min-h-14 w-full items-start gap-3 rounded-md border border-border-strong bg-surface p-4 text-left',
        'outline-none transition-colors duration-fast ease-standard',
        'enabled:hover:bg-surface-muted focus-visible:shadow-focus',
        'data-[state=checked]:border-primary data-[state=checked]:bg-primary-soft',
        'data-[state=checked]:shadow-inset-primary',
        'data-[state=checked]:focus-visible:shadow-inset-primary-focus',
        'data-[state=checked]:enabled:hover:bg-primary-soft',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border-2 border-border-strong bg-surface group-data-[state=checked]:border-primary"
      >
        <RadioGroup.Indicator className="size-2.5 rounded-full bg-primary" />
      </span>
      <span className="flex min-w-0 flex-col">
        <span className="text-body-strong text-ink">{label}</span>
        {hint && <span className="text-label text-ink-muted">{hint}</span>}
      </span>
    </RadioGroup.Item>
  );
});
