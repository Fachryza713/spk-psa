// Graf diagram pohon keputusan (FR-PHN-01, DESIGN.md §5.7) dibangun DARI basis pengetahuan:
// node dari NODES dan aturan, panah dari RULES. Mengubah satu aturan di psa-tree.ts langsung
// mengubah diagram. src/knowledge/tree-layout.ts hanya memberi posisi.
// Fungsi murni: tanpa React dan Supabase (tipe @xyflow/react hanya bentuk data).
import { MarkerType, type Edge, type Node } from '@xyflow/react';
import { startNode } from '@/engine/inference';
import { NODE_IDS, NODES, RULES, TINDAKAN, type NodeDef, type Rule } from '@/knowledge/psa-tree';
import {
  LAJUR_DEFAULT,
  LAJUR_KEMBALI,
  LEBAR_NODE,
  TINGGI_NODE,
  TREE_LAYOUT,
  type Posisi,
} from '@/knowledge/tree-layout';
import type { NodeId, RuleId, TindakanId } from '@/types';

export type JenisNode = 'mulai' | 'pemeriksaan' | 'tindakan' | 'kontrol' | 'berhasil' | 'gagal';

export interface DataNodePohon extends Record<string, unknown> {
  jenis: JenisNode;
  /** Kode chip: P01–P07 atau T01–T06. */
  kode?: NodeId | TindakanId;
  judul: string;
  /** Hanya node pemeriksaan: bisa diklik untuk melihat petunjuk. */
  node?: NodeId;
  /** Sorotan jalur pasien: dilalui (warna penuh) atau tidak (redup 35%). */
  sorot?: 'dilalui' | 'redup';
  /** Node pemeriksaan yang sedang ditampilkan di panel. */
  dipilih?: boolean;
}

/**
 * Jenis panah: `aturan` (satu per aturan R01–R14), `kembali` (daun tindakan → node berikutnya),
 * `lanjut` (jadwal kontrol → node kontrol), `siklus-baru` (PSA gagal → P01 atas pilihan dokter),
 * `mulai` (node awal → P01).
 */
export type JenisEdge = 'aturan' | 'kembali' | 'lanjut' | 'siklus-baru' | 'mulai';

export interface DataEdgePohon extends Record<string, unknown> {
  jenis: JenisEdge;
  aturan?: RuleId;
  /** Panah `lajur`: koordinat x jalur vertikal di sisi kanan. */
  lajur?: number;
  sorot?: 'dilalui' | 'redup';
}

export type NodePohon = Node<DataNodePohon, 'pohon'>;
export type EdgePohon = Edge<DataEdgePohon, 'smoothstep' | 'lajur'>;

export interface GrafPohon {
  nodes: NodePohon[];
  edges: EdgePohon[];
}

export const ID_MULAI = 'mulai';

/** Id daun tindakan satu aturan, misal 'T03-R06'. T03 dan T05 muncul dua kali (dua aturan). */
export function idDaun(rule: Rule): string {
  return `${rule.tindakan}-${rule.id}`;
}

export function idKontrol(rule: Rule): string {
  return `kontrol-${rule.id}`;
}

export const idEdgeAturan = (rule: RuleId) => `aturan-${rule}`;
export const idEdgeKembali = (rule: RuleId) => `kembali-${rule}`;
export const idEdgeLanjut = (rule: RuleId) => `lanjut-${rule}`;
export const idEdgeSiklusBaru = (rule: RuleId) => `siklus-baru-${rule}`;

/** Jarak jadwal kontrol dari efek aturan (node jadwal kontrol, daftar aturan). */
export const JARAK_KONTROL = { '7d': '+7 hari', '6m': '+6 bulan' } as const;

function pasangan(rule: Rule): [string, string][] {
  return Object.entries('eq' in rule.when ? rule.when.eq : rule.when.any);
}

/**
 * Label hasil pemeriksaan di panah aturan: "Kotor", "Semua negatif" (R07),
 * "Salah satu positif" (R08), "Selesai" (R09).
 */
export function labelHasil(rule: Rule, nodes: Record<NodeId, NodeDef> = NODES): string {
  const label = pasangan(rule).map(([key, value]) => {
    const field = nodes[rule.node].fields.find((f) => f.key === key);
    return field?.options.find((o) => o.value === value)?.label ?? value;
  });
  if (label.length <= 1) return label[0] ?? '';
  if (label.every((l) => l === label[0])) {
    const nilai = (label[0] ?? '').toLowerCase();
    return 'eq' in rule.when ? `Semua ${nilai}` : `Salah satu ${nilai}`;
  }
  return label.join(', ');
}

/** Node yang dituju panah aturan: daun tindakan, node jadwal kontrol, atau node berikutnya. */
export function tujuanAturan(rule: Rule): string {
  if (rule.tindakan) return idDaun(rule);
  if (rule.effect?.jadwalKontrol) return idKontrol(rule);
  return rule.next;
}

function jenisDaun(rule: Rule): JenisNode {
  if (rule.effect?.status === 'berhasil') return 'berhasil';
  if (rule.effect?.status === 'gagal') return 'gagal';
  return 'tindakan';
}

