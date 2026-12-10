import { forwardRef, type ButtonHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface StatCardProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  value: number;
  /** Titik notifikasi 8 px `danger` di kanan atas. */
  notify?: boolean;
  /** Teks pembaca layar untuk titik notifikasi. */
  notifyLabel?: string;
  /** Aktif tanpa Radix Tabs. Di dalam `TabsTrigger asChild`, state aktif dari `data-state`. */
  active?: boolean;
}

/**
 * Kartu ringkasan dashboard dokter (§B10.8, Figma Stat Card 4:107). Seluruh kartu adalah
 * tombol. Untuk `role="tab"`, bungkus dengan `<TabsTrigger value=… asChild>`.
 * Border aktif 2 px dibuat dengan inset shadow supaya ukuran tidak berubah (Figma 98 → 100 px).
 */
export const StatCard = forwardRef<HTMLButtonElement, StatCardProps>(function StatCard(
  {
    label,
    value,
    notify = false,
    notifyLabel = 'Ada yang perlu ditangani',
    active,
    className,
    type = 'button',
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      data-active={active ? '' : undefined}
      className={cn(
        'relative flex w-full flex-col gap-1 rounded-md border border-border bg-surface p-4 text-left shadow-card',
        'outline-none transition-colors duration-fast ease-standard hover:bg-surface-muted',
        'focus-visible:shadow-focus',
        'data-[active]:border-primary data-[state=active]:border-primary',
        'data-[active]:shadow-inset-primary data-[state=active]:shadow-inset-primary',
        'data-[active]:focus-visible:shadow-inset-primary-focus',
        'data-[state=active]:focus-visible:shadow-inset-primary-focus',
        className,
      )}
      {...props}
    >
      <span className="text-label text-ink-muted">{label}</span>
      <span className="text-stat tabular-nums text-ink">{value}</span>
      {notify && (
        <span className="absolute right-4 top-4 size-2 rounded-full bg-danger">
          <span className="sr-only">{notifyLabel}</span>
        </span>
      )}
    </button>
  );
});
