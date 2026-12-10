import * as RadixDialog from '@radix-ui/react-dialog';
import { useRef, type ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Button } from './Button';
import { useReturnFocus } from './use-return-focus';

export interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Judul berupa pertanyaan yang menyebut objek, misal "Hapus akun drg. Sinta?". */
  title: ReactNode;
  /** Isi: akibat aksi (`text-body`). */
  description?: ReactNode;
  /** Konten tambahan di bawah deskripsi (misal field form). */
  children?: ReactNode;
  /** `danger`: tombol aksi merah dan fokus awal di Batal (§B10.11, §B11.3). */
  variant?: 'default' | 'danger';
  /** `confirm` 440 px, `form` 560 px (§B4.2). */
  size?: 'confirm' | 'form';
  /** Label tombol aksi, kata kerja yang sama dengan judul ("Hapus akun"). */
  confirmLabel?: string;
  onConfirm?: () => void;
  confirmDisabled?: boolean;
  cancelLabel?: string;
  /** Ganti seluruh baris tombol. */
  footer?: ReactNode;
}

/**
 * Dialog konfirmasi (§B10.11, Figma 20:7802 dan 7:588). Dari Radix: focus trap, Esc menutup,
 * klik latar menutup, fokus kembali ke pemicu saat ditutup.
 */
export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  variant = 'default',
  size = 'confirm',
  confirmLabel,
  onConfirm,
  confirmDisabled,
  cancelLabel = 'Batal',
  footer,
}: DialogProps) {
  const cancelRef = useRef<HTMLButtonElement>(null);
  const { capture, restore } = useReturnFocus();

  return (
    <RadixDialog.Root open={open} onOpenChange={onOpenChange}>
      <RadixDialog.Portal>
        <RadixDialog.Overlay className="fixed inset-0 z-overlay bg-overlay data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in" />
        <RadixDialog.Content
          {...(description ? {} : { 'aria-describedby': undefined })}
          onCloseAutoFocus={restore}
          onOpenAutoFocus={(event) => {
            capture();
            if (variant === 'danger' && cancelRef.current) {
              event.preventDefault();
              cancelRef.current.focus();
            }
          }}
          className={cn(
            'fixed left-1/2 top-1/2 z-modal max-h-[calc(100vh-48px)] max-w-[calc(100vw-32px)] -translate-x-1/2 -translate-y-1/2 overflow-y-auto',
            'rounded-md bg-surface p-6 shadow-overlay outline-none',
            'data-[state=closed]:animate-fade-out data-[state=open]:animate-dialog-in',
            size === 'form' ? 'w-dialog-form' : 'w-dialog',
          )}
        >
          <RadixDialog.Title className="text-title text-ink">{title}</RadixDialog.Title>
          {description && (
            <RadixDialog.Description className="mt-2 text-body text-ink">
              {description}
            </RadixDialog.Description>
          )}
          {children && <div className="mt-4">{children}</div>}
          <div className="mt-6 flex justify-end gap-3">
            {footer ?? (
              <>
                <RadixDialog.Close asChild>
                  <Button ref={cancelRef} variant="secondary">
                    {cancelLabel}
                  </Button>
                </RadixDialog.Close>
                {confirmLabel && (
                  <Button
                    variant={variant === 'danger' ? 'danger' : 'primary'}
                    onClick={onConfirm}
                    disabled={confirmDisabled}
                  >
                    {confirmLabel}
                  </Button>
                )}
              </>
            )}
          </div>
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
