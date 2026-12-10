import { createContext, useContext } from 'react';

export type ToastVariant = 'success' | 'error' | 'info';

export interface ToastOptions {
  /** Teks dari katalog pesan FSD §11. */
  message: string;
  variant?: ToastVariant;
  /** Durasi dalam ms. Default: sukses/info 3 detik, error 5 detik (FSD §2.3). */
  duration?: number;
}

export interface ToastApi {
  /** Tampilkan toast; mengembalikan id-nya. */
  toast: (options: ToastOptions) => string;
  dismiss: (id: string) => void;
}

export const TOAST_DURATION: Record<ToastVariant, number> = {
  success: 3000,
  info: 3000,
  error: 5000,
};

/** Toast yang tampil bersamaan paling banyak 3 (§B10.13). Yang paling lama dibuang. */
export const MAX_TOASTS = 3;

export const ToastContext = createContext<ToastApi | null>(null);

export function useToast(): ToastApi {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast harus dipakai di dalam <ToastProvider>.');
  return ctx;
}
