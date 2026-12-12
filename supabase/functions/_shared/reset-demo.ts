// Logika Edge Function reset-demo (FSD §4.4): hanya admin, lalu isi ulang data demo dengan
// seedDemo (sama dengan `npm run seed`). Semua user Auth ikut dihapus, termasuk admin pemanggil,
// jadi frontend langsung logout setelah respons sukses.
import type { SupabaseClient } from '@supabase/supabase-js';
import {
  balas,
  balasPreflight,
  cekAdmin,
  gagal,
  gagalServer,
  PESAN_DATA_TIDAK_VALID,
} from './http.ts';
import { seedDemo, type SeedClient, type SeedData } from './seed.ts';

export async function layaniResetDemo(
  req: Request,
  admin: SupabaseClient,
  origins: string[],
  data: SeedData,
): Promise<Response> {
  if (req.method === 'OPTIONS') return balasPreflight(req, origins);
  if (req.method !== 'POST') {
    return balas(req, origins, gagal(405, 'metode_tidak_didukung', PESAN_DATA_TIDAK_VALID));
  }

  const cek = await cekAdmin(admin, req.headers.get('Authorization'));
  if ('status' in cek) return balas(req, origins, cek);

  try {
    const ringkasan = await seedDemo(admin as unknown as SeedClient, data);
    // Password akun demo tidak dikirim balik.
    return balas(req, origins, {
      status: 200,
      body: { users: ringkasan.users.length, pasien: ringkasan.pasien.length },
    });
  } catch (error) {
    return balas(req, origins, gagalServer('seedDemo', error as Error));
  }
}
