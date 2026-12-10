import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BadgeTone = 'primary' | 'muted' | 'info' | 'success' | 'danger' | 'neutral';

export interface BadgeProps {
  tone?: BadgeTone;
  icon?: LucideIcon;
  children: ReactNode;
  className?: string;
}

// Warna sesuai UI-UX-DESIGN-SYSTEM §B2.3 dan Figma Badge Status 3:83.
// `neutral` = Figma "Status=Netral" (badge peran): tanpa ikon, teks ink-muted.
const tones: Record<BadgeTone, string> = {
  primary: 'bg-primary-soft text-primary-strong',
  muted: 'bg-surface-muted text-ink',
  info: 'bg-info-soft text-info',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  neutral: 'bg-surface-muted text-ink-muted',
};

/** Pill 24 px, `text-label`, ikon 14 px di kiri (§B10.6). */
export function Badge({ tone = 'neutral', icon: Icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 text-label',
        tones[tone],
        className,
      )}
    >
      {Icon && <Icon aria-hidden="true" strokeWidth={1.75} className="size-3.5 shrink-0" />}
      {children}
    </span>
  );
}
