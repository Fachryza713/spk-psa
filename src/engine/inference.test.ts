import { describe, expect, it } from 'vitest';
import { NODES, type Rule } from '@/knowledge/psa-tree';
import type { InputPemeriksaan, NodeId } from '@/types';
import {
  applyEffects,
  buildEntry,
  evaluate,
  InvalidInputError,
  KnowledgeBaseError,
  startNode,
  validateInput,
} from './inference';

/** Waktu tetap untuk test efek tanggal (waktu lokal). */
const NOW = new Date(2026, 0, 31, 10, 30);

describe('startNode', () => {
  it('perawatan dimulai dari P01', () => {
    expect(startNode()).toBe('P01');
  });
});

describe('validateInput', () => {
  it('input lengkap dan valid → tidak ada error', () => {
    expect(validateInput('P01', { hasil: 'bersih' })).toEqual([]);
    expect(
      validateInput('P04', { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' }),
    ).toEqual([]);
  });

  it('menolak field kosong atau tidak diisi', () => {
    expect(validateInput('P01', {})).toEqual(['hasil']);
    expect(validateInput('P01', { hasil: '' })).toEqual(['hasil']);
    expect(validateInput('P04', { palpasi: 'negatif' })).toEqual(['perkusi', 'mobilitas']);
  });

  it('menolak nilai di luar opsi', () => {
    expect(validateInput('P02', { hasil: 'bersih' })).toEqual(['hasil']);
    expect(validateInput('P03', { hasil: 'NEGATIF' })).toEqual(['hasil']);
  });

  it('P05 memvalidasi jalur walaupun aturan hanya memakai status', () => {
    expect(validateInput('P05', { status: 'selesai' })).toEqual(['jalur']);
    expect(validateInput('P05', { jalur: 'dua_kali', status: 'selesai' })).toEqual(['jalur']);
  });
});

describe('evaluate: satu test per aturan (SRS A.3)', () => {
  type Harapan = {
    rule: string;
    tindakan: string | null;
    next: string;
    jadwalKontrol: '7d' | '6m' | null;
    siklusBaru: boolean;
    status: 'berhasil' | 'gagal' | null;
  };
  const dasar = { tindakan: null, jadwalKontrol: null, siklusBaru: false, status: null };

  const kasus: [NodeId, InputPemeriksaan, Harapan][] = [
    ['P01', { hasil: 'bersih' }, { ...dasar, rule: 'R01', next: 'P02' }],
    ['P01', { hasil: 'kotor' }, { ...dasar, rule: 'R02', tindakan: 'T01', next: 'P01' }],
    ['P02', { hasil: 'tidak_sakit' }, { ...dasar, rule: 'R03', next: 'P03' }],
    ['P02', { hasil: 'sakit' }, { ...dasar, rule: 'R04', tindakan: 'T02', next: 'P02' }],
    ['P03', { hasil: 'negatif' }, { ...dasar, rule: 'R05', next: 'P04' }],
    ['P03', { hasil: 'positif' }, { ...dasar, rule: 'R06', tindakan: 'T03', next: 'P03' }],
    [
      'P04',
      { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' },
      { ...dasar, rule: 'R07', next: 'P05' },
    ],
    [
      'P04',
      { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'positif' },
      { ...dasar, rule: 'R08', tindakan: 'T03', next: 'P03' },
    ],
    [
      'P05',
      { jalur: 'sekali', status: 'selesai' },
      { ...dasar, rule: 'R09', next: 'P06', jadwalKontrol: '7d' },
    ],
    [
      'P05',
      { jalur: 'multi', status: 'belum_selesai' },
      { ...dasar, rule: 'R10', tindakan: 'T04', next: 'P05' },
    ],
    ['P06', { hasil: 'tidak_sakit' }, { ...dasar, rule: 'R11', next: 'P07', jadwalKontrol: '6m' }],
    [
      'P06',
      { hasil: 'sakit' },
      { ...dasar, rule: 'R12', tindakan: 'T05', next: 'P01', siklusBaru: true },
    ],
    [
      'P07',
      { hasil: 'tidak_sakit' },
      { ...dasar, rule: 'R13', tindakan: 'T06', next: 'SELESAI', status: 'berhasil' },
    ],
    [
      'P07',
      { hasil: 'sakit' },
      { ...dasar, rule: 'R14', tindakan: 'T05', next: 'SELESAI', status: 'gagal' },
    ],
  ];

  it.each(kasus)('%s %o', (node, input, harapan) => {
    const r = evaluate(node, input);
    expect({
      rule: r.rule.id,
      tindakan: r.tindakan?.id ?? null,
      next: r.next,
      jadwalKontrol: r.jadwalKontrol ?? null,
      siklusBaru: r.siklusBaru ?? false,
      status: r.status ?? null,
    }).toEqual(harapan);
  });

  it('mengembalikan definisi tindakan lengkap, bukan hanya id', () => {
    expect(evaluate('P03', { hasil: 'positif' }).tindakan?.nama).toBe('Matikan saraf');
  });

  it('R08 terpicu jika salah satu dari perkusi, palpasi, atau mobilitas positif', () => {
    for (const input of [
      { perkusi: 'positif', palpasi: 'negatif', mobilitas: 'negatif' },
      { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' },
      { perkusi: 'positif', palpasi: 'positif', mobilitas: 'positif' },
    ]) {
      expect(evaluate('P04', input).rule.id).toBe('R08');
    }
  });

  it('R09/R10 tidak bergantung pada jalur', () => {
    expect(evaluate('P05', { jalur: 'multi', status: 'selesai' }).rule.id).toBe('R09');
    expect(evaluate('P05', { jalur: 'sekali', status: 'belum_selesai' }).rule.id).toBe('R10');
  });
});

describe('evaluate: konsistensi basis pengetahuan (FSD §8.4)', () => {
  /** Semua kombinasi nilai field sebuah node. */
  function kombinasi(node: NodeId): InputPemeriksaan[] {
    return NODES[node].fields.reduce<InputPemeriksaan[]>(
      (hasil, field) =>
        hasil.flatMap((input) => field.options.map((o) => ({ ...input, [field.key]: o.value }))),
      [{}],
    );
  }

  it('setiap kombinasi input setiap node cocok dengan tepat satu aturan', () => {
    let jumlah = 0;
    for (const node of Object.keys(NODES) as NodeId[]) {
      for (const input of kombinasi(node)) {
        // evaluate melempar KnowledgeBaseError jika nol atau lebih dari satu aturan cocok.
        expect(evaluate(node, input).rule.node).toBe(node);
        jumlah += 1;
      }
    }
    // P01 2 + P02 2 + P03 2 + P04 8 + P05 4 + P06 2 + P07 2
    expect(jumlah).toBe(22);
  });
});

describe('evaluate: error', () => {
  it('input tidak valid → InvalidInputError berisi field yang salah', () => {
    try {
      evaluate('P04', { perkusi: 'negatif', palpasi: 'x' });
      expect.unreachable();
    } catch (e) {
      expect(e).toBeInstanceOf(InvalidInputError);
      expect((e as InvalidInputError).fields).toEqual(['palpasi', 'mobilitas']);
    }
  });

  const r = (id: Rule['id'], when: Rule['when']): Rule => ({ id, node: 'P01', when, next: 'P02' });

  it('tidak ada aturan yang cocok → KnowledgeBaseError', () => {
    const rules = [r('R01', { eq: { hasil: 'bersih' } })];
    expect(() => evaluate('P01', { hasil: 'kotor' }, rules)).toThrow(KnowledgeBaseError);
  });

  it('lebih dari satu aturan cocok → KnowledgeBaseError menyebut id aturannya', () => {
    const rules = [r('R01', { eq: { hasil: 'kotor' } }), r('R02', { any: { hasil: 'kotor' } })];
    expect(() => evaluate('P01', { hasil: 'kotor' }, rules)).toThrow(/R01.*R02/);
    expect(() => evaluate('P01', { hasil: 'kotor' }, rules)).toThrow(KnowledgeBaseError);
  });

  it('aturan node lain tidak ikut dicocokkan', () => {
    const rules: Rule[] = [
      { id: 'R03', node: 'P02', when: { any: { hasil: 'kotor' } }, next: 'P03' },
    ];
    expect(() => evaluate('P01', { hasil: 'kotor' }, rules)).toThrow(KnowledgeBaseError);
  });
});

describe('contoh penelusuran forward chaining (FSD §8.3)', () => {
  it('P03 negatif → P04 palpasi positif → T03 → P03 → P04 semua negatif → P05', () => {
    const langkah: [NodeId, InputPemeriksaan][] = [
      ['P03', { hasil: 'negatif' }],
      ['P04', { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' }],
      ['P03', { hasil: 'negatif' }],
      ['P04', { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' }],
    ];

    let node: NodeId | 'SELESAI' = 'P03';
    const jejak: string[] = [];
    for (const [diharapkan, input] of langkah) {
      expect(node).toBe(diharapkan);
      const r = evaluate(diharapkan, input);
      jejak.push(`${r.rule.id}:${r.tindakan?.id ?? '-'}:${r.next}`);
      node = r.next;
    }

    expect(jejak).toEqual(['R05:-:P04', 'R08:T03:P03', 'R05:-:P04', 'R07:-:P05']);
    expect(node).toBe('P05');
  });
});

describe('applyEffects (FSD §7.6 langkah 5)', () => {
  const kasus = { siklus: 2 };

  it('aturan tanpa efek hanya memindahkan current_node', () => {
    expect(applyEffects(kasus, evaluate('P01', { hasil: 'bersih' }), NOW)).toEqual({
      current_node: 'P02',
    });
    expect(applyEffects(kasus, evaluate('P03', { hasil: 'positif' }), NOW)).toEqual({
      current_node: 'P03',
    });
  });

  it('R09: jalur dari input dan jadwal kontrol +7 hari', () => {
    const r = evaluate('P05', { jalur: 'sekali', status: 'selesai' });
    expect(applyEffects(kasus, r, NOW)).toEqual({
      current_node: 'P06',
      jalur: 'sekali',
      jadwal_kontrol: '2026-02-07',
    });
  });

  it('R11: jadwal kontrol +6 bulan', () => {
    const r = evaluate('P06', { hasil: 'tidak_sakit' });
    expect(applyEffects(kasus, r, NOW)).toEqual({
      current_node: 'P07',
      jadwal_kontrol: '2026-07-31',
    });
  });

  it('R11: +6 bulan dari 31 Agustus jatuh di akhir Februari', () => {
    const r = evaluate('P06', { hasil: 'tidak_sakit' });
    expect(applyEffects(kasus, r, new Date(2026, 7, 31, 9)).jadwal_kontrol).toBe('2027-02-28');
  });

  it('R12: siklus +1, jalur dan jadwal kontrol dikosongkan, kembali ke P01', () => {
    const r = evaluate('P06', { hasil: 'sakit' });
    expect(applyEffects(kasus, r, NOW)).toEqual({
      current_node: 'P01',
      siklus: 3,
      jalur: null,
      jadwal_kontrol: null,
    });
  });

  it('R13: status berhasil, selesai = now, kunjungan ditutup', () => {
    const r = evaluate('P07', { hasil: 'tidak_sakit' });
    expect(applyEffects(kasus, r, NOW)).toEqual({
      current_node: 'SELESAI',
      status: 'berhasil',
      selesai: NOW.toISOString(),
      kunjungan_terbuka: false,
    });
  });

  it('R14: status gagal, selesai = now, kunjungan ditutup', () => {
    const r = evaluate('P07', { hasil: 'sakit' });
    expect(applyEffects(kasus, r, NOW)).toEqual({
      current_node: 'SELESAI',
      status: 'gagal',
      selesai: NOW.toISOString(),
      kunjungan_terbuka: false,
    });
  });

  describe('BR-08: jalur P05', () => {
    it('sekali + belum selesai → jalur dipaksa multi', () => {
      const r = evaluate('P05', { jalur: 'sekali', status: 'belum_selesai' });
      expect(applyEffects(kasus, r, NOW)).toEqual({ current_node: 'P05', jalur: 'multi' });
    });

    it('multi + belum selesai → tetap multi', () => {
      const r = evaluate('P05', { jalur: 'multi', status: 'belum_selesai' });
      expect(applyEffects(kasus, r, NOW).jalur).toBe('multi');
    });

    it('multi + selesai → tetap multi', () => {
      const r = evaluate('P05', { jalur: 'multi', status: 'selesai' });
      expect(applyEffects(kasus, r, NOW).jalur).toBe('multi');
    });
  });
});

describe('buildEntry (p_entry untuk RPC simpan_langkah)', () => {
  it('langkah dengan tindakan: rule, tindakan, next, perawatan ke-n', () => {
    const input = { hasil: 'positif' };
    const r = evaluate('P03', input);
    expect(buildEntry({ current_node: 'P03' }, 'P03', input, r, '  Pasien meringis.  ')).toEqual({
      node_id: 'P03',
      perawatan_ke: 3,
      input: { hasil: 'positif' },
      rule_id: 'R06',
      tindakan_id: 'T03',
      next_node: 'P03',
      catatan: 'Pasien meringis.',
    });
  });

  it('langkah tanpa tindakan dan catatan kosong → null', () => {
    const input = { hasil: 'bersih' };
    const r = evaluate('P01', input);
    expect(buildEntry({ current_node: 'P01' }, 'P01', input, r, '   ')).toMatchObject({
      tindakan_id: null,
      catatan: null,
      next_node: 'P02',
    });
    expect(buildEntry({ current_node: 'P01' }, 'P01', input, r).catatan).toBeNull();
  });

  it('BR-08: input yang disimpan memakai jalur multi', () => {
    const input = { jalur: 'sekali', status: 'belum_selesai' };
    const r = evaluate('P05', input);
    expect(buildEntry({ current_node: 'P05' }, 'P05', input, r)).toMatchObject({
      input: { jalur: 'multi', status: 'belum_selesai' },
      perawatan_ke: 5,
      rule_id: 'R10',
      tindakan_id: 'T04',
    });
    expect(input.jalur).toBe('sekali');
  });

  it('menolak node yang bukan current_node kasus (lompat tahap)', () => {
    const input = { hasil: 'tidak_sakit' };
    const r = evaluate('P02', input);
    expect(() => buildEntry({ current_node: 'P01' }, 'P02', input, r)).toThrow();
  });

  it('menolak hasil evaluasi dari node lain', () => {
    const r = evaluate('P01', { hasil: 'bersih' });
    expect(() => buildEntry({ current_node: 'P02' }, 'P02', { hasil: 'sakit' }, r)).toThrow();
  });
});
