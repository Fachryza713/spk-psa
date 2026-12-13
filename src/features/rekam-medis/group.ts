// Pengelompokan rekam medis (FSD §9.1): siklus → kunjungan → baris, urut naik.
// Fungsi murni: data masuk dari lib/db/rekam-medis.ts, komponen hanya menampilkan hasilnya.
import type { EntriRekamMedis, LogPindahRekamMedis, NamaAkun, RuleId } from '@/types';

/** Hasil satu siklus untuk badge heading (FSD §9.1). */
export type HasilSiklus = 'gagal' | 'diulang' | 'berhasil';

/** Satu baris timeline: langkah perawatan, atau log pindah dokter yang disisipkan sesuai waktunya. */
export type BarisTimeline =
  | { jenis: 'entri'; id: string; waktu: string; entri: EntriRekamMedis }
  | { jenis: 'pindah'; id: string; waktu: string; log: LogPindahRekamMedis };

export interface KunjunganTimeline {
  kunjungan: number;
  /** Waktu entri pertama kunjungan ini (ISO). */
  tanggal: string;
  baris: BarisTimeline[];
}

export interface SiklusTimeline {
  siklus: number;
  hasil: HasilSiklus | null;
  kunjungan: KunjunganTimeline[];
}

export interface Timeline {
  siklus: SiklusTimeline[];
  /** Log pindah dokter saat pasien belum punya langkah perawatan (tidak ada kunjungan untuk disisipi). */
  pindahTanpaEntri: LogPindahRekamMedis[];
}

/**
 * Badge siklus dari aturan yang pernah berlaku di siklus itu, dengan urutan prioritas FSD §9.1:
 * R14 → Gagal, R12 → Diulang, R13 → Berhasil. Siklus yang masih berjalan tidak diberi badge.
 */
export function hasilSiklus(entri: readonly { rule_id: RuleId }[]): HasilSiklus | null {
  const aturan = new Set(entri.map((e) => e.rule_id));
  if (aturan.has('R14')) return 'gagal';
  if (aturan.has('R12')) return 'diulang';
  if (aturan.has('R13')) return 'berhasil';
  return null;
}

/** Urut waktu naik; waktu sama → langkah perawatan dulu, lalu id (sama dengan urutan query). */
function bandingkan(a: BarisTimeline, b: BarisTimeline): number {
  if (a.waktu !== b.waktu) return a.waktu < b.waktu ? -1 : 1;
  if (a.jenis !== b.jenis) return a.jenis === 'entri' ? -1 : 1;
  return a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
}

/**
 * Susun timeline rekam medis. Siklus naik, kunjungan naik, baris berdasarkan waktu naik.
 * Log pindah dokter masuk ke kunjungan langkah terakhir sebelum log itu; log yang lebih awal dari
 * semua langkah masuk ke awal kunjungan pertama.
 */
export function kelompokkanRiwayat(
  entri: readonly EntriRekamMedis[],
  log: readonly LogPindahRekamMedis[] = [],
): Timeline {
  if (entri.length === 0) return { siklus: [], pindahTanpaEntri: [...log] };

  const barisEntri: BarisTimeline[] = entri.map((e) => ({
    jenis: 'entri',
    id: e.id,
    waktu: e.created_at,
    entri: e,
  }));
  const kronologis = [...barisEntri].sort(bandingkan);

  // Kunjungan tempat setiap baris masuk, dengan kunci "siklus/kunjungan".
  const kunciEntri = (e: EntriRekamMedis) => `${e.siklus}/${e.kunjungan_ke}`;
  const tujuan = new Map<BarisTimeline, string>();
  for (const b of kronologis) if (b.jenis === 'entri') tujuan.set(b, kunciEntri(b.entri));

  const urutKunjungan = [...new Set(entri.map(kunciEntri))].sort((a, b) => {
    const [sa = 0, ka = 0] = a.split('/').map(Number);
    const [sb = 0, kb = 0] = b.split('/').map(Number);
    return sa - sb || ka - kb;
  });
  const kunjunganPertama = urutKunjungan[0] ?? '';

  const barisPindah: BarisTimeline[] = log.map((l) => ({
    jenis: 'pindah',
    id: l.id,
    waktu: l.created_at,
    log: l,
  }));
  for (const p of barisPindah) {
    const sebelumnya = kronologis.filter((b) => bandingkan(b, p) < 0).at(-1);
    tujuan.set(p, sebelumnya ? (tujuan.get(sebelumnya) ?? kunjunganPertama) : kunjunganPertama);
  }

  const siklus: SiklusTimeline[] = [];
  for (const kunci of urutKunjungan) {
    const [nomorSiklus = 1, nomorKunjungan = 1] = kunci.split('/').map(Number);
    const baris = [...barisEntri, ...barisPindah]
      .filter((b) => tujuan.get(b) === kunci)
      .sort(bandingkan);
    const pertama = baris.find((b) => b.jenis === 'entri');
    let grup = siklus.at(-1);
    if (!grup || grup.siklus !== nomorSiklus) {
      grup = { siklus: nomorSiklus, hasil: null, kunjungan: [] };
      siklus.push(grup);
    }
    grup.kunjungan.push({
      kunjungan: nomorKunjungan,
      tanggal: pertama?.waktu ?? '',
      baris,
    });
  }
  for (const grup of siklus) {
    grup.hasil = hasilSiklus(entri.filter((e) => e.siklus === grup.siklus));
  }
  return { siklus, pindahTanpaEntri: [] };
}

/** Nama user di rekam medis; akun yang sudah dihapus admin tetap ditampilkan dengan penanda. */
export function namaAkun(akun: NamaAkun | null): string {
  if (!akun) return 'Akun tidak dikenal';
  return akun.deleted_at ? `${akun.nama} (akun nonaktif)` : akun.nama;
}

/** Kalimat baris log pindah dokter (FSD §9.1). */
export function kalimatPindah(log: LogPindahRekamMedis): string {
  return `Dipindahkan dari ${namaAkun(log.dari)} ke ${namaAkun(log.ke)} oleh ${namaAkun(log.oleh)}`;
}
