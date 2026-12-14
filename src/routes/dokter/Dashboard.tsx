import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Activity,
  CalendarClock,
  CircleCheck,
  RotateCw,
  UserPlus,
  type LucideIcon,
} from 'lucide-react';
import { useId, useMemo, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Memuat, Skeleton } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { CodeChip } from '@/components/ui/CodeChip';
import { EmptyState } from '@/components/ui/EmptyState';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/auth-context';
import {
  bacaTab,
  inisial,
  jumlahPerluDitangani,
  kelompokkanPasien,
  LABEL_TAB,
  namaSapaan,
  TAB_DASHBOARD,
  tabDefault,
  waktuSapaan,
  type TabDashboard,
} from '@/features/dokter/dashboard';
import { KUNCI_DASHBOARD } from '@/features/dokter/kunci';
import { KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import { hasilPemicuKontrol, labelOpsi, NODES, TINDAKAN } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import { mulaiPerawatan } from '@/lib/db/kasus';
import { listPasienDokter, type PasienDashboard } from '@/lib/db/pasien';
import { pesanError } from '@/lib/errors';
import {
  formatJarakTanggal,
  formatRelatif,
  formatTanggalPanjang,
  formatTanggalSingkat,
  selisihHari,
} from '@/lib/format';
import type { NodeId } from '@/types';

const KOSONG: Record<TabDashboard, { icon: LucideIcon; keterangan: string }> = {
  baru: {
    icon: UserPlus,
    keterangan: 'Pasien yang didaftarkan resepsionis untuk Anda akan tampil di sini.',
  },
  dalam_perawatan: {
    icon: Activity,
    keterangan: 'Pasien yang perawatannya sudah dimulai akan tampil di sini.',
  },
  menunggu_kontrol: {
    icon: CalendarClock,
    keterangan: 'Pasien dengan jadwal kontrol paska 1 minggu atau 6 bulan akan tampil di sini.',
  },
  selesai: {
    icon: CircleCheck,
    keterangan: 'Pasien dengan hasil PSA berhasil atau gagal akan tampil di sini.',
  },
};

const rutePerawatan = (id: string) => `/dokter/pasien/${id}/perawatan`;
const ruteHasil = (id: string) => `/dokter/pasien/${id}/hasil`;

function isNode(node: string | null | undefined): node is NodeId {
  return Boolean(node && node in NODES);
}

/**
 * Dashboard pasien dokter (FSD §6, Figma 9:1150, 25:16838). Satu query v_pasien (RLS: hanya
 * pasien dokter ini), dikelompokkan di klien. Tab aktif di `?tab=`. Data dimuat ulang saat
 * jendela kembali fokus, tanpa notifikasi push atau realtime (solicited advice, SRS C-03).
 */
export function Dashboard() {
  useBreadcrumbs([{ label: 'Dashboard pasien' }]);
  const { profile } = useAuth();
  const [params, setParams] = useSearchParams();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const daftar = useQuery({
    queryKey: KUNCI_DASHBOARD,
    queryFn: listPasienDokter,
    refetchOnWindowFocus: 'always',
  });
  // Satu sumber angka: kartu ringkasan, label tab, isi tab, dan subjudul "{n} pasien perlu
  // ditangani" semuanya dari `kelompok`. Pindah tab atau klik kartu hanya mengubah ?tab=.
  const kelompok = useMemo(() => kelompokkanPasien(daftar.data ?? []), [daftar.data]);
  const tab = bacaTab(params.get('tab')) ?? tabDefault(kelompok);

  const pilihTab = (nilai: string) => {
    const t = bacaTab(nilai);
    if (!t) return;
    setParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.set('tab', t);
        return next;
      },
      { replace: true },
    );
  };

  const mulai = useMutation({
    mutationFn: (pasienId: string) => mulaiPerawatan(pasienId),
    onSuccess: async (_kasus, pasienId) => {
      await queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
      navigate(rutePerawatan(pasienId));
    },
    onError: (error) => toast({ message: pesanError(error), variant: 'error' }),
  });

  const now = new Date();
  const sapaan = `Selamat ${waktuSapaan(now.getHours())}, ${namaSapaan(profile?.nama ?? '')}`;
  const perlu = jumlahPerluDitangani(kelompok);
  const subjudul = daftar.data
    ? `${formatTanggalPanjang(now)} · ${perlu} pasien perlu ditangani`
    : formatTanggalPanjang(now);

  const aksi = (p: PasienDashboard, utama: boolean): ReactNode => {
    const variant = utama ? 'primary' : 'secondary';
    switch (tab) {
      case 'baru':
        return (
          <Button variant={variant} disabled={mulai.isPending} onClick={() => mulai.mutate(p.id)}>
            Mulai perawatan
          </Button>
        );
      case 'dalam_perawatan':
        return (
          <Button variant={variant} onClick={() => navigate(rutePerawatan(p.id))}>
            Lanjutkan dari {p.current_node}
          </Button>
        );
      case 'menunggu_kontrol':
        return (
          <Button variant={variant} onClick={() => navigate(rutePerawatan(p.id))}>
            Buka kontrol
          </Button>
        );
      case 'selesai':
        return (
          <Button variant={variant} onClick={() => navigate(ruteHasil(p.id))}>
            Lihat hasil
          </Button>
        );
    }
  };

  const keterangan = (p: PasienDashboard): ReactNode => {
    switch (tab) {
      case 'baru':
        return <KeteranganBaru p={p} now={now} />;
      case 'dalam_perawatan':
        return <KeteranganPerawatan p={p} now={now} />;
      case 'menunggu_kontrol':
        return <KeteranganKontrol p={p} now={now} />;
      case 'selesai':
        return <KeteranganSelesai p={p} />;
    }
  };

  return (
    <>
      <PageHeader title={sapaan} subtitle={subjudul} />

      {daftar.isPending ? (
        <SkeletonDashboard />
      ) : daftar.isError ? (
        <div className="flex flex-col items-start gap-4">
          <Banner variant="error">{pesanError(daftar.error)}</Banner>
          <Button
            variant="secondary"
            iconLeft={<RotateCw aria-hidden="true" strokeWidth={1.75} />}
            onClick={() => void daftar.refetch()}
          >
            Coba lagi
          </Button>
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          <div role="group" aria-label="Ringkasan pasien" className="grid grid-cols-4 gap-4">
            {TAB_DASHBOARD.map((t) => (
              <StatCard
                key={t}
                label={LABEL_TAB[t]}
                value={kelompok[t].length}
                notify={t === 'baru' && kelompok.baru.length > 0}
                notifyLabel="Ada pasien baru"
                active={tab === t}
                aria-pressed={tab === t}
                onClick={() => pilihTab(t)}
              />
            ))}
          </div>

          <Tabs
            value={tab}
            onValueChange={pilihTab}
            className="overflow-hidden rounded-md border border-border bg-surface shadow-card"
          >
            <TabsList aria-label="Kelompok pasien" className="px-3">
              {TAB_DASHBOARD.map((t) => (
                <TabsTrigger key={t} value={t} count={kelompok[t].length}>
                  {LABEL_TAB[t]}
                </TabsTrigger>
              ))}
            </TabsList>
            {TAB_DASHBOARD.map((t) => (
              <TabsContent key={t} value={t} padded={false}>
                {kelompok[t].length === 0 ? (
                  <EmptyState
                    icon={KOSONG[t].icon}
                    title="Tidak ada pasien di kategori ini"
                    description={KOSONG[t].keterangan}
                  />
                ) : (
                  <ul aria-label={LABEL_TAB[t]} className="divide-y divide-border">
                    {kelompok[t].map((p, i) => (
                      <BarisPasien key={p.id} p={p} aksi={aksi(p, i === 0)}>
                        {keterangan(p)}
                      </BarisPasien>
                    ))}
                  </ul>
                )}
              </TabsContent>
            ))}
          </Tabs>
        </div>
      )}
    </>
  );
}

