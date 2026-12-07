import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    'VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diisi. ' +
      'Salin .env.example menjadi .env.local, isi nilainya, lalu jalankan ulang npm run dev.',
  );
}

// Client untuk browser: hanya memakai kunci publik (publishable/anon). Akses data dibatasi RLS.
// Setelah prompt 02, ganti menjadi createClient<Database>(…) dengan tipe dari src/types/database.ts.
export const supabase = createClient(url, anonKey);
