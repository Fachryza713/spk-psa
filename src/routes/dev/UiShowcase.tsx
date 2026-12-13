import { ArrowLeftRight, ArrowRight, Inbox, Plus, Search, SearchX, Trash2 } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { PageHeader } from '@/components/layout/PageHeader';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { CodeChip } from '@/components/ui/CodeChip';
import { Dialog } from '@/components/ui/Dialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';
import { RadioCard } from '@/components/ui/RadioCard';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { Segmented } from '@/components/ui/Segmented';
import { Select } from '@/components/ui/Select';
import { Sheet } from '@/components/ui/Sheet';
import { Spinner } from '@/components/ui/Spinner';
import { StatCard } from '@/components/ui/StatCard';
import { StatusBadge, type StatusPasien } from '@/components/ui/StatusBadge';
import {
  Table,
  TableActions,
  TableBody,
  TableCell,
  TableEmpty,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { Textarea } from '@/components/ui/Textarea';
import { Toast } from '@/components/ui/Toast';
import { useToast } from '@/components/ui/toast-context';
import { Tooltip } from '@/components/ui/Tooltip';

// Halaman pembanding dengan Figma (prompt 01). Hanya dimuat saat import.meta.env.DEV.
// Semua kontrol diletakkan di atas Card (surface): border-strong di atas bg hanya 2.93:1.

function Section({
  id,
  title,
  figma,
  children,
}: {
  id: string;
  title: string;
  figma: string;
  children: ReactNode;
}) {
  return (
    <Card
      id={id}
      title={title}
      actions={<span className="font-mono text-caption text-ink-subtle">Figma {figma}</span>}
      className="scroll-mt-6"
    >
      {children}
    </Card>
  );
}

function Row({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <p className="text-caption text-ink-subtle">{label}</p>}
      <div className="flex flex-wrap items-center gap-4">{children}</div>
    </div>
  );
}

const SWATCHES: Array<{ name: string; className: string }> = [
  { name: 'bg', className: 'bg-bg' },
  { name: 'surface', className: 'bg-surface' },
  { name: 'surface-muted', className: 'bg-surface-muted' },
  { name: 'border', className: 'bg-border' },
  { name: 'border-strong', className: 'bg-border-strong' },
  { name: 'ink', className: 'bg-ink' },
  { name: 'ink-muted', className: 'bg-ink-muted' },
  { name: 'ink-subtle', className: 'bg-ink-subtle' },
  { name: 'primary', className: 'bg-primary' },
  { name: 'primary-strong', className: 'bg-primary-strong' },
  { name: 'primary-soft', className: 'bg-primary-soft' },
  { name: 'action', className: 'bg-action' },
  { name: 'action-strong', className: 'bg-action-strong' },
  { name: 'action-soft', className: 'bg-action-soft' },
  { name: 'success', className: 'bg-success' },
  { name: 'success-soft', className: 'bg-success-soft' },
  { name: 'danger', className: 'bg-danger' },
  { name: 'danger-soft', className: 'bg-danger-soft' },
  { name: 'info', className: 'bg-info' },
  { name: 'info-soft', className: 'bg-info-soft' },
];

// Rasio dihitung ulang dengan rumus WCAG 2.1 (lihat docs/figma-map.md, Cek kontras).
const CONTRAST: Array<{ pair: string; ratio: string; sample: string }> = [
  { pair: 'ink di surface', ratio: '16.76', sample: 'bg-surface text-ink' },
  { pair: 'ink-muted di surface', ratio: '5.62', sample: 'bg-surface text-ink-muted' },
  { pair: 'ink-muted di surface-muted', ratio: '5.01', sample: 'bg-surface-muted text-ink-muted' },
  { pair: 'ink-muted di primary-soft', ratio: '4.88', sample: 'bg-primary-soft text-ink-muted' },
  { pair: 'ink-subtle di surface', ratio: '4.91', sample: 'bg-surface text-ink-subtle' },
  { pair: 'ink-subtle di bg', ratio: '4.60', sample: 'bg-bg text-ink-subtle' },
  { pair: 'on-primary di primary', ratio: '5.06', sample: 'bg-primary text-on-primary' },
  { pair: 'on-primary di action', ratio: '4.58', sample: 'bg-action text-on-primary' },
  { pair: 'on-primary di danger', ratio: '6.57', sample: 'bg-danger text-on-primary' },
  {
    pair: 'primary-strong di primary-soft',
    ratio: '6.17',
    sample: 'bg-primary-soft text-primary-strong',
  },
  { pair: 'success di success-soft', ratio: '4.71', sample: 'bg-success-soft text-success' },
  { pair: 'danger di danger-soft', ratio: '5.75', sample: 'bg-danger-soft text-danger' },
  { pair: 'info di info-soft', ratio: '5.28', sample: 'bg-info-soft text-info' },
];

