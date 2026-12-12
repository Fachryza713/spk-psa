import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/toast-context';
import { ResetDemoDialog } from '@/features/admin/ResetDemoDialog';
import { useAuth } from '@/features/auth/auth-context';
import { pesanError } from '@/lib/errors';
import { MSG_04_ISI, MSG_04_JUDUL, MSG_05 } from '@/lib/pesan';
import { AppShell } from './AppShell';
import { BreadcrumbContext } from './breadcrumb-context';
import type { Crumb } from './Topbar';

/**
 * Layout semua route setelah login (FSD §2.2): AppShell dengan nama dan peran dari profil,
 * breadcrumb yang diisi halaman lewat `useBreadcrumbs`, dialog Keluar (FSD §3.2), dan dialog
 * Reset data demo dari menu admin (FSD §4.4).
 * Dibungkus `RequireRole`, jadi profil selalu ada.
 */
export function AppLayout() {
  const { profile, logout } = useAuth();
  const { toast } = useToast();
  const [crumbs, setCrumbs] = useState<Crumb[]>([]);
  const [dialogKeluar, setDialogKeluar] = useState(false);
  const [sedangKeluar, setSedangKeluar] = useState(false);
  const [dialogReset, setDialogReset] = useState(false);

  if (!profile) return null;

  const keluarSekarang = async () => {
    setSedangKeluar(true);
    try {
      // Setelah logout, RequireRole mengarahkan ke /login (tanpa ?redirect).
      await logout();
      toast({ message: MSG_05, variant: 'success' });
    } catch (error) {
      setSedangKeluar(false);
      toast({ message: pesanError(error), variant: 'error' });
    }
  };

  return (
    <BreadcrumbContext.Provider value={setCrumbs}>
      <AppShell
        role={profile.role}
        userName={profile.nama}
        breadcrumbs={crumbs}
        onLogout={() => setDialogKeluar(true)}
        onMenuAction={(key) => {
          if (key === 'reset-demo') setDialogReset(true);
        }}
      >
        <Outlet />
      </AppShell>
      <Dialog
        open={dialogKeluar}
        onOpenChange={setDialogKeluar}
        title={MSG_04_JUDUL}
        description={MSG_04_ISI}
        confirmLabel="Keluar"
        onConfirm={() => void keluarSekarang()}
        confirmDisabled={sedangKeluar}
      />
      {profile.role === 'admin' && (
        <ResetDemoDialog open={dialogReset} onOpenChange={setDialogReset} />
      )}
    </BreadcrumbContext.Provider>
  );
}
