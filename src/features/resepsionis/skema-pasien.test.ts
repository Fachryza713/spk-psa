import { describe, expect, it } from 'vitest';
import { hitungUmur, skemaPasienBaru, tanggalLahirValid } from './skema-pasien';

const NOW = new Date(2026, 11, 12); // 12 Desember 2026

const VALID = {
  nama: ' Nur Aini ',
  tgl_lahir: '1996-03-14',
  jenis_kelamin: 'P',
  telepon: '',
  alamat: '  ',
  keluhan: 'Nyeri berdenyut',
  gigi: ' 36 ',
  dokter_id: '00000000-0000-4000-8000-0000000000c1',
} as const;

function pesanPerField(data: unknown): Record<string, string> {
  const hasil = skemaPasienBaru.safeParse(data);
  return Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));
}

describe('skema pasien baru (FSD §5.2, V-01..V-09)', () => {
  it('memangkas teks dan menyimpan kolom opsional kosong sebagai null', () => {
    expect(skemaPasienBaru.parse(VALID)).toEqual({
      nama: 'Nur Aini',
      tgl_lahir: '1996-03-14',
      jenis_kelamin: 'P',
      telepon: null,
      alamat: null,
      keluhan: 'Nyeri berdenyut',
      gigi: '36',
      dokter_id: VALID.dokter_id,
    });
  });

  it('semua kolom wajib kosong memberi MSG-10, 22, 23, 26, 27', () => {
    expect(
      pesanPerField({ nama: '', tgl_lahir: '', telepon: '', alamat: '', keluhan: '', gigi: '' }),
    ).toEqual({
      nama: 'Nama wajib diisi, 3–60 karakter.',
      tgl_lahir: 'Tanggal lahir wajib diisi dan tidak boleh di masa depan.',
      jenis_kelamin: 'Pilih jenis kelamin.',
      gigi: 'Nomor gigi wajib diisi dengan notasi FDI, contoh 36.',
      dokter_id: 'Pilih dokter tujuan.',
    });
  });

  it('format salah memberi MSG-24, MSG-25 (dengan batasnya), MSG-26', () => {
    expect(
      pesanPerField({
        ...VALID,
        telepon: '08123',
        alamat: 'a'.repeat(201),
        keluhan: 'k'.repeat(301),
        gigi: '19',
      }),
    ).toEqual({
      telepon: 'Nomor telepon tidak valid. Contoh: 081234567890.',
      alamat: 'Teks terlalu panjang (maksimal 200 karakter).',
      keluhan: 'Teks terlalu panjang (maksimal 300 karakter).',
      gigi: 'Nomor gigi wajib diisi dengan notasi FDI, contoh 36.',
    });
  });

  it.each([
    ['081234567890', true],
    ['+6281234567890', true],
    ['0812345678', true],
    ['021345678', false],
    ['08123456789012', false],
  ])('telepon %s valid: %s', (telepon, valid) => {
    expect(skemaPasienBaru.safeParse({ ...VALID, telepon }).success).toBe(valid);
  });

  it.each([
    ['11', true],
    ['48', true],
    ['55', true],
    ['85', true],
    ['19', false],
    ['56', false],
    ['91', false],
    ['3', false],
  ])('gigi %s valid: %s (notasi FDI)', (gigi, valid) => {
    expect(skemaPasienBaru.safeParse({ ...VALID, gigi }).success).toBe(valid);
  });
});

describe('tanggal lahir (V-07)', () => {
  it('hari ini boleh, besok tidak', () => {
    expect(tanggalLahirValid('2026-12-12', NOW)).toBe(true);
    expect(tanggalLahirValid('2026-12-13', NOW)).toBe(false);
  });

  it('umur 120 boleh, 121 tidak', () => {
    expect(tanggalLahirValid('1905-12-13', NOW)).toBe(true);
    expect(hitungUmur('1905-12-13', NOW)).toBe(120);
    expect(tanggalLahirValid('1905-12-12', NOW)).toBe(false);
    expect(hitungUmur('1905-12-12', NOW)).toBe(121);
  });

  it('umur dihitung dari ulang tahun terakhir', () => {
    expect(hitungUmur('1996-03-14', NOW)).toBe(30);
    expect(hitungUmur('1996-12-13', NOW)).toBe(29);
    expect(hitungUmur('', NOW)).toBeNull();
  });
});
