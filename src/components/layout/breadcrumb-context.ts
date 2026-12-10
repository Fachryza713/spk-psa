import { createContext, useContext, useEffect } from 'react';
import type { Crumb } from './Topbar';

/** Disediakan `AppLayout`: mengganti breadcrumb di topbar. */
export const BreadcrumbContext = createContext<(crumbs: Crumb[]) => void>(() => {});

/**
 * Pasang breadcrumb topbar untuk halaman ini (UI-UX-DESIGN-SYSTEM §A4), misal
 * `[{ label: 'Dashboard pasien', to: '/dokter' }, { label: 'Siti Rahmawati' }, { label: 'Perawatan' }]`.
 */
export function useBreadcrumbs(crumbs: Crumb[]): void {
  const setCrumbs = useContext(BreadcrumbContext);
  // Dibandingkan sebagai teks supaya array baru dengan isi sama tidak memicu render ulang.
  const kunci = JSON.stringify(crumbs);
  useEffect(() => {
    setCrumbs(JSON.parse(kunci) as Crumb[]);
  }, [kunci, setCrumbs]);
}
