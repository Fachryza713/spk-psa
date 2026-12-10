import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type ButtonSize = 'md' | 'sm' | 'icon';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ikon di kiri label (Lucide, ukuran diatur otomatis). */
  iconLeft?: ReactNode;
  /** Ikon di kanan label, hanya untuk panah "lanjut" (DESIGN.md §3.11). */
  iconRight?: ReactNode;
}

const base =
  'inline-flex shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-sm ' +
  'transition-colors duration-fast ease-standard outline-none focus-visible:shadow-focus ' +
  'disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:shrink-0';

// Figma Button 3:43. Hover ghost memakai teks primary-strong: primary di atas primary-soft
// hanya 4.39:1 (UI-UX-DESIGN-SYSTEM §B2.4).
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary enabled:hover:bg-primary-strong',
  secondary: 'border border-border-strong bg-surface text-ink enabled:hover:bg-surface-muted',
  danger: 'bg-danger text-on-primary enabled:hover:bg-danger-strong',
  ghost: 'text-primary enabled:hover:bg-primary-soft enabled:hover:text-primary-strong',
};

const sizes: Record<ButtonSize, string> = {
  md: 'h-10 px-4 text-body-strong [&_svg]:size-[18px]',
  sm: 'h-9 px-3 text-label-strong [&_svg]:size-4',
  icon: 'size-9 [&_svg]:size-[18px]',
};

/**
 * Tombol dasar (UI-UX-DESIGN-SYSTEM §B10.1). Ukuran `icon` wajib diberi `aria-label`
 * dan sebaiknya dibungkus `Tooltip` (§B7).
 */
export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = 'primary',
    size = 'md',
    iconLeft,
    iconRight,
    className,
    type = 'button',
    children,
    ...props
  },
  ref,
) {
  return (
    <button
      ref={ref}
      type={type}
      className={cn(base, variants[variant], sizes[size], className)}
      {...props}
    >
      {iconLeft}
      {children}
      {iconRight}
    </button>
  );
});
