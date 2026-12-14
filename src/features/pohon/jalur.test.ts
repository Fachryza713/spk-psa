import { describe, expect, it } from 'vitest';
import type { NodeId, RuleId } from '@/types';
import { buildGraph } from './buildGraph';
import { daftarSiklus, hitungJalur, terapkanSorotan } from './jalur';

const graf = buildGraph();

function e(
  node_id: NodeId,
  rule_id: RuleId,
  siklus = 1,
  tindakan_dikonfirmasi: boolean | null = null,
) {
  return { node_id, rule_id, siklus, tindakan_dikonfirmasi };
}

// Siti seperti seed (FSD §10.7): loop P02 (T02) dan P03 (T03), lalu P05 multikunjungan.
const SITI = [
  e('P01', 'R01'),
  e('P02', 'R04', 1, true),
  e('P02', 'R03'),
  e('P03', 'R06', 1, true),
  e('P03', 'R05'),
  e('P04', 'R07'),
  e('P05', 'R10', 1, true),
  e('P05', 'R10', 1, true),
];

describe('hitungJalur (FR-PHN-02)', () => {
  it('Siti: loop P02 dan P03 disorot, P06–P07 dan daun lain tidak', () => {
    const j = hitungJalur(graf, SITI, { siklus: 1, siklusKasus: 1, posisi: 'P05' });
    expect([...j.edges].sort()).toEqual(
      [
        'mulai',
        'aturan-R01',
        'aturan-R04',
        'kembali-R04',
        'aturan-R03',
        'aturan-R06',
        'kembali-R06',
        'aturan-R05',
        'aturan-R07',
        'aturan-R10',
        'kembali-R10',
      ].sort(),
    );
    for (const id of ['P01', 'P02', 'T02-R04', 'P03', 'T03-R06', 'P04', 'P05', 'T04-R10']) {
      expect(j.nodes.has(id), id).toBe(true);
    }
    for (const id of ['P06', 'P07', 'T01-R02', 'T03-R08', 'kontrol-R09', 'T06-R13']) {
      expect(j.nodes.has(id), id).toBe(false);
    }
    expect([...j.aturan].sort()).toEqual(['R01', 'R03', 'R04', 'R05', 'R06', 'R07', 'R10']);
  });

  it('tindakan terakhir belum dikonfirmasi: panah kembali belum disorot', () => {
    const j = hitungJalur(graf, [e('P01', 'R01'), e('P02', 'R04', 1, false)], {
      siklus: 1,
      siklusKasus: 1,
      posisi: 'P02',
    });
    expect(j.edges.has('aturan-R04')).toBe(true);
    expect(j.edges.has('kembali-R04')).toBe(false);
  });

  it('jadwal kontrol: panah ke node kontrol disorot jika pasien menunggu di node itu', () => {
    const riwayat = [e('P05', 'R09')];
    const j = hitungJalur(graf, riwayat, { siklus: 1, siklusKasus: 1, posisi: 'P06' });
    expect(j.edges.has('lanjut-R09')).toBe(true);
    expect(j.nodes.has('kontrol-R09')).toBe(true);
    expect(j.nodes.has('P06')).toBe(true);
  });

  it('gagal lalu siklus baru: siklus 1 menyorot R14 dan panah siklus baru; siklus 2 terpisah', () => {
    const riwayat = [e('P06', 'R11'), e('P07', 'R14', 1, false), e('P01', 'R01', 2)];
    const s1 = hitungJalur(graf, riwayat, { siklus: 1, siklusKasus: 2, posisi: 'P02' });
    expect(s1.edges.has('aturan-R14')).toBe(true);
    expect(s1.edges.has('siklus-baru-R14')).toBe(true);
    expect(s1.nodes.has('T05-R14')).toBe(true);
    expect(s1.nodes.has('P02')).toBe(false);

    const s2 = hitungJalur(graf, riwayat, { siklus: 2, siklusKasus: 2, posisi: 'P02' });
    expect([...s2.edges]).toEqual(['aturan-R01']);
    expect(s2.nodes.has('P02')).toBe(true);
    expect(s2.nodes.has('P07')).toBe(false);
  });

  it('R12 (siklus baru dari P06): panah kembali ke P01 disorot di siklus lama', () => {
    const riwayat = [e('P06', 'R12', 1, true), e('P01', 'R01', 2)];
    const j = hitungJalur(graf, riwayat, { siklus: 1, siklusKasus: 2, posisi: 'P02' });
    expect(j.edges.has('kembali-R12')).toBe(true);
  });

  it('daftarSiklus: siklus riwayat + siklus kasus, unik dan urut', () => {
    expect(daftarSiklus([{ siklus: 1 }, { siklus: 1 }, { siklus: 2 }], 3)).toEqual([1, 2, 3]);
    expect(daftarSiklus([], 1)).toEqual([1]);
  });
});

describe('terapkanSorotan', () => {
  it('tanpa jalur → graf tidak berubah; dengan jalur → dilalui atau redup', () => {
    expect(terapkanSorotan(graf, null)).toBe(graf);
    const j = hitungJalur(graf, SITI, { siklus: 1, siklusKasus: 1, posisi: 'P05' });
    const s = terapkanSorotan(graf, j);
    expect(s.nodes.find((n) => n.id === 'P03')?.data.sorot).toBe('dilalui');
    expect(s.nodes.find((n) => n.id === 'P07')?.data.sorot).toBe('redup');
    expect(s.edges.find((x) => x.id === 'kembali-R06')?.data?.sorot).toBe('dilalui');
    expect(s.edges.find((x) => x.id === 'aturan-R13')?.data?.sorot).toBe('redup');
  });
});
