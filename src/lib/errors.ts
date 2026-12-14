// Mengubah error Supabase (PostgREST, Postgres, Auth, jaringan) menjadi pesan Bahasa Indonesia
// yang bisa langsung ditampilkan di toast atau banner (FSD §2.3).
//
// Error buatan sendiri dari fungsi RPC dan trigger (supabase/migrations) memakai hint 'spk_psa'
// dan pesannya sudah berbahasa Indonesia, jadi ditampilkan apa adanya. Jika teksnya ada di katalog
// FSD §11, fungsi database mengirim id pesannya di `detail` (misal 'MSG-52'); id itu dipetakan ke
// konstanta di pesan.ts dan disimpan di `AppError.pesanId` supaya UI bisa bereaksi tanpa
// membandingkan teks.
import { MSG_52 } from './pesan';

/** Penanda error buatan sendiri di fungsi database. Harus sama dengan `hint` di migration. */
export const HINT_SPK_PSA = 'spk_psa';

export const PESAN_UMUM = 'Terjadi kesalahan. Coba lagi beberapa saat lagi.';
export const PESAN_JARINGAN =
  'Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi.';

/** Pesan katalog FSD §11 yang dikirim fungsi database lewat `detail` (`raise … detail = 'MSG-xx'`). */
const PESAN_KATALOG: Record<string, string> = {
  // BR-06: pindah_dokter menolak pasien berhasil/gagal (0006_pindah_dokter_selesai.sql).
  'MSG-52': MSG_52,
};

/** Pesan per kode SQLSTATE Postgres atau kode PostgREST (PGRSTxxx). */
const PESAN_PER_KODE: Record<string, string> = {
  // Postgres
  '42501': 'Anda tidak punya akses untuk aksi ini.',
  '23505': 'Data yang sama sudah ada.',
  '23503': 'Data terkait tidak ditemukan atau masih dipakai data lain.',
  '23502': 'Data belum lengkap. Periksa kembali isian Anda.',
  '23514': 'Data tidak valid. Periksa kembali isian Anda.',
  '22001': 'Teks terlalu panjang.',
  '22007': 'Format tanggal tidak valid.',
  '22008': 'Tanggal di luar rentang yang diizinkan.',
  '22P02': 'Format data tidak valid.',
  '22023': 'Data tidak valid. Periksa kembali isian Anda.',
  P0002: 'Data tidak ditemukan.',
  '40001': 'Data sedang diubah di tempat lain. Coba lagi.',
  '40P01': 'Data sedang diubah di tempat lain. Coba lagi.',
  '57014': 'Permintaan terlalu lama diproses. Coba lagi.',
  // PostgREST
  PGRST116: 'Data tidak ditemukan.',
  PGRST301: 'Sesi Anda tidak valid. Silakan login kembali.',
  PGRST303: 'Sesi Anda sudah berakhir. Silakan login kembali.',
  // Supabase Auth
  over_request_rate_limit: 'Terlalu banyak percobaan. Tunggu beberapa menit, lalu coba lagi.',
};

// "Failed to send a request to the Edge Function": FunctionsFetchError dari supabase-js.
const POLA_JARINGAN =
  /failed to fetch|networkerror|network request failed|load failed|fetch failed|failed to send a request/i;

/** Error yang pesannya aman ditampilkan ke pengguna. */
export class AppError extends Error {
  /** Kode asal (SQLSTATE, PGRSTxxx, atau kode Auth), jika ada. */
  readonly code: string | undefined;
  /** Id pesan katalog FSD §11 (misal 'MSG-52') jika error berasal dari pesan katalog. */
  readonly pesanId: string | undefined;

  constructor(
    message: string,
    code?: string,
    options?: { cause?: unknown; pesanId?: string | undefined },
  ) {
    super(message, options);
    this.name = 'AppError';
    this.code = code;
    this.pesanId = options?.pesanId;
  }
}

function teks(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() !== '' ? value : undefined;
}

function ambil(error: object, key: string): unknown {
  return (error as Record<string, unknown>)[key];
}

/**
 * Id pesan katalog dari error database buatan sendiri (`hint` 'spk_psa', `details` = id yang
 * dikenal), atau dari `AppError.pesanId`.
 */
export function idPesan(error: unknown): string | undefined {
  if (error instanceof AppError) return error.pesanId;
  if (typeof error !== 'object' || error === null) return undefined;
  const hint = teks(ambil(error, 'hint'));
  const details = teks(ambil(error, 'details'));
  return hint === HINT_SPK_PSA && details && details in PESAN_KATALOG ? details : undefined;
}

/** Pesan Bahasa Indonesia untuk error apa pun. */
export function pesanError(error: unknown): string {
  if (error instanceof AppError) return error.message;
  if (typeof error !== 'object' || error === null) return PESAN_UMUM;

  const message = teks(ambil(error, 'message'));
  const code = teks(ambil(error, 'code'));
  const hint = teks(ambil(error, 'hint'));
  const id = idPesan(error);

  if (id) return PESAN_KATALOG[id] ?? PESAN_UMUM;
  if (hint === HINT_SPK_PSA && message) return message;
  if (message && POLA_JARINGAN.test(message)) return PESAN_JARINGAN;
  if (code && code in PESAN_PER_KODE) return PESAN_PER_KODE[code] ?? PESAN_UMUM;

  return PESAN_UMUM;
}

/** Bungkus error apa pun menjadi `AppError` dengan pesan yang siap ditampilkan. */
export function toAppError(error: unknown): AppError {
  if (error instanceof AppError) return error;
  const code = typeof error === 'object' && error !== null ? teks(ambil(error, 'code')) : undefined;
  return new AppError(pesanError(error), code, { cause: error, pesanId: idPesan(error) });
}