function lebar(jenis: JenisNode): number {
  switch (jenis) {
    case 'mulai':
      return LEBAR_NODE.mulai;
    case 'pemeriksaan':
      return LEBAR_NODE.pemeriksaan;
    case 'kontrol':
      return LEBAR_NODE.kontrol;
    case 'berhasil':
    case 'gagal':
      return LEBAR_NODE.akhir;
    case 'tindakan':
      return LEBAR_NODE.tindakan;
  }
}

const PANAH = { type: MarkerType.ArrowClosed, width: 16, height: 16 } as const;

export interface OpsiGraf {
  rules?: readonly Rule[];
  nodes?: Record<NodeId, NodeDef>;
  layout?: Record<string, Posisi>;
}

/** Node tanpa posisi di layout (aturan baru) ditaruh di kanan bawah supaya tetap terlihat. */
function posisi(layout: Record<string, Posisi>, id: string, cadangan: number): Posisi {
  return layout[id] ?? { x: 900, y: 80 * cadangan };
}

/**
 * Node dan panah React Flow dari basis pengetahuan. Jumlah panah = jumlah aturan
 * + panah kembali (aturan bertindakan yang tidak mengakhiri kasus) + panah jadwal kontrol
 * + panah siklus baru (aturan berstatus gagal) + 1 panah awal.
 */
export function buildGraph({
  rules = RULES,
  nodes = NODES,
  layout = TREE_LAYOUT,
}: OpsiGraf = {}): GrafPohon {
  const hasilNodes: NodePohon[] = [];
  const tambahNode = (id: string, data: DataNodePohon) => {
    hasilNodes.push({
      id,
      type: 'pohon',
      position: posisi(layout, id, hasilNodes.length),
      data,
      width: lebar(data.jenis),
      height: TINGGI_NODE,
      draggable: false,
      selectable: false,
      connectable: false,
    });
  };

  tambahNode(ID_MULAI, { jenis: 'mulai', judul: 'Mulai perawatan' });
  for (const id of NODE_IDS) {
    tambahNode(id, { jenis: 'pemeriksaan', kode: id, judul: nodes[id].nama, node: id });
  }
  for (const rule of rules) {
    if (rule.tindakan) {
      const jenis = jenisDaun(rule);
      tambahNode(idDaun(rule), {
        jenis,
        kode: rule.tindakan,
        judul:
          jenis === 'tindakan' ? TINDAKAN[rule.tindakan].nama : `PSA ${rule.effect?.status ?? ''}`,
      });
    } else if (rule.effect?.jadwalKontrol) {
      tambahNode(idKontrol(rule), {
        jenis: 'kontrol',
        judul: `Jadwal kontrol ${JARAK_KONTROL[rule.effect.jadwalKontrol]}`,
      });
    }
  }

  const kanan = (id: string) => {
    const n = hasilNodes.find((x) => x.id === id);
    return n ? n.position.x + (n.width ?? 0) : 0;
  };
  const edges: EdgePohon[] = [];
  const turun = (id: string, source: string, target: string, data: DataEdgePohon, label?: string) =>
    edges.push({
      id,
      source,
      target,
      sourceHandle: 'bawah',
      targetHandle: 'atas',
      type: 'smoothstep',
      label,
      data,
      markerEnd: PANAH,
    });
  const lajur = (id: string, source: string, target: string, data: DataEdgePohon, label: string) =>
    edges.push({
      id,
      source,
      target,
      sourceHandle: 'kanan',
      targetHandle: 'kanan-masuk',
      type: 'lajur',
      label,
      data: {
        ...data,
        lajur: Math.max(LAJUR_KEMBALI[id] ?? LAJUR_DEFAULT, kanan(source) + 24, kanan(target) + 24),
      },
      markerEnd: PANAH,
    });

  const awal = startNode();
  turun(ID_MULAI, ID_MULAI, awal, { jenis: 'mulai' });

  for (const rule of rules) {
    const target = tujuanAturan(rule);
    const label = `${labelHasil(rule, nodes)} · ${rule.id}`;
    const data: DataEdgePohon = { jenis: 'aturan', aturan: rule.id };
    if (rule.tindakan && jenisDaun(rule) === 'tindakan') {
      edges.push({
        id: idEdgeAturan(rule.id),
        source: rule.node,
        target,
        sourceHandle: 'kanan',
        targetHandle: 'kiri',
        type: 'smoothstep',
        label,
        data,
        markerEnd: PANAH,
      });
    } else {
      turun(idEdgeAturan(rule.id), rule.node, target, data, label);
    }

    if (rule.tindakan && rule.next !== 'SELESAI') {
      const teks = rule.effect?.siklusBaru
        ? 'siklus baru'
        : rule.next === rule.node
          ? 'cek ulang'
          : `cek ulang ${rule.next}`;
      lajur(
        idEdgeKembali(rule.id),
        idDaun(rule),
        rule.next,
        { jenis: 'kembali', aturan: rule.id },
        teks,
      );
    }
    if (rule.effect?.jadwalKontrol && rule.next !== 'SELESAI') {
      turun(idEdgeLanjut(rule.id), idKontrol(rule), rule.next, {
        jenis: 'lanjut',
        aturan: rule.id,
      });
    }
    if (rule.tindakan && rule.effect?.status === 'gagal') {
      lajur(
        idEdgeSiklusBaru(rule.id),
        idDaun(rule),
        awal,
        { jenis: 'siklus-baru', aturan: rule.id },
        'pilihan dokter',
      );
    }
  }

  return { nodes: hasilNodes, edges };
}
