import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Toast } from './Toast';
import {
  MAX_TOASTS,
  TOAST_DURATION,
  ToastContext,
  type ToastApi,
  type ToastOptions,
  type ToastVariant,
} from './toast-context';

interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
  duration: number;
}

function AutoDismiss({ item, onDismiss }: { item: ToastItem; onDismiss: (id: string) => void }) {
  useEffect(() => {
    const timer = window.setTimeout(() => onDismiss(item.id), item.duration);
    return () => window.clearTimeout(timer);
  }, [item.id, item.duration, onDismiss]);
  return <Toast variant={item.variant} message={item.message} onClose={() => onDismiss(item.id)} />;
}

/** Menyediakan `useToast()` dan menampilkan toast di kanan bawah (maks. 3). */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const counter = useRef(0);

  const dismiss = useCallback((id: string) => {
    setItems((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(({ message, variant = 'success', duration }: ToastOptions) => {
    counter.current += 1;
    const id = `toast-${counter.current}`;
    const item: ToastItem = { id, variant, message, duration: duration ?? TOAST_DURATION[variant] };
    setItems((prev) => [...prev, item].slice(-MAX_TOASTS));
    return id;
  }, []);

  const api = useMemo<ToastApi>(() => ({ toast, dismiss }), [toast, dismiss]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <section
        aria-label="Notifikasi"
        className="no-print pointer-events-none fixed bottom-6 right-6 z-toast flex flex-col items-end gap-2 [&>*]:pointer-events-auto"
      >
        {items.map((item) => (
          <AutoDismiss key={item.id} item={item} onDismiss={dismiss} />
        ))}
      </section>
    </ToastContext.Provider>
  );
}
