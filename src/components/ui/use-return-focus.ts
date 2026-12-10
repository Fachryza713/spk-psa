import { useCallback, useRef } from 'react';

/**
 * Radix Dialog hanya mengembalikan fokus ke `Dialog.Trigger`. Dialog di aplikasi ini dibuka
 * dari tombol biasa (state terkontrol), jadi elemen yang fokus saat dialog dibuka dicatat,
 * lalu difokus lagi saat dialog ditutup (UI-UX-DESIGN-SYSTEM §B13).
 */
export function useReturnFocus() {
  const returnTo = useRef<HTMLElement | null>(null);

  const capture = useCallback(() => {
    const active = document.activeElement;
    returnTo.current = active instanceof HTMLElement && active !== document.body ? active : null;
  }, []);

  const restore = useCallback((event: Event) => {
    const target = returnTo.current;
    returnTo.current = null;
    if (target?.isConnected) {
      event.preventDefault();
      target.focus();
    }
  }, []);

  return { capture, restore };
}
