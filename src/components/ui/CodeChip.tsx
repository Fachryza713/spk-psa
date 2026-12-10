import { cn } from '@/lib/cn';

/** Kode pemeriksaan (P01–P07), tindakan (T01–T06), atau aturan (R01–R14). */
export type Kode = `P${string}` | `T${string}` | `R${string}`;

export interface CodeChipProps {
  kode: Kode;
  /** Nama lengkap untuk tooltip bawaan browser, misal "T03 Matikan saraf". */
  title?: string;
  className?: string;
}

// Figma Chip Kode 3:50: P teal, T amber, R outline abu. Font JetBrains Mono 13/20 700.
const jenis = {
  P: 'bg-primary-soft text-primary-strong',
  T: 'bg-action text-on-primary',
  R: 'border border-border-strong text-ink-muted',
} as const;

export function CodeChip({ kode, title, className }: CodeChipProps) {
  const prefix = kode.charAt(0) as keyof typeof jenis;
  return (
    <span
      title={title}
      className={cn(
        'inline-flex items-center whitespace-nowrap rounded-sm px-1.5 py-0.5 font-mono text-code',
        jenis[prefix],
        className,
      )}
    >
      {kode}
    </span>
  );
}
