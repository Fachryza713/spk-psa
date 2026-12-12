import { describe, expect, it } from 'vitest';
import { AppError } from '@/lib/errors';
import { errorDaftarPasien, PasienError, polaCari } from './pasien';

describe('polaCari (filter or PostgREST)', () => {
  it('membungkus teks dengan % dan tanda kutip', () => {
    expect(polaCari('Siti')).toBe('"%Siti%"');
  });

  it('wildcard LIKE di teks dicari apa adanya; koma dan kutip aman', () => {
    expect(polaCari('50%_a')).toBe('"%50\\\\%\\\\_a%"');
    expect(polaCari('a,b"c')).toBe('"%a,b\\"c%"');
    expect(polaCari('a*b')).toBe('"%ab%"');
  });
});

describe('errorDaftarPasien (FSD §5.2: error constraint → pesan field)', () => {
  it.each([
    ['pasien_gigi_check', 'gigi', 'Nomor gigi wajib diisi dengan notasi FDI, contoh 36.'],
    ['pasien_nama_check', 'nama', 'Nama wajib diisi, 3–60 karakter.'],
    [
      'pasien_tgl_lahir_check',
      'tgl_lahir',
      'Tanggal lahir wajib diisi dan tidak boleh di masa depan.',
    ],
    ['pasien_telepon_check', 'telepon', 'Nomor telepon tidak valid. Contoh: 081234567890.'],
    ['pasien_alamat_check', 'alamat', 'Teks terlalu panjang (maksimal 200 karakter).'],
    ['pasien_keluhan_check', 'keluhan', 'Teks terlalu panjang (maksimal 300 karakter).'],
  ])('%s → field %s', (constraint, field, pesan) => {
    const error = errorDaftarPasien({
      code: '23514',
      message: `new row for relation "pasien" violates check constraint "${constraint}"`,
    });
    expect(error).toBeInstanceOf(PasienError);
    expect(error).toMatchObject({ field, message: pesan });
  });

  it('dokter ditolak RLS atau foreign key → MSG-27 di Dokter tujuan', () => {
    for (const code of ['42501', '23503']) {
      expect(errorDaftarPasien({ code, message: 'x' })).toMatchObject({
        field: 'dokter_id',
        message: 'Pilih dokter tujuan.',
      });
    }
  });

  it('error lain tetap AppError biasa', () => {
    const error = errorDaftarPasien({ code: '57014', message: 'timeout' });
    expect(error).toBeInstanceOf(AppError);
    expect(error).not.toBeInstanceOf(PasienError);
  });
});
