import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  /** Satu kalimat penjelasan. */
  description?: ReactNode;
  /** Satu tombol aksi (biasanya `Button` primary atau ghost "Hapus filter"). */
  action?: ReactNode;
  className?: string;
}

/** Keadaan kosong: tengah, ikon 40 px `ink-subtle`, judul, satu kalimat, satu aksi (§B10.15). */
export function EmptyState({ icon: Icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn('flex flex-col items-center px-6 py-12 text-center', className)}>
      <Icon aria-hidden="true" strokeWidth={1.75} className="size-10 text-ink-subtle" />
      <p className="mt-4 text-heading text-ink">{title}</p>
      {description && <p className="mt-1 max-w-md text-body text-ink-muted">{description}</p>}
      {action && <div className="mt-6">{action}</div>}
    </div>
  );
}
