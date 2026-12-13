// Jadwal kontrol paska perawatan (FSD §7.4, §7.7). Kode '7d'/'6m' berasal dari efek aturan
// R09/R11 di basis pengetahuan; file ini hanya memberi label dan validasi tanggal.
import { RULES } from '@/knowledge/psa-tree';
import { MSG_36 } from '@/lib/pesan';
import type { CurrentNode } from '@/types';

export type KodeKontrol = '7d' | '6m';

/** Teks jenis kontrol di MSG-33 dan judul kartu jadwal: "Kontrol paska {1 minggu}". */
export const LABEL_KONTROL: Record<KodeKontrol, string> = {
  '7d': '1 minggu',
  '6m': '6 bulan',
};

/** Kode kontrol yang dijadwalkan menuju node ini (P06 → '7d', P07 → '6m'), dari aturan. */
export function kontrolMenuju(node: CurrentNode): KodeKontrol | undefined {
  return RULES.find((r) => r.next === node && r.effect?.jadwalKontrol)?.effect?.jadwalKontrol;
}

/** V-10: tanggal kontrol (yyyy-MM-dd) tidak boleh sebelum hari ini. Undefined jika valid. */
export function validasiTanggalKontrol(tanggal: string, hariIni: string): string | undefined {
  return tanggal !== '' && tanggal < hariIni ? MSG_36 : undefined;
}
