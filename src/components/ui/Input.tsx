import { forwardRef, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { useFieldControl } from './field-context';
import { fieldBase, fieldState } from './field-styles';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  /** Tandai error tanpa `Field` (biasanya cukup lewat `Field error`). */
  invalid?: boolean;
  /** Ikon di kiri, misal `search` untuk kolom cari. */
  iconLeft?: ReactNode;
  /** Ikon di kanan (Figma "ikonKanan"). */
  iconRight?: ReactNode;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(function Input(
  { className, iconLeft, iconRight, type = 'text', ...props },
  ref,
) {
  const { invalid, controlProps } = useFieldControl(props);
  const input = (
    <input
      ref={ref}
      type={type}
      className={cn(
        fieldBase,
        fieldState(invalid),
        'h-10 px-3',
        iconLeft ? 'pl-10' : undefined,
        iconRight ? 'pr-10' : undefined,
        iconLeft || iconRight ? undefined : className,
      )}
      {...controlProps}
    />
  );

  if (!iconLeft && !iconRight) return input;

  return (
    <div className={cn('relative', className)}>
      {iconLeft && (
        <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-ink-muted [&_svg]:size-[18px]">
          {iconLeft}
        </span>
      )}
      {input}
      {iconRight && (
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-ink-muted [&_svg]:size-[18px]">
          {iconRight}
        </span>
      )}
    </div>
  );
});
