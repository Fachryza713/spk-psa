// Client service role dan daftar origin dari environment Edge Function (hanya Deno).
// Variabel SUPABASE_* diisi otomatis oleh Supabase; APP_ORIGINS diisi lewat `supabase secrets set`.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { daftarOrigin } from './http.ts';

function wajib(nama: string, nilai: string | undefined): string {
  if (!nilai) throw new Error(`Environment ${nama} kosong.`);
  return nilai;
}

/** Secret key baru (SUPABASE_SECRET_KEYS.default), atau legacy service_role key. */
function kunciRahasia(): string {
  const baru = Deno.env.get('SUPABASE_SECRET_KEYS');
  if (baru) {
    const kunci = (JSON.parse(baru) as Record<string, string>).default;
    if (kunci) return kunci;
  }
  return wajib('SUPABASE_SERVICE_ROLE_KEY', Deno.env.get('SUPABASE_SERVICE_ROLE_KEY'));
}

/** Client yang melewati RLS. Hanya untuk kode Edge Function, tidak pernah dikirim ke browser. */
export function buatClientAdmin(): SupabaseClient {
  return createClient(wajib('SUPABASE_URL', Deno.env.get('SUPABASE_URL')), kunciRahasia(), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** Origin aplikasi untuk CORS, dipisah koma. Kosong → Vite dev server. */
export function originAplikasi(): string[] {
  return daftarOrigin(Deno.env.get('APP_ORIGINS'));
}
