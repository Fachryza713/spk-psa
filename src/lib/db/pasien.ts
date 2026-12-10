// Akses data pasien. Baris yang terlihat dibatasi RLS sesuai peran (supabase/migrations/0003_rls.sql).
import { supabase } from '@/lib/supabase';
import type { Pasien, PasienBaru, PasienView } from '@/types';
import type { TablesInsert } from '@/types/database';
import { ambilData } from './respons';

/** Teks opsional dipangkas; string kosong disimpan sebagai null. */
function opsional(value: string | null | undefined): string | null {
  const v = value?.trim() ?? '';
  return v === '' ? null : v;
}

/**
 * Daftar pasien beserta status turunan (FSD §9.3), terdaftar terbaru di atas (FSD §5.1).
 * Admin dan resepsionis menerima semua pasien; dokter hanya pasiennya sendiri.
 */
export async function listPasien(): Promise<PasienView[]> {
  const rows = ambilData(
    await supabase.from('v_pasien').select('*').order('created_at', { ascending: false }),
  );
  return rows as PasienView[];
}

/** Satu pasien, atau null jika tidak ada atau tidak boleh dibaca user ini. */
export async function getPasien(id: string): Promise<PasienView | null> {
  const row = ambilData(await supabase.from('v_pasien').select('*').eq('id', id).maybeSingle());
  return row as PasienView | null;
}

/**
 * Daftarkan pasien baru (resepsionis, FSD §5.2). Mengembalikan pasien dengan no_rm dari server.
 * id, no_rm, created_by, dan created_at diisi server; klien hanya boleh mengirim kolom di bawah.
 */
export async function daftarPasien(input: PasienBaru): Promise<Pasien> {
  const row = {
    nama: input.nama.trim(),
    tgl_lahir: input.tgl_lahir,
    jenis_kelamin: input.jenis_kelamin,
    telepon: opsional(input.telepon),
    alamat: opsional(input.alamat),
    keluhan: opsional(input.keluhan),
    gigi: input.gigi.trim(),
    dokter_id: input.dokter_id,
  };
  // no_rm wajib di tipe Insert hasil generate, tetapi selalu diisi trigger set_no_rm.
  return ambilData(
    await supabase
      .from('pasien')
      .insert(row as TablesInsert<'pasien'>)
      .select()
      .single(),
  );
}

/** Pindahkan pasien ke dokter lain (resepsionis, FSD §5.3). Riwayat tidak berubah. */
export async function pindahDokter(pasienId: string, dokterBaruId: string): Promise<void> {
  ambilData(
    await supabase.rpc('pindah_dokter', { p_pasien_id: pasienId, p_dokter_baru: dokterBaruId }),
  );
}
