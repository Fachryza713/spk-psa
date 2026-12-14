import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Banner } from '@/components/ui/Banner';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Select } from '@/components/ui/Select';
import { useToast } from '@/components/ui/toast-context';
import { pindahDokter, type PasienRingkas } from '@/lib/db/pasien';
import type { DokterDenganPasien } from '@/lib/db/users';
import { idPesan, pesanError } from '@/lib/errors';
import { MSG_27, MSG_30, msg31 } from '@/lib/pesan';
import { KUNCI_DOKTER, KUNCI_PASIEN } from './kunci';

export interface PindahDokterDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Pasien yang dipindahkan. Tetap diisi selama animasi tutup. */
  pasien: PasienRingkas | null;
  dokter: DokterDenganPasien[];
}

/**
 * Dialog Pindahkan dokter (FSD §5.3, Figma 8:1171). Pemindahan lewat RPC `pindah_dokter`,
 * yang juga mencatat `log_pindah_dokter`; `pasien.dokter_id` tidak pernah diubah langsung.
 * BR-06: pasien berhasil atau gagal tidak dapat dipindahkan; tabel tidak menawarkan aksi ini
 * untuk mereka, dan RPC tetap menolaknya (MSG-52) jika status berubah setelah tabel dimuat. Beri
 * `key` baru setiap kali dibuka supaya pilihan dan pesan error mulai dari kosong.
 */
export function PindahDokterDialog({
  open,
  onOpenChange,
  pasien,
  dokter,
}: PindahDokterDialogProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [tujuan, setTujuan] = useState('');
  const [error, setError] = useState<string | undefined>();

  const pilihan = dokter
    .filter((d) => d.id !== pasien?.dokter_id)
    .map((d) => ({ value: d.id, label: d.nama }));

  const mutasi = useMutation({
    mutationFn: (args: { pasien: PasienRingkas; dokterId: string }) =>
      pindahDokter(args.pasien.id, args.dokterId),
    onSettled: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN }),
        queryClient.invalidateQueries({ queryKey: KUNCI_DOKTER }),
      ]),
    onSuccess: (_, { pasien: p, dokterId }) => {
      const nama = dokter.find((d) => d.id === dokterId)?.nama ?? '';
      onOpenChange(false);
      toast({ message: msg31(p.nama, nama), variant: 'success' });
    },
    onError: (e) => {
      toast({ message: pesanError(e), variant: 'error' });
      // MSG-52: pasien sudah selesai (misalnya diubah di tab lain). Dialog ditutup; daftar pasien
      // dimuat ulang di onSettled sehingga barisnya menampilkan "Tidak dapat dipindah".
      if (idPesan(e) === 'MSG-52') onOpenChange(false);
    },
  });

  const pindahkan = () => {
    if (!pasien) return;
    if (!tujuan) {
      setError(MSG_27);
      return;
    }
    mutasi.mutate({ pasien, dokterId: tujuan });
  };

  return (
    <Dialog
      open={open}
      onOpenChange={(buka) => !mutasi.isPending && onOpenChange(buka)}
      size="form"
      title={pasien ? `Pindahkan ${pasien.nama} ke dokter lain?` : ''}
      confirmLabel="Pindahkan"
      onConfirm={pindahkan}
      confirmDisabled={mutasi.isPending}
    >
      {pasien && (
        <div className="flex flex-col gap-4">
          <dl className="flex gap-6 rounded-sm bg-surface-muted px-4 py-3">
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-ink-muted">No. RM</dt>
              <dd className="font-mono text-code text-ink">{pasien.no_rm}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-ink-muted">Gigi</dt>
              <dd className="text-body-strong text-ink">{pasien.gigi}</dd>
            </div>
            <div className="flex flex-col gap-0.5">
              <dt className="text-caption text-ink-muted">Dokter sekarang</dt>
              <dd className="text-body-strong text-ink">{pasien.dokter_nama}</dd>
            </div>
          </dl>
          <Field label="Dokter tujuan" required error={error}>
            <Select
              placeholder="Pilih dokter"
              options={pilihan}
              value={tujuan}
              onChange={(e) => {
                setTujuan(e.target.value);
                if (e.target.value) setError(undefined);
              }}
            />
          </Field>
          <Banner variant="info" size="sm" role="note">
            {MSG_30}
          </Banner>
        </div>
      )}
    </Dialog>
  );
}
