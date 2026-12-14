import {
  CircleCheck,
  CircleMinus,
  ExternalLink,
  Film,
  Hourglass,
  ScanSearch,
  Stethoscope,
  type LucideIcon,
} from 'lucide-react';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Card } from '@/components/ui/Card';
import { Logo } from '@/components/ui/Logo';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/Table';
import { NODES, RULES, TINDAKAN } from '@/knowledge/psa-tree';
import { MSG_34 } from '@/lib/pesan';

// Isi halaman Tentang (FR-SYS-03, DESIGN.md §5.8). Sumber: PRD §1–§4, §8 (fitur
// pengembangan), §13 (referensi); SRS §2.5 (C-01..C-04) dan NFR-SEC-04.

const TA_ACUAN = {
  judul: 'Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi dengan Model Pohon Keputusan',
  penulis: 'Zulfahmi',
  tahun: 2014,
  prodi: 'Teknik Informatika, Universitas Islam Indonesia',
  pembimbing: 'Dr. Sri Kusumadewi',
  tautan: 'https://dspace.uii.ac.id/123456789/65176',
};

const ANGGOTA = [
  { nama: 'Fachryza Manggalih Enno Dellavito', nim: '24523074' },
  { nama: 'Muhammad Yusril Irawan', nim: '24523118' },
  { nama: 'Janu Farras Saguna', nim: '24523135' },
];

const KATEGORI_CDSS: { kategori: string; termasuk: boolean; alasan: string }[] = [
  {
    kategori: 'Solicited advice',
    termasuk: true,
    alasan:
      'Rekomendasi hanya muncul setelah dokter membuka perawatan pasien dan memasukkan hasil pemeriksaan, dan hanya di halaman tahap yang sedang dibuka.',
  },
  {
    kategori: 'Unsolicited advice',
    termasuk: false,
    alasan:
      'Sistem tidak memantau data pasien di latar belakang dan tidak memunculkan peringatan klinis sendiri. Penanda "pasien baru" di dashboard adalah notifikasi administratif, bukan saran klinis.',
  },
  {
    kategori: 'Autonomous system',
    termasuk: false,
    alasan:
      'Sistem tidak mengambil keputusan sendiri. Setiap tindakan yang direkomendasikan butuh konfirmasi dokter ("Tindakan sudah dilakukan") sebelum alur lanjut.',
  },
];

const BATASAN = [
  'Sistem tidak menganalisis hasil diagnosis. Dokter menganalisis, lalu memasukkan hasilnya.',
  'Sistem tidak melakukan pengolahan citra rontgen. Hasil rontgen dibaca dokter.',
  'Sistem tidak memantau data di latar belakang dan tidak memunculkan peringatan klinis sendiri.',
  'Sistem tidak mengambil keputusan otomatis. Setiap tindakan butuh konfirmasi dokter.',
  `Basis pengetahuan terbatas pada ${Object.keys(NODES).length} pemeriksaan, ${Object.keys(TINDAKAN).length} tindakan, dan ${RULES.length} aturan dari tugas akhir acuan. Dua asumsi (kembali ke P03 setelah T03 dari P04, dan pembagian perawatan ke-1 sampai ke-8) belum dicek ke dokumen asli.`,
];

// NFR-SEC-04: keterbatasan keamanan prototype (juga di README).
const KETERBATASAN_KEAMANAN = [
  'Akun demo memakai password pendek yang ditampilkan di halaman login, jadi siapa pun yang membuka aplikasi bisa masuk.',
  'Password cukup 6 karakter, tanpa aturan kekuatan dan tanpa verifikasi dua langkah. Password disimpan Supabase Auth dalam bentuk hash.',
  'Token sesi login disimpan di localStorage browser. Orang lain yang memakai browser yang sama bisa melanjutkan sesi sampai pengguna keluar.',
  'Hak akses dijaga Row Level Security di database, tetapi belum diaudit secara independen dan tidak ada log siapa membuka data pasien.',
  'Admin bisa mengosongkan seluruh data lewat "Reset data demo", tanpa cadangan.',
  'Penyimpanan tidak dirancang memenuhi standar rekam medis elektronik. Jangan memasukkan data pasien sungguhan.',
];

