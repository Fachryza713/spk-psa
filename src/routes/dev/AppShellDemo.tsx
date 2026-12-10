import { ArrowRight } from 'lucide-react';
import { useState } from 'react';
import { AppShell } from '@/components/layout/AppShell';
import { PageHeader } from '@/components/layout/PageHeader';
import { Button } from '@/components/ui/Button';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge } from '@/components/ui/StatusBadge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { useToast } from '@/components/ui/toast-context';

// Contoh AppShell dengan menu dokter (prompt 01, /_ui/app-shell), acuan Figma 9:1020.
// Data contoh statis; halaman dashboard sesungguhnya dibuat di prompt 08.
const BARU = [
  { nama: 'Nur Aini', rm: 'RM-2026-0001', gigi: '36' },
  { nama: 'Maya Sari', rm: 'RM-2026-0007', gigi: '47' },
  { nama: 'Rina Wulandari', rm: 'RM-2026-0008', gigi: '16' },
];

export function AppShellDemo() {
  const { toast } = useToast();
  const [tab, setTab] = useState('baru');

  return (
    <AppShell
      role="dokter"
      userName="drg. Andi"
      breadcrumbs={[{ label: 'Dashboard pasien' }]}
      activePath="/dokter"
      onLogout={() => toast({ message: 'Logout dibuat di prompt 05.', variant: 'info' })}
    >
      <PageHeader title="Dashboard pasien" subtitle="Kamis, 10 Des 2026" />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList
          aria-label="Ringkasan pasien"
          variant="plain"
          className="mb-6 grid grid-cols-4 gap-4"
        >
          <TabsTrigger value="baru" asChild>
            <StatCard label="Pasien baru" value={3} notify />
          </TabsTrigger>
          <TabsTrigger value="perawatan" asChild>
            <StatCard label="Dalam perawatan" value={2} />
          </TabsTrigger>
          <TabsTrigger value="kontrol" asChild>
            <StatCard label="Menunggu kontrol" value={1} />
          </TabsTrigger>
          <TabsTrigger value="selesai" asChild>
            <StatCard label="Selesai" value={0} />
          </TabsTrigger>
        </TabsList>
      </Tabs>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList aria-label="Daftar pasien">
          <TabsTrigger value="baru" count={3}>
            Pasien baru
          </TabsTrigger>
          <TabsTrigger value="perawatan" count={2}>
            Dalam perawatan
          </TabsTrigger>
          <TabsTrigger value="kontrol" count={1}>
            Menunggu kontrol
          </TabsTrigger>
          <TabsTrigger value="selesai" count={0}>
            Selesai
          </TabsTrigger>
        </TabsList>
        <TabsContent value="baru">
          <Table caption="Pasien baru">
            <TableHeader>
              <tr>
                <TableHead>Pasien</TableHead>
                <TableHead>No. RM</TableHead>
                <TableHead>Gigi</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {BARU.map((p) => (
                <TableRow key={p.rm}>
                  <TableCell className="text-body-strong">{p.nama}</TableCell>
                  <TableCell className="font-mono text-code text-ink-muted">{p.rm}</TableCell>
                  <TableCell>{p.gigi}</TableCell>
                  <TableCell>
                    <StatusBadge status="baru" />
                  </TableCell>
                  <TableCell className="text-right">
                    <Button size="sm" iconRight={<ArrowRight aria-hidden="true" />}>
                      Mulai perawatan
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </TabsContent>
        <TabsContent value="perawatan">Isi tab Dalam perawatan (prompt 08).</TabsContent>
        <TabsContent value="kontrol">Isi tab Menunggu kontrol (prompt 08).</TabsContent>
        <TabsContent value="selesai">Isi tab Selesai (prompt 08).</TabsContent>
      </Tabs>
    </AppShell>
  );
}
