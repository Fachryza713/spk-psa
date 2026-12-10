// Akses data kasus PSA dan riwayat (dokter pemilik pasien).
// Mesin inferensi berjalan di frontend; fungsi di sini hanya membaca dan menyimpan hasilnya.
// Semua penulisan lewat RPC (supabase/migrations/0004_rpc.sql), satu transaksi per panggilan.
import { supabase } from '@/lib/supabase';
import type { KasusPSA, LangkahBaru, PatchKasus, RiwayatEntry } from '@/types';
import { ambilData } from './respons';

/** Kasus milik pasien, atau null jika perawatan belum dimulai. */
export async function getKasusPasien(pasienId: string): Promise<KasusPSA | null> {
  const row = ambilData(
    await supabase.from('kasus_psa').select('*').eq('pasien_id', pasienId).maybeSingle(),
  );
  return row as KasusPSA | null;
}

/** Riwayat perawatan pasien, urut dari langkah pertama (rekam medis, FSD §9.1). */
export async function listRiwayat(pasienId: string): Promise<RiwayatEntry[]> {
  const rows = ambilData(
    await supabase
      .from('riwayat_entry')
      .select('*')
      .eq('pasien_id', pasienId)
      .order('created_at', { ascending: true })
      .order('id', { ascending: true }),
  );
  return rows as RiwayatEntry[];
}

/** "Mulai perawatan" (FSD §7.6 A1). Jika kasus sudah ada, kasus itu yang dikembalikan. */
export async function mulaiPerawatan(pasienId: string): Promise<KasusPSA> {
  const row = ambilData(await supabase.rpc('mulai_perawatan', { p_pasien_id: pasienId }));
  return row as KasusPSA;
}

/** Saat halaman perawatan dibuka (FSD §7.6 A2): mulai kunjungan berikutnya jika perlu. */
export async function bukaKunjungan(kasusId: string): Promise<KasusPSA> {
  const row = ambilData(await supabase.rpc('buka_kunjungan', { p_kasus_id: kasusId }));
  return row as KasusPSA;
}

/**
 * "Simpan hasil" (FSD §7.6 B4–B5): tambah entri riwayat dan terapkan efek ke kasus secara atomik.
 * Ditolak jika node langkah ≠ current_node kasus (lompat tahap atau klik ganda),
 * kasus sudah selesai, atau kunjungan sudah diakhiri.
 */
export async function simpanLangkah(
  kasusId: string,
  langkah: LangkahBaru,
  patch: PatchKasus = {},
): Promise<RiwayatEntry> {
  const row = ambilData(
    await supabase.rpc('simpan_langkah', {
      p_kasus_id: kasusId,
      p_entry: langkah,
      p_patch: patch,
    }),
  );
  return row as RiwayatEntry;
}

/** Tombol utama kartu rekomendasi (FSD §7.5): tandai tindakan sudah dilakukan. */
export async function konfirmasiTindakan(entryId: string): Promise<void> {
  ambilData(await supabase.rpc('konfirmasi_tindakan', { p_entry_id: entryId }));
}

/**
 * Akhiri kunjungan (FSD §7.7, §7.8). `jadwalKontrol` (yyyy-MM-dd) diisi dari kartu jadwal kontrol.
 * Tindakan entri terakhir yang belum dikonfirmasi ikut dikonfirmasi.
 */
export async function akhiriKunjungan(kasusId: string, jadwalKontrol?: string): Promise<KasusPSA> {
  const row = ambilData(
    await supabase.rpc('akhiri_kunjungan', {
      p_kasus_id: kasusId,
      ...(jadwalKontrol ? { p_jadwal_kontrol: jadwalKontrol } : {}),
    }),
  );
  return row as KasusPSA;
}

/** "Mulai siklus baru" di hasil akhir (FSD §9.2). Hanya untuk kasus gagal. */
export async function mulaiSiklusBaru(kasusId: string): Promise<KasusPSA> {
  const row = ambilData(await supabase.rpc('mulai_siklus_baru', { p_kasus_id: kasusId }));
  return row as KasusPSA;
}