const FITUR_PENGEMBANGAN: { judul: string; isi: string; icon: LucideIcon }[] = [
  {
    judul: 'Analisis citra rontgen',
    isi: 'Membaca foto rontgen gigi dengan teknik pengolahan citra untuk membantu pemeriksaan P05.',
    icon: ScanSearch,
  },
  {
    judul: 'Integrasi bagian perio dan scaling',
    isi: 'Rujukan T01 diteruskan langsung ke bagian kedokteran gigi lain dan hasilnya kembali ke perawatan.',
    icon: Stethoscope,
  },
  {
    judul: 'Petunjuk PSA beranimasi',
    isi: 'Petunjuk pelaksanaan tiap tahap yang lebih rinci, disertai animasi langkah kerja.',
    icon: Film,
  },
];

/** Halaman Tentang (semua peran, FR-SYS-03). */
export function Tentang() {
  useBreadcrumbs([{ label: 'Tentang' }]);
  return (
    <div className="mx-auto flex max-w-content flex-col gap-6">
      <header className="flex items-center gap-8 rounded-md border border-border bg-surface p-8 shadow-card">
        <Logo
          variant="full"
          size={236}
          alt="SPK PSA — Sistem Pendukung Keputusan"
          className="h-auto w-full max-w-[240px]"
        />
        <div className="min-w-0">
          <h1 className="text-display text-ink">Tentang SPK PSA</h1>
          <p className="mt-2 text-body text-ink-muted">
            Prototype web Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi (PSA) berbasis
            pohon keputusan dengan penalaran maju (forward chaining). Sistem memandu dokter gigi
            tahap demi tahap: dokter mengisi hasil pemeriksaan, sistem menampilkan tindakan yang
            disarankan beserta aturannya, dan setiap langkah tersimpan di rekam medis.
          </p>
          <p className="mt-2 text-body text-ink-muted">
            Dibuat untuk tugas mata kuliah Sistem Pendukung Keputusan Klinis (SPKK).
          </p>
        </div>
      </header>

      <div className="grid grid-cols-2 gap-6">
        <Card title="Tugas akhir acuan">
          <dl className="space-y-3 text-body">
            <div>
              <dt className="text-label text-ink-muted">Judul</dt>
              <dd className="text-ink">
                <cite>{TA_ACUAN.judul}</cite>
              </dd>
            </div>
            <div>
              <dt className="text-label text-ink-muted">Penulis</dt>
              <dd className="text-ink">
                {TA_ACUAN.penulis} ({TA_ACUAN.tahun})
              </dd>
            </div>
            <div>
              <dt className="text-label text-ink-muted">Program studi</dt>
              <dd className="text-ink">{TA_ACUAN.prodi}</dd>
            </div>
            <div>
              <dt className="text-label text-ink-muted">Pembimbing</dt>
              <dd className="text-ink">{TA_ACUAN.pembimbing}</dd>
            </div>
            <div>
              <dt className="text-label text-ink-muted">Dokumen</dt>
              <dd>
                <a
                  href={TA_ACUAN.tautan}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-sm font-semibold text-primary-strong underline underline-offset-2 hover:text-primary focus-visible:shadow-focus focus-visible:outline-none"
                >
                  Repositori DSpace UII
                  <ExternalLink aria-hidden="true" strokeWidth={1.75} className="size-4" />
                  <span className="sr-only"> (membuka tab baru)</span>
                </a>
              </dd>
            </div>
          </dl>
        </Card>

        <Card title="Anggota kelompok">
          <ul className="divide-y divide-border">
            {ANGGOTA.map((a) => (
              <li key={a.nim} className="flex items-center justify-between gap-4 py-3 first:pt-0">
                <span className="text-body text-ink">{a.nama}</span>
                <span className="font-mono text-label tabular-nums text-ink-muted">
                  <span className="sr-only">NIM </span>
                  {a.nim}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-label text-ink-muted">
            Mata kuliah Sistem Pendukung Keputusan Klinis (SPKK).
          </p>
        </Card>
      </div>

      <section aria-labelledby="judul-cdss" className="flex flex-col gap-3">
        <div>
          <h2 id="judul-cdss" className="text-title text-ink">
            Kategori CDSS
          </h2>
          <p className="mt-1 text-body text-ink-muted">
            SPK PSA termasuk <strong className="font-semibold text-ink">solicited advice</strong>:
            saran diberikan hanya ketika diminta dokter.
          </p>
        </div>
        <Table caption="Kategori clinical decision support system">
          <TableHeader>
            <tr>
              <TableHead className="w-[200px]">Kategori</TableHead>
              <TableHead className="w-[150px]">SPK PSA</TableHead>
              <TableHead>Alasan</TableHead>
            </tr>
          </TableHeader>
          <TableBody>
            {KATEGORI_CDSS.map((k) => (
              <TableRow key={k.kategori}>
                <th
                  scope="row"
                  className="px-4 py-3 text-left align-middle text-body-strong text-ink"
                >
                  {k.kategori}
                </th>
                <TableCell className="py-3">
                  {k.termasuk ? (
                    <Badge tone="success" icon={CircleCheck}>
                      Ya
                    </Badge>
                  ) : (
                    <Badge tone="neutral" icon={CircleMinus}>
                      Tidak
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="py-3 text-ink-muted">{k.alasan}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </section>

      <div className="grid grid-cols-2 gap-6">
        <Card title="Batasan sistem">
          <ul className="list-disc space-y-2 pl-5 text-body text-ink marker:text-ink-subtle">
            {BATASAN.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </Card>

        <Card title="Keterbatasan keamanan prototype">
          <ul className="list-disc space-y-2 pl-5 text-body text-ink marker:text-ink-subtle">
            {KETERBATASAN_KEAMANAN.map((k) => (
              <li key={k}>{k}</li>
            ))}
          </ul>
        </Card>
      </div>

      <section aria-labelledby="judul-disclaimer">
        <h2 id="judul-disclaimer" className="sr-only">
          Disclaimer
        </h2>
        <Banner variant="info" title="Disclaimer" role="note">
          Prototype untuk keperluan akademik. Bukan alat bantu klinis yang tervalidasi. Rekomendasi
          sistem tidak menggantikan penilaian klinis. {MSG_34} Semua data pasien di aplikasi ini
          fiktif.
        </Banner>
      </section>

      <section aria-labelledby="judul-pengembangan" className="flex flex-col gap-3">
        <h2 id="judul-pengembangan" className="text-title text-ink">
          Fitur pengembangan — belum tersedia
        </h2>
        <ul className="grid grid-cols-3 gap-4">
          {FITUR_PENGEMBANGAN.map(({ judul, isi, icon: Icon }) => (
            <li
              key={judul}
              className="flex flex-col gap-3 rounded-md border border-dashed border-border-strong bg-surface p-5"
            >
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 items-center justify-center rounded-md bg-surface-muted text-ink-muted">
                  <Icon aria-hidden="true" strokeWidth={1.75} className="size-5" />
                </span>
                <Badge tone="neutral" icon={Hourglass}>
                  Belum tersedia
                </Badge>
              </div>
              <h3 className="text-heading text-ink">{judul}</h3>
              <p className="text-body text-ink-muted">{isi}</p>
            </li>
          ))}
        </ul>
        <p className="text-label text-ink-muted">
          Diambil dari saran pengembangan tugas akhir acuan.
        </p>
      </section>
    </div>
  );
}
