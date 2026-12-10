import * as RadioGroup from '@radix-ui/react-radio-group';
import { cn } from '@/lib/cn';

export interface SegmentedOption {
  value: string;
  label: string;
}

export interface SegmentedProps {
  options: SegmentedOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Nama aksesibel, misal "Perkusi". Pakai ini atau `aria-labelledby`. */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  name?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

/**
 * Dua sampai tiga pilihan pendek dalam satu baris (§B10.4, Figma Segmented 4:56).
 * Secara semantik radiogroup: panah kiri/kanan memindah pilihan.
 */
export function Segmented({ options, className, ...props }: SegmentedProps) {
  // Lihat RadioCardGroup: `value={undefined}` tetap terkontrol tanpa pilihan.
  const valueProps = 'value' in props ? { ...props, value: props.value ?? '' } : props;
  return (
    <RadioGroup.Root
      orientation="horizontal"
      loop
      className={cn(
        'inline-grid h-10 auto-cols-fr grid-flow-col gap-1 rounded-sm bg-surface-muted p-1',
        className,
      )}
      {...valueProps}
    >
      {options.map((o) => (
        <RadioGroup.Item
          key={o.value}
          value={o.value}
          className={cn(
            'rounded-[4px] px-3 text-label text-ink-muted outline-none',
            'transition-colors duration-fast ease-standard enabled:hover:text-ink',
            'focus-visible:shadow-focus',
            'data-[state=checked]:bg-surface data-[state=checked]:text-ink data-[state=checked]:shadow-card',
            'data-[state=checked]:focus-visible:shadow-focus',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          {o.label}
        </RadioGroup.Item>
      ))}
    </RadioGroup.Root>
  );
}
