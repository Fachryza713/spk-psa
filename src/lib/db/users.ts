// Akses data profil user. Semua user yang login boleh membaca profil (nama dokter di riwayat).
// Membuat dan menghapus user lewat Edge Function admin (prompt 06), bukan dari sini.
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';
import { ambilData } from './respons';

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
