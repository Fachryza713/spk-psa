import { Construction } from 'lucide-react';
import { PageHeader } from '@/components/layout/PageHeader';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import type { Crumb } from '@/components/layout/Topbar';
import { Card } from '@/components/ui/Card';
import { EmptyState } from '@/components/ui/EmptyState';

export interface SegeraProps {
  judul: string;
  /** Nomor prompt yang membangun halaman ini, misal "06". */
  prompt: string;
  /** Default: satu crumb berisi judul. */
  breadcrumbs?: Crumb[];
}

/** Placeholder halaman fitur yang belum dibuat, supaya navigasi dan guard bisa dites. */
export function Segera({ judul, prompt, breadcrumbs }: SegeraProps) {
  useBreadcrumbs(breadcrumbs ?? [{ label: judul }]);
  return (
    <>
      <PageHeader title={judul} />
      <Card>
        <EmptyState
          icon={Construction}
          title={`Segera dibangun (prompt ${prompt})`}
          description="Halaman ini dikerjakan di prompt berikutnya."
        />
      </Card>
    </>
  );
}
