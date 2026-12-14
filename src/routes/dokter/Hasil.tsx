import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleX, FileText, Info, RotateCcw } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { SkeletonHalaman } from '@/components/ui/Skeleton';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CodeChip } from '@/components/ui/CodeChip';
import { Dialog } from '@/components/ui/Dialog';
import { useToast } from '@/components/ui/toast-context';
import {
  alasanHasil,
  entriPenentu,
  hitungRingkasan,
  tindakanStatusAkhir,
  type RingkasanHasil,
  type StatusAkhir,
} from '@/features/hasil/summary';
import { kunciKasus, kunciPasien, kunciRiwayat } from '@/features/perawatan/kunci';
import { KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import { TINDAKAN } from '@/knowledge/psa-tree';
import { getKasusPasien, listRiwayat, mulaiSiklusBaru } from '@/lib/db/kasus';
import { getPasien } from '@/lib/db/pasien';
import { cn } from '@/lib/cn';
import { pesanError } from '@/lib/errors';
import { formatTanggalSingkat } from '@/lib/format';
import { MSG_42_ISI, msg42Judul } from '@/lib/pesan';
import type { KasusPSA, PasienView, RiwayatEntry } from '@/types';

const DASHBOARD = { label: 'Dashboard pasien', to: '/dokter' };

/** Hasil akhir PSA (FSD §9.2, FR-HSL-01..03): berhasil (T06) atau gagal (T05) + siklus baru. */
export function Hasil() {
  const { id = '' } = useParams();
  const pasienQ = useQuery({ queryKey: kunciPasien(id), queryFn: () => getPasien(id) });
  const kasusQ = useQuery({ queryKey: kunciKasus(id), queryFn: () => getKasusPasien(id) });
  const riwayatQ = useQuery({ queryKey: kunciRiwayat(id), queryFn: () => listRiwayat(id) });
  useBreadcrumbs([
    DASHBOARD,
    ...(pasienQ.data ? [{ label: pasienQ.data.nama }] : []),
    { label: 'Hasil akhir' },
  ]);

  const gagal = pasienQ.error ?? kasusQ.error ?? riwayatQ.error;
  if (gagal) {
    return (
      <Banner variant="error">
        {pesanError(gagal)}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            void pasienQ.refetch();
            void kasusQ.refetch();
            void riwayatQ.refetch();
          }}
        >
          Coba lagi
        </button>
      </Banner>
    );
  }
  if (!pasienQ.data || kasusQ.data === undefined || !riwayatQ.data) return <SkeletonHalaman />;

  const kasus = kasusQ.data;
  // FSD §9.2: hanya untuk kasus yang sudah selesai; kasus aktif atau belum ada → perawatan.
  if (!kasus || kasus.status === 'aktif') {
    return <Navigate to={`/dokter/pasien/${id}/perawatan`} replace />;
  }
  return (
    <HasilAkhir pasien={pasienQ.data} kasus={kasus} status={kasus.status} riwayat={riwayatQ.data} />
  );
}

interface HasilAkhirProps {
  pasien: PasienView;
  kasus: KasusPSA;
  status: StatusAkhir;
  riwayat: RiwayatEntry[];
}

// Warna per status: berhasil = success, gagal = danger (Figma 16:2216, 16:2329).
const GAYA = {
  berhasil: { ikon: CircleCheck, lingkaran: 'bg-success-soft text-success', teks: 'text-success' },
  gagal: { ikon: CircleX, lingkaran: 'bg-danger-soft text-danger', teks: 'text-danger' },
} as const;

