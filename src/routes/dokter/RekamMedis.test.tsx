import { screen, within } from '@testing-library/react';
import { format } from 'date-fns';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { entriRiwayat, ID_KASUS, isiKasusDemo, riwayatFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  isiKasusDemo();
  supabaseFake.sesiAktif(idDemo('drg.andi'));
});

afterEach(() => {
  vi.restoreAllMocks();
});

const path = (pasienId: string) => `/dokter/pasien/${pasienId}/rekam-medis`;

async function bukaRekamMedis(pasienId: string) {
  const app = renderApp(path(pasienId));
  await screen.findByRole('heading', { level: 1, name: /^Rekam medis · / });
  return app;
}

/** Teks elemen dengan spasi di antara bagiannya (jam, chip, nama dokter), seperti yang terbaca. */
function teksTerbaca(el: Element): string {
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const bagian: string[] = [];
  for (let n = walker.nextNode(); n; n = walker.nextNode()) bagian.push(n.textContent ?? '');
  return bagian.join(' ').replace(/\s+/g, ' ').trim();
}

/** Teks tiap baris timeline (li) satu kunjungan. */
function barisKunjungan(judul: RegExp): string[] {
  const h3 = screen.getByRole('heading', { level: 3, name: judul });
  const ol = h3.nextElementSibling as HTMLElement;
  return within(ol).getAllByRole('listitem').map(teksTerbaca);
}

/** Atur waktu entri riwayat fake (urut naik) supaya jam dan tanggal kunjungan bisa dicek. */
function aturWaktuSiti(waktu: string[]): void {
  riwayatFake(ID_PASIEN.siti).forEach((e, i) => {
    e.created_at = waktu[i];
  });
}

const WAKTU_SITI = [
  '2026-11-27T02:10:00Z',
  '2026-11-27T02:14:00Z',
  '2026-11-27T02:40:00Z',
  '2026-11-27T02:45:00Z',
  '2026-11-27T03:05:00Z',
  '2026-11-27T03:20:00Z',
  '2026-11-27T03:40:00Z',
  '2026-12-04T03:02:00Z',
];

