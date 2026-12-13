import { Check } from 'lucide-react';
import type { TahapStepper } from '@/features/perawatan/stepper';
import { labelOpsi, NODES } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import type { Jalur } from '@/types';

export interface StepperProps {
  tahap: readonly TahapStepper[];
  jalur: Jalur | null;
  siklus: number;
  kunjunganKe: number;
  className?: string;
}

const KETERANGAN_STATUS = {
  selesai: 'selesai',
  aktif: 'tahap saat ini',
  belum: 'belum',
} as const;

/**
 * Stepper vertikal P01–P07 (UI-UX §B10.16, DESIGN.md §3.3). Hanya tampilan: tahap tidak bisa
 * diklik, jadi tidak ada cara melompati pemeriksaan.
 */
export function Stepper({ tahap, jalur, siklus, kunjunganKe, className }: StepperProps) {
  return (
    <nav
      aria-label="Tahap perawatan"
      className={cn('rounded-md border border-border bg-surface py-3 shadow-card', className)}
    >
      <ol>
        {tahap.map((t, i) => (
          <li
            key={t.node}
            aria-current={t.status === 'aktif' ? 'step' : undefined}
            className={cn(
              'relative flex h-11 items-center gap-3 px-4',
              t.status === 'aktif' &&
                'bg-primary-soft before:absolute before:inset-y-0 before:left-0 before:w-[3px] before:bg-primary',
            )}
          >
            {/* Garis 2 px antarlingkaran: dari bawah lingkaran ini ke atas lingkaran berikutnya. */}
            {i < tahap.length - 1 && (
              <span
                aria-hidden="true"
                className="absolute left-[27px] top-[34px] h-5 w-0.5 bg-border"
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                'relative flex size-6 shrink-0 items-center justify-center rounded-full',
                t.status === 'selesai' && 'bg-success text-on-primary',
                t.status === 'aktif' && 'bg-primary',
                t.status === 'belum' && 'border-2 border-border-strong bg-surface',
              )}
            >
              {t.status === 'selesai' && <Check strokeWidth={2.5} className="size-3.5" />}
              {t.status === 'aktif' && <span className="size-2 rounded-full bg-surface" />}
            </span>
            <span
              title={NODES[t.node].nama}
              className={cn(
                'min-w-0 flex-1 truncate text-label',
                t.status === 'aktif' && 'font-semibold text-ink',
                t.status === 'selesai' && 'text-ink',
                t.status === 'belum' && 'text-ink-subtle',
              )}
            >
              <span className="font-mono">{t.node}</span> {NODES[t.node].nama}
              <span className="sr-only">, {KETERANGAN_STATUS[t.status]}</span>
            </span>
            {t.percobaan >= 2 && (
              <span className="shrink-0 text-caption text-ink-muted">
                <span aria-hidden="true">×{t.percobaan}</span>
                <span className="sr-only">, {t.percobaan} kali diperiksa</span>
              </span>
            )}
          </li>
        ))}
      </ol>
      <dl className="mx-4 mt-3 grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-t border-border pt-3 text-label">
        <dt className="text-ink-muted">Jalur</dt>
        <dd className="text-ink">{jalur ? labelOpsi('P05', 'jalur', jalur) : '—'}</dd>
        <dt className="text-ink-muted">Siklus</dt>
        <dd className="text-ink">{siklus}</dd>
        <dt className="text-ink-muted">Kunjungan</dt>
        <dd className="text-ink">{kunjunganKe}</dd>
      </dl>
    </nav>
  );
}