function HasilAkhir({ pasien, kasus, status, riwayat }: HasilAkhirProps) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [dialogSiklus, setDialogSiklus] = useState(false);

  // FSD §9.2: siklus + 1, kembali ke P01 dengan kunjungan terbuka → halaman perawatan.
  const siklusBaru = useMutation({
    mutationFn: () => mulaiSiklusBaru(kasus.id),
    onSuccess: (baru) => {
      queryClient.setQueryData(kunciKasus(pasien.id), baru);
      void queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
      setDialogSiklus(false);
      navigate(`/dokter/pasien/${pasien.id}/perawatan`);
    },
    onError: (error) => {
      setDialogSiklus(false);
      toast({ variant: 'error', message: pesanError(error) });
      // Status mungkin berubah di tempat lain: muat ulang pasien ini dan dashboard (prompt 17).
      void queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
    },
  });

  const ringkasan = hitungRingkasan(kasus, riwayat);
  const tindakan = TINDAKAN[tindakanStatusAkhir(status)];
  const penentu = entriPenentu(riwayat);
  const gaya = GAYA[status];
  const Ikon = gaya.ikon;
  const rekamMedis = `/dokter/pasien/${pasien.id}/rekam-medis`;

  return (
    <div className="mx-auto flex max-w-panel flex-col items-center pt-6 text-center">
      <span
        aria-hidden="true"
        className={cn('flex size-[88px] items-center justify-center rounded-full', gaya.lingkaran)}
      >
        <Ikon strokeWidth={1.75} className="size-14" />
      </span>
      <h1 className="mt-6 text-stat text-ink">
        {status === 'berhasil' ? 'PSA Berhasil' : `PSA Gagal pada siklus ${kasus.siklus}`}
      </h1>
      <p className="mt-2 flex items-center gap-2">
        <CodeChip kode={tindakan.id} title={`${tindakan.id} ${tindakan.nama}`} />
        <span className={cn('text-body-strong', gaya.teks)}>{tindakan.nama}</span>
      </p>
      {penentu && <p className="mt-3 text-body text-ink-muted">{alasanHasil(penentu)}</p>}

      <Ringkasan ringkasan={ringkasan} />
      <DaftarTindakan ringkasan={ringkasan} />

      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {status === 'berhasil' ? (
          <>
            <ButtonLink
              to={rekamMedis}
              iconLeft={<FileText aria-hidden="true" strokeWidth={1.75} />}
            >
              Lihat rekam medis
            </ButtonLink>
            <ButtonLink to="/dokter" variant="primary">
              Kembali ke dashboard
            </ButtonLink>
          </>
        ) : (
          <>
            <ButtonLink to="/dokter" variant="ghost">
              Kembali ke dashboard
            </ButtonLink>
            <ButtonLink
              to={rekamMedis}
              iconLeft={<FileText aria-hidden="true" strokeWidth={1.75} />}
            >
              Lihat rekam medis
            </ButtonLink>
            <Button
              iconLeft={<RotateCcw aria-hidden="true" strokeWidth={1.75} />}
              onClick={() => setDialogSiklus(true)}
            >
              Mulai siklus baru dari P01
            </Button>
          </>
        )}
      </div>
      {status === 'gagal' && (
        <p className="mt-8 flex items-center gap-2 text-caption text-ink-muted">
          <Info aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
          Riwayat siklus {kasus.siklus} tetap tersimpan di rekam medis. Sistem meminta konfirmasi
          sebelum siklus baru dimulai.
        </p>
      )}

      <Dialog
        open={dialogSiklus}
        onOpenChange={(buka) => {
          if (!siklusBaru.isPending) setDialogSiklus(buka);
        }}
        icon={RotateCcw}
        title={msg42Judul(kasus.siklus + 1)}
        description={MSG_42_ISI}
        confirmLabel="Mulai siklus baru"
        confirmDisabled={siklusBaru.isPending}
        onConfirm={() => siklusBaru.mutate()}
      />
    </div>
  );
}

/** Empat kartu ringkasan (A6.8): kunjungan, siklus, mulai, selesai (+ durasi hari). */
function Ringkasan({ ringkasan }: { ringkasan: RingkasanHasil }) {
  const { selesai, durasiHari } = ringkasan;
  const item = [
    { label: 'Kunjungan', nilai: String(ringkasan.jumlahKunjungan) },
    { label: 'Siklus', nilai: String(ringkasan.jumlahSiklus) },
    { label: 'Mulai', nilai: formatTanggalSingkat(ringkasan.mulai) },
    {
      label: 'Selesai',
      nilai: selesai ? formatTanggalSingkat(selesai) : '–',
      keterangan: durasiHari !== null ? `Durasi ${durasiHari} hari` : undefined,
    },
  ];
  return (
    <dl className="mt-6 grid w-full grid-cols-4 gap-3 text-left">
      {item.map((i) => (
        <div
          key={i.label}
          className="rounded-md border border-border bg-surface px-4 py-4 shadow-card"
        >
          <dt className="text-label text-ink-muted">{i.label}</dt>
          <dd className="mt-2 text-title tabular-nums text-ink">{i.nilai}</dd>
          {i.keterangan && (
            <dd className="mt-0.5 text-caption tabular-nums text-ink-muted">{i.keterangan}</dd>
          )}
        </div>
      ))}
    </dl>
  );
}

/** Kartu "Tindakan yang diberikan": chip T, nama, jumlah (FSD §9.2). */
function DaftarTindakan({ ringkasan }: { ringkasan: RingkasanHasil }) {
  return (
    <section
      aria-labelledby="judul-tindakan"
      className="mt-6 w-full rounded-md border border-border bg-surface text-left shadow-card"
    >
      <h2 id="judul-tindakan" className="px-5 py-4 text-label-strong text-ink">
        Tindakan yang diberikan
      </h2>
      {ringkasan.tindakan.length > 0 ? (
        <ul>
          {ringkasan.tindakan.map((t) => (
            <li key={t.id} className="flex items-center gap-3 border-t border-border px-5 py-3">
              <CodeChip kode={t.id} />
              <span className="flex-1 text-body text-ink">{t.nama}</span>
              <span className="text-caption tabular-nums text-ink-muted">
                <span aria-hidden="true">×{t.jumlah}</span>
                <span className="sr-only">{t.jumlah} kali</span>
              </span>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-border px-5 py-3 text-body text-ink-muted">
          Tidak ada tindakan yang diberikan.
        </p>
      )}
    </section>
  );
}
