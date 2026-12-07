import { useEffect } from 'react';
import { supabase } from '@/lib/supabase';

// Halaman sementara dari prompt 00 untuk membuktikan client Supabase terpasang.
// Dihapus saat router lengkap dibuat di prompt 05.
export function SetupOk() {
  useEffect(() => {
    void supabase.auth.getSession().then(({ data, error }) => {
      if (error) {
        console.error('[setup] supabase.auth.getSession() gagal:', error);
        return;
      }
      console.log('[setup] supabase.auth.getSession():', data);
    });
  }, []);

  return (
    <main className="flex min-h-screen items-center justify-center">
      <h1 className="text-2xl font-bold">SPK PSA — setup OK</h1>
    </main>
  );
}