const TYPE_SCALE = [
  { token: 'text-display', className: 'text-display', note: '24/32 700' },
  { token: 'text-title', className: 'text-title', note: '20/28 600' },
  { token: 'text-heading', className: 'text-heading', note: '16/24 600' },
  { token: 'text-body', className: 'text-body', note: '15/24 400' },
  { token: 'text-body-strong', className: 'text-body-strong', note: '15/24 600' },
  { token: 'text-label', className: 'text-label', note: '13/20 500' },
  { token: 'text-label-strong', className: 'text-label-strong', note: '13/20 600' },
  { token: 'text-caption', className: 'text-caption', note: '12/16 400' },
  { token: 'text-stat', className: 'text-stat', note: '32/40 700' },
  { token: 'text-code', className: 'font-mono text-code', note: 'JetBrains Mono 13/20 700' },
  {
    token: 'text-table-header',
    className: 'text-table-header uppercase',
    note: '12/16 600 0.02em',
  },
];

const PASIEN: Array<{ nama: string; rm: string; gigi: string; status: StatusPasien }> = [
  { nama: 'Nur Aini', rm: 'RM-2026-0001', gigi: '36', status: 'baru' },
  { nama: 'Budi Santoso', rm: 'RM-2026-0002', gigi: '46', status: 'dalam_perawatan' },
  { nama: 'Siti Rahmawati', rm: 'RM-2026-0003', gigi: '26', status: 'menunggu_kontrol' },
  { nama: 'Ahmad Fauzi', rm: 'RM-2026-0004', gigi: '21', status: 'berhasil' },
  { nama: 'Dewi Lestari', rm: 'RM-2026-0005', gigi: '16', status: 'gagal' },
  { nama: 'Rudi Hartono', rm: 'RM-2026-0006', gigi: '37', status: 'dalam_perawatan' },
  { nama: 'Maya Sari', rm: 'RM-2026-0007', gigi: '47', status: 'baru' },
];

const SHELL_WIDTHS = [
  { value: '1440', label: '1440 px' },
  { value: '1280', label: '1280 px' },
  { value: '1024', label: '1024 px' },
];

