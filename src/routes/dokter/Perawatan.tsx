import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { LogOut, Stethoscope } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Memuat, SkeletonHalaman, SkeletonKartu } from '@/components/ui/Skeleton';
import { HeaderPasien } from '@/components/perawatan/HeaderPasien';
import { KartuJadwalKontrol } from '@/components/perawatan/KartuJadwalKontrol';
import { KartuKontrolBelumWaktunya } from '@/components/perawatan/KartuKontrolBelumWaktunya';
import { KartuPemeriksaan } from '@/components/perawatan/KartuPemeriksaan';
import { KartuRekomendasi } from '@/components/perawatan/KartuRekomendasi';
import { LangkahTerakhir } from '@/components/perawatan/LangkahTerakhir';
import { Stepper } from '@/components/perawatan/Stepper';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useToast } from '@/components/ui/toast-context';
import { kunciKasus, kunciPasien, kunciRiwayat } from '@/features/perawatan/kunci';
import {
  aksiSekunderRekomendasi,
  nilaiAwalPemeriksaan,
  tentukanPanel,
  type Panel,
} from '@/features/perawatan/panel';
import { siapkanLangkah } from '@/features/perawatan/simpan';
import { hitungStepper } from '@/features/perawatan/stepper';
import { KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import {
  akhiriKunjungan,
  bukaKunjungan,
  getKasusPasien,
  konfirmasiTindakan,
  listRiwayat,
  mulaiPerawatan,
  simpanLangkah,
} from '@/lib/db/kasus';
import { getPasien } from '@/lib/db/pasien';
import { pesanError } from '@/lib/errors';
import { formatTanggalSingkat, tanggalIso } from '@/lib/format';
import { MSG_32, MSG_38_JUDUL, MSG_39, msg35, msg37, msg38 } from '@/lib/pesan';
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
  if (!pasienQ.data || kasusQ.data === undefined || !riwayatQ.data) return <SkeletonHalaman />;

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
  /** Tombol demo kartu kontrol belum waktunya sudah ditekan (FR-PRW-12). */
  const [isiKontrolSekarang, setIsiKontrolSekarang] = useState(false);
  const [dialogAkhiri, setDialogAkhiri] = useState(false);

  // KUNCI_PASIEN mencakup pasien ini (kasus, riwayat) dan dashboard dokter: setelah aksi yang
  // mengubah status, angka dashboard sudah baru saat dokter kembali (prompt 17).
  const muatUlang = () => queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN });
  const gagalSimpan = (error: unknown) => {
    toast({ variant: 'error', message: pesanError(error) });
    // Penolakan RPC biasanya berarti data berubah di tempat lain: muat ulang dashboard juga.
    void muatUlang();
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
      setIsiKontrolSekarang(false);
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

  // FSD §7.7–7.8: tutup kunjungan (dengan tanggal kontrol jika dari kartu jadwal) → dashboard.
  const akhiri = useMutation({
    mutationFn: (jadwalKontrol?: string) => akhiriKunjungan(kasus.id, jadwalKontrol),
    onSuccess: (baru, jadwalKontrol) => {
      queryClient.setQueryData(kunciKasus(id), baru);
      void muatUlang();
      setDialogAkhiri(false);
      toast({
        variant: 'success',
        message: jadwalKontrol ? msg37(formatTanggalSingkat(jadwalKontrol)) : MSG_39,
      });
      navigate('/dokter');
    },
    onError: (error) => {
      setDialogAkhiri(false);
      gagalSimpan(error);
    },
  });

  const now = new Date();
  const hariIni = tanggalIso(now);
  const tahap = hitungStepper(riwayat, kasus.siklus, kasus.current_node);
  const panel = tentukanPanel(kasus, riwayat, { hariIni, isiKontrolSekarang });
  const sibuk = simpan.isPending || konfirmasi.isPending || akhiri.isPending;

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
      <Memuat label="Memuat pemeriksaan…">
        <SkeletonKartu baris={4} />
      </Memuat>
    );
  } else if (panel) {
    isiPanel = (
      <IsiPanel
        // Kunci berganti setiap ada langkah baru: kartu dipasang ulang dengan isian kosong.
        key={`${panel.jenis}-${'node' in panel ? panel.node : ''}-${riwayat.length}`}
        panel={panel}
        kasus={kasus}
        hariIni={hariIni}
        now={now}
        setelahAksi={setelahAksi}
        sibuk={sibuk}
        onSimpan={(input, catatan) => simpan.mutate({ input, catatan })}
        onKonfirmasi={(entri) => konfirmasi.mutate(entri)}
        onAkhiri={() => setDialogAkhiri(true)}
        onSimpanAkhiri={(jadwalKontrol) => akhiri.mutate(jadwalKontrol)}
        onIsiKontrolSekarang={() => {
          setSetelahAksi(true);
          setIsiKontrolSekarang(true);
        }}
      />
    );
  }

  return (
    <>
      <HeaderPasien
        pasien={pasien}
        aksi={
          kasus.kunjungan_terbuka && (
            <Button
              variant="ghost"
              size="sm"
              disabled={sibuk}
              iconLeft={<LogOut aria-hidden="true" strokeWidth={1.75} />}
              onClick={() => setDialogAkhiri(true)}
            >
              Akhiri kunjungan
            </Button>
          )
        }
      />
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
          <LangkahTerakhir pasienId={id} riwayat={riwayat} now={now} />
        </div>
      </div>
      <Dialog
        open={dialogAkhiri}
        onOpenChange={(buka) => {
          if (!akhiri.isPending) setDialogAkhiri(buka);
        }}
        icon={LogOut}
        title={MSG_38_JUDUL}
        description={kasus.current_node === 'SELESAI' ? undefined : msg38(kasus.current_node)}
        confirmLabel="Akhiri kunjungan"
        confirmDisabled={akhiri.isPending}
        onConfirm={() => akhiri.mutate(undefined)}
      />
    </>
  );
}

