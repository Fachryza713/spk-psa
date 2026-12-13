// Mapping node → "perawatan ke-n" di rekam medis (FSD §9.4, asumsi AS-02 / PRD §7.4 A2).
// Dokumen tugas menyebut perawatan 1–8, sedangkan pohon hanya P01–P07, jadi P05 dipecah dua:
// 5 = rontgen dan pengambilan saluran akar (belum selesai), 6 = pengisian saluran akar (selesai).
// Ganti tabel di file ini jika TA asli memakai pembagian lain.
import type { InputPemeriksaan, NodeId } from '@/types';

const PERAWATAN_KE: Record<Exclude<NodeId, 'P05'>, number> = {
  P01: 1,
  P02: 2,
  P03: 3,
  P04: 4,
  P06: 7,
  P07: 8,
};

/** P05 bergantung pada field `status`. */
const PERAWATAN_KE_P05: Record<string, number> = {
  belum_selesai: 5,
  selesai: 6,
};

/** Nomor perawatan (1–8) untuk entri riwayat di node ini dengan input ini. */
export function perawatanKe(node: NodeId, input: InputPemeriksaan): number {
  if (node !== 'P05') return PERAWATAN_KE[node];

  const ke = PERAWATAN_KE_P05[input.status ?? ''];
  if (ke === undefined) {
    throw new Error(`perawatanKe: status P05 tidak valid (${String(input.status)})`);
  }
  return ke;
}

/**
 * Nomor perawatan untuk label kartu pemeriksaan sebelum semua field diisi: nomor terkecil
 * yang mungkin (P05 → 5, berubah menjadi 6 setelah status "Selesai" dipilih).
 */
export function perawatanKeAwal(node: NodeId, input: InputPemeriksaan): number {
  if (node !== 'P05') return PERAWATAN_KE[node];
  return PERAWATAN_KE_P05[input.status ?? ''] ?? Math.min(...Object.values(PERAWATAN_KE_P05));
}
