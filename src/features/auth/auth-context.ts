import type { User as AuthUser } from '@supabase/supabase-js';
import { createContext, useContext } from 'react';
import type { User } from '@/types';
import type { Role } from '@/types/role';

export interface AuthApi {
  /** User Supabase Auth yang sedang login, atau null. */
  user: AuthUser | null;
  /** Profil (nama, username, peran) dari tabel profiles. Null jika belum login. */
  profile: User | null;
  role: Role | null;
  /** True selama sesi tersimpan sedang dibaca saat aplikasi dimuat. */
  loading: boolean;
  /**
   * True setelah user menekan Keluar (bukan karena sesi kedaluwarsa). Guard lalu mengarahkan
   * ke `/login` tanpa `?redirect`.
   */
  baruKeluar: boolean;
  /** Melempar `LoginGagalError` (MSG-03) atau `AppError`. */
  login: (username: string, password: string) => Promise<User>;
  logout: () => Promise<void>;
}

export const AuthContext = createContext<AuthApi | null>(null);

export function useAuth(): AuthApi {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth harus dipakai di dalam <AuthProvider>.');
  return ctx;
}
