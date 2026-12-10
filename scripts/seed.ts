// npm run seed — isi ulang data demo di project Supabase (FSD §10.7). Aman dijalankan berulang.
//
// PERINGATAN: menghapus SEMUA pasien, riwayat, dan user Auth di project, lalu membuat ulang
// 4 akun demo dan 5 pasien dari supabase/functions/_shared/seed-data.json.
//
// Skrip ini berjalan di Node, bukan di browser, jadi boleh memakai SUPABASE_SERVICE_ROLE_KEY
// dari .env.local. Jangan pernah meng-import file ini dari src/.
import { existsSync, readFileSync } from 'node:fs';
import { createClient } from '@supabase/supabase-js';
import { seedDemo, type SeedClient, type SeedData } from '../supabase/functions/_shared/seed.ts';
import { SEED_DATA_PATH } from './seed-builder';

if (existsSync('.env.local')) process.loadEnvFile('.env.local');

// URL project bukan rahasia, jadi VITE_SUPABASE_URL boleh dipakai jika SUPABASE_URL kosong.
const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceRoleKey) {
  console.error(
    'SUPABASE_URL (atau VITE_SUPABASE_URL) dan SUPABASE_SERVICE_ROLE_KEY belum diisi di .env.local.',
  );
  process.exit(1);
}

const client = createClient(url, serviceRoleKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const data = JSON.parse(readFileSync(SEED_DATA_PATH, 'utf8')) as SeedData;
const ringkasan = await seedDemo(client as unknown as SeedClient, data);

const { data: statusPasien, error } = await client
  .from('v_pasien')
  .select('no_rm, nama, dokter_nama, status')
  .order('no_rm');
if (error) {
  console.error(`Seed selesai, tetapi gagal membaca v_pasien: ${error.message}`);
  process.exit(1);
}

console.log('\nAkun demo:');
console.table(
  ringkasan.users.map((u) => ({
    username: u.username,
    password: u.password,
    peran: u.role,
    nama: u.nama,
  })),
);
console.log('Pasien demo:');
console.table(statusPasien);