// ---------------------------------------------------------------------------
// Kerangka loading: empat kartu ringkasan dan daftar pasien (§A7)
// ---------------------------------------------------------------------------

function SkeletonDashboard() {
  return (
    <Memuat label="Memuat daftar pasien…" className="flex flex-col gap-6">
      <div className="grid grid-cols-4 gap-4">
        {TAB_DASHBOARD.map((t) => (
          <div key={t} className="rounded-md border border-border bg-surface p-4 shadow-card">
            <Skeleton className="h-4 w-1/2" />
            <Skeleton className="mt-3 h-8 w-10" />
          </div>
        ))}
      </div>
      <div className="overflow-hidden rounded-md border border-border bg-surface shadow-card">
        <div className="flex gap-6 border-b border-border px-5 py-4">
          {TAB_DASHBOARD.map((t) => (
            <Skeleton key={t} className="h-4 w-24" />
          ))}
        </div>
        <ul className="divide-y divide-border">
          {[0, 1, 2].map((i) => (
            <li key={i} className="flex items-center gap-6 px-5 py-4">
              <Skeleton className="size-10 rounded-full" />
              <div className="flex-1 space-y-2">
                <Skeleton className="h-4 w-48" />
                <Skeleton className="h-3 w-72" />
              </div>
              <Skeleton className="h-10 w-36 rounded-md" />
            </li>
          ))}
        </ul>
      </div>
    </Memuat>
  );
}

// ---------------------------------------------------------------------------
// Baris pasien (Figma 9:1236, 25:16858)
// ---------------------------------------------------------------------------

