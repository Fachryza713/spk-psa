import { CircleAlert, CircleCheck, Info, X, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { ToastVariant } from './toast-context';

export interface ToastProps {
  variant: ToastVariant;
  message: string;
  onClose?: () => void;
  className?: string;
}

// Figma Toast 3:155 (Sukses, Error, Info): 360 × 48, border kiri 4 px warna status.
const variants: Record<ToastVariant, { border: string; icon: LucideIcon; iconColor: string }> = {
  success: { border: 'border-l-success', icon: CircleCheck, iconColor: 'text-success' },
  error: { border: 'border-l-danger', icon: CircleAlert, iconColor: 'text-danger' },
  info: { border: 'border-l-info', icon: Info, iconColor: 'text-info' },
};

/**
 * Satu toast (§B10.13). `role="status"` untuk sukses/info, `role="alert"` untuk error.
 * Biasanya ditampilkan lewat `useToast()`, bukan dirender langsung.
 */
export function Toast({ variant, message, onClose, className }: ToastProps) {
  const { border, icon: Icon, iconColor } = variants[variant];
  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={cn(
        'flex w-toast max-w-full items-start gap-3 rounded-md border border-l-4 border-border bg-surface px-4 py-3 shadow-overlay',
        'animate-toast-in',
        border,
        className,
      )}
    >
      <Icon
        aria-hidden="true"
        strokeWidth={1.75}
        className={cn('mt-0.5 size-5 shrink-0', iconColor)}
      />
      <p className="min-w-0 flex-1 text-body text-ink">{message}</p>
      {onClose && (
        <button
          type="button"
          onClick={onClose}
          aria-label="Tutup notifikasi"
          className="-my-2 -mr-3 flex size-10 shrink-0 items-center justify-center rounded-sm text-ink-muted outline-none transition-colors duration-fast hover:bg-surface-muted hover:text-ink focus-visible:shadow-focus"
        >
          <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </button>
      )}
    </div>
  );
}
