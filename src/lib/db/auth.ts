// Login dan logout lewat Supabase Auth. Username diubah menjadi email sintetis (auth-email.ts).
import type { Session } from '@supabase/supabase-js';
import { usernameToEmail } from '@/lib/auth-email';
import { AppError, toAppError } from '@/lib/errors';
import { MSG_03 } from '@/lib/pesan';
import { supabase } from '@/lib/supabase';

/**
 * Login ditolak karena username tidak ada atau password salah. Satu pesan untuk keduanya
 * (BR-01), jadi pemanggil tidak bisa tahu mana yang salah.
 */
export class LoginGagalError extends AppError {
  constructor() {
    super(MSG_03, 'invalid_credentials');
    this.name = 'LoginGagalError';
  }
}

/**
 * Kode Auth yang berarti "akun ini tidak bisa masuk dengan data itu". Semuanya ditampilkan
 * sebagai MSG-03, termasuk format username yang tidak bisa menjadi email.
 */
const KODE_LOGIN_GAGAL = new Set([
  'invalid_credentials',
  'email_not_confirmed',
  'user_banned',
  'user_not_found',
  'validation_failed',
  'email_address_invalid',
]);

/** Masuk dengan username dan password. Melempar `LoginGagalError` atau `AppError`. */
export async function masuk(username: string, password: string): Promise<Session> {
  const { data, error } = await supabase.auth.signInWithPassword({
    email: usernameToEmail(username),
    password,
  });
  if (error) {
    throw error.code && KODE_LOGIN_GAGAL.has(error.code)
      ? new LoginGagalError()
      : toAppError(error);
  }
  return data.session;
}

/**
 * Keluar dari perangkat ini saja. Akun demo dipakai bersama di banyak perangkat, jadi sesi
 * di perangkat lain tidak ikut diakhiri.
 */
export async function keluar(): Promise<void> {
  const { error } = await supabase.auth.signOut({ scope: 'local' });
  if (error) throw toAppError(error);
}

/**
 * Pantau perubahan sesi (login, logout, token diperbarui, sesi tersimpan saat halaman dimuat).
 * Mengembalikan fungsi untuk berhenti memantau.
 */
export function pantauSesi(callback: (session: Session | null) => void): () => void {
  const { data } = supabase.auth.onAuthStateChange((_event, session) => callback(session));
  return () => data.subscription.unsubscribe();
}
