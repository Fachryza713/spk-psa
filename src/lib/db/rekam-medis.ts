// Akses data rekam medis (FSD §9.1): riwayat lengkap dan log pindah dokter satu pasien.
// Hanya baca. RLS membatasi ke dokter pemilik pasien (supabase/migrations/0003_rls.sql).
// Nama user diambil lewat join ke profiles; profil yang dihapus admin tetap terbaca (soft delete).
import { supabase } from '@/lib/supabase';
import type { EntriRekamMedis, LogPindahRekamMedis } from '@/types';
import { ambilData } from './respons';

// Satu literal (bukan gabungan string) supaya supabase-js bisa menurunkan tipe barisnya.
const KOLOM_ENTRI = '*, dokter:profiles!riwayat_entry_dokter_id_fkey(nama, deleted_at)';

const KOLOM_LOG =
  'id, created_at, dari:profiles!log_pindah_dokter_dari_dokter_id_fkey(nama, deleted_at), ke:profiles!log_pindah_dokter_ke_dokter_id_fkey(nama, deleted_at), oleh:profiles!log_pindah_dokter_oleh_user_id_fkey(nama, deleted_at)';

/** Semua entri riwayat pasien beserta nama dokternya, urut dari langkah pertama. */
export async function listEntriRekamMedis(pasienId: string): Promise<EntriRekamMedis[]> {
  const rows = ambilData(
    await supabase
      .from('riwayat_entry')
      .select(KOLOM_ENTRI)
      .eq('pasien_id', pasienId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
  );
  return rows as unknown as EntriRekamMedis[];
}

/** Log pindah dokter pasien (FR-RM-05), urut waktu. */
export async function listLogPindah(pasienId: string): Promise<LogPindahRekamMedis[]> {
  const rows = ambilData(
    await supabase
      .from('log_pindah_dokter')
      .select(KOLOM_LOG)
      .eq('pasien_id', pasienId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
  );
  return rows as unknown as LogPindahRekamMedis[];
}
