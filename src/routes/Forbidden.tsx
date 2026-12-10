import { ShieldX } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { MemuatHalaman } from '@/components/layout/MemuatHalaman';
import { Button } from '@/components/ui/Button';
import { HALAMAN_AWAL } from '@/features/auth/akses';
import { useAuth } from '@/features/auth/auth-context';
import { MSG_06 } from '@/lib/pesan';

/** Halaman 403 (FSD §3.3, FR-AUTH-04). Di luar AppShell (FSD §2.2). */
export function Forbidden() {
  const { profile, loading } = useAuth();
  const navigate = useNavigate();

  if (loading) return <MemuatHalaman penuh />;

  return (
    <main className="flex min-h-screen min-w-app items-center justify-center bg-bg p-8">
      <div className="flex max-w-md flex-col items-center text-center">
        <span className="flex size-16 items-center justify-center rounded-full bg-danger-soft text-danger">
          <ShieldX aria-hidden="true" strokeWidth={1.75} className="size-8" />
        </span>
        <p className="mt-6 font-mono text-code text-ink-subtle">403</p>
        <h1 className="mt-1 text-display text-ink">Akses ditolak</h1>
        <p className="mt-2 text-body text-ink-muted">{MSG_06}</p>
        <Button
          className="mt-8"
          onClick={() =>
            navigate(profile ? HALAMAN_AWAL[profile.role] : '/login', { replace: true })
          }
        >
          Kembali ke halaman awal
        </Button>
      </div>
    </main>
  );
}
