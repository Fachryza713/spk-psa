import { ArrowLeftRight, CircleCheck, CircleX, RotateCcw, type LucideIcon } from 'lucide-react';
import { Badge, type BadgeTone } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { CodeChip } from '@/components/ui/CodeChip';
import {
  kalimatPindah,
  namaAkun,
  type BarisTimeline,
  type HasilSiklus,
  type SiklusTimeline,
} from '@/features/rekam-medis/group';
import { describeRule, NODES, RULES, ringkasanInput, TINDAKAN } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import { formatJam, formatTanggalSingkat } from '@/lib/format';
import type { EntriRekamMedis, LogPindahRekamMedis } from '@/types';

const BADGE_SIKLUS: Record<HasilSiklus, { label: string; tone: BadgeTone; icon: LucideIcon }> = {
  gagal: { label: 'Gagal', tone: 'danger', icon: CircleX },
  diulang: { label: 'Diulang', tone: 'muted', icon: RotateCcw },
  berhasil: { label: 'Berhasil', tone: 'success', icon: CircleCheck },
};

// Kolom baris (§B10.19): jam · "Perawatan n" · kode + ringkasan · nama dokter (kanan).
// Catatan dan log pindah mulai di kolom ketiga supaya sejajar dengan chip P.
const KOLOM = 'grid grid-cols-[2.75rem_6.5rem_minmax(0,1fr)_auto] gap-x-3';

export interface TimelineRekamMedisProps {
  siklus: readonly SiklusTimeline[];
}

/** Timeline rekam medis (FSD §9.1, UI-UX §B10.19): satu kartu per siklus, hanya baca. */
export function TimelineRekamMedis({ siklus }: TimelineRekamMedisProps) {
  return (
    <div className="flex flex-col gap-6 print:gap-4">
      {siklus.map((s) => {
        const badge = s.hasil ? BADGE_SIKLUS[s.hasil] : null;
        return (
          <Card
            key={s.siklus}
            as="section"
            aria-labelledby={`siklus-${s.siklus}`}
            className="print:shadow-none"
          >
            <div className="flex break-after-avoid items-center gap-3">
              <h2 id={`siklus-${s.siklus}`} className="text-heading text-ink">
                Siklus {s.siklus}
              </h2>
              {badge && (
                <Badge tone={badge.tone} icon={badge.icon}>
                  {badge.label}
                </Badge>
              )}
            </div>
            {s.kunjungan.map((k) => (
              <div key={k.kunjungan} className="mt-5">
                <h3 className="break-after-avoid text-label text-ink-muted">
                  Kunjungan {k.kunjungan}
                  {k.tanggal && ` · ${formatTanggalSingkat(k.tanggal)}`}
                </h3>
                <ol className="ml-1 mt-2 border-l-2 border-border">
                  {k.baris.map((b) => (
                    <Baris key={`${b.jenis}-${b.id}`} baris={b} />
                  ))}
                </ol>
              </div>
            ))}
          </Card>
        );
      })}
    </div>
  );
}

function Baris({ baris }: { baris: BarisTimeline }) {
  return baris.jenis === 'entri' ? (
    <BarisEntri entri={baris.entri} />
  ) : (
    <BarisPindah log={baris.log} />
  );
}

/** Titik di garis kiri: 10 px, amber jika ada tindakan, teal jika tidak, abu untuk log. */
function Titik({ className }: { className: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        'absolute -left-1.5 top-[15px] size-2.5 rounded-full ring-2 ring-surface',
        className,
      )}
    />
  );
}

function BarisEntri({ entri }: { entri: EntriRekamMedis }) {
  const rule = RULES.find((r) => r.id === entri.rule_id);
  const tindakan = entri.tindakan_id ? TINDAKAN[entri.tindakan_id] : null;
  return (
    <li className={cn(KOLOM, 'relative items-baseline break-inside-avoid py-2 pl-6 text-label')}>
      <Titik className={tindakan ? 'bg-action' : 'bg-primary'} />
      <time dateTime={entri.created_at} className="text-caption tabular-nums text-ink-muted">
        {formatJam(entri.created_at)}
      </time>
      <span className="text-ink-muted">Perawatan {entri.perawatan_ke}</span>
      <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
        <CodeChip kode={entri.node_id} title={`${entri.node_id} ${NODES[entri.node_id].nama}`} />
        <span className="text-ink">{ringkasanInput(entri.node_id, entri.input)}</span>
        <CodeChip kode={entri.rule_id} title={rule ? describeRule(rule) : undefined} />
        {tindakan && <CodeChip kode={tindakan.id} title={`${tindakan.id} ${tindakan.nama}`} />}
      </span>
      <span className="pl-4 text-right text-ink-muted">{namaAkun(entri.dokter)}</span>
      {entri.catatan && (
        <p className="col-span-2 col-start-3 mt-1 break-words text-caption text-ink-muted">
          Catatan: {entri.catatan}
        </p>
      )}
    </li>
  );
}

export function BarisPindah({ log }: { log: LogPindahRekamMedis }) {
  return (
    <li className={cn(KOLOM, 'relative items-baseline break-inside-avoid py-2 pl-6 text-label')}>
      <Titik className="bg-border-strong" />
      <time dateTime={log.created_at} className="text-caption tabular-nums text-ink-subtle">
        {formatJam(log.created_at)}
      </time>
      <p className="col-span-3 italic text-ink-subtle">
        <ArrowLeftRight
          aria-hidden="true"
          strokeWidth={1.75}
          className="mr-2 inline size-4 align-[-3px]"
        />
        {/* Tanggal ditulis lengkap: log bisa terjadi di hari lain dari kunjungan tempatnya disisipkan. */}
        {kalimatPindah(log)} · {formatTanggalSingkat(log.created_at)}
      </p>
    </li>
  );
}
