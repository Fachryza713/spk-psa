import { Spinner } from '@/components/ui/Spinner';

/** Tampilan saat halaman atau sesi sedang dimuat. `penuh`: setinggi layar (di luar AppShell). */
export function MemuatHalaman({ penuh = false }: { penuh?: boolean }) {
  return (
    <div
      className={
        penuh ? 'flex min-h-screen items-center justify-center' : 'flex justify-center py-12'
      }
    >
      <Spinner size="md" showLabel label="Memuat halaman…" />
    </div>
  );
}
