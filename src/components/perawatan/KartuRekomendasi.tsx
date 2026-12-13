import { ArrowRight, Lightbulb } from 'lucide-react';
import { useEffect, useId, useRef, type ReactNode } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeChip } from '@/components/ui/CodeChip';
import { labelTombolUtama } from '@/features/perawatan/panel';
import { describeRule, RULES, TINDAKAN } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import { MSG_34 } from '@/lib/pesan';
import type { NodeId, RiwayatEntry } from '@/types';
import { IkonMemuat } from './KartuPemeriksaan';

export interface KartuRekomendasiProps {
  /** Entri riwayat yang memicu tindakan (tindakan_id terisi, next_node bukan SELESAI). */
  entri: Pick<RiwayatEntry, 'rule_id' | 'tindakan_id' | 'next_node'>;
  memproses?: boolean;
  onKonfirmasi: () => void;
  /** Tombol sekunder di kiri tombol utama, misal "Akhiri kunjungan" (FSD §7.5). */
  aksiSekunder?: ReactNode;
  /** Pindahkan fokus ke judul tindakan saat kartu muncul (§B10.17). */
  fokus?: boolean;
  className?: string;
}

/**
 * Kartu rekomendasi (FSD §7.5, UI-UX §B10.17): tindakan, aturan yang terpicu, penjelasan, dan
 * pernyataan MSG-34. Semua teks dari basis pengetahuan.
 */
export function KartuRekomendasi({
  entri,
  memproses = false,
  onKonfirmasi,
  aksiSekunder,
  fokus = false,
  className,
}: KartuRekomendasiProps) {
  const judulId = useId();
  const judulRef = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (fokus) judulRef.current?.focus();
  }, [fokus]);

  const rule = RULES.find((r) => r.id === entri.rule_id);
  const tindakan = entri.tindakan_id ? TINDAKAN[entri.tindakan_id] : undefined;
  if (!rule || !tindakan || entri.next_node === 'SELESAI') return null;
  const next: NodeId = entri.next_node;

  return (
    <div
      role="region"
      aria-live="polite"
      aria-labelledby={judulId}
      className={cn(
        'rounded-md border border-l-4 border-border border-l-action bg-action-soft p-6 shadow-card',
        className,
      )}
    >
      <p className="flex items-center gap-2 text-label text-ink-muted">
        <Lightbulb aria-hidden="true" strokeWidth={1.75} className="size-4 text-action-strong" />
        Rekomendasi sistem
      </p>
      <h2
        id={judulId}
        ref={judulRef}
        tabIndex={-1}
        className="mt-2 flex items-center gap-3 text-title text-action-strong outline-none"
      >
        {/* Spasi supaya nama aksesibel "T03 Matikan saraf", bukan "T03Matikan saraf". */}
        <CodeChip kode={tindakan.id} /> {tindakan.nama}
      </h2>

      <h3 className="mt-5 text-label-strong text-ink">Alasan</h3>
      <p className="mt-1.5 flex flex-wrap items-center gap-2">
        <CodeChip kode={rule.id} />
        <span className="font-mono text-label text-ink">{describeRule(rule)}</span>
      </p>
      <p className="mt-2 text-body text-ink">{tindakan.penjelasan}</p>

      <hr className="my-4 border-border" />
      <p className="text-caption text-ink-muted">{MSG_34}</p>

      <div className="mt-5 flex flex-wrap justify-end gap-3">
        {aksiSekunder}
        <Button
          onClick={onKonfirmasi}
          disabled={memproses}
          aria-busy={memproses || undefined}
          iconLeft={memproses ? <IkonMemuat /> : undefined}
          iconRight={memproses ? undefined : <ArrowRight aria-hidden="true" strokeWidth={1.75} />}
        >
          {labelTombolUtama(tindakan.id, next)}
        </Button>
      </div>
    </div>
  );
}