describe('Rekam medis (FSD §9.1)', () => {
  it('Siti: identitas lengkap, 8 langkah berurutan dengan aturan dan tindakan, 2 kunjungan', async () => {
    aturWaktuSiti(WAKTU_SITI);
    await bukaRekamMedis(ID_PASIEN.siti);

    expect(
      screen.getByRole('heading', { level: 1, name: 'Rekam medis · Siti Rahmawati' }),
    ).toBeVisible();
    const identitas = screen.getByRole('heading', { name: 'Identitas pasien' }).closest('section')!;
    for (const teks of [
      'RM-2026-0002',
      'Perempuan',
      '46',
      'drg. Andi Wijaya',
      'Dalam perawatan',
      'Gigi geraham kanan bawah sakit saat mengunyah',
      '21 Agt 1985 (41 th)',
      '081234567802',
      'Jl. Kaliurang Km 5, Sleman',
      '27 Nov 2026',
    ]) {
      expect(within(identitas).getByText(teks)).toBeVisible();
    }

    expect(screen.getByRole('heading', { level: 2, name: 'Siklus 1' })).toBeVisible();
    const jam = (iso: string) => format(new Date(iso), 'HH.mm');
    expect(barisKunjungan(/^Kunjungan 1 · /)).toEqual([
      `${jam(WAKTU_SITI[0]!)} Perawatan 1 P01 Bersih R01 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[1]!)} Perawatan 2 P02 Sakit R04 T02 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[2]!)} Perawatan 2 P02 Tidak sakit R03 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[3]!)} Perawatan 3 P03 Positif R06 T03 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[4]!)} Perawatan 3 P03 Negatif R05 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[5]!)} Perawatan 4 P04 Perkusi −, Palpasi −, Mobilitas − R07 drg. Andi Wijaya`,
      `${jam(WAKTU_SITI[6]!)} Perawatan 5 P05 Multikunjungan, Belum selesai R10 T04 drg. Andi Wijaya` +
        ' Catatan: Saluran akar bengkok, lanjut kunjungan berikutnya',
    ]);
    expect(screen.getByRole('heading', { level: 3, name: /^Kunjungan 1 · / })).toHaveTextContent(
      'Kunjungan 1 · 27 Nov 2026',
    );
    expect(screen.getByRole('heading', { level: 3, name: /^Kunjungan 2 · / })).toHaveTextContent(
      'Kunjungan 2 · 4 Des 2026',
    );
    expect(barisKunjungan(/^Kunjungan 2 · /)).toEqual([
      `${jam(WAKTU_SITI[7]!)} Perawatan 5 P05 Multikunjungan, Belum selesai R10 T04 drg. Andi Wijaya`,
    ]);

    // FR-RM-04: hanya baca.
    expect(screen.queryByRole('button', { name: /edit|ubah|hapus/i })).not.toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Perawatan' })).toHaveAttribute(
      'href',
      `/dokter/pasien/${ID_PASIEN.siti}/perawatan`,
    );
  });

  it('log pindah dokter disisipkan sesuai waktunya; dokter yang dihapus tampil "(akun nonaktif)"', async () => {
    aturWaktuSiti(WAKTU_SITI);
    supabaseFake.tambahUser({
      id: '00000000-0000-4000-8000-0000000000aa',
      email: 'drg.lama@spkpsa.local',
      password: 'x',
      username: 'drg.lama',
      nama: 'drg. Lama Sekali',
      role: 'dokter',
      deleted_at: '2026-12-01T00:00:00Z',
    });
    // Langkah P01 Siti diisi dokter yang akunnya kemudian dihapus admin.
    riwayatFake(ID_PASIEN.siti)[0]!.dokter_id = '00000000-0000-4000-8000-0000000000aa';
    supabaseFake.isi('log_pindah_dokter', [
      {
        id: '30000000-0000-4000-8000-000000000001',
        pasien_id: ID_PASIEN.siti,
        dari_dokter_id: '00000000-0000-4000-8000-0000000000aa',
        ke_dokter_id: idDemo('drg.andi'),
        oleh_user_id: idDemo('resepsionis'),
        created_at: '2026-11-27T02:12:00Z',
      },
      {
        id: '30000000-0000-4000-8000-000000000002',
        pasien_id: ID_PASIEN.dewi,
        dari_dokter_id: idDemo('drg.andi'),
        ke_dokter_id: idDemo('drg.sinta'),
        oleh_user_id: idDemo('resepsionis'),
        created_at: '2026-11-27T02:13:00Z',
      },
    ]);
    await bukaRekamMedis(ID_PASIEN.siti);

    const baris = barisKunjungan(/^Kunjungan 1 · /);
    expect(baris[0]).toContain('P01 Bersih R01 drg. Lama Sekali (akun nonaktif)');
    expect(baris[1]).toContain(
      'Dipindahkan dari drg. Lama Sekali (akun nonaktif) ke drg. Andi Wijaya oleh Rina Wulandari · 27 Nov 2026',
    );
    expect(baris[2]).toContain('P02 Sakit R04 T02');
    // Log pasien lain tidak ikut.
    expect(screen.getAllByText(/^Dipindahkan dari/)).toHaveLength(1);
  });

  it('badge siklus: Diulang (R12), lalu siklus 2 dengan Gagal (R14)', async () => {
    const ahmad = { kasus_id: ID_KASUS.ahmad, pasien_id: ID_PASIEN.ahmad };
    supabaseFake.isi('riwayat_entry', [
      entriRiwayat({
        ...ahmad,
        node_id: 'P06',
        perawatan_ke: 7,
        input: { hasil: 'sakit' },
        rule_id: 'R12',
        tindakan_id: 'T05',
        tindakan_dikonfirmasi: true,
        next_node: 'P01',
      }),
      entriRiwayat({
        ...ahmad,
        siklus: 2,
        kunjungan_ke: 2,
        node_id: 'P07',
        perawatan_ke: 8,
        input: { hasil: 'sakit' },
        rule_id: 'R14',
        tindakan_id: 'T05',
        tindakan_dikonfirmasi: true,
        next_node: 'SELESAI',
      }),
    ]);
    await bukaRekamMedis(ID_PASIEN.ahmad);

    expect(screen.getByRole('region', { name: 'Siklus 1' })).toHaveTextContent('Diulang');
    expect(screen.getByRole('region', { name: 'Siklus 2' })).toHaveTextContent('Gagal');
  });

  it('Cetak memanggil window.print()', async () => {
    const print = vi.fn();
    vi.stubGlobal('print', print);
    const { user } = await bukaRekamMedis(ID_PASIEN.siti);
    await user.click(screen.getByRole('button', { name: 'Cetak' }));
    expect(print).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });

  it('belum ada langkah: MSG-41 + "Mulai perawatan" membuka halaman perawatan', async () => {
    const { user } = await bukaRekamMedis(ID_PASIEN.budi);
    expect(screen.getByText('Belum ada langkah perawatan untuk pasien ini.')).toBeVisible();
    expect(screen.queryByRole('heading', { name: /^Siklus/ })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Mulai perawatan' }));
    expect(await screen.findByRole('navigation', { name: 'Tahap perawatan' })).toBeVisible();
    expect(supabaseFake.rpcCalls.map((c) => c.nama)).toContain('mulai_perawatan');
  });

  it('dokter lain tidak bisa membuka rekam medis pasien drg. Andi', async () => {
    supabaseFake.sesiAktif(idDemo('drg.sinta'));
    renderApp(path(ID_PASIEN.siti));
    expect(await screen.findByText('Pasien tidak ditemukan.')).toBeVisible();
  });
});
