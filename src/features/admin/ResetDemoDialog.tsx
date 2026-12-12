import { useQueryClient } from '@tanstack/react-query';
import { RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/auth-context';
import { resetDemo } from '@/lib/db/admin';
import { pesanError } from '@/lib/errors';
import { MSG_20_ISI, MSG_20_JUDUL, MSG_21 } from '@/lib/pesan';

export interface ResetDemoDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

/**
 * Reset data demo (FSD §4.4, Figma 20:7875): dialog MSG-20 → Edge Function reset-demo →
 * keluar → /login + toast MSG-21. Semua akun dibuat ulang, jadi sesi ini tidak berlaku lagi.
 */
export function ResetDemoDialog({ open, onOpenChange }: ResetDemoDialogProps) {
  const { logout } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [berjalan, setBerjalan] = useState(false);

  const reset = async () => {
    setBerjalan(true);
    try {
      await resetDemo();
    } catch (error) {
      setBerjalan(false);
      toast({ message: pesanError(error), variant: 'error' });
      return;
    }
    // User Auth lama sudah dihapus server; signOut lokal tetap membersihkan sesi tersimpan.
    // RequireRole lalu mengarahkan ke /login.
    await logout().catch(() => undefined);
    queryClient.clear();
    toast({ message: MSG_21, variant: 'success' });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(buka) => !berjalan && onOpenChange(buka)}
      variant="danger"
      icon={RotateCcw}
      title={MSG_20_JUDUL}
      description={MSG_20_ISI}
      confirmLabel={berjalan ? 'Mereset…' : 'Reset data'}
      confirmIcon={<RotateCcw aria-hidden="true" />}
      onConfirm={() => void reset()}
      confirmDisabled={berjalan}
    />
  );
}
