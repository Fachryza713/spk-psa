import { CalendarClock } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeChip } from '@/components/ui/CodeChip';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import {
  LABEL_KONTROL,
  validasiTanggalKontrol,
  type KodeKontrol,
} from '@/features/perawatan/kontrol';
import { ringkasanInput } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import { formatHari, formatJarakTanggal } from '@/lib/format';
import type { RiwayatEntry } from '@/types';
import { IkonMemuat } from './KartuPemeriksaan';

export interface KartuJadwalKontrolProps {
  kontrol: KodeKontrol;
  /** Entri yang menjadwalkan kontrol (R09 atau R11). */
  entri: Pick<RiwayatEntry, 'node_id' | 'input'>;
  /** Tanggal saran (yyyy-MM-dd), dari `kasus.jadwal_kontrol`. */
  tanggalAwal: string;
  /** Hari ini (yyyy-MM-dd) untuk V-10. */
  hariIni: string;
  now?: Date;
  menyimpan?: boolean;
  onSimpan: (tanggal: string) => void;
  fokus?: boolean;
  className?: string;
}

/**
 * Kartu jadwal kontrol setelah R09/R11 (FSD §7.7, A6.6 keadaan 3): tanggal saran bisa diubah,
 * lalu "Simpan & akhiri kunjungan".
 */
export function KartuJadwalKontrol({
  kontrol,
  entri,
  tanggalAwal,
  hariIni,
  now = new Date(),
  menyimpan = false,
  onSimpan,
  fokus = false,
  className,
}: KartuJadwalKontrolProps) {
  const judulId = useId();
  const judulRef = useRef<HTMLHeadingElement>(null);
  const [tanggal, setTanggal] = useState(tanggalAwal);
  const [dicoba, setDicoba] = useState(false);
  useEffect(() => {
    if (fokus) judulRef.current?.focus();
  }, [fokus]);

  const error = validasiTanggalKontrol(tanggal, hariIni);
  // Error tampil begitu tanggal diubah ke masa lalu, atau setelah tombol ditekan.
  const tampilError = dicoba || tanggal !== tanggalAwal ? error : undefined;

  return (
    <section
      aria-labelledby={judulId}
      className={cn('rounded-md border border-border bg-surface p-6 shadow-card', className)}
    >
      <h2
        id={judulId}
        ref={judulRef}
        tabIndex={-1}
        className="flex items-center gap-3 text-title text-ink outline-none"
      >
        <CalendarClock aria-hidden="true" strokeWidth={1.75} className="size-6 text-info" />
        Jadwalkan kontrol paska {LABEL_KONTROL[kontrol]}
      </h2>
      <p className="mt-2 flex flex-wrap items-center gap-2 text-body text-ink-muted">
        <CodeChip kode={entri.node_id} />
        <span className="text-ink">{ringkasanInput(entri.node_id, entri.input)}.</span>
        Pasien perlu kontrol.
      </p>

      <form
        noValidate
        className="mt-6 flex flex-col gap-6"
        onSubmit={(e) => {
          e.preventDefault();
          setDicoba(true);
          if (!error && tanggal !== '' && !menyimpan) onSimpan(tanggal);
        }}
      >
        <div className="flex items-start gap-4">
          <Field label="Tanggal kontrol" required error={tampilError} className="w-72">
            <Input
              type="date"
              min={hariIni}
              value={tanggal}
              onChange={(e) => setTanggal(e.target.value)}
            />
          </Field>
          {tanggal !== '' && !error && (
            <p className="mt-[34px] text-label text-ink-muted" aria-live="polite">
              {formatHari(tanggal)} · {formatJarakTanggal(tanggal, now)}
            </p>
          )}
        </div>
        <div className="flex justify-end">
          <Button
            type="submit"
            disabled={tanggal === '' || menyimpan}
            aria-busy={menyimpan || undefined}
            iconLeft={menyimpan ? <IkonMemuat /> : undefined}
          >
            Simpan & akhiri kunjungan
          </Button>
        </div>
      </form>
    </section>
  );
}
