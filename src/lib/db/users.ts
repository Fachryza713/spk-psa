// Akses data profil user. Semua user yang login boleh membaca profil (nama dokter di riwayat).
// Membuat dan menghapus user lewat Edge Function admin-users (src/lib/db/admin.ts), bukan dari sini.
import { supabase } from '@/lib/supabase';
import type { Role, User } from '@/types';
import { ambilData } from './respons';

/** Baris tabel Manajemen user (FSD §4.1). */
export interface UserDenganPasien extends User {
  /** Pasien dengan status ≠ berhasil. Hanya bermakna untuk dokter. */
  pasienAktif: number;
  /** Semua pasien dokter ini, apa pun statusnya (BR-04, MSG-17). */
  jumlahPasien: number;
}

const URUTAN_PERAN: Record<Role, number> = { admin: 0, dokter: 1, resepsionis: 2 };

/** Urutan FSD §4.1: admin, dokter, resepsionis; masing-masing nama A–Z. */
export function urutkanUser<T extends Pick<User, 'role' | 'nama'>>(users: readonly T[]): T[] {
  return [...users].sort(
    (a, b) =>
      URUTAN_PERAN[a.role] - URUTAN_PERAN[b.role] ||
      a.nama.localeCompare(b.nama, 'id', { sensitivity: 'base' }),
  );
}

/** User aktif beserta jumlah pasiennya (admin, FSD §4.1). Status pasien dari v_pasien. */
export async function listUsersDenganPasien(): Promise<UserDenganPasien[]> {
  const [users, pasien] = await Promise.all([
    listUsers(),
    supabase
      .from('v_pasien')
      .select('dokter_id, status')
      .then((respons) => ambilData(respons)),
  ]);
  const aktif = new Map<string, number>();
  const semua = new Map<string, number>();
  for (const p of pasien) {
    if (!p.dokter_id) continue;
    semua.set(p.dokter_id, (semua.get(p.dokter_id) ?? 0) + 1);
    if (p.status !== 'berhasil') aktif.set(p.dokter_id, (aktif.get(p.dokter_id) ?? 0) + 1);
  }
  return urutkanUser(
    users.map((u) => ({
      ...u,
      pasienAktif: aktif.get(u.id) ?? 0,
      jumlahPasien: semua.get(u.id) ?? 0,
    })),
  );
}

/** User aktif (belum dihapus), urut nama. */
export async function listUsers(): Promise<User[]> {
  return ambilData(
    await supabase.from('profiles').select('*').is('deleted_at', null).order('nama'),
  );
}

/** Dokter aktif, urut nama. Untuk pilihan dokter tujuan (FSD §5.2, §5.3). */
export async function listDokter(): Promise<User[]> {
  return ambilData(
    await supabase
      .from('profiles')
      .select('*')
      .eq('role', 'dokter')
      .is('deleted_at', null)
      .order('nama'),
  );
}

/** Profil satu user, termasuk yang sudah dihapus (supaya nama tetap tampil di riwayat). */
export async function getProfile(id: string): Promise<User | null> {
  return ambilData(await supabase.from('profiles').select('*').eq('id', id).maybeSingle());
}
