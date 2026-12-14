// Merender seluruh aplikasi (router, toast, auth) di MemoryRouter untuk test alur.
// Pakai bersama `vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'))`.
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import { Fragment, StrictMode } from 'react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { App } from '@/App';
import { ToastProvider } from '@/components/ui/ToastProvider';
import { AuthProvider } from '@/features/auth/AuthProvider';
import { AKUN_DEMO } from '@/features/auth/akun-demo';
import { usernameToEmail } from '@/lib/auth-email';
import { supabaseFake } from './supabase-fake';

/** id user demo di fake Supabase. */
export const ID_DEMO: Record<string, string> = {
  admin: '00000000-0000-4000-8000-0000000000a1',
  resepsionis: '00000000-0000-4000-8000-0000000000b1',
  'drg.andi': '00000000-0000-4000-8000-0000000000c1',
  'drg.sinta': '00000000-0000-4000-8000-0000000000c2',
};

export function idDemo(username: string): string {
  const id = ID_DEMO[username];
  if (!id) throw new Error(`akun demo ${username} tidak ada`);
  return id;
}

/** Kosongkan fake lalu isi keempat akun demo (PRD §5). */
export function siapkanAkunDemo(): void {
  supabaseFake.reset();
  for (const a of AKUN_DEMO) {
    supabaseFake.tambahUser({
      id: idDemo(a.username),
      email: usernameToEmail(a.username),
      password: a.password,
      username: a.username,
      nama: a.nama,
      role: a.role,
    });
  }
}

function Lokasi() {
  const { pathname, search } = useLocation();
  return (
    <output data-testid="lokasi" hidden>
      {pathname + search}
    </output>
  );
}

export function renderApp(
  path: string,
  {
    strictMode = false,
    staleTime = 0,
  }: {
    strictMode?: boolean;
    /** `staleTime` query. Default 0; isi nilai produksi untuk menguji invalidasi cache. */
    staleTime?: number;
  } = {},
) {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime } } });
  const user = userEvent.setup();
  // StrictMode seperti main.tsx: efek dijalankan dua kali saat dipasang (cek panggilan ganda).
  const Bungkus = strictMode ? StrictMode : Fragment;
  render(
    <Bungkus>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter
          initialEntries={[path]}
          future={{ v7_startTransition: true, v7_relativeSplatPath: true }}
        >
          <ToastProvider>
            <AuthProvider>
              <App />
              <Lokasi />
            </AuthProvider>
          </ToastProvider>
        </MemoryRouter>
      </QueryClientProvider>
    </Bungkus>,
  );
  return {
    user,
    /** Path + query saat ini. */
    lokasi: () => screen.getByTestId('lokasi').textContent,
  };
}
