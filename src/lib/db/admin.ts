// Aksi admin lewat Edge Function (supabase/functions): tambah user, hapus user, reset data demo.
// Membuat dan menghapus akun Auth butuh service role, jadi tidak pernah dipanggil dari browser
// langsung; browser hanya mengirim JWT user yang login.
import type { ErrorBody, KodeError } from '@shared/http';
import type { UserBaru } from '@shared/validation';
import { AppError, toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { User } from '@/types';

/** Error dari Edge Function admin: pesan siap tampil plus kode dan detailnya. */
export class AdminError extends AppError {
  readonly kode: KodeError;
  /** Field form yang salah, misal `username` untuk MSG-12. */
  readonly field: string | undefined;
  /** Jumlah pasien dokter (kode `dokter_punya_pasien`, MSG-17). */
  readonly jumlah: number | undefined;

  constructor(body: ErrorBody) {
    super(body.message, body.code);
    this.name = 'AdminError';
    this.kode = body.code;
    this.field = body.field;
    this.jumlah = body.jumlah;
  }
}

function errorBody(value: unknown): value is ErrorBody {
  if (typeof value !== 'object' || value === null) return false;
  const v = value as Record<string, unknown>;
  return typeof v.code === 'string' && typeof v.message === 'string';
}

async function panggil<T>(fn: string, method: 'POST' | 'DELETE', body?: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke<T>(fn, { method, body });
  if (!error) return data as T;
  // FunctionsHttpError: respons non-2xx, isinya { code, message } dari function.
  const context: unknown = (error as { context?: unknown }).context;
  if (context instanceof Response) {
    const isi: unknown = await context
      .clone()
      .json()
      .catch(() => null);
    if (errorBody(isi)) throw new AdminError(isi);
  }
  throw toAppError(error);
}

/** Buat user baru (FSD §4.2). Username dipakai → `AdminError` kode `username_dipakai`. */
export async function tambahUser(input: UserBaru): Promise<User> {
  const { user } = await panggil<{ user: User }>('admin-users', 'POST', input);
  return user;
}

/** Soft delete user (FSD §4.3). Dokter berpasien → `AdminError` kode `dokter_punya_pasien`. */
export async function hapusUser(userId: string): Promise<void> {
  await panggil<{ id: string }>('admin-users', 'DELETE', { userId });
}

/** Kembalikan data demo awal (FSD §4.4). Semua akun dibuat ulang, jadi sesi ini tidak berlaku. */
export async function resetDemo(): Promise<void> {
  await panggil<{ users: number; pasien: number }>('reset-demo', 'POST');
}
