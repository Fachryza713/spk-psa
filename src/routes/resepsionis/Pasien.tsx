import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { ArrowLeftRight, Search, SearchX, UserPlus, UsersRound } from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { SkeletonTabel } from '@/components/ui/Skeleton';
import { PageHeader } from '@/components/layout/PageHeader';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { EmptyState } from '@/components/ui/EmptyState';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { LABEL_STATUS } from '@/components/ui/status-label';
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
import { KUNCI_DOKTER, KUNCI_JUMLAH_PASIEN, kunciDataPasien } from '@/features/resepsionis/kunci';
import { PindahDokterDialog } from '@/features/resepsionis/PindahDokterDialog';
import { bolehDipindah, TEKS_TIDAK_DAPAT_DIPINDAH } from '@/features/resepsionis/pindah';
import { cn } from '@/lib/cn';
import {
  hitungPasien,
  listDataPasien,
  type FilterPasien,
  type PasienRingkas,
} from '@/lib/db/pasien';
import { listDokterDenganPasien } from '@/lib/db/users';
import { pesanError } from '@/lib/errors';
import { formatTerdaftar, formatUmurJenisKelamin } from '@/lib/format';
import type { StatusPasien } from '@/types';

/** Jeda pencarian setelah berhenti mengetik (FSD §5.1). */
const DEBOUNCE_CARI_MS = 200;
/** Lama sorotan baris pasien yang baru didaftarkan (Figma 20:8452). */
const LAMA_SOROT_MS = 2000;
const RUTE_DAFTAR = '/resepsionis/pasien/baru';

const STATUS = Object.keys(LABEL_STATUS) as StatusPasien[];

function bacaFilter(params: URLSearchParams): FilterPasien {
  const filter: FilterPasien = {};
  const q = params.get('q')?.trim();
  const dokter = params.get('dokter');
  const status = params.get('status');
  if (q) filter.q = q;
  if (dokter) filter.dokter = dokter;
  if (status && (STATUS as string[]).includes(status)) filter.status = status as StatusPasien;
  return filter;
}

function gabung(kata: string[]): string {
  if (kata.length <= 1) return kata.join('');
  return `${kata.slice(0, -1).join(', ')} dan ${kata.at(-1) ?? ''}`;
}

/** Subjudul jumlah data (§B11.2, Figma 8:645, 25:16989, 25:17197). */
function subjudul(jumlah: number, total: number | undefined, filter: FilterPasien): string {
  const { q, dokter, status } = filter;
  if (!q && !dokter && !status) return `${jumlah} pasien terdaftar`;
  const dari = total === undefined ? '' : ` dari ${total} pasien`;
  if (q && !dokter && !status) return `${jumlah} hasil untuk “${q}”${dari}`;
  const aktif = [q && 'pencarian', dokter && 'dokter', status && 'status'].filter(
    (k): k is string => Boolean(k),
  );
  return `${jumlah}${dari || ' pasien'} · filter ${gabung(aktif)} aktif`;
}

/**
 * Data pasien untuk resepsionis (FSD §5.1, Figma 8:645). Cari, filter dokter, dan filter
 * status disimpan di query string dan dijalankan di query Supabase. Tidak menampilkan data
 * perawatan; aksi satu-satunya adalah pindah dokter (FSD §5.3), kecuali untuk pasien berhasil atau
 * gagal (BR-06).
 */
