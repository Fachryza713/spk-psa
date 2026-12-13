// Aturan tampilan panel utama halaman perawatan (FSD §7.3–7.5, §7.7). Fungsi murni.
// Tidak berisi aturan klinis: semua keputusan klinis datang dari src/engine dan src/knowledge.
import { RULES, type FieldDef } from '@/knowledge/psa-tree';
import type { KasusPSA, NodeId, RiwayatEntry, TindakanId } from '@/types';

/**
 * Entri terakhir yang tindakannya belum dikonfirmasi (BR-09), atau undefined.
 * Selama ada, kartu rekomendasi tampil lagi setelah halaman di-refresh.
 */
export function entriMenungguKonfirmasi(
  riwayat: readonly RiwayatEntry[],
): RiwayatEntry | undefined {
  const terakhir = riwayat.at(-1);
  return terakhir?.tindakan_id && terakhir.tindakan_dikonfirmasi === false ? terakhir : undefined;
}

/** Tiga entri terbaru, terbaru dulu (bagian "Langkah terakhir", FSD §7.1). */
export function langkahTerakhir(riwayat: readonly RiwayatEntry[], jumlah = 3): RiwayatEntry[] {
  return riwayat.slice(-jumlah).reverse();
}

/** Isi panel utama (FSD §7.1). */
export type Panel =
  | { jenis: 'pemeriksaan'; node: NodeId }
  | { jenis: 'rekomendasi'; entri: RiwayatEntry }
  | { jenis: 'jadwal'; entri: RiwayatEntry; kontrol: '7d' | '6m' };

type KasusPanel = Pick<KasusPSA, 'current_node' | 'siklus' | 'kunjungan_ke' | 'kunjungan_terbuka'>;

/**
 * Panel yang tampil, diturunkan dari data supaya sama setelah refresh:
 * 1. entri terakhir bertindakan dan belum dikonfirmasi → kartu rekomendasi (BR-09);
 * 2. entri terakhir menjadwalkan kontrol (R09, R11) di kunjungan yang masih terbuka →
 *    kartu jadwal kontrol (§7.7);
 * 3. lainnya → kartu pemeriksaan node kasus saat ini.
 * Undefined jika kasus sudah SELESAI (halaman mengarahkan ke hasil akhir).
 */
export function tentukanPanel(
  kasus: KasusPanel,
  riwayat: readonly RiwayatEntry[],
): Panel | undefined {
  const menunggu = entriMenungguKonfirmasi(riwayat);
  if (menunggu) return { jenis: 'rekomendasi', entri: menunggu };

  const terakhir = riwayat.at(-1);
  const kontrol = RULES.find((r) => r.id === terakhir?.rule_id)?.effect?.jadwalKontrol;
  if (
    terakhir &&
    kontrol &&
    kasus.kunjungan_terbuka &&
    terakhir.siklus === kasus.siklus &&
    terakhir.kunjungan_ke === kasus.kunjungan_ke
  ) {
    return { jenis: 'jadwal', entri: terakhir, kontrol };
  }

  if (kasus.current_node === 'SELESAI') return undefined;
  return { jenis: 'pemeriksaan', node: kasus.current_node };
}

/**
 * Jenis kontrol kartu pemeriksaan (FSD §7.3), dipilih dari bentuk field node:
 * - `radio`: satu field → kartu radio;
 * - `baris`: beberapa field dengan opsi yang sama (P04) → segmented per baris;
 * - `gabungan`: field pertama segmented, sisanya kartu radio (P05).
 */
export type JenisKontrol = 'radio' | 'baris' | 'gabungan';

export function jenisKontrol(fields: readonly FieldDef[]): JenisKontrol {
  if (fields.length <= 1) return 'radio';
  const opsi = (f: FieldDef) => f.options.map((o) => o.value).join('|');
  const pertama = fields[0];
  return pertama && fields.every((f) => opsi(f) === opsi(pertama)) ? 'baris' : 'gabungan';
}

/**
 * Label tombol utama kartu rekomendasi (FSD §7.5): T01–T03 "Tindakan sudah dilakukan — cek ulang
 * {next}", T04 "Lanjut di sesi ini", T05 dari R12 "Mulai ulang dari P01".
 */
export function labelTombolUtama(tindakan: TindakanId, next: NodeId): string {
  switch (tindakan) {
    case 'T04':
      return 'Lanjut di sesi ini';
    case 'T05':
      return `Mulai ulang dari ${next}`;
    default:
      return `Tindakan sudah dilakukan — cek ulang ${next}`;
  }
}
