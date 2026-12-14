import { FileText, GitFork } from 'lucide-react';
import type { ReactNode } from 'react';
import { ButtonLink } from '@/components/ui/ButtonLink';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { rutePohonPasien } from '@/features/pohon/rute';
import { formatUmurJenisKelamin } from '@/lib/format';
import type { PasienView } from '@/types';

export interface HeaderPasienProps {
  pasien: Pick<PasienView, 'id' | 'nama' | 'no_rm' | 'gigi' | 'umur' | 'jenis_kelamin' | 'status'>;
  /** Tombol tambahan di paling kanan, misal "Akhiri kunjungan". */
  aksi?: ReactNode;
}

/**
 * Header pasien halaman perawatan (UI-UX §B10.18): tetap di atas saat halaman digulir.
 * Margin negatif membentangkan header selebar area konten (melewati padding `main`).
 */
export function HeaderPasien({ pasien, aksi }: HeaderPasienProps) {
  return (
    <header className="sticky top-0 z-sticky -mx-8 -mt-8 mb-6 border-b border-border bg-surface px-8">
      <div className="mx-auto flex h-16 max-w-content items-center gap-4">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-heading text-ink">{pasien.nama}</h1>
          <p className="truncate text-label text-ink-muted">
            <span className="font-mono">{pasien.no_rm}</span> · Gigi {pasien.gigi} ·{' '}
            {formatUmurJenisKelamin(pasien.umur, pasien.jenis_kelamin)}
          </p>
        </div>
        <StatusBadge status={pasien.status} />
        <ButtonLink
          to={`/dokter/pasien/${pasien.id}/rekam-medis`}
          variant="secondary"
          size="sm"
          iconLeft={<FileText aria-hidden="true" strokeWidth={1.75} />}
        >
          Rekam medis
        </ButtonLink>
        <ButtonLink
          to={rutePohonPasien(pasien.id)}
          variant="secondary"
          size="sm"
          iconLeft={<GitFork aria-hidden="true" strokeWidth={1.75} />}
        >
          Jalur di pohon
        </ButtonLink>
        {aksi}
      </div>
    </header>
  );
}
