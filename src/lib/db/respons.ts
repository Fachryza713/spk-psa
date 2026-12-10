import type { PostgrestSingleResponse } from '@supabase/supabase-js';
import { toAppError } from '@/lib/errors';

/**
 * Ambil `data` dari respons supabase-js, atau lempar `AppError` berpesan Bahasa Indonesia.
 * Semua fungsi di src/lib/db/ memakai ini, jadi pemanggil cukup menangkap `AppError`.
 */
export function ambilData<T>(respons: PostgrestSingleResponse<T>): T {
  if (respons.error) throw toAppError(respons.error);
  return respons.data;
}