interface IsiPanelProps {
  panel: Panel;
  kasus: KasusPSA;
  hariIni: string;
  now: Date;
  setelahAksi: boolean;
  /** Ada permintaan yang sedang berjalan: tombol aksi nonaktif. */
  sibuk: boolean;
  onSimpan: (input: InputPemeriksaan, catatan: string) => void;
  onKonfirmasi: (entri: RiwayatEntry) => void;
  /** Buka dialog MSG-38. */
  onAkhiri: () => void;
  /** Akhiri kunjungan langsung (T04, kartu jadwal kontrol). */
  onSimpanAkhiri: (jadwalKontrol?: string) => void;
  onIsiKontrolSekarang: () => void;
}

function IsiPanel({
  panel,
  kasus,
  hariIni,
  now,
  setelahAksi,
  sibuk,
  onSimpan,
  onKonfirmasi,
  onAkhiri,
  onSimpanAkhiri,
  onIsiKontrolSekarang,
}: IsiPanelProps) {
  switch (panel.jenis) {
    case 'rekomendasi': {
      const { tindakan_id } = panel.entri;
      const simpanAkhiri =
        tindakan_id !== null && aksiSekunderRekomendasi(tindakan_id) === 'simpan_akhiri';
      return (
        <KartuRekomendasi
          entri={panel.entri}
          memproses={sibuk}
          onKonfirmasi={() => onKonfirmasi(panel.entri)}
          aksiSekunder={
            <Button
              variant="secondary"
              disabled={sibuk}
              onClick={simpanAkhiri ? () => onSimpanAkhiri() : onAkhiri}
            >
              {simpanAkhiri ? 'Simpan & akhiri kunjungan' : 'Akhiri kunjungan'}
            </Button>
          }
          fokus={setelahAksi}
          className={setelahAksi ? 'animate-fade-in' : undefined}
        />
      );
    }
    case 'jadwal':
      return (
        <KartuJadwalKontrol
          kontrol={panel.kontrol}
          entri={panel.entri}
          tanggalAwal={kasus.jadwal_kontrol ?? hariIni}
          hariIni={hariIni}
          now={now}
          menyimpan={sibuk}
          onSimpan={onSimpanAkhiri}
          fokus={setelahAksi}
          className={setelahAksi ? 'animate-fade-in' : undefined}
        />
      );
    case 'kontrol_belum':
      return (
        <KartuKontrolBelumWaktunya
          kontrol={panel.kontrol}
          tanggal={panel.tanggal}
          now={now}
          onIsiSekarang={onIsiKontrolSekarang}
        />
      );
    case 'pemeriksaan':
      return (
        <KartuPemeriksaan
          node={panel.node}
          nilaiAwal={nilaiAwalPemeriksaan(panel.node, kasus)}
          menyimpan={sibuk}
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