export function UiShowcase() {
  const { toast } = useToast();
  const [ce, setCe] = useState<string>();
  const [jalur, setJalur] = useState('sekali');
  const [perkusi, setPerkusi] = useState('negatif');
  const [statTab, setStatTab] = useState('baru');
  const [dialog, setDialog] = useState<'none' | 'default' | 'danger'>('none');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [shellWidth, setShellWidth] = useState('1440');

  return (
    <div className="mx-auto max-w-content p-8">
      <PageHeader
        title="Komponen UI SPK PSA"
        subtitle="Halaman pembanding dengan Figma. Hanya ada di mode pengembangan (/_ui)."
        actions={
          <Button
            variant="secondary"
            iconLeft={<Plus aria-hidden="true" />}
            onClick={() => toast({ message: 'Contoh aksi halaman.', variant: 'info' })}
          >
            Aksi halaman
          </Button>
        }
      />

      <div className="flex flex-col gap-6">
        <Section id="warna" title="Warna (token semantic)" figma="0:1 · color/*">
          <div className="grid grid-cols-5 gap-4">
            {SWATCHES.map((s) => (
              <div key={s.name} className="flex items-center gap-2">
                <span
                  className={`size-8 shrink-0 rounded-sm border border-border ${s.className}`}
                />
                <span className="font-mono text-caption text-ink-muted">{s.name}</span>
              </div>
            ))}
          </div>
          <h3 className="mt-6 text-label-strong text-ink">Kontras teks/latar (§B2.4)</h3>
          <ul className="mt-2 grid grid-cols-2 gap-2">
            {CONTRAST.map((c) => (
              <li
                key={c.pair}
                className={`flex items-center justify-between rounded-sm border border-border px-3 py-2 text-label ${c.sample}`}
              >
                <span>{c.pair}</span>
                <span className="tabular-nums">{c.ratio}:1</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="logo" title="Logo" figma="— · public/brand">
          <div className="flex flex-wrap items-end gap-10">
            <Row label="mark 32 px (sidebar ≥ 1280 px)">
              <Logo variant="mark" size={32} />
            </Row>
            <Row label="mark 40 px (sidebar mode ikon)">
              <Logo variant="mark" size={40} />
            </Row>
            <Row label="mark 28 px di kotak putih, latar primary (login)">
              <span className="flex size-14 items-center justify-center rounded-sm bg-primary">
                <span className="flex size-10 items-center justify-center rounded-sm bg-on-primary">
                  <Logo variant="mark" size={28} />
                </span>
              </span>
            </Row>
            <Row label="full 120 px">
              <Logo variant="full" size={120} />
            </Row>
          </div>
        </Section>

        <Section id="tipografi" title="Tipografi" figma="0:1 · text styles">
          <div className="flex flex-col gap-3">
            {TYPE_SCALE.map((t) => (
              <div key={t.token} className="flex items-baseline gap-6">
                <span className="w-40 shrink-0 font-mono text-caption text-ink-subtle">
                  {t.token}
                </span>
                <span className={`${t.className} text-ink`}>Perawatan saluran akar P03</span>
                <span className="text-caption text-ink-subtle">{t.note}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section id="button" title="Button" figma="3:43">
          <div className="flex flex-col gap-4">
            <Row label="md">
              <Button>Simpan</Button>
              <Button variant="secondary">Simpan</Button>
              <Button variant="danger">Simpan</Button>
              <Button variant="ghost">Simpan</Button>
            </Row>
            <Row label="sm">
              <Button size="sm">Simpan</Button>
              <Button size="sm" variant="secondary">
                Simpan
              </Button>
              <Button size="sm" variant="danger">
                Simpan
              </Button>
              <Button size="sm" variant="ghost">
                Simpan
              </Button>
            </Row>
            <Row label="Dengan ikon, nonaktif, icon">
              <Button iconRight={<ArrowRight aria-hidden="true" />}>Simpan hasil</Button>
              <Button variant="secondary" iconLeft={<ArrowLeftRight aria-hidden="true" />}>
                Pindahkan
              </Button>
              <Button disabled>Simpan hasil</Button>
              <Button variant="secondary" disabled>
                Batal
              </Button>
              <Tooltip content="Hapus">
                <Button size="icon" variant="ghost" aria-label="Hapus">
                  <Trash2 aria-hidden="true" />
                </Button>
              </Tooltip>
              <Tooltip content="Pindahkan dokter">
                <Button size="icon" variant="secondary" aria-label="Pindahkan dokter">
                  <ArrowLeftRight aria-hidden="true" />
                </Button>
              </Tooltip>
            </Row>
          </div>
        </Section>

        <Section id="field" title="Input, Field, Textarea, Select" figma="3:128">
          <div className="grid grid-cols-2 gap-x-6 gap-y-4">
            <Field label="Nama lengkap" required helper="Sesuai kartu identitas.">
              <Input placeholder="Contoh: Nur Aini" />
            </Field>
            <Field label="Nama lengkap" required helper="Sesuai kartu identitas.">
              <Input defaultValue="Nur Aini" />
            </Field>
            <Field label="Nama lengkap" required error="Nama wajib diisi, 3–60 karakter.">
              <Input defaultValue="Nu" />
            </Field>
            <Field label="Nama lengkap" required disabled helper="Sesuai kartu identitas.">
              <Input defaultValue="Contoh: Nur Aini" />
            </Field>
            <Field label="Cari pasien">
              <Input
                type="search"
                placeholder="Nama atau no. RM"
                iconLeft={<Search aria-hidden="true" />}
              />
            </Field>
            <Field label="Dokter gigi PSA" required helper="Dokter yang menangani pasien.">
              <Select
                placeholder="Pilih dokter"
                options={[
                  { value: 'andi', label: 'drg. Andi' },
                  { value: 'sinta', label: 'drg. Sinta' },
                ]}
              />
            </Field>
            <Field label="Keluhan" helper="Maksimal 300 karakter.">
              <Textarea placeholder="Contoh: Gigi kiri bawah sakit saat minum dingin." />
            </Field>
            <Field label="Dokter tujuan" required error="Pilih dokter tujuan.">
              <Select
                placeholder="Pilih dokter"
                options={[{ value: 'andi', label: 'drg. Andi' }]}
              />
            </Field>
          </div>
        </Section>

        <Section
          id="radio"
          title="RadioCard, RadioCardGroup, Segmented"
          figma="4:45 · 20:11399 · 4:56"
        >
          <div className="flex flex-col gap-6">
            <RadioCardGroup label="Hasil tes CE (horizontal)" value={ce} onValueChange={setCe}>
              <RadioCard value="negatif" label="Negatif" hint="Tidak terasa sakit" />
              <RadioCard value="positif" label="Positif" hint="Terasa sakit" />
            </RadioCardGroup>
            <div className="grid grid-cols-2 gap-6">
              <RadioCardGroup
                label="Jalur dari hasil rontgen (vertikal)"
                orientation="vertical"
                value={jalur}
                onValueChange={setJalur}
              >
                <RadioCard
                  value="sekali"
                  label="Sekali kunjungan"
                  hint="Saluran akar lurus dan bersih"
                />
                <RadioCard value="multi" label="Multikunjungan" hint="Perlu beberapa kali datang" />
              </RadioCardGroup>
              <RadioCardGroup label="Nonaktif" orientation="vertical" disabled defaultValue="a">
                <RadioCard value="a" label="Selesai diisi" />
                <RadioCard value="b" label="Belum selesai" />
              </RadioCardGroup>
            </div>
            <div className="flex items-center justify-between gap-4 rounded-sm border border-border p-4">
              <span id="label-perkusi" className="text-body-strong text-ink">
                Perkusi
              </span>
              <Segmented
                aria-labelledby="label-perkusi"
                className="w-60"
                value={perkusi}
                onValueChange={setPerkusi}
                options={[
                  { value: 'negatif', label: 'Negatif' },
                  { value: 'positif', label: 'Positif' },
                ]}
              />
            </div>
          </div>
        </Section>

        <Section id="chip-badge" title="CodeChip, StatusBadge, Badge peran" figma="3:50 · 3:83">
          <div className="flex flex-col gap-4">
            <Row label="CodeChip">
              <CodeChip kode="P03" title="P03 Cek saraf dengan cairan CE" />
              <CodeChip kode="T03" title="T03 Matikan saraf" />
              <CodeChip kode="R08" />
            </Row>
            <Row label="StatusBadge">
              <StatusBadge status="baru" />
              <StatusBadge status="dalam_perawatan" />
              <StatusBadge status="menunggu_kontrol" />
              <StatusBadge status="berhasil" />
              <StatusBadge status="gagal" />
            </Row>
            <Row label="Badge Netral (peran)">
              <Badge tone="neutral">Dokter gigi PSA</Badge>
              <Badge tone="neutral">Resepsionis</Badge>
              <Badge tone="neutral">Admin</Badge>
            </Row>
          </div>
        </Section>

        <Section id="stat-tabs" title="StatCard dan Tabs" figma="4:107 · 4:98">
          <Tabs value={statTab} onValueChange={setStatTab}>
            <TabsList
              aria-label="Ringkasan pasien"
              variant="plain"
              className="grid grid-cols-4 gap-4"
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
          <Tabs value={statTab} onValueChange={setStatTab} className="mt-6">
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
            <TabsContent value="baru">Isi tab Pasien baru.</TabsContent>
            <TabsContent value="perawatan">Isi tab Dalam perawatan.</TabsContent>
            <TabsContent value="kontrol">Isi tab Menunggu kontrol.</TabsContent>
            <TabsContent value="selesai">
              <EmptyState
                icon={Inbox}
                title="Belum ada pasien selesai"
                description="Pasien dengan hasil PSA berhasil atau gagal tampil di sini."
              />
            </TabsContent>
          </Tabs>
        </Section>

        <Section id="table" title="Table (header sticky, baris kosong)" figma="7:254 · 8:645">
          <p className="mb-3 text-label text-ink-muted">
            Gulir di dalam tabel untuk melihat header menempel.
          </p>
          <Table caption="Contoh data pasien" maxHeight={260}>
            <TableHeader>
              <tr>
                <TableHead>Nama</TableHead>
                <TableHead>No. RM</TableHead>
                <TableHead>Gigi</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Aksi</TableHead>
              </tr>
            </TableHeader>
            <TableBody>
              {PASIEN.map((p) => (
                <TableRow key={p.rm}>
                  <TableCell className="text-body-strong">{p.nama}</TableCell>
                  <TableCell className="font-mono text-code text-ink-muted">{p.rm}</TableCell>
                  <TableCell>{p.gigi}</TableCell>
                  <TableCell>
                    <StatusBadge status={p.status} />
                  </TableCell>
                  <TableCell>
                    <TableActions>
                      <Tooltip content="Pindahkan dokter">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Pindahkan dokter ${p.nama}`}
                        >
                          <ArrowLeftRight aria-hidden="true" />
                        </Button>
                      </Tooltip>
                    </TableActions>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="mt-6">
            <Table caption="Contoh tabel kosong">
              <TableHeader>
                <tr>
                  <TableHead>Nama</TableHead>
                  <TableHead>No. RM</TableHead>
                  <TableHead>Dokter</TableHead>
                </tr>
              </TableHeader>
              <TableBody>
                <TableEmpty colSpan={3}>
                  <EmptyState
                    icon={SearchX}
                    title="Tidak ada pasien yang cocok dengan pencarian."
                    action={<Button variant="ghost">Hapus filter</Button>}
                  />
                </TableEmpty>
              </TableBody>
            </Table>
          </div>
        </Section>

        <Section id="dialog-sheet" title="Dialog dan Sheet" figma="20:7802 · 7:588 · 7:422">
          <Row>
            <Button variant="secondary" onClick={() => setDialog('default')}>
              Buka dialog (Keluar)
            </Button>
            <Button variant="secondary" onClick={() => setDialog('danger')}>
              Buka dialog danger (Hapus akun)
            </Button>
            <Button variant="secondary" onClick={() => setSheetOpen(true)}>
              Buka sheet (Tambah user)
            </Button>
          </Row>
          <Dialog
            open={dialog === 'default'}
            onOpenChange={(o) => !o && setDialog('none')}
            title="Keluar dari SPK PSA?"
            description="Anda perlu login lagi untuk melanjutkan."
            confirmLabel="Keluar"
            onConfirm={() => setDialog('none')}
          />
          <Dialog
            open={dialog === 'danger'}
            onOpenChange={(o) => !o && setDialog('none')}
            variant="danger"
            title="Hapus akun drg. Sinta (Dokter gigi PSA)?"
            description="Akun ini tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan."
            confirmLabel="Hapus akun"
            onConfirm={() => setDialog('none')}
          />
          <Sheet
            open={sheetOpen}
            onOpenChange={setSheetOpen}
            title="Tambah user"
            footer={
              <>
                <Button variant="secondary" onClick={() => setSheetOpen(false)}>
                  Batal
                </Button>
                <Button onClick={() => setSheetOpen(false)}>Simpan user</Button>
              </>
            }
          >
            <div className="flex flex-col gap-4">
              <Field label="Nama" required>
                <Input />
              </Field>
              <Field label="Username" required helper="Huruf kecil, angka, titik, garis bawah.">
                <Input />
              </Field>
              <Field label="Password" required error="Password minimal 6 karakter.">
                <Input type="password" />
              </Field>
            </div>
          </Sheet>
        </Section>

        <Section id="toast" title="Toast" figma="3:155">
          <div className="flex flex-col gap-4">
            <Row label="Tampilan statis">
              <Toast variant="success" message="Akun drg. Sinta berhasil dibuat." />
              <Toast variant="error" message="Pasien tidak ditemukan." />
              <Toast variant="info" message="Anda sudah keluar." />
            </Row>
            <Row label="useToast (kanan bawah, maks. 3)">
              <Button
                variant="secondary"
                onClick={() => toast({ message: 'Akun drg. Sinta berhasil dibuat.' })}
              >
                Sukses
              </Button>
              <Button
                variant="secondary"
                onClick={() => toast({ message: 'Pasien tidak ditemukan.', variant: 'error' })}
              >
                Error
              </Button>
              <Button
                variant="secondary"
                onClick={() => toast({ message: 'Anda sudah keluar.', variant: 'info' })}
              >
                Info
              </Button>
              <Button
                variant="ghost"
                onClick={() => {
                  for (let i = 1; i <= 4; i += 1)
                    toast({ message: `Toast ke-${i} dari 4.`, variant: 'info' });
                }}
              >
                Tampilkan 4 sekaligus
              </Button>
            </Row>
          </div>
        </Section>

        <Section id="banner" title="Banner" figma="6:299 · 22:14683">
          <div className="flex flex-col gap-3">
            <Banner variant="error">
              Username atau password salah. Periksa kembali lalu coba lagi.
            </Banner>
            <Banner variant="info" role="note">
              Jalur diubah ke multikunjungan karena saluran akar belum selesai.
            </Banner>
            <Banner variant="success" role="note">
              Kontrol dijadwalkan 17 Des 2026. Kunjungan selesai.
            </Banner>
          </div>
        </Section>

        <Section id="empty" title="EmptyState" figma="20:8815 · 25:16989">
          <EmptyState
            icon={Inbox}
            title="Belum ada pasien terdaftar"
            description="Pasien yang didaftarkan resepsionis tampil di sini."
            action={
              <Button iconLeft={<Plus aria-hidden="true" />}>Daftarkan pasien pertama</Button>
            }
          />
        </Section>

        <Section
          id="tooltip-spinner"
          title="Tooltip dan Spinner"
          figma="tidak ada (lihat figma-map)"
        >
          <Row>
            <Tooltip content="Rekam medis">
              <Button size="icon" variant="secondary" aria-label="Rekam medis">
                <Search aria-hidden="true" />
              </Button>
            </Tooltip>
            <Tooltip content="Tooltip di kanan" side="right">
              <Button size="sm" variant="secondary">
                Arahkan atau fokus
              </Button>
            </Tooltip>
            <Spinner />
            <Spinner size="md" showLabel />
          </Row>
        </Section>

        <Section id="appshell" title="AppShell (menu dokter)" figma="5:51 · 9:1020">
          <div className="mb-3 flex items-center gap-4">
            <span id="label-lebar" className="text-label text-ink-muted">
              Lebar layar
            </span>
            <Segmented
              aria-labelledby="label-lebar"
              value={shellWidth}
              onValueChange={setShellWidth}
              options={SHELL_WIDTHS}
            />
            <a
              href="/_ui/app-shell"
              target="_blank"
              rel="noreferrer"
              className="rounded-sm text-label text-primary underline outline-none focus-visible:shadow-focus"
            >
              Buka di tab baru
            </a>
          </div>
          <div className="overflow-x-auto rounded-md border border-border bg-bg">
            <iframe
              title="Contoh AppShell dengan menu dokter"
              src="/_ui/app-shell"
              style={{ width: `${shellWidth}px` }}
              className="block h-[720px] max-w-none"
            />
          </div>
        </Section>
      </div>
    </div>
  );
}
