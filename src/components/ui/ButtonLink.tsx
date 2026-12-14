import { forwardRef, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { cn } from '@/lib/cn';
import { buttonBase, buttonSizes, type ButtonSize } from './button-styles';

export interface ButtonLinkProps extends LinkProps {
  variant?: 'primary' | 'secondary' | 'ghost';
  size?: Exclude<ButtonSize, 'icon'>;
  iconLeft?: ReactNode;
  /** Panah "lanjut" di kanan label (DESIGN.md §3.11). */
  iconRight?: ReactNode;
}

// Sama dengan varian `Button`, tetapi hover tanpa `enabled:` (tautan tidak punya keadaan disabled).
const variants: Record<NonNullable<ButtonLinkProps['variant']>, string> = {
  primary: 'bg-primary text-on-primary hover:bg-primary-strong',
  secondary: 'border border-border-strong bg-surface text-ink hover:bg-surface-muted',
  ghost: 'text-primary hover:bg-primary-soft hover:text-primary-strong',
};

/** Tautan navigasi bergaya tombol (§B10.1), misal "Rekam medis" di header pasien. */
export const ButtonLink = forwardRef<HTMLAnchorElement, ButtonLinkProps>(function ButtonLink(
  { variant = 'secondary', size = 'md', iconLeft, iconRight, className, children, ...props },
  ref,
) {
  return (
    <Link
      ref={ref}
      className={cn(buttonBase, variants[variant], buttonSizes[size], className)}
      {...props}
    >
      {iconLeft}
      {children}
      {iconRight}
    </Link>
  );
});
