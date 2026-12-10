import { LoaderCircle } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface SpinnerProps {
  /** Teks untuk pembaca layar, dan teks terlihat jika `showLabel`. */
  label?: string;
  showLabel?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

/**
 * Indikator kecil saat memuat data dari Supabase. Tidak ada di Figma; mengikuti warna
 * `ink-muted` dan ukuran ikon §B7. Dengan prefers-reduced-motion, putaran berhenti.
 */
export function Spinner({
  label = 'Memuat data…',
  showLabel = false,
  size = 'sm',
  className,
}: SpinnerProps) {
  return (
    <span
      role="status"
      className={cn('inline-flex items-center gap-2 text-label text-ink-muted', className)}
    >
      <LoaderCircle
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn('animate-spin', size === 'sm' ? 'size-4' : 'size-5')}
      />
      <span className={showLabel ? undefined : 'sr-only'}>{label}</span>
    </span>
  );
}
