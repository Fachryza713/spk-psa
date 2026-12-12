// Bagian bersama Edge Function admin (admin-users, reset-demo): CORS, respons JSON, dan
// pemeriksaan bahwa pemanggil adalah admin aktif.
//
// Tidak memakai `Deno` di sini supaya bisa diuji dengan Vitest. Pembacaan env ada di env.ts.
import type { SupabaseClient } from '@supabase/supabase-js';
import { corsHeaders } from '@supabase/supabase-js/cors';

/** Kode error di respons `{ code, message }`. Frontend memakai kode, pengguna membaca pesan. */
export type KodeError =
  | 'tidak_login'
  | 'bukan_admin'
  | 'validasi'
  | 'username_dipakai'
  | 'admin_tidak_bisa_dihapus'
  | 'dokter_punya_pasien'
  | 'user_tidak_ditemukan'
  | 'metode_tidak_didukung'
  | 'gagal';

export interface ErrorBody {
  code: KodeError;
  message: string;
  /** Field form yang salah (code `validasi` dan `username_dipakai`). */
  field?: string;
  /** Jumlah pasien dokter (code `dokter_punya_pasien`, untuk MSG-17). */
  jumlah?: number;
}

/** Hasil handler sebelum dibungkus `Response`. */
export interface Hasil {
  status: number;
  body: unknown;
}

// Pesan di luar katalog FSD §11. Teksnya sama dengan pesan frontend (src/lib/errors.ts) dan
// catatan di bawah tabel user (Figma 7:254).
export const PESAN_SESI = 'Sesi Anda sudah berakhir. Silakan login kembali.';
export const PESAN_BUKAN_ADMIN = 'Anda tidak punya akses untuk aksi ini.';
export const PESAN_ADMIN_TIDAK_BISA_DIHAPUS = 'Akun admin tidak bisa dihapus.';
export const PESAN_USER_TIDAK_DITEMUKAN =
  'Akun tidak ditemukan. Mungkin sudah dihapus. Muat ulang halaman.';
export const PESAN_DATA_TIDAK_VALID = 'Data tidak valid. Periksa kembali isian Anda.';
export const PESAN_UMUM = 'Terjadi kesalahan. Coba lagi beberapa saat lagi.';

export function gagal(
  status: number,
  code: KodeError,
  message: string,
  extra: Omit<ErrorBody, 'code' | 'message'> = {},
): Hasil {
  return { status, body: { code, message, ...extra } satisfies ErrorBody };
}

/** Error tak terduga: detail hanya ke log function, pengguna menerima pesan umum. */
export function gagalServer(langkah: string, error: { message: string } | null): Hasil {
  console.error(`${langkah} gagal: ${error?.message ?? 'tanpa pesan'}`);
  return gagal(500, 'gagal', PESAN_UMUM);
}

/** Origin aplikasi yang boleh memanggil function (CORS). Default: Vite dev server. */
export const ORIGIN_BAWAAN = ['http://localhost:5173', 'http://127.0.0.1:5173'];

export function daftarOrigin(nilai: string | undefined): string[] {
  const daftar = (nilai ?? '')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean);
  return daftar.length > 0 ? daftar : ORIGIN_BAWAAN;
}

/** Header CORS: header dan metode dari supabase-js, origin hanya yang ada di daftar. */
export function headerCors(req: Request, origins: string[]): Record<string, string> {
  const origin = req.headers.get('Origin');
  // corsHeaders mengizinkan semua origin ('*'); diganti origin aplikasi saja.
  const headers: Record<string, string> = { ...corsHeaders };
  delete headers['Access-Control-Allow-Origin'];
  return {
    ...headers,
    Vary: 'Origin',
    ...(origin && origins.includes(origin) ? { 'Access-Control-Allow-Origin': origin } : {}),
  };
}

export function balas(req: Request, origins: string[], hasil: Hasil): Response {
  return new Response(JSON.stringify(hasil.body), {
    status: hasil.status,
    headers: { ...headerCors(req, origins), 'Content-Type': 'application/json' },
  });
}

/** Preflight CORS dari browser. */
export function balasPreflight(req: Request, origins: string[]): Response {
  return new Response('ok', { headers: headerCors(req, origins) });
}

/**
 * Pastikan pemanggil adalah admin yang belum dihapus. Token diperiksa ulang ke Supabase Auth,
 * walaupun platform sudah memeriksa JWT (verify_jwt), karena peran ada di tabel profiles.
 * Mengembalikan id admin, atau `Hasil` error 401/403.
 */
export async function cekAdmin(
  admin: SupabaseClient,
  authorization: string | null,
): Promise<{ adminId: string } | Hasil> {
  const token = authorization?.match(/^Bearer\s+(.+)$/i)?.[1];
  if (!token) return gagal(401, 'tidak_login', PESAN_SESI);

  const { data, error } = await admin.auth.getUser(token);
  if (error || !data.user) return gagal(401, 'tidak_login', PESAN_SESI);

  const profil = await admin
    .from('profiles')
    .select('role, deleted_at')
    .eq('id', data.user.id)
    .maybeSingle();
  if (profil.error) return gagalServer('baca profil pemanggil', profil.error);
  const row = profil.data as { role: string; deleted_at: string | null } | null;
  if (!row || row.deleted_at !== null || row.role !== 'admin') {
    return gagal(403, 'bukan_admin', PESAN_BUKAN_ADMIN);
  }
  return { adminId: data.user.id };
}

/** Isi body JSON, atau null jika bukan JSON. */
export async function bacaJson(req: Request): Promise<unknown> {
  try {
    return await req.json();
  } catch {
    return null;
  }
}
