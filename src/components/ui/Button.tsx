import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { buttonBase, buttonSizes, type ButtonSize } from './button-styles';

export type ButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type { ButtonSize } from './button-styles';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Ikon di kiri label (Lucide, ukuran diatur otomatis). */
  iconLeft?: ReactNode;
  /** Ikon di kanan label, hanya untuk panah "lanjut" (DESIGN.md §3.11). */
  iconRight?: ReactNode;
}

// Figma Button 3:43. Hover ghost memakai teks primary-strong: primary di atas primary-soft
// hanya 4.39:1 (UI-UX-DESIGN-SYSTEM §B2.4).
const variants: Record<ButtonVariant, string> = {
  primary: 'bg-primary text-on-primary enabled:hover:bg-primary-strong',
  secondary: 'border border-border-strong bg-surface text-ink enabled:hover:bg-surface-muted',
  danger: 'bg-danger text-on-primary enabled:hover:bg-danger-strong',
  ghost: 'text-primary enabled:hover:bg-primary-soft enabled:hover:text-primary-strong',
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
      className={cn(buttonBase, variants[variant], buttonSizes[size], className)}
      {...props}
    >
      {iconLeft}
      {children}
      {iconRight}
    </button>
  );
});
