import { useQuery } from '@tanstack/react-query';
import { RotateCw } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/auth-context';
import { HALAMAN_AWAL } from '@/features/auth/akses';
import { getPasien } from '@/lib/db/pasien';
import { pesanError } from '@/lib/errors';
import { MSG_40 } from '@/lib/pesan';
import { isUuid } from '@/lib/uuid';
import type { Role } from '@/types/role';
import { MemuatHalaman } from './MemuatHalaman';
import { SkeletonHalaman } from '@/components/ui/Skeleton';

/** `/login?redirect=<path>`; garis miring dibiarkan supaya URL tetap mudah dibaca. */
function urlLogin(pathname: string, search: string): string {
  return `/login?redirect=${encodeURIComponent(pathname + search).replace(/%2F/gi, '/')}`;
}

export interface RequireRoleProps {
  roles: readonly Role[];
  /** Route berisi `:id` pasien: pastikan pasien ada dan milik dokter yang login. */
  pasien?: boolean;
  children: ReactNode;
}

/**
 * Guard route (FSD §2.1):
 * belum login → /login?redirect=<path>; peran tidak cocok → /403;
 * route pasien: tidak ditemukan → /dokter + toast MSG-40, milik dokter lain → /403.
 */
export function RequireRole({ roles, pasien = false, children }: RequireRoleProps) {
  const { profile, loading, baruKeluar } = useAuth();
  const { pathname, search } = useLocation();

  if (loading) return <MemuatHalaman penuh />;
  if (!profile) {
    // Setelah tombol Keluar, kembali ke /login tanpa redirect (FSD §3.2).
    return <Navigate replace to={baruKeluar ? '/login' : urlLogin(pathname, search)} />;
  }
  if (!roles.includes(profile.role)) return <Navigate replace to="/403" />;
  if (pasien) return <PastikanPasien dokterId={profile.id}>{children}</PastikanPasien>;
  return <>{children}</>;
}

function PastikanPasien({ dokterId, children }: { dokterId: string; children: ReactNode }) {
  const { id = '' } = useParams();
  const idValid = isUuid(id);
  // RLS hanya mengembalikan pasien milik dokter ini; pasien dokter lain terbaca "tidak ada".
  const query = useQuery({
    queryKey: ['pasien', id],
    queryFn: () => getPasien(id),
    enabled: idValid,
  });

  if (!idValid || (query.isSuccess && query.data === null)) return <PasienTidakDitemukan />;
  if (query.isError) {
    return (
      <div className="flex flex-col items-start gap-4">
        <Banner variant="error">{pesanError(query.error)}</Banner>
        <Button
          variant="secondary"
          iconLeft={<RotateCw aria-hidden="true" strokeWidth={1.75} />}
          onClick={() => void query.refetch()}
        >
          Coba lagi
        </Button>
      </div>
    );
  }
  if (!query.isSuccess) return <SkeletonHalaman />;
  if (query.data?.dokter_id !== dokterId) return <Navigate replace to="/403" />;
  return <>{children}</>;
}

function PasienTidakDitemukan() {
  const { toast } = useToast();
  const navigate = useNavigate();
  const sudah = useRef(false);

  useEffect(() => {
    // StrictMode menjalankan efek dua kali; toast cukup sekali.
    if (sudah.current) return;
    sudah.current = true;
    toast({ message: MSG_40, variant: 'error' });
    navigate(HALAMAN_AWAL.dokter, { replace: true });
  }, [toast, navigate]);

  return null;
}

/** Route `*` (FSD §2.1): halaman awal peran, atau /login jika belum login. */
export function KeHalamanAwal() {
  const { profile, loading } = useAuth();
  if (loading) return <MemuatHalaman penuh />;
  return <Navigate replace to={profile ? HALAMAN_AWAL[profile.role] : '/login'} />;
}
