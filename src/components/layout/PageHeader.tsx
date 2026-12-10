import type { ReactNode } from 'react';

export interface PageHeaderProps {
  title: string;
  /** Jumlah data atau tanggal, misal "12 pasien". */
  subtitle?: ReactNode;
  /** Aksi utama di kanan, sejajar judul. */
  actions?: ReactNode;
}

/** Judul halaman `text-display`, subjudul `ink-muted`, aksi kanan, jarak 24 px (§B11.4). */
export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <div className="mb-6 flex items-start justify-between gap-6">
      <div className="min-w-0">
        <h1 className="text-display text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-body text-ink-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-3">{actions}</div>}
    </div>
  );
}
