/** Peran user (FSD §10.2). */
export type Role = 'admin' | 'resepsionis' | 'dokter';

/** Label peran untuk badge (FSD §4.1, UI-UX-DESIGN-SYSTEM §B12). */
export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  resepsionis: 'Resepsionis',
  dokter: 'Dokter gigi PSA',
};
