import { CircleAlert } from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { FieldContext, type FieldContextValue } from './field-context';

export interface FieldProps {
  label: ReactNode;
  /** Teks bantuan di bawah field. Diganti pesan error saat `error` terisi. */
  helper?: ReactNode;
  /** Pesan error (teks dari katalog FSD §11). Membuat kontrol `aria-invalid`. */
  error?: ReactNode;
  required?: boolean;
  disabled?: boolean;
  /** id kontrol. Default dibuat otomatis. */
  id?: string;
  className?: string;
  /** Satu kontrol: Input, Textarea, atau Select. */
  children: ReactNode;
}

/**
 * Label + kontrol + helper/error (UI-UX-DESIGN-SYSTEM §B10.2, Figma Input 3:128).
 * Kontrol di dalamnya otomatis mendapat id, `aria-describedby`, dan `aria-invalid`.
 */
export function Field({
  label,
  helper,
  error,
  required = false,
  disabled = false,
  id,
  className,
  children,
}: FieldProps) {
  const autoId = useId();
  const controlId = id ?? `field-${autoId}`;
  const hasError = error !== undefined && error !== null && error !== false && error !== '';
  const messageId = hasError ? `${controlId}-error` : helper ? `${controlId}-helper` : undefined;

  const value = useMemo<FieldContextValue>(
    () => ({ id: controlId, describedBy: messageId, invalid: hasError, required, disabled }),
    [controlId, messageId, hasError, required, disabled],
  );

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={controlId} className="flex gap-0.5 text-label text-ink-muted">
        <span>{label}</span>
        {required && (
          <span aria-hidden="true" className="text-danger">
            *
          </span>
        )}
      </label>
      <FieldContext.Provider value={value}>{children}</FieldContext.Provider>
      {hasError ? (
        <p id={messageId} className="flex items-center gap-1.5 text-label text-danger">
          <CircleAlert aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
          <span>{error}</span>
        </p>
      ) : helper ? (
        <p id={messageId} className="text-caption text-ink-subtle">
          {helper}
        </p>
      ) : null}
    </div>
  );
}
