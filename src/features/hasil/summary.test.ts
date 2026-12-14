import { describe, expect, it } from 'vitest';
import type { RiwayatEntry, RuleId, TindakanId } from '@/types';
import {
  alasanHasil,
  durasiHari,
  entriPenentu,
  hitungRingkasan,
  tindakanStatusAkhir,
} from './summary';

type Entri = Pick<RiwayatEntry, 'kunjungan_ke' | 'tindakan_id' | 'rule_id'>;

function e(kunjungan_ke: number, rule_id: RuleId, tindakan_id: TindakanId | null = null): Entri {
  return { kunjungan_ke, rule_id, tindakan_id };
}

// Rizky seperti seed (FSD §10.7): T01 dan T03 di kunjungan 1, P07 sakit (T05) di kunjungan 3.
const RIZKY: Entri[] = [
  e(1, 'R02', 'T01'),
  e(1, 'R01'),
  e(1, 'R03'),
  e(1, 'R05'),
  e(1, 'R08', 'T03'),
  e(1, 'R05'),
  e(1, 'R07'),
  e(1, 'R09'),
  e(2, 'R11'),
  e(3, 'R14', 'T05'),
];

describe('hitungRingkasan (FSD §9.2)', () => {
  it('Rizky: kunjungan = max kunjungan_ke, tindakan unik urut kode dengan jumlah', () => {
    const r = hitungRingkasan(
      { siklus: 1, mulai: '2026-05-13T02:00:00Z', selesai: '2026-11-20T03:00:00Z' },
      RIZKY,
    );
    expect(r.jumlahKunjungan).toBe(3);
    expect(r.jumlahSiklus).toBe(1);
    expect(r.mulai).toBe('2026-05-13T02:00:00Z');
    expect(r.selesai).toBe('2026-11-20T03:00:00Z');
    expect(r.tindakan).toEqual([
      { id: 'T01', nama: 'Rujuk ke bagian perio', jumlah: 1 },
      { id: 'T03', nama: 'Matikan saraf', jumlah: 1 },
      { id: 'T05', nama: 'Ulangi perawatan dari P01', jumlah: 1 },
    ]);
  });

  it('menjumlahkan tindakan berulang lintas siklus dan mengurutkan kode, bukan urutan muncul', () => {
    const r = hitungRingkasan({ siklus: 2, mulai: '2026-01-01', selesai: null }, [
      e(1, 'R04', 'T02'),
      e(1, 'R06', 'T03'),
      e(1, 'R04', 'T02'),
      e(3, 'R12', 'T05'),
      e(4, 'R02', 'T01'),
    ]);
    expect(r.tindakan.map((t) => [t.id, t.jumlah])).toEqual([
      ['T01', 1],
      ['T02', 2],
      ['T03', 1],
      ['T05', 1],
    ]);
    expect(r.jumlahKunjungan).toBe(4);
    expect(r.jumlahSiklus).toBe(2);
  });

  it('durasi null jika belum selesai; riwayat kosong → 0 kunjungan dan tanpa tindakan', () => {
    const r = hitungRingkasan({ siklus: 1, mulai: '2026-01-01T00:00:00Z', selesai: null }, []);
    expect(r.durasiHari).toBeNull();
    expect(r.jumlahKunjungan).toBe(0);
    expect(r.tindakan).toEqual([]);
  });
});

describe('durasiHari', () => {
  it('selisih hari kalender, bukan kelipatan 24 jam', () => {
    expect(durasiHari('2026-06-02', '2026-12-07')).toBe(188);
    expect(durasiHari('2026-06-02T23:00:00', '2026-06-03T01:00:00')).toBe(1);
    expect(durasiHari('2026-06-02T08:00:00', '2026-06-02T17:00:00')).toBe(0);
  });
});

describe('status akhir dari basis pengetahuan', () => {
  it('berhasil → T06, gagal → T05', () => {
    expect(tindakanStatusAkhir('berhasil')).toBe('T06');
    expect(tindakanStatusAkhir('gagal')).toBe('T05');
  });

  it('entriPenentu: entri R13/R14 terakhir; R12 bukan penentu', () => {
    expect(entriPenentu(RIZKY)).toBe(RIZKY.at(-1));
    expect(entriPenentu([e(1, 'R12', 'T05'), e(1, 'R01')])).toBeUndefined();
  });

  it('alasanHasil: nama node + petunjuk opsi + aturan', () => {
    expect(alasanHasil({ node_id: 'P07', input: { hasil: 'sakit' }, rule_id: 'R14' })).toBe(
      'Kontrol paska 6 bulan: pasien merasakan sakit (aturan R14).',
    );
    expect(alasanHasil({ node_id: 'P07', input: { hasil: 'tidak_sakit' }, rule_id: 'R13' })).toBe(
      'Kontrol paska 6 bulan: pasien tidak merasakan sakit (aturan R13).',
    );
  });
});
