import { CircleAlert, CircleCheck, Info, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type BannerVariant = 'error' | 'info' | 'success';

export interface BannerProps {
  variant?: BannerVariant;
  title?: ReactNode;
  children: ReactNode;
  /** Default: `alert` untuk error, `status` untuk lainnya. */
  role?: 'alert' | 'status' | 'note';
  /** `sm`: teks Label 13 px dan ikon 18 px, untuk catatan di dalam dialog (Figma 8:1321). */
  size?: 'md' | 'sm';
  className?: string;
}

// §B10.14: bg *-soft, teks warna status 700. Amber tidak dipakai (khusus tindakan T, §B2.2).
const variants: Record<BannerVariant, { box: string; icon: LucideIcon }> = {
  error: { box: 'bg-danger-soft text-danger', icon: CircleAlert },
  info: { box: 'bg-info-soft text-info', icon: Info },
  success: { box: 'bg-success-soft text-success', icon: CircleCheck },
};

/** Peringatan inline selebar wadah (error login, info MSG-32). */
export function Banner({
  variant = 'info',
  title,
  children,
  role,
  size = 'md',
  className,
}: BannerProps) {
  const { box, icon: Icon } = variants[variant];
  return (
    <div
      role={role ?? (variant === 'error' ? 'alert' : 'status')}
      className={cn(
        'flex w-full rounded-sm px-4 py-3',
        size === 'sm' ? 'gap-2.5 text-label' : 'gap-3 text-body',
        box,
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn('mt-0.5 shrink-0', size === 'sm' ? 'size-[18px]' : 'size-5')}
      />
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}
