import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarClock, Stethoscope } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { MemuatHalaman } from '@/components/layout/MemuatHalaman';
import { HeaderPasien } from '@/components/perawatan/HeaderPasien';
import { KartuPemeriksaan } from '@/components/perawatan/KartuPemeriksaan';
import { KartuRekomendasi } from '@/components/perawatan/KartuRekomendasi';
import { LangkahTerakhir } from '@/components/perawatan/LangkahTerakhir';
import { Stepper } from '@/components/perawatan/Stepper';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/toast-context';
import { kunciKasus, kunciPasien, kunciRiwayat } from '@/features/perawatan/kunci';
import { tentukanPanel, type Panel } from '@/features/perawatan/panel';
import { siapkanLangkah } from '@/features/perawatan/simpan';
import { hitungStepper } from '@/features/perawatan/stepper';
import { KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import { NODES } from '@/knowledge/psa-tree';
import {
  bukaKunjungan,
  getKasusPasien,
  konfirmasiTindakan,
  listRiwayat,
  mulaiPerawatan,
  simpanLangkah,
} from '@/lib/db/kasus';
import { getPasien } from '@/lib/db/pasien';
import { pesanError } from '@/lib/errors';
import { MSG_32, msg35 } from '@/lib/pesan';
import type { InputPemeriksaan, KasusPSA, PasienView, RiwayatEntry } from '@/types';

const DASHBOARD = { label: 'Dashboard pasien', to: '/dokter' };

/** Lama toast MSG-35 (DESIGN.md §3.5: toast hijau kecil selama 2 detik). */
const DURASI_TOAST_LANJUT = 2000;

/** Petunjuk perawatan (FSD §7): pemeriksaan per tahap, rekomendasi tindakan, stepper. */
export function Perawatan() {
  const { id = '' } = useParams();
  const pasienQ = useQuery({ queryKey: kunciPasien(id), queryFn: () => getPasien(id) });
  const kasusQ = useQuery({ queryKey: kunciKasus(id), queryFn: () => getKasusPasien(id) });
  const riwayatQ = useQuery({ queryKey: kunciRiwayat(id), queryFn: () => listRiwayat(id) });
  useBreadcrumbs([
    DASHBOARD,
    ...(pasienQ.data ? [{ label: pasienQ.data.nama }] : []),
    { label: 'Perawatan' },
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
  if (!pasienQ.data || kasusQ.data === undefined || !riwayatQ.data) return <MemuatHalaman />;

  const pasien = pasienQ.data;
  const kasus = kasusQ.data;
  if (!kasus) return <BelumDimulai pasien={pasien} />;
  if (kasus.status !== 'aktif') return <Navigate to={`/dokter/pasien/${id}/hasil`} replace />;
  return <RuangPerawatan pasien={pasien} kasus={kasus} riwayat={riwayatQ.data} />;
}

interface RuangPerawatanProps {
  pasien: PasienView;
  kasus: KasusPSA;
  riwayat: RiwayatEntry[];
}

function RuangPerawatan({ pasien, kasus, riwayat }: RuangPerawatanProps) {
  const id = pasien.id;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  /** True setelah dokter menyimpan atau mengonfirmasi: kartu baru menerima fokus dan animasi. */
  const [setelahAksi, setSetelahAksi] = useState(false);
  /** MSG-32 setelah BR-08 mengubah jalur menjadi multikunjungan. */
  const [infoJalur, setInfoJalur] = useState(false);

  const muatUlang = () => queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
  const gagalSimpan = (error: unknown) => {
    toast({ variant: 'error', message: pesanError(error) });
    void queryClient.invalidateQueries({ queryKey: kunciPasien(id) });
  };

  // FSD §7.6 A2: sekali per halaman dibuka. Ref mencegah panggilan ganda di StrictMode.
  const buka = useMutation({
    mutationFn: bukaKunjungan,
    onSuccess: (baru) => queryClient.setQueryData(kunciKasus(id), baru),
  });
  const { mutate: bukaKunjunganIni } = buka;
  const sudahDibuka = useRef(false);
  useEffect(() => {
    if (sudahDibuka.current) return;
    sudahDibuka.current = true;
    bukaKunjunganIni(kasus.id);
  }, [bukaKunjunganIni, kasus.id]);

  const simpan = useMutation({
    mutationFn: async ({ input, catatan }: { input: InputPemeriksaan; catatan: string }) => {
      const langkah = siapkanLangkah(kasus, input, catatan, new Date());
      const entri = await simpanLangkah(kasus.id, langkah.entri, langkah.patch);
      return { langkah, entri };
    },
    onSuccess: ({ langkah, entri }) => {
      queryClient.setQueryData<RiwayatEntry[]>(kunciRiwayat(id), (lama = []) => [...lama, entri]);
      queryClient.setQueryData<KasusPSA | null>(kunciKasus(id), (lama) =>
        lama ? { ...lama, ...langkah.patch, current_node: entri.next_node } : lama,
      );
      void muatUlang();
      setSetelahAksi(true);
      setInfoJalur(langkah.jalurDipaksa);
      const { hasil, node } = langkah;
      if (hasil.status) {
        navigate(`/dokter/pasien/${id}/hasil`);
      } else if (!hasil.tindakan && !hasil.jadwalKontrol && hasil.next !== 'SELESAI') {
        toast({
          variant: 'success',
          message: msg35(node, hasil.next),
          duration: DURASI_TOAST_LANJUT,
        });
      }
    },
    onError: gagalSimpan,
  });

  const konfirmasi = useMutation({
    mutationFn: (entri: RiwayatEntry) => konfirmasiTindakan(entri.id),
    onSuccess: (_, entri) => {
      queryClient.setQueryData<RiwayatEntry[]>(kunciRiwayat(id), (lama = []) =>
        lama.map((e) => (e.id === entri.id ? { ...e, tindakan_dikonfirmasi: true } : e)),
      );
      void muatUlang();
      setSetelahAksi(true);
      setInfoJalur(false);
    },
    onError: gagalSimpan,
  });

  const tahap = hitungStepper(riwayat, kasus.siklus, kasus.current_node);
  const panel = tentukanPanel(kasus, riwayat);

  let isiPanel: ReactNode;
  if (!kasus.kunjungan_terbuka) {
    isiPanel = buka.isError ? (
      <Banner variant="error">
        {pesanError(buka.error)}{' '}
        <button
          type="button"
          className="font-semibold underline"
          onClick={() => bukaKunjunganIni(kasus.id)}
        >
          Coba lagi
        </button>
      </Banner>
    ) : (
      <MemuatHalaman />
    );
  } else if (panel) {
    isiPanel = (
      <IsiPanel
        // Kunci berganti setiap ada langkah baru: kartu dipasang ulang dengan isian kosong.
        key={`${panel.jenis}-${panel.jenis === 'pemeriksaan' ? panel.node : ''}-${riwayat.length}`}
        panel={panel}
        kasus={kasus}
        setelahAksi={setelahAksi}
        menyimpan={simpan.isPending}
        memproses={konfirmasi.isPending}
        onSimpan={(input, catatan) => simpan.mutate({ input, catatan })}
        onKonfirmasi={(entri) => konfirmasi.mutate(entri)}
      />
    );
  }

  return (
    <>
      <HeaderPasien pasien={pasien} />
      <div className="grid grid-cols-[260px_minmax(0,1fr)] items-start gap-6">
        <Stepper
          tahap={tahap}
          jalur={kasus.jalur}
          siklus={kasus.siklus}
          kunjunganKe={kasus.kunjungan_ke}
          className="sticky top-[88px]"
        />
        <div className="flex min-w-0 max-w-panel flex-col gap-6">
          {infoJalur && <Banner variant="info">{MSG_32}</Banner>}
          {isiPanel}
          <LangkahTerakhir pasienId={id} riwayat={riwayat} />
        </div>
      </div>
    </>
  );
}

interface IsiPanelProps {
  panel: Panel;
  kasus: KasusPSA;
  setelahAksi: boolean;
  menyimpan: boolean;
  memproses: boolean;
  onSimpan: (input: InputPemeriksaan, catatan: string) => void;
  onKonfirmasi: (entri: RiwayatEntry) => void;
}

function IsiPanel({
  panel,
  kasus,
  setelahAksi,
  menyimpan,
  memproses,
  onSimpan,
  onKonfirmasi,
}: IsiPanelProps) {
  switch (panel.jenis) {
    case 'rekomendasi':
      return (
        <KartuRekomendasi
          entri={panel.entri}
          memproses={memproses}
          onKonfirmasi={() => onKonfirmasi(panel.entri)}
          fokus={setelahAksi}
          className={setelahAksi ? 'animate-fade-in' : undefined}
        />
      );
    case 'jadwal':
      return (
        <Card
          title={`Jadwalkan ${NODES[kasus.current_node === 'SELESAI' ? 'P06' : kasus.current_node].nama.toLowerCase()}`}
        >
          <EmptyState
            icon={CalendarClock}
            title="Lanjutan dikerjakan di prompt 10"
            description="Kartu jadwal kontrol dibangun di prompt berikutnya."
          />
        </Card>
      );
    case 'pemeriksaan':
      return (
        <KartuPemeriksaan
          node={panel.node}
          menyimpan={menyimpan}
          onSimpan={onSimpan}
          fokus={setelahAksi}
          className={setelahAksi ? 'animate-slide-in' : undefined}
        />
      );
  }
}

/** Pasien belum punya kasus (dibuka langsung lewat URL): tawarkan "Mulai perawatan". */
function BelumDimulai({ pasien }: { pasien: PasienView }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const mulai = useMutation({
    mutationFn: () => mulaiPerawatan(pasien.id),
    onSuccess: (kasus) => {
      queryClient.setQueryData(kunciKasus(pasien.id), kasus);
      void queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
    },
    onError: (error) => toast({ variant: 'error', message: pesanError(error) }),
  });
  return (
    <>
      <HeaderPasien pasien={pasien} />
      <Card>
        <EmptyState
          icon={Stethoscope}
          title="Perawatan belum dimulai"
          description="Mulai perawatan untuk membuka pemeriksaan pertama (P01)."
          action={
            <Button onClick={() => mulai.mutate()} disabled={mulai.isPending}>
              Mulai perawatan
            </Button>
          }
        />
      </Card>
    </>
  );
}
