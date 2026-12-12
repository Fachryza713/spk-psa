import * as RadioGroup from '@radix-ui/react-radio-group';
import { CircleAlert } from 'lucide-react';
import { useId, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface RadioCardGroupProps {
  /** Label grup, dihubungkan lewat `aria-labelledby`. */
  label: ReactNode;
  /** Sembunyikan label secara visual (tetap dibaca pembaca layar). */
  hideLabel?: boolean;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Figma Radio Group 20:11399: Horizontal (kartu sejajar) atau Vertikal (bertumpuk). */
  orientation?: 'horizontal' | 'vertical';
  name?: string;
  /** Tanda * merah di label (seperti `Field`) dan `aria-required`. */
  required?: boolean;
  /** Pesan error di bawah kartu, gaya sama dengan `Field` (Figma 25:20366). */
  error?: ReactNode;
  disabled?: boolean;
  className?: string;
  /** Kumpulan `RadioCard`. */
  children: ReactNode;
}

/**
 * Grup RadioCard (`role="radiogroup"`). Tombol panah kiri/kanan/atas/bawah memindah dan
 * memilih kartu; Tab masuk ke kartu terpilih (roving focus dari Radix).
 */
export function RadioCardGroup({
  label,
  hideLabel = false,
  orientation = 'horizontal',
  error,
  className,
  children,
  ...props
}: RadioCardGroupProps) {
  const labelId = `radio-group-${useId()}`;
  const errorId = `${labelId}-error`;
  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  // `value={undefined}` berarti "terkontrol, belum ada pilihan". Radix menganggap undefined
  // sebagai tidak terkontrol, jadi diganti string kosong (tidak ada kartu yang cocok).
  const valueProps = 'value' in props ? { ...props, value: props.value ?? '' } : props;
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <span
        id={labelId}
        className={hideLabel ? 'sr-only' : 'flex gap-0.5 text-label text-ink-muted'}
      >
        <span>{label}</span>
        {props.required && (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        )}
      </span>
      <RadioGroup.Root
        aria-labelledby={labelId}
        aria-invalid={hasError || undefined}
        aria-describedby={hasError ? errorId : undefined}
        // Tanpa `orientation`, Radix menerima keempat arah panah (§B10.3).
        loop
        className={cn(
          'grid',
          // Jarak vertikal 8 px dari Figma (2 kartu = 162 px); horizontal 16 px (§B4.1 space-4).
          orientation === 'horizontal' ? 'auto-cols-fr grid-flow-col gap-4' : 'grid-cols-1 gap-2',
        )}
        {...valueProps}
      >
        {children}
      </RadioGroup.Root>
      {hasError && (
        <p id={errorId} className="flex items-center gap-1.5 text-label text-danger">
          <CircleAlert aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
          <span>{error}</span>
        </p>
      )}
    </div>
  );
}
