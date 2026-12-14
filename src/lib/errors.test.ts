import { describe, expect, it } from 'vitest';
import { AppError, idPesan, PESAN_JARINGAN, PESAN_UMUM, pesanError, toAppError } from './errors';
import { MSG_52 } from './pesan';

describe('pesanError', () => {
  it('menampilkan pesan error buatan sendiri (hint spk_psa) apa adanya', () => {
    const error = {
      code: 'P0001',
      message: 'Tahap P02 tidak sesuai. Pasien sedang di tahap P01. Muat ulang halaman.',
      hint: 'spk_psa',
      details: null,
    };
    expect(pesanError(error)).toBe(error.message);
  });

  it('memetakan permission denied bawaan Postgres ke pesan akses', () => {
    expect(
      pesanError({
        code: '42501',
        message: 'permission denied for table riwayat_entry',
        hint: null,
      }),
    ).toBe('Anda tidak punya akses untuk aksi ini.');
  });

  it('memetakan pelanggaran RLS ke pesan akses', () => {
    expect(
      pesanError({
        code: '42501',
        message: 'new row violates row-level security policy for table "pasien"',
      }),
    ).toBe('Anda tidak punya akses untuk aksi ini.');
  });

  it('memetakan kode PostgREST', () => {
    expect(pesanError({ code: 'PGRST116', message: 'JSON object requested' })).toBe(
      'Data tidak ditemukan.',
    );
    expect(pesanError({ code: 'PGRST303', message: 'JWT expired' })).toBe(
      'Sesi Anda sudah berakhir. Silakan login kembali.',
    );
  });

  it('memetakan batas percobaan Supabase Auth', () => {
    expect(pesanError({ name: 'AuthApiError', code: 'over_request_rate_limit', status: 429 })).toBe(
      'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.',
    );
  });

  it('mengenali error jaringan', () => {
    expect(pesanError({ code: '', message: 'TypeError: Failed to fetch' })).toBe(PESAN_JARINGAN);
    expect(pesanError(new TypeError('Load failed'))).toBe(PESAN_JARINGAN);
  });

  it('tidak menampilkan pesan teknis berbahasa Inggris yang tidak dikenal', () => {
    expect(pesanError({ code: 'XX000', message: 'internal error' })).toBe(PESAN_UMUM);
    expect(pesanError({ code: 'P0001', message: 'raise tanpa hint' })).toBe(PESAN_UMUM);
    expect(pesanError(new Error('boom'))).toBe(PESAN_UMUM);
    expect(pesanError('teks')).toBe(PESAN_UMUM);
    expect(pesanError(null)).toBe(PESAN_UMUM);
  });
});

describe('toAppError', () => {
  it('membungkus error dengan pesan Indonesia, kode, dan cause asli', () => {
    const asli = { code: '23505', message: 'duplicate key value violates unique constraint' };
    const hasil = toAppError(asli);
    expect(hasil).toBeInstanceOf(AppError);
    expect(hasil.message).toBe('Data yang sama sudah ada.');
    expect(hasil.code).toBe('23505');
    expect(hasil.cause).toBe(asli);
  });

  it('mengembalikan AppError yang sama tanpa dibungkus ulang', () => {
    const error = new AppError('Pesan.', 'P0001');
    expect(toAppError(error)).toBe(error);
  });
});

describe('pesan katalog dari detail (MSG-52, BR-06)', () => {
  // Bentuk error PostgREST dari `raise exception using detail = 'MSG-52'` (0006).
  const tolakSelesai = {
    code: 'P0001',
    message: 'Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan.',
    hint: 'spk_psa',
    details: 'MSG-52',
  };

  it('memetakan detail MSG-52 ke teks katalog FSD §11', () => {
    expect(idPesan(tolakSelesai)).toBe('MSG-52');
    expect(pesanError(tolakSelesai)).toBe(MSG_52);
    // Teks katalog yang dipakai, walau teks dari database berbeda.
    expect(pesanError({ ...tolakSelesai, message: 'teks lama' })).toBe(MSG_52);
  });

  it('toAppError menyimpan id pesan di pesanId', () => {
    const hasil = toAppError(tolakSelesai);
    expect(hasil.message).toBe(MSG_52);
    expect(hasil.pesanId).toBe('MSG-52');
    expect(idPesan(hasil)).toBe('MSG-52');
  });

  it('detail tanpa hint spk_psa atau id yang tidak dikenal diabaikan', () => {
    expect(idPesan({ ...tolakSelesai, hint: null })).toBeUndefined();
    expect(idPesan({ ...tolakSelesai, details: 'MSG-99' })).toBeUndefined();
    expect(pesanError({ ...tolakSelesai, details: 'MSG-99', message: 'Pesan server.' })).toBe(
      'Pesan server.',
    );
    expect(toAppError({ code: '23505', message: 'duplicate' }).pesanId).toBeUndefined();
  });
});
