import { Fragment } from 'react';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';

export interface Crumb {
  label: string;
  /** Tanpa `to`, crumb adalah halaman saat ini. */
  to?: string;
}

export interface TopbarProps {
  /** Contoh: Dashboard pasien / Siti Rahmawati / Perawatan (§A4). */
  breadcrumbs: Crumb[];
  userName: string;
  roleLabel: string;
}

function initials(name: string) {
  return name
    .replace(/^drg\.\s*/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w.charAt(0).toUpperCase())
    .join('');
}

/** Topbar 64 px: breadcrumb kiri, nama user dan badge peran kanan (Figma Topbar 5:252). */
export function Topbar({ breadcrumbs, userName, roleLabel }: TopbarProps) {
  return (
    <header className="flex h-topbar shrink-0 items-center justify-between gap-6 border-b border-border bg-surface px-8">
      <nav aria-label="Breadcrumb" className="min-w-0">
        <ol className="flex items-center gap-2 text-label">
          {breadcrumbs.map((c, i) => {
            const last = i === breadcrumbs.length - 1;
            return (
              <Fragment key={`${c.label}-${i}`}>
                {i > 0 && (
                  <li aria-hidden="true" className="text-ink-subtle">
                    /
                  </li>
                )}
                <li className="min-w-0 truncate">
                  {c.to && !last ? (
                    <Link
                      to={c.to}
                      className="rounded-sm text-ink-muted outline-none hover:text-ink hover:underline focus-visible:shadow-focus"
                    >
                      {c.label}
                    </Link>
                  ) : (
                    <span
                      aria-current={last ? 'page' : undefined}
                      className="font-semibold text-ink"
                    >
                      {c.label}
                    </span>
                  )}
                </li>
              </Fragment>
            );
          })}
        </ol>
      </nav>
      <div className="flex shrink-0 items-center gap-3">
        <div className="flex flex-col items-end gap-0.5">
          <p className="text-label-strong text-ink">{userName}</p>
          <Badge tone="neutral">{roleLabel}</Badge>
        </div>
        <span
          aria-hidden="true"
          className="flex size-9 items-center justify-center rounded-full bg-primary-soft text-label-strong text-primary-strong"
        >
          {initials(userName)}
        </span>
      </div>
    </header>
  );
}
