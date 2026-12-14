// Ringkasan halaman hasil akhir (FSD §9.2, FR-HSL-01..02). Fungsi murni: tanpa React dan Supabase.
// Status akhir, tindakan hasil (T05/T06), dan kalimat alasan diturunkan dari basis pengetahuan,
// tidak ditulis di komponen (AGENT.md §4).
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { NODES, RULES, TINDAKAN } from '@/knowledge/psa-tree';
import type { KasusPSA, RiwayatEntry, TindakanId } from '@/types';

export type StatusAkhir = 'berhasil' | 'gagal';

export interface TindakanDiberikan {
  id: TindakanId;
  nama: string;
  jumlah: number;
}

export interface RingkasanHasil {
  /** `max(entry.kunjungan_ke)`; 0 jika belum ada entri. */
  jumlahKunjungan: number;
  jumlahSiklus: number;
  mulai: string;
  selesai: string | null;
  /** Selisih hari kalender mulai–selesai; null jika kasus belum selesai. */
  durasiHari: number | null;
  /** Tindakan unik beserta jumlahnya, urut kode. */
  tindakan: TindakanDiberikan[];
}

/** Selisih hari kalender (zona perangkat) dari `mulai` ke `selesai`. */
export function durasiHari(mulai: string, selesai: string): number {
  return differenceInCalendarDays(parseISO(selesai), parseISO(mulai));
}

/** Ringkasan FSD §9.2: kunjungan, siklus, mulai, selesai, durasi, tindakan yang diberikan. */
export function hitungRingkasan(
  kasus: Pick<KasusPSA, 'siklus' | 'mulai' | 'selesai'>,
  riwayat: Pick<RiwayatEntry, 'kunjungan_ke' | 'tindakan_id'>[],
): RingkasanHasil {
  const jumlah = new Map<TindakanId, number>();
  for (const e of riwayat) {
    if (e.tindakan_id) jumlah.set(e.tindakan_id, (jumlah.get(e.tindakan_id) ?? 0) + 1);
  }
  const tindakan = [...jumlah.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([id, n]) => ({ id, nama: TINDAKAN[id].nama, jumlah: n }));

  return {
    jumlahKunjungan: riwayat.reduce((max, e) => Math.max(max, e.kunjungan_ke), 0),
    jumlahSiklus: kasus.siklus,
    mulai: kasus.mulai,
    selesai: kasus.selesai,
    durasiHari: kasus.selesai ? durasiHari(kasus.mulai, kasus.selesai) : null,
    tindakan,
  };
}

/** Tindakan yang menandai status akhir di basis pengetahuan: berhasil → T06, gagal → T05. */
export function tindakanStatusAkhir(status: StatusAkhir): TindakanId {
  const rule = RULES.find((r) => r.effect?.status === status && r.tindakan);
  if (!rule?.tindakan) throw new Error(`Basis pengetahuan: tidak ada aturan status ${status}`);
  return rule.tindakan;
}

/** Entri terakhir yang aturannya menetapkan status akhir (R13/R14), jika ada. */
export function entriPenentu<E extends Pick<RiwayatEntry, 'rule_id'>>(riwayat: E[]): E | undefined {
  const penentu = new Set(RULES.filter((r) => r.effect?.status).map((r) => r.id));
  return riwayat.filter((e) => penentu.has(e.rule_id)).at(-1);
}

/**
 * Kalimat alasan di bawah judul hasil, dari nama node dan petunjuk opsi yang dipilih, misal
 * "Kontrol paska 6 bulan: pasien merasakan sakit (aturan R14)." (Figma 16:2329).
 */
export function alasanHasil(entri: Pick<RiwayatEntry, 'node_id' | 'input' | 'rule_id'>): string {
  const node = NODES[entri.node_id];
  const hasil = node.fields
    .filter((f) => entri.input[f.key] !== undefined)
    .map((f) => {
      const opsi = f.options.find((o) => o.value === entri.input[f.key]);
      const teks = opsi?.hint ?? opsi?.label ?? entri.input[f.key] ?? '';
      return teks.charAt(0).toLowerCase() + teks.slice(1);
    })
    .join(', ');
  return `${node.nama}: ${hasil} (aturan ${entri.rule_id}).`;
}
