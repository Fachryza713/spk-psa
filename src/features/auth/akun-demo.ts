// Akun demo (PRD §5). Satu sumber untuk kotak "Akun demo" di halaman login dan untuk seed
// (scripts/seed-builder.ts). Password ini sengaja publik: hanya untuk prototype akademik.
import type { Role } from '@/types/role';

export interface AkunDemo {
  username: string;
  password: string;
  role: Role;
  nama: string;
}

export const AKUN_DEMO: readonly AkunDemo[] = [
  { username: 'admin', password: 'admin123', role: 'admin', nama: 'Admin Klinik' },
  { username: 'resepsionis', password: 'resep123', role: 'resepsionis', nama: 'Rina Wulandari' },
  { username: 'drg.andi', password: 'dokter123', role: 'dokter', nama: 'drg. Andi Wijaya' },
  { username: 'drg.sinta', password: 'dokter123', role: 'dokter', nama: 'drg. Sinta Maharani' },
];

/** Kotak akun demo tampil kecuali `VITE_SHOW_DEMO_ACCOUNTS=false` (FR-AUTH-08). */
export function tampilkanAkunDemo(nilai: string | undefined): boolean {
  return nilai?.trim().toLowerCase() !== 'false';
}
