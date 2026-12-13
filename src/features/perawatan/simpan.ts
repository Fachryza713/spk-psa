// Menyiapkan satu langkah "Simpan hasil" (FSD §7.6 B1–B5) dari mesin inferensi. Fungsi murni:
// hasilnya dikirim halaman ke RPC simpan_langkah apa adanya.
import {
  applyEffects,
  buildEntry,
  evaluate,
  jalurDipaksaMulti,
  type EvalResult,
} from '@/engine/inference';
import type { InputPemeriksaan, KasusPSA, LangkahBaru, NodeId, PatchKasus } from '@/types';

export interface LangkahSiap {
  node: NodeId;
  hasil: EvalResult;
  entri: LangkahBaru;
  patch: PatchKasus;
  /** BR-08 diterapkan: tampilkan MSG-32. */
  jalurDipaksa: boolean;
}

/**
 * @throws InvalidInputError jika input belum lengkap (tombol simpan seharusnya masih nonaktif)
 * @throws Error jika kasus sudah tidak di node pemeriksaan
 */
export function siapkanLangkah(
  kasus: Pick<KasusPSA, 'current_node' | 'siklus'>,
  input: InputPemeriksaan,
  catatan: string,
  now: Date,
): LangkahSiap {
  const node = kasus.current_node;
  if (node === 'SELESAI') throw new Error('siapkanLangkah: perawatan sudah selesai');
  const hasil = evaluate(node, input);
  return {
    node,
    hasil,
    entri: buildEntry(kasus, node, input, hasil, catatan),
    patch: applyEffects(kasus, hasil, now),
    jalurDipaksa: jalurDipaksaMulti(node, input),
  };
}