export function DataPasien() {
  useBreadcrumbs([{ label: 'Data pasien' }]);
  const navigate = useNavigate();
  const location = useLocation();
  const [params, setParams] = useSearchParams();
  const filter = bacaFilter(params);
  const adaFilter = Boolean(filter.q || filter.dokter || filter.status);

  const daftar = useQuery({
    queryKey: kunciDataPasien(filter),
    queryFn: () => listDataPasien(filter),
    placeholderData: keepPreviousData,
  });
  const total = useQuery({ queryKey: KUNCI_JUMLAH_PASIEN, queryFn: hitungPasien });
  const dokter = useQuery({ queryKey: KUNCI_DOKTER, queryFn: listDokterDenganPasien });

  // ---- Pencarian dengan debounce, disinkronkan ke ?q= ----
  const qUrl = params.get('q') ?? '';
  const [cari, setCari] = useState(qUrl);
  // ?q= terakhir yang ditulis halaman ini. Perubahan dari luar (Hapus filter, tombol Back)
  // disalin ke kolom cari; perubahan sendiri tidak, supaya ketikan baru tidak tertimpa.
  const [qDitulis, setQDitulis] = useState(qUrl);
  const [qSebelum, setQSebelum] = useState(qUrl);
  if (qUrl !== qSebelum) {
    setQSebelum(qUrl);
    if (qUrl !== qDitulis) {
      setQDitulis(qUrl);
      setCari(qUrl);
    }
  }

  const ubahParam = useCallback(
    (kunci: 'q' | 'dokter' | 'status', nilai: string) => {
      setParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (nilai) next.set(kunci, nilai);
          else next.delete(kunci);
          return next;
        },
        { replace: true },
      );
    },
    [setParams],
  );

  useEffect(() => {
    const nilai = cari.trim();
    if (nilai === qUrl.trim()) return;
    const timer = window.setTimeout(() => {
      setQDitulis(nilai);
      ubahParam('q', nilai);
    }, DEBOUNCE_CARI_MS);
    return () => window.clearTimeout(timer);
  }, [cari, qUrl, ubahParam]);

  const hapusFilter = () => {
    setQDitulis('');
    setCari('');
    setParams(new URLSearchParams(), { replace: true });
  };

  // ---- Sorotan pasien baru dari halaman Daftarkan pasien ----
  const [sorotId, setSorotId] = useState<string | null>(
    () => (location.state as { sorotId?: string } | null)?.sorotId ?? null,
  );
  useEffect(() => {
    // Hapus state riwayat supaya refresh tidak menyorot lagi.
    if (location.state) navigate(location, { replace: true, state: null });
  }, [location, navigate]);
  const barisSorotAda = daftar.data?.some((p) => p.id === sorotId) ?? false;
  useEffect(() => {
    if (!barisSorotAda) return;
    const timer = window.setTimeout(() => setSorotId(null), LAMA_SOROT_MS);
    return () => window.clearTimeout(timer);
  }, [barisSorotAda]);

  // ---- Pindah dokter ----
  const [target, setTarget] = useState<PasienRingkas | null>(null);
  const [dialogPindah, setDialogPindah] = useState(false);
  const [bukaKe, setBukaKe] = useState(0);

  const daftarkan = () => navigate(RUTE_DAFTAR);
  const pasien = daftar.data ?? [];
  const opsiDokter = (dokter.data ?? []).map((d) => ({ value: d.id, label: `Dokter: ${d.nama}` }));
  const opsiStatus = STATUS.map((s) => ({ value: s, label: `Status: ${LABEL_STATUS[s]}` }));

  const kosong = () => {
    if (!adaFilter) {
      return (
        <EmptyState
          icon={UsersRound}
          title="Belum ada pasien terdaftar"
          description="Pasien yang didaftarkan akan tampil di sini."
          action={
            <Button iconLeft={<UserPlus aria-hidden="true" />} onClick={daftarkan}>
              Daftarkan pasien
            </Button>
          }
        />
      );
    }
    if (filter.q && !filter.dokter && !filter.status) {
      return (
        <EmptyState
          icon={Search}
          title={`Tidak ada pasien dengan nama atau no. RM “${filter.q}”`}
          description="Periksa ejaan atau cari dengan no. RM. Jika ini kunjungan pertama, daftarkan sebagai pasien baru."
          action={
            <div className="flex gap-3">
              <Button variant="secondary" onClick={hapusFilter}>
                Hapus pencarian
              </Button>
              <Button onClick={daftarkan}>Daftarkan pasien</Button>
            </div>
          }
        />
      );
    }
    return (
      <EmptyState
        icon={SearchX}
        title="Tidak ada pasien yang cocok dengan pencarian."
        action={
          <Button variant="ghost" onClick={hapusFilter}>
            Hapus filter
          </Button>
        }
      />
    );
  };

  return (
    <>
      <PageHeader
        title="Data pasien"
        subtitle={daftar.data ? subjudul(pasien.length, total.data, filter) : undefined}
        actions={
          <Button iconLeft={<UserPlus aria-hidden="true" />} onClick={daftarkan}>
            Daftarkan pasien
          </Button>
        }
      />

      <div className="flex flex-col gap-6">
        <div role="search" className="flex items-center gap-3">
          <Input
            type="search"
            aria-label="Cari nama atau no. RM"
            placeholder="Cari nama atau no. RM"
            iconLeft={<Search aria-hidden="true" />}
            value={cari}
            onChange={(e) => setCari(e.target.value)}
            className={cn('w-[360px]', cari.trim() && '[&_input]:border-primary')}
          />
          <Select
            aria-label="Filter dokter"
            placeholder="Dokter: Semua"
            options={opsiDokter}
            value={filter.dokter ?? ''}
            onChange={(e) => ubahParam('dokter', e.target.value)}
            className={cn('w-[220px]', filter.dokter && '[&_select]:border-primary')}
          />
          <Select
            aria-label="Filter status"
            placeholder="Status: Semua"
            options={opsiStatus}
            value={filter.status ?? ''}
            onChange={(e) => ubahParam('status', e.target.value)}
            className={cn('w-[220px]', filter.status && '[&_select]:border-primary')}
          />
          {(filter.dokter || filter.status) && (
            <Button variant="ghost" onClick={hapusFilter}>
              Hapus filter
            </Button>
          )}
        </div>

        {daftar.isPending ? (
          <SkeletonTabel
            label="Memuat data pasien…"
            kolom={[
              { judul: 'No. RM', className: 'w-[150px]' },
              { judul: 'Nama' },
              { judul: 'Gigi', className: 'w-[72px]' },
              { judul: 'Dokter', className: 'w-[190px]' },
              { judul: 'Status', className: 'w-[180px]' },
              { judul: 'Terdaftar', className: 'w-[120px]' },
              { judul: <span className="sr-only">Aksi</span>, className: 'w-[140px]' },
            ]}
          />
        ) : daftar.isError ? (
          <Banner variant="error">
            {pesanError(daftar.error)}{' '}
            <button
              type="button"
              className="font-semibold underline"
              onClick={() => void daftar.refetch()}
            >
              Coba lagi
            </button>
          </Banner>
        ) : (
          <Table caption="Data pasien">
            <TableHeader>
              <tr>
                <TableHead className="w-[150px]">No. RM</TableHead>
                <TableHead>Nama</TableHead>
                <TableHead className="w-[72px]">Gigi</TableHead>
                <TableHead className="w-[190px]">Dokter</TableHead>
                <TableHead className="w-[180px]">Status</TableHead>
                <TableHead className="w-[120px]">Terdaftar</TableHead>
                <TableHead className="w-[140px]">
                  <span className="sr-only">Aksi</span>
                </TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {pasien.map((p) => (
                <TableRow
                  key={p.id}
                  data-sorot={p.id === sorotId || undefined}
                  className={cn(
                    'h-14',
                    p.id === sorotId && 'bg-primary-soft hover:bg-primary-soft',
                  )}
                >
                  <TableCell className="font-mono text-code">{p.no_rm}</TableCell>
                  <TableCell>
                    <span className="flex flex-col gap-0.5">
                      <span className="text-body-strong">{p.nama}</span>
                      <span className="text-caption text-ink-muted">
                        {formatUmurJenisKelamin(p.umur, p.jenis_kelamin)}
                      </span>
                    </span>
                  </TableCell>
                  <TableCell>{p.gigi}</TableCell>
                  <TableCell>{p.dokter_nama}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell className="text-ink-muted">{formatTerdaftar(p.created_at)}</TableCell>
                  <TableCell>
                    <TableActions>
                      {bolehDipindah(p.status) ? (
                        <Button
                          variant="ghost"
                          size="sm"
                          iconLeft={<ArrowLeftRight aria-hidden="true" />}
                          aria-label={`Pindahkan ${p.nama} ke dokter lain`}
                          onClick={() => {
                            setTarget(p);
                            setBukaKe((n) => n + 1);
                            setDialogPindah(true);
                          }}
                        >
                          Pindahkan
                        </Button>
                      ) : (
                        // BR-06, Figma 8:645 (file asli): teks 12 px Regular `ink-subtle`.
                        <span className="whitespace-nowrap text-caption text-ink-subtle">
                          {TEKS_TIDAK_DAPAT_DIPINDAH}
                        </span>
                      )}
                    </TableActions>
                  </TableCell>
                </TableRow>
              ))}
              {pasien.length === 0 && <TableEmpty colSpan={7}>{kosong()}</TableEmpty>}
            </TableBody>
          </Table>
        )}
      </div>

      <PindahDokterDialog
        key={bukaKe}
        open={dialogPindah}
        onOpenChange={setDialogPindah}
        pasien={target}
        dokter={dokter.data ?? []}
      />
    </>
  );
}
