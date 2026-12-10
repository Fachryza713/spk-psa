import { createClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';

const url = import.meta.env.VITE_SUPABASE_URL;
const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!url || !anonKey) {
  throw new Error(
    'VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY belum diisi. ' +
      'Salin .env.example menjadi .env.local, isi nilainya, lalu jalankan ulang npm run dev.',
  );
}

// Client untuk browser: hanya memakai kunci publik (publishable/anon). Akses data dibatasi RLS.
// Tipe Database dibuat ulang dengan `npm run db:types` setiap kali skema berubah.
// Komponen tidak memanggil client ini langsung; pakai fungsi di src/lib/db/.
export const supabase = createClient<Database>(url, anonKey);
