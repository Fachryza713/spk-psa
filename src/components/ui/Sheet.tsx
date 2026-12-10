import * as RadixDialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useRef, type ReactNode } from 'react';
import { Button } from './Button';
import { Tooltip } from './Tooltip';
import { useReturnFocus } from './use-return-focus';

const FOCUSABLE =
  'input:not([disabled]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), [href], [tabindex]:not([tabindex="-1"])';

export interface SheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Isi sheet (form singkat). Bergulir jika panjang. */
  children: ReactNode;
  /** Tombol di footer yang menempel di bawah (Batal + aksi). */
  footer?: ReactNode;
}

/**
 * Panel kanan 420 px untuk form singkat (§B10.12, Figma 7:422 Tambah user).
 * Focus trap, Esc, dan fokus kembali ke pemicu dari Radix Dialog.
 */
export function Sheet({ open, onOpenChange, title, description, children, footer }: SheetProps) {
  const bodyRef = useRef<HTMLDivElement>(null);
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
            // Fokus awal ke kontrol pertama di isi (bukan tombol tutup di header).
            const first = bodyRef.current?.querySelector<HTMLElement>(FOCUSABLE);
            if (first) {
              event.preventDefault();
              first.focus();
            }
          }}
          className="fixed inset-y-0 right-0 z-modal flex w-sheet max-w-full flex-col bg-surface shadow-overlay outline-none data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in"
        >
          <div className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border px-6">
            <RadixDialog.Title className="text-title text-ink">{title}</RadixDialog.Title>
            <Tooltip content="Tutup">
              <RadixDialog.Close asChild>
                <Button variant="ghost" size="icon" aria-label="Tutup">
                  <X aria-hidden="true" strokeWidth={1.75} />
                </Button>
              </RadixDialog.Close>
            </Tooltip>
          </div>
          <div ref={bodyRef} className="flex-1 overflow-y-auto p-6">
            {description && (
              <RadixDialog.Description className="mb-4 text-body text-ink-muted">
                {description}
              </RadixDialog.Description>
            )}
            {children}
          </div>
          {footer && (
            <div className="flex shrink-0 justify-end gap-3 border-t border-border bg-surface px-6 py-4">
              {footer}
            </div>
          )}
        </RadixDialog.Content>
      </RadixDialog.Portal>
    </RadixDialog.Root>
  );
}
