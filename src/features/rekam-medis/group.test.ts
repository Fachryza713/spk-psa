import { describe, expect, it } from 'vitest';
import type { EntriRekamMedis, LogPindahRekamMedis, RuleId } from '@/types';
import { hasilSiklus, kalimatPindah, kelompokkanRiwayat, namaAkun } from './group';

const ANDI = { nama: 'drg. Andi Wijaya', deleted_at: null };
const SINTA = { nama: 'drg. Sinta Maharani', deleted_at: null };
const RINA = { nama: 'Rina Wulandari', deleted_at: null };

let nomor = 0;
function entri(
  isi: Partial<EntriRekamMedis> & Pick<EntriRekamMedis, 'created_at'>,
): EntriRekamMedis {
  nomor += 1;
  return {
    id: `e${String(nomor).padStart(2, '0')}`,
    kasus_id: 'k1',
    pasien_id: 'p1',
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
    dokter_id: 'd1',
    dokter: ANDI,
    ...isi,
  };
}

function log(id: string, created_at: string): LogPindahRekamMedis {
  return { id, created_at, dari: ANDI, ke: SINTA, oleh: RINA };
}

/** Ringkas hasil kelompok: "S1 [K1: e01 e02] [K2: …]". */
function bentuk(t: ReturnType<typeof kelompokkanRiwayat>): string[] {
  return t.siklus.map(
    (s) =>
      `S${s.siklus}${s.hasil ? `(${s.hasil})` : ''} ` +
      s.kunjungan.map((k) => `[K${k.kunjungan}: ${k.baris.map((b) => b.id).join(' ')}]`).join(' '),
  );
}

describe('hasilSiklus (badge heading siklus, FSD §9.1)', () => {
  const r = (...ids: RuleId[]) => ids.map((rule_id) => ({ rule_id }));
  it.each([
    [r('R01', 'R03'), null],
    [r('R09', 'R11', 'R13'), 'berhasil'],
    [r('R09', 'R12'), 'diulang'],
    [r('R11', 'R14'), 'gagal'],
    [r('R12', 'R14'), 'gagal'],
    [r('R12', 'R13'), 'diulang'],
  ])('%j → %s', (aturan, hasil) => {
    expect(hasilSiklus(aturan)).toBe(hasil);
  });
});

describe('kelompokkanRiwayat', () => {
  it('tanpa entri: siklus kosong, log pindah dikembalikan terpisah', () => {
    const l = log('l1', '2026-12-01T01:00:00Z');
    expect(kelompokkanRiwayat([], [l])).toEqual({ siklus: [], pindahTanpaEntri: [l] });
    expect(kelompokkanRiwayat([])).toEqual({ siklus: [], pindahTanpaEntri: [] });
  });

  it('siklus → kunjungan → entri, semua urut naik walau data masuk acak', () => {
    const a = entri({ created_at: '2026-11-27T02:10:00Z' });
    const b = entri({ created_at: '2026-11-27T02:14:00Z' });
    const c = entri({ created_at: '2026-12-04T03:02:00Z', kunjungan_ke: 2 });
    const d = entri({ created_at: '2026-12-11T03:00:00Z', kunjungan_ke: 3, rule_id: 'R12' });
    const e = entri({ created_at: '2026-12-11T03:05:00Z', kunjungan_ke: 3, siklus: 2 });
    const t = kelompokkanRiwayat([e, c, a, d, b]);
    expect(bentuk(t)).toEqual(['S1(diulang) [K1: e01 e02] [K2: e03] [K3: e04]', 'S2 [K3: e05]']);
    expect(t.siklus[0]?.kunjungan[1]?.tanggal).toBe('2026-12-04T03:02:00Z');
  });

  it('waktu sama: urut id, sama seperti order(created_at, id) di query', () => {
    const waktu = '2026-11-27T02:10:00Z';
    const a = entri({ created_at: waktu });
    const b = entri({ created_at: waktu });
    expect(bentuk(kelompokkanRiwayat([b, a]))).toEqual([`S1 [K1: ${a.id} ${b.id}]`]);
  });

  it('log pindah disisipkan sesuai waktunya di kunjungan langkah sebelumnya', () => {
    const a = entri({ created_at: '2026-11-27T02:10:00Z' });
    const b = entri({ created_at: '2026-11-27T02:30:00Z' });
    const c = entri({ created_at: '2026-12-04T03:00:00Z', kunjungan_ke: 2, dokter: SINTA });
    const t = kelompokkanRiwayat(
      [a, b, c],
      [
        log('l-tengah', '2026-11-27T02:20:00Z'),
        log('l-antar-kunjungan', '2026-12-01T05:00:00Z'),
        log('l-akhir', '2026-12-10T05:00:00Z'),
      ],
    );
    expect(bentuk(t)).toEqual([
      `S1 [K1: ${a.id} l-tengah ${b.id} l-antar-kunjungan] [K2: ${c.id} l-akhir]`,
    ]);
  });

  it('log sebelum langkah pertama masuk ke awal kunjungan pertama; tanggal tetap dari entri', () => {
    const a = entri({ created_at: '2026-11-27T02:10:00Z' });
    const t = kelompokkanRiwayat([a], [log('l-awal', '2026-11-20T02:00:00Z')]);
    expect(bentuk(t)).toEqual([`S1 [K1: l-awal ${a.id}]`]);
    expect(t.siklus[0]?.kunjungan[0]?.tanggal).toBe('2026-11-27T02:10:00Z');
  });

  it('log dengan waktu sama dengan entri ditaruh setelah entri itu', () => {
    const waktu = '2026-11-27T02:10:00Z';
    const a = entri({ created_at: waktu });
    expect(bentuk(kelompokkanRiwayat([a], [log('l1', waktu)]))).toEqual([`S1 [K1: ${a.id} l1]`]);
  });

  it('badge per siklus dihitung dari entri siklus itu saja', () => {
    const t = kelompokkanRiwayat([
      entri({ created_at: '2026-06-01T02:00:00Z', rule_id: 'R12' }),
      entri({ created_at: '2026-06-08T02:00:00Z', siklus: 2, kunjungan_ke: 2, rule_id: 'R14' }),
      entri({ created_at: '2026-12-01T02:00:00Z', siklus: 3, kunjungan_ke: 3, rule_id: 'R13' }),
    ]);
    expect(t.siklus.map((s) => s.hasil)).toEqual(['diulang', 'gagal', 'berhasil']);
  });
});

describe('nama akun dan kalimat pindah', () => {
  it('akun yang dihapus admin tetap tampil dengan "(akun nonaktif)"', () => {
    expect(namaAkun(ANDI)).toBe('drg. Andi Wijaya');
    expect(namaAkun({ nama: 'drg. Lama', deleted_at: '2026-12-01T00:00:00Z' })).toBe(
      'drg. Lama (akun nonaktif)',
    );
    expect(namaAkun(null)).toBe('Akun tidak dikenal');
  });

  it('kalimat log pindah FSD §9.1', () => {
    expect(kalimatPindah(log('l1', '2026-12-01T00:00:00Z'))).toBe(
      'Dipindahkan dari drg. Andi Wijaya ke drg. Sinta Maharani oleh Rina Wulandari',
    );
  });
});
