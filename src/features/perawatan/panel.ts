// Aturan tampilan panel utama halaman perawatan (FSD §7.3–7.5, §7.7). Fungsi murni.
// Tidak berisi aturan klinis: semua keputusan klinis datang dari src/engine dan src/knowledge.
import { NODES, RULES, type FieldDef } from '@/knowledge/psa-tree';
import type { InputPemeriksaan, KasusPSA, NodeId, RiwayatEntry, TindakanId } from '@/types';
import { kontrolMenuju, type KodeKontrol } from './kontrol';

/**
 * Entri terakhir yang tindakannya belum dikonfirmasi (BR-09), atau undefined.
 * Selama ada, kartu rekomendasi tampil lagi setelah halaman di-refresh.
 * Entri yang mengakhiri kasus (R13/R14, `next_node = SELESAI`) tidak punya kartu rekomendasi
 * (FSD §7.5), jadi tidak ditunggu: setelah siklus baru dari hasil gagal, panel kembali ke P01.
 */
export function entriMenungguKonfirmasi(
  riwayat: readonly RiwayatEntry[],
): RiwayatEntry | undefined {
  const terakhir = riwayat.at(-1);
  return terakhir?.tindakan_id &&
    terakhir.tindakan_dikonfirmasi === false &&
    terakhir.next_node !== 'SELESAI'
    ? terakhir
    : undefined;
}

/** Tiga entri terbaru, terbaru dulu (bagian "Langkah terakhir", FSD §7.1). */
export function langkahTerakhir(riwayat: readonly RiwayatEntry[], jumlah = 3): RiwayatEntry[] {
  return riwayat.slice(-jumlah).reverse();
}

/** Isi panel utama (FSD §7.1). */
export type Panel =
  | { jenis: 'pemeriksaan'; node: NodeId }
  | { jenis: 'rekomendasi'; entri: RiwayatEntry }
  | { jenis: 'jadwal'; entri: RiwayatEntry; kontrol: KodeKontrol }
  | { jenis: 'kontrol_belum'; node: NodeId; kontrol: KodeKontrol; tanggal: string };

type KasusPanel = Pick<
  KasusPSA,
  'current_node' | 'siklus' | 'kunjungan_ke' | 'kunjungan_terbuka' | 'jadwal_kontrol'
>;

export interface OpsiPanel {
  /** Hari ini, yyyy-MM-dd zona perangkat. */
  hariIni: string;
  /** Tombol demo "Isi hasil kontrol sekarang" sudah ditekan (FR-PRW-12). */
  isiKontrolSekarang?: boolean;
}

/**
 * Panel yang tampil, diturunkan dari data supaya sama setelah refresh:
 * 1. entri terakhir bertindakan dan belum dikonfirmasi → kartu rekomendasi (BR-09);
 * 2. entri terakhir menjadwalkan kontrol (R09, R11) di kunjungan yang masih terbuka →
 *    kartu jadwal kontrol (§7.7);
 * 3. node kontrol (P06, P07) dan hari ini sebelum jadwal → kartu kontrol belum waktunya (§7.4),
 *    kecuali tombol demo sudah ditekan;
 * 4. lainnya → kartu pemeriksaan node kasus saat ini.
 * Undefined jika kasus sudah SELESAI (halaman mengarahkan ke hasil akhir).
 */
export function tentukanPanel(
  kasus: KasusPanel,
  riwayat: readonly RiwayatEntry[],
  { hariIni, isiKontrolSekarang = false }: OpsiPanel,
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

  const node = kasus.current_node;
  if (node === 'SELESAI') return undefined;

  const kontrolNode = kontrolMenuju(node);
  const jadwal = kasus.jadwal_kontrol;
  if (kontrolNode && jadwal && hariIni < jadwal && !isiKontrolSekarang) {
    return { jenis: 'kontrol_belum', node, kontrol: kontrolNode, tanggal: jadwal };
  }
  return { jenis: 'pemeriksaan', node };
}

/**
 * Isian awal kartu pemeriksaan. BR-08: field `jalur` diisi dari `kasus.jalur` jika sudah
 * ditentukan di siklus ini (siklus baru mengosongkan jalur), dan tetap bisa diubah.
 */
export function nilaiAwalPemeriksaan(
  node: NodeId,
  kasus: Pick<KasusPSA, 'jalur'>,
): InputPemeriksaan {
  const adaJalur = NODES[node].fields.some((f) => f.key === 'jalur');
  return adaJalur && kasus.jalur ? { jalur: kasus.jalur } : {};
}

/**
 * Tombol sekunder kartu rekomendasi (FSD §7.5): T04 "Simpan & akhiri kunjungan" (langsung,
 * tanpa dialog), tindakan lain "Akhiri kunjungan" (dialog MSG-38).
 */
export function aksiSekunderRekomendasi(tindakan: TindakanId): 'simpan_akhiri' | 'akhiri' {
  return tindakan === 'T04' ? 'simpan_akhiri' : 'akhiri';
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
