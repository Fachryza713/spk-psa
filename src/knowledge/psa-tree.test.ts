import { describe, expect, it } from 'vitest';
import {
  describeRule,
  hasilPemicuKontrol,
  labelOpsi,
  NODE_IDS,
  NODES,
  opsiPemicuTindakan,
  ringkasanInput,
  RULES,
  TINDAKAN,
} from './psa-tree';

describe('NODES (SRS A.1)', () => {
  it('berisi P01–P07 berurutan', () => {
    expect(NODE_IDS).toEqual(['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07']);
    expect(Object.keys(NODES).sort()).toEqual([...NODE_IDS]);
  });

  it.each([
    ['P01', 'Cek kebersihan mulut dan gigi'],
    ['P02', 'Cek sakit gigi'],
    ['P03', 'Cek saraf dengan cairan CE'],
    ['P04', 'Cek saraf dengan perkusi, palpasi, mobilitas'],
    ['P05', 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar'],
    ['P06', 'Kontrol paska 1 minggu'],
    ['P07', 'Kontrol paska 6 bulan'],
  ] as const)('%s bernama "%s"', (id, nama) => {
    expect(NODES[id].id).toBe(id);
    expect(NODES[id].nama).toBe(nama);
  });

  // Nilai opsi dipakai aturan dan disimpan di riwayat, jadi harus persis SRS A.1.
  it.each([
    ['P01', { hasil: ['bersih', 'kotor'] }],
    ['P02', { hasil: ['tidak_sakit', 'sakit'] }],
    ['P03', { hasil: ['negatif', 'positif'] }],
    [
      'P04',
      {
        perkusi: ['negatif', 'positif'],
        palpasi: ['negatif', 'positif'],
        mobilitas: ['negatif', 'positif'],
      },
    ],
    ['P05', { jalur: ['sekali', 'multi'], status: ['selesai', 'belum_selesai'] }],
    ['P06', { hasil: ['tidak_sakit', 'sakit'] }],
    ['P07', { hasil: ['tidak_sakit', 'sakit'] }],
  ] as const)('%s punya field dan nilai opsi sesuai SRS A.1', (id, harapan) => {
    const fields = Object.fromEntries(
      NODES[id].fields.map((f) => [f.key, f.options.map((o) => o.value)]),
    );
    expect(fields).toEqual(harapan);
  });

  it('setiap field dan opsi punya label', () => {
    for (const node of Object.values(NODES)) {
      expect(node.petunjuk.trim()).not.toBe('');
      for (const field of node.fields) {
        expect(field.label.trim()).not.toBe('');
        for (const option of field.options) expect(option.label.trim()).not.toBe('');
      }
    }
  });
});

describe('TINDAKAN (SRS A.2)', () => {
  it('berisi T01–T06 dengan nama dan penjelasan', () => {
    expect(Object.keys(TINDAKAN).sort()).toEqual(['T01', 'T02', 'T03', 'T04', 'T05', 'T06']);
    for (const [id, t] of Object.entries(TINDAKAN)) {
      expect(t.id).toBe(id);
      expect(t.nama.trim()).not.toBe('');
      expect(t.penjelasan.trim()).not.toBe('');
    }
  });
});

describe('RULES (SRS A.3)', () => {
  it('berisi R01–R14 masing-masing sekali, berurutan', () => {
    expect(RULES.map((r) => r.id)).toEqual([
      'R01',
      'R02',
      'R03',
      'R04',
      'R05',
      'R06',
      'R07',
      'R08',
      'R09',
      'R10',
      'R11',
      'R12',
      'R13',
      'R14',
    ]);
  });

  it('setiap next adalah node yang ada atau SELESAI', () => {
    for (const rule of RULES) {
      expect([...NODE_IDS, 'SELESAI']).toContain(rule.next);
    }
  });

  it('setiap tindakan ada di TINDAKAN', () => {
    for (const rule of RULES) {
      if (rule.tindakan) expect(TINDAKAN[rule.tindakan]).toBeDefined();
    }
  });

  it('setiap kondisi memakai field dan nilai opsi milik node aturan itu', () => {
    for (const rule of RULES) {
      const pasangan = 'eq' in rule.when ? rule.when.eq : rule.when.any;
      expect(Object.keys(pasangan).length).toBeGreaterThan(0);
      for (const [key, value] of Object.entries(pasangan)) {
        const field = NODES[rule.node].fields.find((f) => f.key === key);
        expect(field, `${rule.id}: field ${key}`).toBeDefined();
        expect(
          field?.options.map((o) => o.value),
          `${rule.id}: nilai ${value}`,
        ).toContain(value);
      }
    }
  });
});

describe('describeRule', () => {
  const kalimat = (id: string) => {
    const rule = RULES.find((r) => r.id === id);
    if (!rule) throw new Error(`aturan ${id} tidak ada`);
    return describeRule(rule);
  };

  it('memakai label opsi, bukan value', () => {
    expect(kalimat('R06')).toBe('JIKA P03 = Positif MAKA T03');
    expect(kalimat('R03')).toBe('JIKA P02 = Tidak sakit MAKA lanjut ke P03');
  });

  it('aturan tanpa tindakan menyebut node berikutnya', () => {
    expect(kalimat('R01')).toBe('JIKA P01 = Bersih MAKA lanjut ke P02');
  });

  it('R07: semua field harus negatif ("dan")', () => {
    expect(kalimat('R07')).toBe('JIKA perkusi, palpasi, dan mobilitas Negatif MAKA lanjut ke P05');
  });

  it('R08: salah satu field positif ("atau")', () => {
    expect(kalimat('R08')).toBe('JIKA perkusi, palpasi, atau mobilitas Positif MAKA T03');
  });

  it('node dengan beberapa field menyebut field yang diperiksa', () => {
    expect(kalimat('R09')).toBe('JIKA P05 status = Selesai MAKA lanjut ke P06');
    expect(kalimat('R10')).toBe('JIKA P05 status = Belum selesai MAKA T04');
  });
});

describe('labelOpsi dan hasilPemicuKontrol', () => {
  it('label opsi dari value, kembali ke value jika tidak dikenal', () => {
    expect(labelOpsi('P05', 'jalur', 'multi')).toBe('Multikunjungan');
    expect(labelOpsi('P03', 'hasil', 'positif')).toBe('Positif');
    expect(labelOpsi('P03', 'hasil', 'lain')).toBe('lain');
  });

  it('hasil yang menjadwalkan kontrol: R09 → P06, R11 → P07', () => {
    expect(hasilPemicuKontrol('P06')).toBe('P05 selesai');
    expect(hasilPemicuKontrol('P07')).toBe('P06 tidak sakit');
    expect(hasilPemicuKontrol('P03')).toBeUndefined();
  });
});

describe('ringkasanInput (FSD §9.1)', () => {
  it('label opsi dipisah koma; opsi bersimbol memakai label field', () => {
    expect(ringkasanInput('P03', { hasil: 'positif' })).toBe('Positif');
    expect(ringkasanInput('P05', { jalur: 'multi', status: 'belum_selesai' })).toBe(
      'Multikunjungan, Belum selesai',
    );
    expect(
      ringkasanInput('P04', { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' }),
    ).toBe('Perkusi −, Palpasi +, Mobilitas −');
  });
});

describe('opsiPemicuTindakan', () => {
  it('benar untuk opsi yang ada di kondisi aturan bertindakan', () => {
    expect(opsiPemicuTindakan('P04', 'palpasi', 'positif')).toBe(true);
    expect(opsiPemicuTindakan('P04', 'palpasi', 'negatif')).toBe(false);
    expect(opsiPemicuTindakan('P03', 'hasil', 'positif')).toBe(true);
    expect(opsiPemicuTindakan('P05', 'jalur', 'multi')).toBe(false);
  });
});
