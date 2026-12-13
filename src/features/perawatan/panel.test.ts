import { describe, expect, it } from 'vitest';
import { NODES } from '@/knowledge/psa-tree';
import type { RiwayatEntry } from '@/types';
import {
  entriMenungguKonfirmasi,
  jenisKontrol,
  labelTombolUtama,
  langkahTerakhir,
  tentukanPanel,
} from './panel';

function entri(isi: Partial<RiwayatEntry>): RiwayatEntry {
  return {
    id: crypto.randomUUID(),
    kasus_id: 'k',
    pasien_id: 'p',
    siklus: 1,
    kunjungan_ke: 1,
    perawatan_ke: 1,
    node_id: 'P01',
    input: { hasil: 'bersih' },
    rule_id: 'R01',
    tindakan_id: null,
    tindakan_dikonfirmasi: null,
    next_node: 'P02',
    catatan: null,
    dokter_id: 'd',
    created_at: '2026-12-13T02:00:00Z',
    ...isi,
  };
}

const KASUS = {
  current_node: 'P03' as const,
  siklus: 1,
  kunjungan_ke: 1,
  kunjungan_terbuka: true,
};

describe('entriMenungguKonfirmasi (BR-09)', () => {
  it('entri terakhir bertindakan dan belum dikonfirmasi', () => {
    const t03 = entri({
      node_id: 'P03',
      rule_id: 'R06',
      tindakan_id: 'T03',
      tindakan_dikonfirmasi: false,
      next_node: 'P03',
    });
    expect(entriMenungguKonfirmasi([entri({}), t03])).toBe(t03);
    expect(entriMenungguKonfirmasi([{ ...t03, tindakan_dikonfirmasi: true }])).toBeUndefined();
    expect(entriMenungguKonfirmasi([t03, entri({})])).toBeUndefined();
    expect(entriMenungguKonfirmasi([])).toBeUndefined();
  });
});

describe('tentukanPanel', () => {
  it('rekomendasi selama tindakan belum dikonfirmasi', () => {
    const t03 = entri({
      node_id: 'P03',
      rule_id: 'R06',
      tindakan_id: 'T03',
      tindakan_dikonfirmasi: false,
      next_node: 'P03',
    });
    expect(tentukanPanel(KASUS, [t03])).toEqual({ jenis: 'rekomendasi', entri: t03 });
    expect(tentukanPanel(KASUS, [{ ...t03, tindakan_dikonfirmasi: true }])).toEqual({
      jenis: 'pemeriksaan',
      node: 'P03',
    });
  });

  it('jadwal kontrol setelah R09/R11 di kunjungan yang sama dan masih terbuka', () => {
    const r09 = entri({ node_id: 'P05', rule_id: 'R09', next_node: 'P06', kunjungan_ke: 2 });
    const kasus = { ...KASUS, current_node: 'P06' as const, kunjungan_ke: 2 };
    expect(tentukanPanel(kasus, [r09])).toEqual({ jenis: 'jadwal', entri: r09, kontrol: '7d' });
    const r11 = entri({ node_id: 'P06', rule_id: 'R11', next_node: 'P07', kunjungan_ke: 2 });
    expect(tentukanPanel({ ...kasus, current_node: 'P07' }, [r11])).toMatchObject({
      kontrol: '6m',
    });
    // Kunjungan berikutnya: kartu pemeriksaan kontrol.
    expect(tentukanPanel({ ...kasus, kunjungan_ke: 3 }, [r09])).toEqual({
      jenis: 'pemeriksaan',
      node: 'P06',
    });
    expect(tentukanPanel({ ...kasus, kunjungan_terbuka: false }, [r09])).toEqual({
      jenis: 'pemeriksaan',
      node: 'P06',
    });
  });

  it('kasus SELESAI tanpa rekomendasi: undefined', () => {
    expect(tentukanPanel({ ...KASUS, current_node: 'SELESAI' }, [])).toBeUndefined();
  });
});

describe('langkahTerakhir', () => {
  it('tiga terbaru, terbaru dulu', () => {
    const r = [1, 2, 3, 4].map((n) => entri({ perawatan_ke: n }));
    expect(langkahTerakhir(r).map((e) => e.perawatan_ke)).toEqual([4, 3, 2]);
  });
});

describe('jenisKontrol (FSD §7.3)', () => {
  it('P01–P03, P06, P07 radio; P04 baris; P05 gabungan', () => {
    expect(jenisKontrol(NODES.P01.fields)).toBe('radio');
    expect(jenisKontrol(NODES.P03.fields)).toBe('radio');
    expect(jenisKontrol(NODES.P07.fields)).toBe('radio');
    expect(jenisKontrol(NODES.P04.fields)).toBe('baris');
    expect(jenisKontrol(NODES.P05.fields)).toBe('gabungan');
  });
});

describe('labelTombolUtama (FSD §7.5)', () => {
  it('per tindakan', () => {
    expect(labelTombolUtama('T03', 'P03')).toBe('Tindakan sudah dilakukan — cek ulang P03');
    expect(labelTombolUtama('T01', 'P01')).toBe('Tindakan sudah dilakukan — cek ulang P01');
    expect(labelTombolUtama('T04', 'P05')).toBe('Lanjut di sesi ini');
    expect(labelTombolUtama('T05', 'P01')).toBe('Mulai ulang dari P01');
  });
});
