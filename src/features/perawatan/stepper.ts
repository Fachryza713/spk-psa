// Status stepper halaman perawatan (FSD §7.2). Fungsi murni: dihitung dari riwayat siklus aktif.
import { NODE_IDS } from '@/knowledge/psa-tree';
import type { CurrentNode, NodeId, RiwayatEntry } from '@/types';

export type StatusTahap = 'selesai' | 'aktif' | 'belum';

export interface TahapStepper {
  node: NodeId;
  status: StatusTahap;
  /** Jumlah entri node ini di siklus aktif. Penanda ×n ditampilkan jika ≥ 2. */
  percobaan: number;
}

type EntriStepper = Pick<RiwayatEntry, 'siklus' | 'node_id' | 'next_node'>;

/** Urutan node di pohon; SELESAI dianggap paling jauh. */
function urutan(node: CurrentNode): number {
  return node === 'SELESAI' ? NODE_IDS.length : NODE_IDS.indexOf(node);
}

/**
 * Status P01–P07 untuk siklus `siklus`:
 * - aktif: node = current_node kasus;
 * - selesai: ada entri node itu di siklus ini yang aturannya mengarah ke node lebih jauh
 *   (R01, R03, R05, R07, R09, R11);
 * - belum: lainnya.
 * Entri siklus lain diabaikan, jadi stepper kembali kosong setelah siklus baru (R12).
 */
export function hitungStepper(
  riwayat: readonly EntriStepper[],
  siklus: number,
  currentNode: CurrentNode,
): TahapStepper[] {
  const entri = riwayat.filter((e) => e.siklus === siklus);
  return NODE_IDS.map((node) => {
    const milikNode = entri.filter((e) => e.node_id === node);
    const maju = milikNode.some((e) => urutan(e.next_node) > urutan(node));
    const status: StatusTahap = node === currentNode ? 'aktif' : maju ? 'selesai' : 'belum';
    return { node, status, percobaan: milikNode.length };
  });
}
