import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface CardProps extends Omit<HTMLAttributes<HTMLElement>, 'title'> {
  /** Judul kartu (`text-heading`). */
  title?: ReactNode;
  /** Tingkat heading untuk judul. Default h2. */
  headingLevel?: 'h2' | 'h3' | 'h4';
  /** Aksi di kanan header. */
  actions?: ReactNode;
  as?: 'section' | 'div' | 'article';
}

/** Kartu dasar: surface, border, radius md, shadow-card, padding 24 px (§B10.7). */
export function Card({
  title,
  headingLevel: Heading = 'h2',
  actions,
  as: Tag = 'section',
  className,
  children,
  ...props
}: CardProps) {
  return (
    <Tag
      className={cn('rounded-md border border-border bg-surface p-6 shadow-card', className)}
      {...props}
    >
      {(title || actions) && (
        <div className="mb-4 flex items-start justify-between gap-4">
          {title && <Heading className="text-heading text-ink">{title}</Heading>}
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </div>
      )}
      {children}
    </Tag>
  );
}
