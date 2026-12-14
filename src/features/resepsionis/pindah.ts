// Aturan pindah dokter di layar resepsionis (FSD §5.3). RPC pindah_dokter tetap menjadi penjaga
// terakhir (0006_pindah_dokter_selesai.sql); fungsi ini hanya menentukan tampilan kolom Aksi.
import type { StatusPasien } from '@/types';

/** Teks kolom Aksi untuk pasien yang tidak bisa dipindahkan (Figma 8:645, file asli). */
export const TEKS_TIDAK_DAPAT_DIPINDAH = 'Tidak dapat dipindah';

/**
 * BR-06: pasien berstatus berhasil atau gagal tidak dapat dipindahkan. Pasien gagal yang memulai
 * siklus baru berstatus dalam perawatan lagi, jadi boleh dipindahkan.
 */
export function bolehDipindah(status: StatusPasien): boolean {
  return status !== 'berhasil' && status !== 'gagal';
}
