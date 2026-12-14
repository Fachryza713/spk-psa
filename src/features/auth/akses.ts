// Route terlindungi dan peran yang boleh membukanya (FSD §2.1). Satu-satunya daftar: router di
// App.tsx dibangun dari RUTE, dan tujuan ?redirect setelah login dicek terhadap daftar yang sama.
import { matchPath } from 'react-router-dom';
import type { Role } from '@/types/role';

export const SEMUA_PERAN: readonly Role[] = ['admin', 'resepsionis', 'dokter'];

/** Halaman awal tiap peran (FSD §2.1). */
export const HALAMAN_AWAL: Record<Role, string> = {
  admin: '/admin/users',
  resepsionis: '/resepsionis/pasien',
  dokter: '/dokter',
};

export interface RuteDef {
  path: string;
  roles: readonly Role[];
  /** Route berisi `:id` pasien: guard memastikan pasien ada dan milik dokter ini. */
  pasien?: boolean;
}

/** Semua route di dalam AppShell (FSD §2.1). */
export const RUTE = [
  { path: '/admin/users', roles: ['admin'] },
  { path: '/resepsionis/pasien', roles: ['resepsionis'] },
  { path: '/resepsionis/pasien/baru', roles: ['resepsionis'] },
  { path: '/dokter', roles: ['dokter'] },
  { path: '/dokter/pasien/:id/perawatan', roles: ['dokter'], pasien: true },
  { path: '/dokter/pasien/:id/rekam-medis', roles: ['dokter'], pasien: true },
  { path: '/dokter/pasien/:id/hasil', roles: ['dokter'], pasien: true },
  // Khusus dokter (review desain 2026-12-14): admin dan resepsionis diarahkan ke /403.
  { path: '/pohon-keputusan', roles: ['dokter'] },
  { path: '/tentang', roles: SEMUA_PERAN },
] as const satisfies readonly RuteDef[];

export type RutePath = (typeof RUTE)[number]['path'];

/** Apakah `pathname` adalah route aplikasi yang boleh dibuka peran ini. */
export function bolehDibuka(role: Role, pathname: string): boolean {
  return RUTE.some(
    (r) => (r.roles as readonly Role[]).includes(role) && matchPath(r.path, pathname) !== null,
  );
}

/**
 * Tujuan setelah login (FSD §3.1 langkah 4): `redirect` jika berupa path di aplikasi ini dan
 * diizinkan untuk peran itu, selain itu halaman awal peran. URL luar selalu diabaikan.
 */
export function tujuanSetelahLogin(role: Role, redirect: string | null): string {
  if (redirect?.startsWith('/') && !redirect.startsWith('//') && !redirect.includes('\\')) {
    const pathname = redirect.split(/[?#]/, 1)[0] ?? '';
    if (bolehDibuka(role, pathname)) return redirect;
  }
  return HALAMAN_AWAL[role];
}
