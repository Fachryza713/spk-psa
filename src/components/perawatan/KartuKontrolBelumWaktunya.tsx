import { Hourglass } from 'lucide-react';
import { useId } from 'react';
import { Button } from '@/components/ui/Button';
import { LABEL_KONTROL, type KodeKontrol } from '@/features/perawatan/kontrol';
import { cn } from '@/lib/cn';
import { formatJarakTanggal, formatTanggalSingkat } from '@/lib/format';
import { msg33 } from '@/lib/pesan';

export interface KartuKontrolBelumWaktunyaProps {
  kontrol: KodeKontrol;
  /** Jadwal kontrol, yyyy-MM-dd. */
  tanggal: string;
  now?: Date;
  /** Tombol demo: tampilkan kartu pemeriksaan kontrol sebelum tanggalnya (FR-PRW-12). */
  onIsiSekarang: () => void;
  className?: string;
}

/** Kontrol belum waktunya (FSD §7.4, A6.6 keadaan 4): MSG-33 + tombol demo. */
export function KartuKontrolBelumWaktunya({
  kontrol,
  tanggal,
  now = new Date(),
  onIsiSekarang,
  className,
}: KartuKontrolBelumWaktunyaProps) {
  const teksId = useId();
  return (
    <section
      aria-labelledby={teksId}
      className={cn(
        'flex flex-col items-center gap-4 rounded-md border border-border bg-surface px-6 py-8 text-center shadow-card',
        className,
      )}
    >
      <span className="flex size-10 items-center justify-center rounded-full bg-info-soft">
        <Hourglass aria-hidden="true" strokeWidth={1.75} className="size-5 text-info" />
      </span>
      <h2 id={teksId} className="max-w-md text-body-strong text-ink">
        {msg33(
          LABEL_KONTROL[kontrol],
          formatTanggalSingkat(tanggal),
          formatJarakTanggal(tanggal, now),
        )}
      </h2>
      <Button variant="ghost" size="sm" onClick={onIsiSekarang}>
        Isi hasil kontrol sekarang (demo)
      </Button>
    </section>
  );
}
