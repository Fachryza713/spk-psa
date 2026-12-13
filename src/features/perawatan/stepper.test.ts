import { describe, expect, it } from 'vitest';
import type { CurrentNode, NodeId } from '@/types';
import { hitungStepper } from './stepper';

type Entri = { siklus: number; node_id: NodeId; next_node: CurrentNode };
const e = (node_id: NodeId, next_node: CurrentNode, siklus = 1): Entri => ({
  siklus,
  node_id,
  next_node,
});

function ringkas(riwayat: Entri[], siklus: number, current: CurrentNode) {
  return hitungStepper(riwayat, siklus, current).map(
    (t) => `${t.node}:${t.status}${t.percobaan >= 2 ? `×${t.percobaan}` : ''}`,
  );
}

describe('hitungStepper (FSD §7.2)', () => {
  it('kasus baru: P01 aktif, sisanya belum', () => {
    expect(ringkas([], 1, 'P01')).toEqual([
      'P01:aktif',
      'P02:belum',
      'P03:belum',
      'P04:belum',
      'P05:belum',
      'P06:belum',
      'P07:belum',
    ]);
  });

  it('aturan maju (R01, R03, R05, R07) menandai selesai; aturan berulang tidak', () => {
    const riwayat = [
      e('P01', 'P02'), // R01
      e('P02', 'P02'), // R04 T02
      e('P02', 'P03'), // R03
      e('P03', 'P03'), // R06 T03
      e('P03', 'P03'), // R06 T03
      e('P03', 'P04'), // R05
      e('P04', 'P03'), // R08 T03 → kembali ke P03
      e('P03', 'P04'), // R05
      e('P04', 'P05'), // R07
      e('P05', 'P05'), // R10 T04
    ];
    expect(ringkas(riwayat, 1, 'P05')).toEqual([
      'P01:selesai',
      'P02:selesai×2',
      'P03:selesai×4',
      'P04:selesai×2',
      'P05:aktif',
      'P06:belum',
      'P07:belum',
    ]);
  });

  it('node yang hanya punya aturan berulang tetap belum (×n tetap dihitung)', () => {
    expect(ringkas([e('P01', 'P02'), e('P02', 'P02')], 1, 'P02')).toEqual([
      'P01:selesai',
      'P02:aktif',
      'P03:belum',
      'P04:belum',
      'P05:belum',
      'P06:belum',
      'P07:belum',
    ]);
    // P04 positif kembali ke P03 (R08): P04 tidak selesai.
    const kembali = hitungStepper([e('P04', 'P03')], 1, 'P03');
    expect(kembali.find((t) => t.node === 'P04')?.status).toBe('belum');
  });

  it('R09 dan R11 menandai P05 dan P06 selesai', () => {
    const riwayat = [e('P05', 'P06'), e('P06', 'P07')];
    const t = hitungStepper(riwayat, 1, 'P07');
    expect(t.find((x) => x.node === 'P05')?.status).toBe('selesai');
    expect(t.find((x) => x.node === 'P06')?.status).toBe('selesai');
    expect(t.find((x) => x.node === 'P07')?.status).toBe('aktif');
  });

  it('siklus baru (R12) mengabaikan entri siklus sebelumnya', () => {
    const riwayat = [e('P01', 'P02'), e('P05', 'P06'), e('P06', 'P01')];
    expect(ringkas(riwayat, 2, 'P01')).toEqual([
      'P01:aktif',
      'P02:belum',
      'P03:belum',
      'P04:belum',
      'P05:belum',
      'P06:belum',
      'P07:belum',
    ]);
    expect(ringkas([...riwayat, e('P01', 'P02', 2)], 2, 'P02').slice(0, 2)).toEqual([
      'P01:selesai',
      'P02:aktif',
    ]);
  });

  it('kasus SELESAI: tidak ada tahap aktif', () => {
    const t = hitungStepper([e('P07', 'SELESAI')], 1, 'SELESAI');
    expect(t.some((x) => x.status === 'aktif')).toBe(false);
    expect(t.find((x) => x.node === 'P07')?.status).toBe('selesai');
  });
});
