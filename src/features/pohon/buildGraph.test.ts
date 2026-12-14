import { describe, expect, it } from 'vitest';
import { NODE_IDS, RULES, type Rule } from '@/knowledge/psa-tree';
import { TREE_LAYOUT } from '@/knowledge/tree-layout';
import { buildGraph, idEdgeAturan, labelHasil, tujuanAturan } from './buildGraph';

const graf = buildGraph();
const edge = (id: string) => graf.edges.find((e) => e.id === id);
const node = (id: string) => graf.nodes.find((n) => n.id === id);

describe('buildGraph (FR-PHN-01)', () => {
  it('jumlah panah = aturan + panah kembali + jadwal kontrol + siklus baru + awal', () => {
    const kembali = RULES.filter((r) => r.tindakan && r.next !== 'SELESAI').length;
    const kontrol = RULES.filter((r) => r.effect?.jadwalKontrol).length;
    const siklusBaru = RULES.filter((r) => r.effect?.status === 'gagal').length;
    expect(kembali).toBe(6);
    expect(kontrol).toBe(2);
    expect(siklusBaru).toBe(1);
    expect(graf.edges).toHaveLength(RULES.length + kembali + kontrol + siklusBaru + 1);
    expect(graf.edges.filter((e) => e.data?.jenis === 'aturan')).toHaveLength(RULES.length);
    expect(new Set(graf.edges.map((e) => e.id)).size).toBe(graf.edges.length);
  });

  it('node: awal, P01–P07, daun per aturan bertindakan (T03 dan T05 dua kali), dua jadwal kontrol', () => {
    const ids = graf.nodes.map((n) => n.id);
    expect(ids).toEqual(
      expect.arrayContaining([
        'mulai',
        ...NODE_IDS,
        'T01-R02',
        'T02-R04',
        'T03-R06',
        'T03-R08',
        'T04-R10',
        'T05-R12',
        'T05-R14',
        'T06-R13',
        'kontrol-R09',
        'kontrol-R11',
      ]),
    );
    expect(ids).toHaveLength(1 + 7 + 8 + 2);
    expect(graf.nodes.filter((n) => n.data.kode === 'T03')).toHaveLength(2);
    expect(graf.nodes.filter((n) => n.data.kode === 'T05')).toHaveLength(2);
  });

  it('jenis dan judul node mengikuti basis pengetahuan', () => {
    expect(node('P03')?.data).toMatchObject({
      jenis: 'pemeriksaan',
      kode: 'P03',
      judul: 'Cek saraf dengan cairan CE',
    });
    expect(node('T03-R08')?.data).toMatchObject({ jenis: 'tindakan', judul: 'Matikan saraf' });
    expect(node('T06-R13')?.data).toMatchObject({ jenis: 'berhasil', judul: 'PSA berhasil' });
    expect(node('T05-R14')?.data).toMatchObject({ jenis: 'gagal', judul: 'PSA gagal' });
    expect(node('T05-R12')?.data.jenis).toBe('tindakan');
    expect(node('kontrol-R09')?.data).toMatchObject({
      jenis: 'kontrol',
      judul: 'Jadwal kontrol +7 hari',
    });
    expect(node('kontrol-R11')?.data.judul).toBe('Jadwal kontrol +6 bulan');
  });

  it('setiap node punya posisi manual di tree-layout', () => {
    for (const n of graf.nodes) expect(TREE_LAYOUT[n.id], n.id).toEqual(n.position);
  });

  it('label panah aturan = label hasil + ID aturan', () => {
    expect(edge('aturan-R02')?.label).toBe('Kotor · R02');
    expect(edge('aturan-R07')?.label).toBe('Semua negatif · R07');
    expect(edge('aturan-R08')?.label).toBe('Salah satu positif · R08');
    expect(edge('aturan-R09')?.label).toBe('Selesai · R09');
    expect(edge('aturan-R14')?.label).toBe('Sakit · R14');
  });

  it('panah sesuai diagram USER-WORKFLOW §6', () => {
    const pasangan = graf.edges.map((e) => `${e.source}>${e.target}`);
    expect(pasangan).toEqual(
      expect.arrayContaining([
        'mulai>P01',
        'P01>T01-R02',
        'T01-R02>P01',
        'P01>P02',
        'P03>T03-R06',
        'T03-R06>P03',
        'P04>T03-R08',
        'T03-R08>P03',
        'P05>T04-R10',
        'T04-R10>P05',
        'P05>kontrol-R09',
        'kontrol-R09>P06',
        'P06>T05-R12',
        'T05-R12>P01',
        'P06>kontrol-R11',
        'kontrol-R11>P07',
        'P07>T06-R13',
        'P07>T05-R14',
        'T05-R14>P01',
      ]),
    );
    expect(edge('siklus-baru-R14')?.data?.jenis).toBe('siklus-baru');
    expect(edge('kembali-R12')?.label).toBe('siklus baru');
    expect(edge('kembali-R08')?.label).toBe('cek ulang P03');
    expect(edge('kembali-R06')?.label).toBe('cek ulang');
  });

  it('panah kembali memakai jalur di sisi kanan, di kanan kedua node', () => {
    for (const e of graf.edges.filter((x) => x.type === 'lajur')) {
      const kanan = (id: string) => {
        const n = node(id)!;
        return n.position.x + (n.width ?? 0);
      };
      expect(e.data?.lajur, e.id).toBeGreaterThan(Math.max(kanan(e.source), kanan(e.target)));
    }
  });

  it('mengubah satu aturan otomatis mengubah diagram', () => {
    // Misal TA ternyata kembali ke P04 setelah T03 dari P04 (asumsi AS-01).
    const ubah: Rule[] = RULES.map((r) => (r.id === 'R08' ? { ...r, next: 'P04' } : r));
    const baru = buildGraph({ rules: ubah });
    expect(baru.edges.find((e) => e.id === 'kembali-R08')).toMatchObject({
      source: 'T03-R08',
      target: 'P04',
      label: 'cek ulang',
    });
    // Aturan tanpa tindakan → panah langsung ke node berikutnya, daun T03-R08 hilang.
    const tanpaTindakan = RULES.map((r) =>
      r.id === 'R08' ? { ...r, tindakan: undefined, next: 'P05' as const } : r,
    );
    const g = buildGraph({ rules: tanpaTindakan });
    expect(g.nodes.some((n) => n.id === 'T03-R08')).toBe(false);
    expect(g.edges.find((e) => e.id === idEdgeAturan('R08'))?.target).toBe('P05');
  });

  it('tujuanAturan dan labelHasil', () => {
    const r = (id: string) => RULES.find((x) => x.id === id)!;
    expect(tujuanAturan(r('R01'))).toBe('P02');
    expect(tujuanAturan(r('R06'))).toBe('T03-R06');
    expect(tujuanAturan(r('R11'))).toBe('kontrol-R11');
    expect(labelHasil(r('R03'))).toBe('Tidak sakit');
  });
});
