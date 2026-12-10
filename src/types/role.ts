import type { Enums } from './database';

/** Peran user (FSD §10.2), dari enum `role_user` di database. */
export type Role = Enums<'role_user'>;

/** Label peran untuk badge (FSD §4.1, UI-UX-DESIGN-SYSTEM §B12). */
export const ROLE_LABEL: Record<Role, string> = {
  admin: 'Admin',
  resepsionis: 'Resepsionis',
  dokter: 'Dokter gigi PSA',
};
