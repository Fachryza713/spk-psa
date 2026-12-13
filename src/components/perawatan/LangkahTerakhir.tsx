import { ArrowRight } from 'lucide-react';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { CodeChip } from '@/components/ui/CodeChip';
import { langkahTerakhir } from '@/features/perawatan/panel';
import { ringkasanInput } from '@/knowledge/psa-tree';
import { MSG_41 } from '@/lib/pesan';
import { formatRelatif } from '@/lib/format';
import type { RiwayatEntry } from '@/types';

export interface LangkahTerakhirProps {
  pasienId: string;
  riwayat: readonly RiwayatEntry[];
  now?: Date;
}

/** Tiga entri riwayat terbaru di bawah panel perawatan (FSD §7.1, A6.6). */
export function LangkahTerakhir({ pasienId, riwayat, now = new Date() }: LangkahTerakhirProps) {
  const entri = langkahTerakhir(riwayat);
  return (
    <section
      aria-labelledby="judul-langkah-terakhir"
      className="rounded-md border border-border bg-surface px-6 py-5 shadow-card"
    >
      <h2 id="judul-langkah-terakhir" className="text-label-strong text-ink">
        Langkah terakhir
      </h2>
      {entri.length === 0 ? (
        <p className="mt-2 text-label text-ink-muted">{MSG_41}</p>
      ) : (
        <ol className="mt-3 flex flex-col gap-2.5">
          {entri.map((e) => (
            <li key={e.id} className="flex min-w-0 items-center gap-2 text-label text-ink">
              <span className="w-24 shrink-0 text-ink-muted">
                {formatRelatif(e.created_at, now)}
              </span>
              <CodeChip kode={e.node_id} />
              <span className="min-w-0 truncate">{ringkasanInput(e.node_id, e.input)}</span>
              <CodeChip kode={e.rule_id} />
              {e.tindakan_id && <CodeChip kode={e.tindakan_id} />}
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 flex justify-end">
        <ButtonLink
          to={`/dokter/pasien/${pasienId}/rekam-medis`}
          variant="ghost"
          size="sm"
          iconRight={<ArrowRight aria-hidden="true" strokeWidth={1.75} />}
        >
          Lihat rekam medis lengkap
        </ButtonLink>
      </div>
    </section>
  );
}
