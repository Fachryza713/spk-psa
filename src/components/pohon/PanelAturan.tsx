import { PanelRightClose, PanelRightOpen, X } from 'lucide-react';
import { CodeChip } from '@/components/ui/CodeChip';
import { Button } from '@/components/ui/Button';
import { describeRule, NODES, RULES } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import type { NodeId, RuleId } from '@/types';

export interface PanelAturanProps {
  terbuka: boolean;
  onTerbuka: (terbuka: boolean) => void;
  /** Node pemeriksaan yang diklik di diagram. */
  dipilih: NodeId | null;
  onTutupDetail: () => void;
  /** Aturan yang dilalui pasien (sorotan jalur). */
  dilalui?: ReadonlySet<RuleId>;
  className?: string;
}

const ID_ISI = 'panel-aturan-isi';
const ID_JUDUL = 'panel-aturan-judul';

/**
 * Panel kanan halaman pohon keputusan (A6.9, FR-PHN-03): detail node pemeriksaan yang diklik
 * dan tabel aturan R01–R14. Bisa dilipat supaya kanvas lebih lebar.
 */
export function PanelAturan({
  terbuka,
  onTerbuka,
  dipilih,
  onTutupDetail,
  dilalui,
  className,
}: PanelAturanProps) {
  if (!terbuka) {
    return (
      <aside aria-label="Panel aturan" className={cn('shrink-0', className)}>
        <Button
          variant="secondary"
          size="icon"
          aria-label="Tampilkan panel aturan"
          aria-expanded={false}
          aria-controls={ID_ISI}
          onClick={() => onTerbuka(true)}
        >
          <PanelRightOpen aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </aside>
    );
  }
  return (
    <aside
      aria-label="Panel aturan"
      className={cn(
        'flex w-[360px] shrink-0 flex-col overflow-hidden rounded-md border border-border bg-surface shadow-card',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2">
        <h2 id={ID_JUDUL} className="text-heading text-ink">
          Aturan (R01–R14)
        </h2>
        <Button
          variant="ghost"
          size="icon"
          aria-label="Lipat panel aturan"
          aria-expanded
          aria-controls={ID_ISI}
          onClick={() => onTerbuka(false)}
        >
          <PanelRightClose aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      <div
        id={ID_ISI}
        // Area gulir bisa difokus supaya tabel bisa digulir dengan keyboard (§B13).
        tabIndex={0}
        role="region"
        aria-labelledby={ID_JUDUL}
        className="min-h-0 flex-1 overflow-y-auto focus-visible:outline-offset-[-2px]"
      >
        {dipilih && <DetailNode node={dipilih} onTutup={onTutupDetail} />}
        <TabelAturan dilalui={dilalui} />
      </div>
    </aside>
  );
}

/** Nama, petunjuk, isian, dan aturan satu node pemeriksaan (klik node P di diagram). */
function DetailNode({ node, onTutup }: { node: NodeId; onTutup: () => void }) {
  const def = NODES[node];
  return (
    <section aria-labelledby="detail-node-judul" className="border-b border-border bg-bg px-4 py-4">
      <div className="flex items-start gap-2">
        <CodeChip kode={node} />
        <h3 id="detail-node-judul" className="flex-1 text-body-strong text-ink">
          {def.nama}
        </h3>
        <Button variant="ghost" size="icon" aria-label="Tutup detail node" onClick={onTutup}>
          <X aria-hidden="true" strokeWidth={1.75} />
        </Button>
      </div>
      <p className="mt-2 text-label text-ink-muted">{def.petunjuk}</p>
      <dl className="mt-3 space-y-1 text-label">
        {def.fields.map((f) => (
          <div key={f.key}>
            <dt className="font-semibold text-ink">{f.label}</dt>
            <dd className="text-ink-muted">{f.options.map((o) => o.label).join(' / ')}</dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

/** Tabel aturan R01–R14: ID, kalimat JIKA–MAKA (`describeRule`), node berikutnya. */
function TabelAturan({ dilalui }: { dilalui?: ReadonlySet<RuleId> }) {
  return (
    <table className="w-full border-collapse text-left text-label">
      <caption className="sr-only">
        Aturan basis pengetahuan R01–R14
        {dilalui ? '; baris yang disorot dilalui pasien' : ''}
      </caption>
      <thead className="sticky top-0 bg-surface-muted">
        <tr>
          <th scope="col" className="px-4 py-2 text-table-header uppercase text-ink-muted">
            ID
          </th>
          <th scope="col" className="py-2 pr-2 text-table-header uppercase text-ink-muted">
            Aturan
          </th>
          <th scope="col" className="py-2 pr-4 text-table-header uppercase text-ink-muted">
            Lanjut ke
          </th>
        </tr>
      </thead>
      <tbody>
        {RULES.map((rule) => {
          const sorot = dilalui?.has(rule.id) ?? false;
          return (
            <tr
              key={rule.id}
              className={cn('border-t border-border align-top', sorot && 'bg-primary-soft')}
            >
              <th
                scope="row"
                className={cn(
                  'px-4 py-2 font-normal',
                  sorot && 'border-l-[3px] border-l-primary pl-[13px]',
                )}
              >
                <CodeChip kode={rule.id} />
                {sorot && <span className="sr-only"> (dilalui)</span>}
              </th>
              <td className="py-2 pr-2 font-mono text-caption text-ink">{describeRule(rule)}</td>
              <td className="py-2 pr-4">
                {rule.next === 'SELESAI' ? (
                  <span className="text-ink-muted">Selesai</span>
                ) : (
                  <CodeChip kode={rule.next} />
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
