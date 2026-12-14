// Sorotan jalur pasien di diagram pohon keputusan (FR-PHN-02, DESIGN.md §5.7). Fungsi murni.
// Jalur diturunkan dari riwayat: setiap entri melewati panah aturannya; panah lanjutan
// (kembali dari tindakan, jadwal kontrol → node kontrol, siklus baru) dianggap dilalui jika
// langkah berikutnya memang berada di node tujuannya.
import { RULES, type Rule } from '@/knowledge/psa-tree';
import type { CurrentNode, RiwayatEntry, RuleId } from '@/types';
import {
  ID_MULAI,
  idEdgeAturan,
  idEdgeKembali,
  idEdgeLanjut,
  idEdgeSiklusBaru,
  type EdgePohon,
  type GrafPohon,
  type NodePohon,
} from './buildGraph';

export interface JalurPasien {
  nodes: Set<string>;
  edges: Set<string>;
  /** Aturan yang terpicu di siklus ini (baris tabel aturan ikut disorot). */
  aturan: Set<RuleId>;
}

type EntriJalur = Pick<RiwayatEntry, 'siklus' | 'node_id' | 'rule_id' | 'tindakan_dikonfirmasi'>;

export interface OpsiJalur {
  /** Siklus yang disorot. */
  siklus: number;
  /** Siklus kasus saat ini. */
  siklusKasus: number;
  /** Posisi kasus sekarang (`current_node`); dipakai jika siklus yang disorot = siklus kasus. */
  posisi: CurrentNode | null;
  rules?: readonly Rule[];
}

/** Daftar siklus yang bisa dipilih: siklus di riwayat ditambah siklus kasus, urut naik. */
export function daftarSiklus(
  riwayat: Pick<RiwayatEntry, 'siklus'>[],
  siklusKasus: number,
): number[] {
  return [...new Set([...riwayat.map((e) => e.siklus), siklusKasus])].sort((a, b) => a - b);
}

/** Node dan panah yang pernah dilalui pasien di satu siklus. */
export function hitungJalur(
  graf: GrafPohon,
  riwayat: EntriJalur[],
  { siklus, siklusKasus, posisi, rules = RULES }: OpsiJalur,
): JalurPasien {
  const edges = new Set<string>();
  const nodes = new Set<string>();
  const aturan = new Set<RuleId>();
  const siklusAktif = siklus === siklusKasus;

  riwayat.forEach((e, i) => {
    if (e.siklus !== siklus) return;
    const rule = rules.find((r) => r.id === e.rule_id);
    if (!rule) return;
    nodes.add(e.node_id);
    aturan.add(rule.id);
    edges.add(idEdgeAturan(rule.id));

    const berikut = riwayat[i + 1];
    // Langkah berikutnya: entri setelahnya, atau posisi kasus sekarang jika ini entri terakhir.
    const nodeBerikut = berikut ? berikut.node_id : siklusAktif ? posisi : null;
    if (rule.tindakan && rule.next !== 'SELESAI') {
      const sudahKembali = berikut
        ? berikut.node_id === rule.next
        : e.tindakan_dikonfirmasi === true && nodeBerikut === rule.next;
      if (sudahKembali || (rule.effect?.siklusBaru && siklusKasus > e.siklus)) {
        edges.add(idEdgeKembali(rule.id));
      }
    }
    if (rule.effect?.jadwalKontrol && nodeBerikut === rule.next) edges.add(idEdgeLanjut(rule.id));
    if (rule.effect?.status === 'gagal' && siklusKasus > e.siklus) {
      edges.add(idEdgeSiklusBaru(rule.id));
    }
  });

  if (siklus === 1 && aturan.size > 0) edges.add(ID_MULAI);
  if (siklusAktif && posisi && posisi !== 'SELESAI') nodes.add(posisi);
  for (const edge of graf.edges) {
    if (edges.has(edge.id)) {
      nodes.add(edge.source);
      nodes.add(edge.target);
    }
  }
  return { nodes, edges, aturan };
}

/** Graf dengan tanda sorotan: yang dilalui warna penuh, sisanya redup. Tanpa jalur → graf asli. */
export function terapkanSorotan(graf: GrafPohon, jalur: JalurPasien | null): GrafPohon {
  if (!jalur) return graf;
  const nodes: NodePohon[] = graf.nodes.map((n) => ({
    ...n,
    data: { ...n.data, sorot: jalur.nodes.has(n.id) ? 'dilalui' : 'redup' },
  }));
  const edges: EdgePohon[] = graf.edges.map((e) => ({
    ...e,
    data: { jenis: 'aturan', ...e.data, sorot: jalur.edges.has(e.id) ? 'dilalui' : 'redup' },
  }));
  return { nodes, edges };
}
