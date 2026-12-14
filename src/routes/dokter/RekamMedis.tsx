import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, ClipboardList, GitFork, Printer } from 'lucide-react';
import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { MemuatHalaman } from '@/components/layout/MemuatHalaman';
import { PageHeader } from '@/components/layout/PageHeader';
import { IdentitasPasien } from '@/components/rekam-medis/IdentitasPasien';
import { BarisPindah, TimelineRekamMedis } from '@/components/rekam-medis/TimelineRekamMedis';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { Logo } from '@/components/ui/Logo';
import { useToast } from '@/components/ui/toast-context';
import { kunciPasien } from '@/features/perawatan/kunci';
import { rutePohonPasien } from '@/features/pohon/rute';
import { kelompokkanRiwayat } from '@/features/rekam-medis/group';
import { kunciLogPindah, kunciRekamMedis } from '@/features/rekam-medis/kunci';
import { KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import { mulaiPerawatan } from '@/lib/db/kasus';
import { getPasien } from '@/lib/db/pasien';
import { listEntriRekamMedis, listLogPindah } from '@/lib/db/rekam-medis';
import { pesanError } from '@/lib/errors';
import { formatTanggalPanjang } from '@/lib/format';
import { MSG_41 } from '@/lib/pesan';
import type { LogPindahRekamMedis, PasienView } from '@/types';

const DASHBOARD = { label: 'Dashboard pasien', to: '/dokter' };

/** Rekam medis pasien (FSD §9.1, FR-RM-01..06): identitas dan seluruh riwayat, hanya baca. */
export function RekamMedis() {
  const { id = '' } = useParams();
  const pasienQ = useQuery({ queryKey: kunciPasien(id), queryFn: () => getPasien(id) });
  const entriQ = useQuery({
    queryKey: kunciRekamMedis(id),
    queryFn: () => listEntriRekamMedis(id),
  });
  const logQ = useQuery({ queryKey: kunciLogPindah(id), queryFn: () => listLogPindah(id) });
  useBreadcrumbs([
    DASHBOARD,
    ...(pasienQ.data ? [{ label: pasienQ.data.nama, to: `/dokter/pasien/${id}/perawatan` }] : []),
    { label: 'Rekam medis' },
  ]);
  const timeline = useMemo(
    () => kelompokkanRiwayat(entriQ.data ?? [], logQ.data ?? []),
    [entriQ.data, logQ.data],
  );

  const gagal = pasienQ.error ?? entriQ.error ?? logQ.error;
  if (gagal) {
    return (
      <Banner variant="error">
        {pesanError(gagal)}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => {
            void pasienQ.refetch();
            void entriQ.refetch();
            void logQ.refetch();
          }}
        >
          Coba lagi
        </button>
      </Banner>
    );
  }
  if (!pasienQ.data || !entriQ.data || !logQ.data) return <MemuatHalaman />;

  const pasien = pasienQ.data;
  const selesai = pasien.kasus_status === 'berhasil' || pasien.kasus_status === 'gagal';
  return (
    <>
      <KopCetak pasien={pasien} />
      <div className="no-print -mt-2 mb-2">
        <ButtonLink
          to={`/dokter/pasien/${id}/${selesai ? 'hasil' : 'perawatan'}`}
          variant="ghost"
          size="sm"
          iconLeft={<ArrowLeft aria-hidden="true" strokeWidth={1.75} />}
        >
          {selesai ? 'Hasil akhir' : 'Perawatan'}
        </ButtonLink>
      </div>
      <PageHeader
        title={`Rekam medis · ${pasien.nama}`}
        actions={
          <>
            <ButtonLink
              to={rutePohonPasien(id)}
              variant="secondary"
              className="no-print"
              iconLeft={<GitFork aria-hidden="true" strokeWidth={1.75} />}
            >
              Jalur di pohon
            </ButtonLink>
            <Button
              variant="secondary"
              className="no-print"
              iconLeft={<Printer aria-hidden="true" strokeWidth={1.75} />}
              onClick={() => window.print()}
            >
              Cetak
            </Button>
          </>
        }
      />
      <IdentitasPasien pasien={pasien} />
      {timeline.siklus.length > 0 ? (
        <TimelineRekamMedis siklus={timeline.siklus} />
      ) : (
        <Kosong pasienId={id} pindah={timeline.pindahTanpaEntri} />
      )}
    </>
  );
}

/** Kop halaman cetak (FR-RM-06): hanya tampil saat dicetak. Bukan `<header>` (disembunyikan saat cetak). */
function KopCetak({ pasien }: { pasien: Pick<PasienView, 'no_rm'> }) {
  return (
    <div className="mb-6 hidden items-center gap-3 border-b border-border pb-4 print:flex">
      <Logo variant="mark" size={32} />
      <p className="flex-1 text-heading text-ink">SPK PSA — Rekam Medis</p>
      <p className="text-right text-label text-ink-muted">
        No. RM <span className="font-mono text-ink">{pasien.no_rm}</span>
        <br />
        Dicetak {formatTanggalPanjang(new Date())}
      </p>
    </div>
  );
}

/** Kasus belum ada atau belum ada entri (FSD §9.1): MSG-41 + "Mulai perawatan". */
function Kosong({ pasienId, pindah }: { pasienId: string; pindah: LogPindahRekamMedis[] }) {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const mulai = useMutation({
    // Jika kasus sudah ada, RPC mengembalikan kasus itu; halaman perawatan melanjutkan dari P01.
    mutationFn: () => mulaiPerawatan(pasienId),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
      navigate(`/dokter/pasien/${pasienId}/perawatan`);
    },
    onError: (error) => toast({ variant: 'error', message: pesanError(error) }),
  });
  return (
    <Card>
      <EmptyState
        icon={ClipboardList}
        title={MSG_41}
        action={
          <Button
            className="no-print"
            onClick={() => mulai.mutate()}
            disabled={mulai.isPending}
            aria-busy={mulai.isPending || undefined}
          >
            Mulai perawatan
          </Button>
        }
      />
      {pindah.length > 0 && (
        <div className="border-t border-border pt-4">
          <h2 className="text-label text-ink-muted">Riwayat pindah dokter</h2>
          <ol className="ml-1 mt-2 border-l-2 border-border">
            {pindah.map((l) => (
              <BarisPindah key={l.id} log={l} />
            ))}
          </ol>
        </div>
      )}
    </Card>
  );
}
