import type { Session } from '@supabase/supabase-js';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { keluar, LoginGagalError, masuk, pantauSesi } from '@/lib/db/auth';
import { getProfile } from '@/lib/db/users';
import type { User } from '@/types';
import { AuthContext, type AuthApi } from './auth-context';

interface AuthState {
  session: Session | null;
  profile: User | null;
  loading: boolean;
  baruKeluar: boolean;
}

function profilAktif(profile: User | null): profile is User {
  return profile !== null && profile.deleted_at === null;
}

/**
 * Menyimpan sesi Supabase dan profil user yang login (FR-AUTH-01..07). Sesi disimpan
 * supabase-js di localStorage, jadi tetap ada setelah halaman di-refresh.
 *
 * Sesi dan profil selalu diisi bersamaan: komponen tidak pernah melihat sesi tanpa profil.
 */
export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    session: null,
    profile: null,
    loading: true,
    baruKeluar: false,
  });
  const profilRef = useRef<User | null>(null);
  const loginBerjalan = useRef(false);
  // Setiap perubahan sesi menaikkan nomor; hasil pembacaan profil yang sudah usang dibuang.
  const urutan = useRef(0);

  const terapkan = useCallback((session: Session | null, profile: User | null) => {
    profilRef.current = profile;
    setState((prev) => ({
      session,
      profile,
      loading: false,
      baruKeluar: profile ? false : prev.baruKeluar,
    }));
  }, []);

  const sinkron = useCallback(
    async (session: Session | null) => {
      const nomor = ++urutan.current;
      if (!session) {
        terapkan(null, null);
        return;
      }
      if (session.user.id === profilRef.current?.id) {
        // Token diperbarui untuk user yang sama.
        setState((prev) => ({ ...prev, session }));
        return;
      }
      // login() sedang memeriksa profil sendiri dan akan mengisi state.
      if (loginBerjalan.current) return;
      try {
        const profile = await getProfile(session.user.id);
        if (nomor !== urutan.current) return;
        if (!profilAktif(profile)) {
          // Akun sudah dihapus: sesi lama tidak boleh dipakai lagi.
          await keluar().catch(() => undefined);
          if (nomor === urutan.current) terapkan(null, null);
          return;
        }
        terapkan(session, profile);
      } catch {
        // Profil gagal dibaca (misal jaringan putus): anggap belum login. Sesi tetap tersimpan,
        // jadi refresh setelah koneksi pulih memulihkannya.
        if (nomor === urutan.current) terapkan(null, null);
      }
    },
    [terapkan],
  );

  useEffect(
    () =>
      pantauSesi((session) => {
        // Jangan memanggil Supabase di dalam callback onAuthStateChange (bisa deadlock):
        // tunda ke tugas berikutnya.
        window.setTimeout(() => void sinkron(session), 0);
      }),
    [sinkron],
  );

  const login = useCallback(
    async (username: string, password: string) => {
      const nama = username.trim();
      loginBerjalan.current = true;
      urutan.current += 1;
      try {
        const session = await masuk(nama, password);
        const profile = await getProfile(session.user.id).catch(async (error: unknown) => {
          await keluar().catch(() => undefined);
          throw error;
        });
        // Email Auth selalu huruf kecil, sedangkan username case-sensitive (FSD §3.1 langkah 2).
        if (!profilAktif(profile) || profile.username !== nama) {
          await keluar().catch(() => undefined);
          throw new LoginGagalError();
        }
        urutan.current += 1;
        terapkan(session, profile);
        return profile;
      } finally {
        loginBerjalan.current = false;
      }
    },
    [terapkan],
  );

  const logout = useCallback(async () => {
    await keluar();
    urutan.current += 1;
    profilRef.current = null;
    setState({ session: null, profile: null, loading: false, baruKeluar: true });
  }, []);

  const api = useMemo<AuthApi>(
    () => ({
      user: state.profile ? (state.session?.user ?? null) : null,
      profile: state.profile,
      role: state.profile?.role ?? null,
      loading: state.loading,
      baruKeluar: state.baruKeluar,
      login,
      logout,
    }),
    [state, login, logout],
  );

  return <AuthContext.Provider value={api}>{children}</AuthContext.Provider>;
}
