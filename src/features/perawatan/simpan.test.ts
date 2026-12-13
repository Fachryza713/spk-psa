import { describe, expect, it } from 'vitest';
import { InvalidInputError } from '@/engine/inference';
import { siapkanLangkah } from './simpan';

const NOW = new Date(2026, 11, 13, 9, 0);

describe('siapkanLangkah (FSD §7.6 B)', () => {
  it('P03 Positif → R06, T03, kembali ke P03', () => {
    const l = siapkanLangkah(
      { current_node: 'P03', siklus: 1 },
      { hasil: 'positif' },
      ' ngilu ',
      NOW,
    );
    expect(l.node).toBe('P03');
    expect(l.entri).toEqual({
      node_id: 'P03',
      perawatan_ke: 3,
      input: { hasil: 'positif' },
      rule_id: 'R06',
      tindakan_id: 'T03',
      next_node: 'P03',
      catatan: 'ngilu',
    });
    expect(l.patch).toEqual({ current_node: 'P03' });
    expect(l.jalurDipaksa).toBe(false);
  });

  it('BR-08: P05 sekali + belum selesai → jalur multi', () => {
    const l = siapkanLangkah(
      { current_node: 'P05', siklus: 1 },
      { jalur: 'sekali', status: 'belum_selesai' },
      '',
      NOW,
    );
    expect(l.jalurDipaksa).toBe(true);
    expect(l.entri.input).toEqual({ jalur: 'multi', status: 'belum_selesai' });
    expect(l.patch.jalur).toBe('multi');
    expect(l.entri.catatan).toBeNull();
  });

  it('input belum lengkap dan kasus selesai ditolak', () => {
    expect(() =>
      siapkanLangkah({ current_node: 'P04', siklus: 1 }, { perkusi: 'negatif' }, '', NOW),
    ).toThrow(InvalidInputError);
    expect(() => siapkanLangkah({ current_node: 'SELESAI', siklus: 1 }, {}, '', NOW)).toThrow();
  });
});
