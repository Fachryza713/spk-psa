import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState } from 'react';
import { cn } from '@/lib/cn';
import { Input, type InputProps } from './Input';

export type PasswordInputProps = Omit<InputProps, 'type' | 'iconLeft' | 'iconRight'>;

/**
 * Input password dengan tombol tampil/sembunyi di kanan (FSD §3.1, §4.2). Dipakai di dalam
 * `Field` seperti `Input`. Tombol mata tidak ada di Figma yang terbaca; ukuran mengikuti
 * tombol ikon §B10.1 dan warna ikon input `ink-muted`.
 */
export const PasswordInput = forwardRef<HTMLInputElement, PasswordInputProps>(
  function PasswordInput({ className, disabled, ...props }, ref) {
    const [tampil, setTampil] = useState(false);
    return (
      <div className={cn('relative', className)}>
        <Input
          ref={ref}
          type={tampil ? 'text' : 'password'}
          className="pr-11"
          disabled={disabled}
          {...props}
        />
        <button
          type="button"
          onClick={() => setTampil((v) => !v)}
          disabled={disabled}
          aria-label={tampil ? 'Sembunyikan password' : 'Tampilkan password'}
          className={cn(
            'absolute inset-y-0 right-0.5 my-auto flex size-9 items-center justify-center rounded-sm text-ink-muted outline-none',
            'transition-colors duration-fast ease-standard hover:text-ink focus-visible:shadow-focus',
            'disabled:cursor-not-allowed disabled:opacity-50',
          )}
        >
          {tampil ? (
            <EyeOff aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
          ) : (
            <Eye aria-hidden="true" strokeWidth={1.75} className="size-[18px]" />
          )}
        </button>
      </div>
    );
  },
);
