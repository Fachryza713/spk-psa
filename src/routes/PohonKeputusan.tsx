import { useQuery } from '@tanstack/react-query';
import { ListTree, Network, Route, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { PageHeader } from '@/components/layout/PageHeader';
import { DaftarAturan } from '@/components/pohon/DaftarAturan';
import { DiagramPohon } from '@/components/pohon/DiagramPohon';
import { PanelAturan } from '@/components/pohon/PanelAturan';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { Spinner } from '@/components/ui/Spinner';
import { useToast } from '@/components/ui/toast-context';
import { useAuth } from '@/features/auth/auth-context';
import { kunciKasus, kunciPasien, kunciRiwayat } from '@/features/perawatan/kunci';
import { buildGraph } from '@/features/pohon/buildGraph';
import {
  daftarSiklus,
  hitungJalur,
  terapkanSorotan,
  type JalurPasien,
} from '@/features/pohon/jalur';
import { getKasusPasien, listRiwayat } from '@/lib/db/kasus';
import { getPasien } from '@/lib/db/pasien';
import { cn } from '@/lib/cn';
import { pesanError } from '@/lib/errors';
import { MSG_40, MSG_41 } from '@/lib/pesan';
import { isUuid } from '@/lib/uuid';
import type { NodeId } from '@/types';

/**
 * Pohon keputusan (FR-PHN-01..03, DESIGN.md §5.7, A6.9): diagram dari basis pengetahuan,
 * tabel aturan, alternatif daftar, dan sorotan jalur pasien untuk dokter pemiliknya.
 */
export function PohonKeputusan() {
  useBreadcrumbs([{ label: 'Pohon keputusan' }]);
  const { role } = useAuth();
  const [params] = useSearchParams();
  const pasienId = params.get('pasien');
  // Sorotan hanya untuk dokter; RLS membatasi ke pasien miliknya sendiri.
  const sorotPasien = role === 'dokter' && pasienId ? pasienId : null;
  return <HalamanPohon key={sorotPasien ?? ''} pasienId={sorotPasien} />;
}

function HalamanPohon({ pasienId }: { pasienId: string | null }) {
  const [modeDaftar, setModeDaftar] = useState(false);
  const [panelTerbuka, setPanelTerbuka] = useState(true);
  const [dipilih, setDipilih] = useState<NodeId | null>(null);
  const grafDasar = useMemo(() => buildGraph(), []);
  const sorotan = useSorotanPasien(pasienId, grafDasar);
  const graf = useMemo(() => terapkanSorotan(grafDasar, sorotan.jalur), [grafDasar, sorotan.jalur]);
  // Tinggi kanvas dan panel: sisa layar setelah topbar, judul, bar sorotan, dan footer.
  const tinggi = sorotan.bar
    ? 'h-[calc(100vh-372px)] min-h-[480px]'
    : 'h-[calc(100vh-300px)] min-h-[480px]';
  const pilih = useCallback((node: NodeId) => {
    setDipilih(node);
    setPanelTerbuka(true);
  }, []);

  return (
    <>
      <PageHeader
        title="Pohon keputusan PSA"
        subtitle="Diagram dan tabel dibangun dari basis pengetahuan yang sama dengan mesin inferensi."
        actions={
          <Button
            variant="secondary"
            iconLeft={
              modeDaftar ? (
                <Network aria-hidden="true" strokeWidth={1.75} />
              ) : (
                <ListTree aria-hidden="true" strokeWidth={1.75} />
              )
            }
            onClick={() => setModeDaftar((d) => !d)}
          >
            {modeDaftar ? 'Tampilkan sebagai diagram' : 'Tampilkan sebagai daftar'}
          </Button>
        }
      />
      {sorotan.bar}
      {modeDaftar ? (
        <DaftarAturan dilalui={sorotan.jalur?.aturan} />
      ) : (
        <div className="flex items-start gap-4">
          <DiagramPohon
            graf={graf}
            dipilih={dipilih}
            onPilih={pilih}
            className={cn(tinggi, 'min-w-0 flex-1')}
          />
          <PanelAturan
            terbuka={panelTerbuka}
            onTerbuka={setPanelTerbuka}
            dipilih={dipilih}
            onTutupDetail={() => setDipilih(null)}
            dilalui={sorotan.jalur?.aturan}
            className={tinggi}
          />
        </div>
      )}
    </>
  );
}

interface Sorotan {
  jalur: JalurPasien | null;
  /** Baris "Pasien: … (jalur disorot)" dengan pilihan siklus dan "Tutup sorotan". */
  bar: ReactNode;
}

/** Data dan tampilan sorotan jalur pasien (`?pasien=:id`). */
function useSorotanPasien(pasienId: string | null, graf: ReturnType<typeof buildGraph>): Sorotan {
  const navigate = useNavigate();
  const { toast } = useToast();
  const id = pasienId ?? '';
  const aktif = pasienId !== null && isUuid(id);
  const pasienQ = useQuery({
    queryKey: kunciPasien(id),
    queryFn: () => getPasien(id),
    enabled: aktif,
  });
  const kasusQ = useQuery({
    queryKey: kunciKasus(id),
    queryFn: () => getKasusPasien(id),
    enabled: aktif,
  });
  const riwayatQ = useQuery({
    queryKey: kunciRiwayat(id),
    queryFn: () => listRiwayat(id),
    enabled: aktif,
  });
  const [siklusPilihan, setSiklusPilihan] = useState<number | null>(null);

  // Pasien tidak ada atau milik dokter lain (disembunyikan RLS): MSG-40, tampilkan tanpa sorotan.
  const tidakAda = pasienId !== null && (!aktif || (pasienQ.isSuccess && pasienQ.data === null));
  const sudahDiberitahu = useRef(false);
  useEffect(() => {
    if (!tidakAda || sudahDiberitahu.current) return;
    sudahDiberitahu.current = true;
    toast({ variant: 'error', message: MSG_40 });
    navigate('/pohon-keputusan', { replace: true });
  }, [tidakAda, toast, navigate]);

  const kasus = kasusQ.data;
  const riwayat = riwayatQ.data;
  const siklusKasus = kasus?.siklus ?? 1;
  const siklus = siklusPilihan ?? siklusKasus;
  const jalur = useMemo(() => {
    if (!kasus || !riwayat || riwayat.length === 0) return null;
    return hitungJalur(graf, riwayat, {
      siklus,
      siklusKasus: kasus.siklus,
      posisi: kasus.current_node,
    });
  }, [graf, kasus, riwayat, siklus]);

  if (pasienId === null || tidakAda) return { jalur: null, bar: null };

  const gagal = pasienQ.error ?? kasusQ.error ?? riwayatQ.error;
  if (gagal) {
    return {
      jalur: null,
      bar: (
        <Banner variant="error" className="mb-4">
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
      ),
    };
  }

  const pasien = pasienQ.data;
  if (!pasien || kasus === undefined || !riwayat) {
    return {
      jalur: null,
      bar: (
        <BarSorotan>
          <Spinner size="sm" showLabel label="Memuat jalur pasien…" />
        </BarSorotan>
      ),
    };
  }

  const pilihanSiklus = daftarSiklus(riwayat, siklusKasus);
  return {
    jalur,
    bar: (
      <BarSorotan>
        <p className="text-body text-ink">
          Pasien: <strong className="font-semibold">{pasien.nama}</strong>{' '}
          {jalur ? '(jalur disorot)' : `· ${MSG_41}`}
        </p>
        {jalur && pilihanSiklus.length > 1 && (
          <label className="flex items-center gap-2 text-label text-ink-muted">
            Siklus
            <Select
              className="w-44"
              value={String(siklus)}
              onChange={(e) => setSiklusPilihan(Number(e.target.value))}
              options={pilihanSiklus.map((s) => ({
                value: String(s),
                label: s === siklusKasus ? `Siklus ${s} (aktif)` : `Siklus ${s}`,
              }))}
            />
          </label>
        )}
        {jalur && pilihanSiklus.length === 1 && (
          <span className="text-label text-ink-muted">Siklus {siklus}</span>
        )}
        <ButtonLink
          to="/pohon-keputusan"
          variant="secondary"
          size="sm"
          className="ml-auto"
          iconLeft={<X aria-hidden="true" strokeWidth={1.75} />}
        >
          Tutup sorotan
        </ButtonLink>
      </BarSorotan>
    ),
  };
}

function BarSorotan({ children }: { children: ReactNode }) {
  return (
    <div
      role="region"
      aria-label="Sorotan jalur pasien"
      className="mb-4 flex min-h-12 flex-wrap items-center gap-x-4 gap-y-2 rounded-md border border-primary bg-primary-soft px-4 py-2"
    >
      <Route aria-hidden="true" strokeWidth={1.75} className="size-5 text-primary-strong" />
      {children}
    </div>
  );
}