function BarisPasien({
  p,
  aksi,
  children,
}: {
  p: PasienDashboard;
  aksi: ReactNode;
  children: ReactNode;
}) {
  const idNama = useId();
  return (
    <li aria-labelledby={idNama} className="flex items-center gap-6 px-5 py-4">
      <span
        aria-hidden="true"
        className="flex size-11 shrink-0 items-center justify-center rounded-full bg-surface-muted text-label-strong text-ink-muted"
      >
        {inisial(p.nama)}
      </span>
      <div className="flex w-60 shrink-0 flex-col gap-0.5">
        <p id={idNama} className="truncate text-body-strong text-ink">
          {p.nama}
        </p>
        <p className="flex items-center gap-2 text-label text-ink-muted">
          <span className="font-mono text-code">{p.no_rm}</span>
          <span>Gigi {p.gigi}</span>
        </p>
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1">{children}</div>
      <div className="shrink-0">{aksi}</div>
    </li>
  );
}

function Info({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <p className={cn('flex min-w-0 items-center gap-1.5 text-label text-ink-muted', className)}>
      {children}
    </p>
  );
}

function KeteranganBaru({ p, now }: { p: PasienDashboard; now: Date }) {
  const keluhan = p.keluhan?.trim();
  return (
    <>
      <Info>
        {keluhan ? (
          <span className="truncate text-ink" title={keluhan}>
            {keluhan}
          </span>
        ) : (
          <span>Keluhan tidak dicatat</span>
        )}
      </Info>
      <Info>Didaftarkan {formatRelatif(p.created_at, now)}</Info>
    </>
  );
}

function KeteranganPerawatan({ p, now }: { p: PasienDashboard; now: Date }) {
  const node = p.langkah_terakhir_node_id;
  const t = p.langkah_terakhir_tindakan_id;
  const tindakan = t ? TINDAKAN[t] : undefined;
  const bagian = [
    p.siklus != null && `Siklus ${p.siklus}`,
    p.kunjungan_ke != null && `Kunjungan ${p.kunjungan_ke}`,
    p.jalur && `Jalur ${labelOpsi('P05', 'jalur', p.jalur).toLowerCase()}`,
  ].filter(Boolean);
  return (
    <>
      <Info>
        <span>Terakhir:</span>
        {node && <CodeChip kode={node} title={`${node} ${NODES[node].nama}`} />}
        {tindakan && (
          <>
            <CodeChip kode={tindakan.id} title={`${tindakan.id} ${tindakan.nama}`} />
            <span className="truncate text-ink">{tindakan.nama}</span>
          </>
        )}
        {p.langkah_terakhir_at && (
          <span className="whitespace-nowrap">· {formatRelatif(p.langkah_terakhir_at, now)}</span>
        )}
      </Info>
      <Info>{bagian.join(' · ')}</Info>
    </>
  );
}

function KeteranganKontrol({ p, now }: { p: PasienDashboard; now: Date }) {
  const node = isNode(p.current_node) ? p.current_node : null;
  const jadwal = p.jadwal_kontrol ?? null;
  // BR-07: informasi jadwal administratif, bukan saran klinis (C-03).
  const lewat = jadwal !== null && selisihHari(jadwal, now) < 0;
  const pemicu = node ? hasilPemicuKontrol(node) : undefined;
  const bagian = [
    p.siklus != null && `Siklus ${p.siklus}`,
    pemicu &&
      (p.langkah_terakhir_at
        ? `${pemicu} pada ${formatTanggalSingkat(p.langkah_terakhir_at)}`
        : pemicu),
  ].filter(Boolean);
  return (
    <>
      <Info>
        {node && (
          <Badge tone="info" icon={CalendarClock}>
            {NODES[node].nama}
          </Badge>
        )}
        {jadwal ? (
          <>
            <span className={cn('whitespace-nowrap', lewat ? 'text-danger' : 'text-ink')}>
              {formatTanggalSingkat(jadwal)}
            </span>
            {lewat ? (
              <span className="whitespace-nowrap font-bold text-danger">
                · Lewat jadwal {-selisihHari(jadwal, now)} hari
              </span>
            ) : (
              <span className="whitespace-nowrap">· {formatJarakTanggal(jadwal, now)}</span>
            )}
          </>
        ) : (
          <span>Jadwal belum diatur</span>
        )}
      </Info>
      <Info>{bagian.join(' · ')}</Info>
    </>
  );
}

function KeteranganSelesai({ p }: { p: PasienDashboard }) {
  const bagian = [
    p.siklus != null && `Siklus ${p.siklus}`,
    p.kunjungan_ke != null && `${p.kunjungan_ke} kunjungan`,
  ].filter(Boolean);
  return (
    <>
      <Info>
        {(p.status === 'berhasil' || p.status === 'gagal') && <StatusBadge status={p.status} />}
        {p.kasus_selesai && (
          <span className="whitespace-nowrap text-ink">
            Selesai {formatTanggalSingkat(p.kasus_selesai)}
          </span>
        )}
      </Info>
      <Info>{bagian.join(' · ')}</Info>
    </>
  );
}
