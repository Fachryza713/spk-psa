import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Info, Plus, Trash2, UsersRound } from 'lucide-react';
import { useEffect, useState } from 'react';
import { SkeletonTabel } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { Tooltip } from '@/components/ui/Tooltip';
import { useToast } from '@/components/ui/toast-context';
import { KUNCI_USERS } from '@/features/admin/kunci';
import { TambahUserSheet } from '@/features/admin/TambahUserSheet';
import { cn } from '@/lib/cn';
import { AdminError, hapusUser } from '@/lib/db/admin';
import { listUsersDenganPasien, type UserDenganPasien } from '@/lib/db/users';
import { pesanError } from '@/lib/errors';
import { formatTanggalSingkat } from '@/lib/format';
import { msg17Judul, MSG_17_ISI, msg18Judul, MSG_18_ISI, msg19 } from '@/lib/pesan';
import { ROLE_LABEL } from '@/types/role';

/** Lama sorotan baris user baru (FSD §4.2 langkah 3). */
const LAMA_SOROT_MS = 2000;

/**
 * Manajemen user untuk admin (FSD §4.1–4.3, Figma 7:254). Tambah lewat sheet, hapus lewat
 * dialog. Tambah dan hapus memanggil Edge Function admin-users.
 */
export function Users() {
  useBreadcrumbs([{ label: 'Manajemen user' }]);
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const users = useQuery({ queryKey: KUNCI_USERS, queryFn: listUsersDenganPasien });

  const [sheetTerbuka, setSheetTerbuka] = useState(false);
  const [sorotId, setSorotId] = useState<string | null>(null);
  // Target dan jumlah pasien tetap disimpan saat dialog ditutup, supaya teks tidak berubah
  // selama animasi tutup.
  const [target, setTarget] = useState<UserDenganPasien | null>(null);
  const [jumlahPasien, setJumlahPasien] = useState(0);
  const [dialog, setDialog] = useState<'konfirmasi' | 'tolak' | null>(null);

  const barisSorotAda = users.data?.some((u) => u.id === sorotId) ?? false;
  useEffect(() => {
    if (!barisSorotAda) return;
    const timer = window.setTimeout(() => setSorotId(null), LAMA_SOROT_MS);
    return () => window.clearTimeout(timer);
  }, [barisSorotAda]);

  const mutasiHapus = useMutation({
    mutationFn: (user: UserDenganPasien) => hapusUser(user.id),
    onSettled: () => queryClient.invalidateQueries({ queryKey: KUNCI_USERS }),
    onSuccess: (_, user) => {
      setDialog(null);
      toast({ message: msg19(user.nama), variant: 'success' });
    },
    onError: (error) => {
      // Pasien baru saja didaftarkan ke dokter ini: tampilkan MSG-17 dengan jumlah dari server.
      if (error instanceof AdminError && error.kode === 'dokter_punya_pasien') {
        setJumlahPasien(error.jumlah ?? 0);
        setDialog('tolak');
        return;
      }
      setDialog(null);
      toast({ message: pesanError(error), variant: 'error' });
    },
  });

  const mintaHapus = (user: UserDenganPasien) => {
    setTarget(user);
    setJumlahPasien(user.jumlahPasien);
    // BR-04: dokter yang masih punya pasien tidak bisa dihapus.
    setDialog(user.role === 'dokter' && user.jumlahPasien > 0 ? 'tolak' : 'konfirmasi');
  };

  const tutupDialog = (buka: boolean) => {
    if (!buka && !mutasiHapus.isPending) setDialog(null);
  };

  const daftar = users.data ?? [];

  return (
    <>
      <PageHeader
        title="Manajemen user"
        subtitle={users.data ? `${daftar.length} user terdaftar` : undefined}
        actions={
          <Button iconLeft={<Plus aria-hidden="true" />} onClick={() => setSheetTerbuka(true)}>
            Tambah user
          </Button>
        }
      />

      {users.isPending ? (
        <SkeletonTabel
          label="Memuat daftar user…"
          kolom={[
            { judul: 'Nama' },
            { judul: 'Username', className: 'w-[180px]' },
            { judul: 'Peran', className: 'w-[200px]' },
            { judul: 'Pasien aktif', className: 'w-[120px]' },
            { judul: 'Dibuat', className: 'w-[140px]' },
            { judul: <span className="sr-only">Aksi</span>, className: 'w-16' },
          ]}
        />
      ) : users.isError ? (
        <Banner variant="error">
          {pesanError(users.error)}{' '}
          <button
            type="button"
            className="font-semibold underline"
            onClick={() => void users.refetch()}
          >
            Coba lagi
          </button>
        </Banner>
      ) : (
        <div className="flex flex-col gap-6">
          <Table caption="Daftar user">
            <TableHeader>
              <tr>
                <TableHead>Nama</TableHead>
                <TableHead className="w-[180px]">Username</TableHead>
                <TableHead className="w-[200px]">Peran</TableHead>
                <TableHead className="w-[120px]">Pasien aktif</TableHead>
                <TableHead className="w-[140px]">Dibuat</TableHead>
                <TableHead className="w-16">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {daftar.map((user) => (
                <TableRow
                  key={user.id}
                  data-sorot={user.id === sorotId || undefined}
                  className={cn(
                    'h-14',
                    user.id === sorotId && 'bg-primary-soft hover:bg-primary-soft',
                  )}
                >
                  <TableCell className="text-body-strong">{user.nama}</TableCell>
                  <TableCell className="font-mono text-code">{user.username}</TableCell>
                  <TableCell>
                    <Badge tone="neutral">{ROLE_LABEL[user.role]}</Badge>
                  </TableCell>
                  <TableCell>{user.role === 'dokter' ? user.pasienAktif : '—'}</TableCell>
                  <TableCell className="text-ink-muted">
                    {formatTanggalSingkat(user.created_at)}
                  </TableCell>
                  <TableCell>
                    {/* BR-03: akun admin tidak bisa dihapus, tombolnya tidak ditampilkan. */}
                    {user.role !== 'admin' && (
                      <TableActions>
                        <Tooltip content="Hapus akun">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-ink-muted"
                            aria-label={`Hapus akun ${user.nama}`}
                            onClick={() => mintaHapus(user)}
                          >
                            <Trash2 aria-hidden="true" strokeWidth={1.75} />
                          </Button>
                        </Tooltip>
                      </TableActions>
                    )}
                  </TableCell>
                </TableRow>
              ))}
              {daftar.every((u) => u.role === 'admin') && (
                <TableEmpty colSpan={6}>
                  <EmptyState icon={UsersRound} title="Belum ada user selain admin" />
                </TableEmpty>
              )}
            </TableBody>
          </Table>
          <p className="flex items-center gap-2 text-caption text-ink-subtle">
            <Info aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
            Akun admin tidak bisa dihapus. Dokter yang masih menangani pasien perlu dipindahkan
            pasiennya oleh resepsionis lebih dulu.
          </p>
        </div>
      )}

      <TambahUserSheet
        open={sheetTerbuka}
        onOpenChange={setSheetTerbuka}
        onDibuat={(user) => setSorotId(user.id)}
      />

      {/* MSG-18 (Figma 7:588): fokus awal di Batal karena varian danger. */}
      <Dialog
        open={dialog === 'konfirmasi'}
        onOpenChange={tutupDialog}
        variant="danger"
        icon={Trash2}
        title={target ? msg18Judul(target.nama, ROLE_LABEL[target.role]) : ''}
        description={MSG_18_ISI}
        confirmLabel="Hapus akun"
        onConfirm={() => target && mutasiHapus.mutate(target)}
        confirmDisabled={mutasiHapus.isPending}
      />

      {/* MSG-17 (Figma 7:694): info tanpa tombol hapus (BR-04). */}
      <Dialog
        open={dialog === 'tolak'}
        onOpenChange={tutupDialog}
        icon={Info}
        title={target ? msg17Judul(target.nama, jumlahPasien) : ''}
        description={MSG_17_ISI}
        footer={<Button onClick={() => setDialog(null)}>Mengerti</Button>}
      />
    </>
  );
}
