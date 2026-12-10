import { describe, expect, it } from 'vitest';
import type { InputPemeriksaan, NodeId } from '@/types';
import { perawatanKe } from './perawatan-map';

describe('perawatanKe (FSD §9.4, AS-02)', () => {
  const kasus: [NodeId, InputPemeriksaan, number][] = [
    ['P01', { hasil: 'kotor' }, 1],
    ['P02', { hasil: 'sakit' }, 2],
    ['P03', { hasil: 'positif' }, 3],
    ['P04', { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' }, 4],
    ['P05', { jalur: 'multi', status: 'belum_selesai' }, 5],
    ['P05', { jalur: 'sekali', status: 'selesai' }, 6],
    ['P06', { hasil: 'tidak_sakit' }, 7],
    ['P07', { hasil: 'sakit' }, 8],
  ];

  it.each(kasus)('%s %o → perawatan ke-%i', (node, input, ke) => {
    expect(perawatanKe(node, input)).toBe(ke);
  });

  it('menolak P05 tanpa status yang valid', () => {
    expect(() => perawatanKe('P05', { jalur: 'sekali' })).toThrow();
    expect(() => perawatanKe('P05', { jalur: 'sekali', status: 'lain' })).toThrow();
  });
});
