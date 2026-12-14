import { useMemo } from 'react';
import { CodeChip } from '@/components/ui/CodeChip';
import { susunDaftar } from '@/features/pohon/daftar';
import { cn } from '@/lib/cn';
import type { RuleId } from '@/types';

export interface DaftarAturanProps {
  /** Aturan yang dilalui pasien (sorotan jalur). */
  dilalui?: ReadonlySet<RuleId>;
  className?: string;
}

/**
 * Alternatif teks diagram (aksesibilitas): node pemeriksaan P01–P07 dan cabang aturannya
 * dalam daftar bertingkat, dibangun dari basis pengetahuan yang sama dengan diagram.
 */
export function DaftarAturan({ dilalui, className }: DaftarAturanProps) {
  const daftar = useMemo(() => susunDaftar(), []);
  return (
    <ol
      aria-label="Pohon keputusan sebagai daftar"
      className={cn(
        'space-y-4 rounded-md border border-border bg-surface p-6 shadow-card',
        className,
      )}
    >
      {daftar.map(({ node, cabang }) => (
        <li key={node.id}>
          <h2 className="flex items-center gap-2 text-heading text-ink">
            <CodeChip kode={node.id} />
            {node.nama}
          </h2>
          <ul className="ml-3 mt-2 space-y-1 border-l-2 border-border pl-4">
            {cabang.map(({ rule, hasil, akibat }) => {
              const sorot = dilalui?.has(rule.id) ?? false;
              return (
                <li
                  key={rule.id}
                  className={cn(
                    'flex flex-wrap items-center gap-x-2 gap-y-1 rounded-sm px-2 py-1 text-body',
                    sorot && 'bg-primary-soft',
                  )}
                >
                  <CodeChip kode={rule.id} />
                  <span className="text-ink">
                    Jika <strong className="font-semibold">{hasil}</strong>: {akibat}.
                  </span>
                  {sorot && (
                    <span className="text-label font-semibold text-primary-strong">
                      Dilalui pasien
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
    </ol>
  );
}
