import { Spinner } from '@/components/ui/Spinner';

/** Tampilan saat halaman atau sesi sedang dimuat. `penuh`: setinggi layar (di luar AppShell). */
export function MemuatHalaman({ penuh = false }: { penuh?: boolean }) {
  if (penuh) {
    // Di luar AppShell belum ada landmark dan judul halaman; axe meminta keduanya (§B13).
    return (
      <main className="flex min-h-screen items-center justify-center">
        <h1 className="sr-only">SPK PSA</h1>
        <Spinner size="md" showLabel label="Memuat halaman…" />
      </main>
    );
  }
  return (
    <div className="flex justify-center py-12">
      <Spinner size="md" showLabel label="Memuat halaman…" />
    </div>
  );
}
