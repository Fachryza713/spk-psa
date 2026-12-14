import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { queryClient as queryClientProduksi } from '@/lib/queryClient';
import { hariIni, ID_PASIEN, isiPasienDemo, tanggalDari } from '@/test/pasien-demo';
import { isiKasusDemo, kasusFake, prosedurPerawatan, riwayatFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
});

async function bukaDashboard(username = 'drg.andi', path = '/dokter') {
  supabaseFake.sesiAktif(idDemo(username));
  const app = renderApp(path);
  await screen.findByRole('tablist', { name: 'Kelompok pasien' });
  return app;
}

function kartu(label: string): HTMLElement {
  return within(screen.getByRole('group', { name: 'Ringkasan pasien' })).getByRole('button', {
    name: new RegExp(`^${label}`),
  });
}

function daftarTab(nama: string): HTMLElement {
  return screen.getByRole('list', { name: nama });
}

function baris(nama: string): HTMLElement {
  return screen.getByRole('listitem', { name: nama });
}

describe('Dashboard dokter (FSD §6)', () => {
  it('drg.andi: sapaan, ringkasan, tab default Pasien baru berisi Budi', async () => {
    await bukaDashboard();

    expect(
      screen.getByRole('heading', {
        level: 1,
        name: /^Selamat (pagi|siang|sore|malam), drg\. Andi$/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText(/· 3 pasien perlu ditangani$/)).toBeInTheDocument();

    expect(kartu('Pasien baru')).toHaveTextContent('Pasien baru1Ada pasien baru');
    expect(kartu('Dalam perawatan')).toHaveTextContent('1');
    expect(kartu('Menunggu kontrol')).toHaveTextContent('1');
    expect(kartu('Selesai')).toHaveTextContent('0');
    expect(kartu('Pasien baru')).toHaveAttribute('aria-pressed', 'true');

    expect(screen.getByRole('tab', { name: 'Pasien baru (1)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    const budi = within(baris('Budi Santoso'));
    expect(budi.getByText('RM-2026-0001')).toBeVisible();
    expect(budi.getByText('Gigi 36')).toBeVisible();
    expect(budi.getByText('Gigi berlubang, ngilu saat minum dingin')).toBeVisible();
    expect(budi.getByText(/^Didaftarkan /)).toBeVisible();
    expect(budi.getByRole('button', { name: 'Mulai perawatan' })).toBeEnabled();
  });

  it('Dalam perawatan: Siti terakhir P05 · T04, siklus dan kunjungan, Lanjutkan dari P05', async () => {
    const { user, lokasi } = await bukaDashboard();

    await user.click(screen.getByRole('tab', { name: 'Dalam perawatan (1)' }));

    expect(lokasi()).toBe('/dokter?tab=dalam_perawatan');
    const siti = within(baris('Siti Rahmawati'));
    expect(siti.getByText('P05')).toBeVisible();
    expect(siti.getByText('T04')).toBeVisible();
    expect(siti.getByText('Tambal sementara')).toBeVisible();
    expect(siti.getByText('· 3 hari lalu')).toBeVisible();
    expect(siti.getByText('Siklus 1 · Kunjungan 2 · Jalur multikunjungan')).toBeVisible();

    await user.click(siti.getByRole('button', { name: 'Lanjutkan dari P05' }));
    await waitFor(() => expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.siti}/perawatan`));
  });

  it('Menunggu kontrol: Ahmad kontrol 6 bulan dengan tanggal dan jarak', async () => {
    await bukaDashboard('drg.andi', '/dokter?tab=menunggu_kontrol');

    const ahmad = within(baris('Ahmad Fauzi'));
    expect(ahmad.getByText('Kontrol paska 6 bulan')).toBeVisible();
    expect(ahmad.getByText('· dalam 5 bulan')).toBeVisible();
    expect(ahmad.getByText(/^Siklus 1 · P06 tidak sakit pada /)).toBeVisible();
    expect(ahmad.queryByText(/Lewat jadwal/)).not.toBeInTheDocument();
    expect(ahmad.getByRole('button', { name: 'Buka kontrol' })).toBeVisible();
  });

  it('BR-07: jadwal kontrol yang sudah lewat diberi label "Lewat jadwal" berwarna danger', async () => {
    const ahmad = supabaseFake.baris('v_pasien').find((p) => p.id === ID_PASIEN.ahmad);
    if (!ahmad) throw new Error('Ahmad tidak ada');
    ahmad.current_node = 'P06';
    ahmad.jadwal_kontrol = tanggalDari(-7);

    await bukaDashboard('drg.andi', '/dokter?tab=menunggu_kontrol');

    const label = within(baris('Ahmad Fauzi')).getByText('· Lewat jadwal 7 hari');
    expect(label).toHaveClass('text-danger');
    expect(within(baris('Ahmad Fauzi')).getByText('Kontrol paska 1 minggu')).toBeVisible();
  });

  it('klik kartu ringkasan = pindah tab dan ?tab=', async () => {
    const { user, lokasi } = await bukaDashboard();

    await user.click(kartu('Menunggu kontrol'));

    expect(lokasi()).toBe('/dokter?tab=menunggu_kontrol');
    expect(screen.getByRole('tab', { name: 'Menunggu kontrol (1)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(kartu('Menunggu kontrol')).toHaveAttribute('aria-pressed', 'true');
    expect(daftarTab('Menunggu kontrol')).toBeVisible();
  });

  it('empty state per tab', async () => {
    const { user } = await bukaDashboard();

    await user.click(screen.getByRole('tab', { name: 'Selesai (0)' }));

    expect(screen.getByText('Tidak ada pasien di kategori ini')).toBeVisible();
  });

  it('drg.sinta hanya melihat pasiennya sendiri; tanpa pasien baru → tab Dalam perawatan', async () => {
    await bukaDashboard('drg.sinta');

    expect(screen.queryByText('Budi Santoso')).not.toBeInTheDocument();
    expect(kartu('Pasien baru')).not.toHaveTextContent('Ada pasien baru');
    expect(kartu('Selesai')).toHaveTextContent('2');
    expect(screen.getByRole('tab', { name: 'Dalam perawatan (0)' })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    expect(screen.getByText('Tidak ada pasien di kategori ini')).toBeVisible();
  });

  it('Selesai: badge, tanggal selesai terbaru dulu, Lihat hasil', async () => {
    const { user, lokasi } = await bukaDashboard('drg.sinta', '/dokter?tab=selesai');

    const urutan = within(daftarTab('Selesai'))
      .getAllByRole('listitem')
      .map((li) => li.querySelector('p')?.textContent);
    expect(urutan).toEqual(['Dewi Lestari', 'Rizky Pratama']);
    expect(within(baris('Dewi Lestari')).getByText('Berhasil')).toBeVisible();
    expect(within(baris('Rizky Pratama')).getByText('Gagal')).toBeVisible();
    expect(within(baris('Dewi Lestari')).getByText('Selesai 7 Des 2026')).toBeVisible();

    await user.click(within(baris('Dewi Lestari')).getByRole('button', { name: 'Lihat hasil' }));
    await waitFor(() => expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.dewi}/hasil`));
  });

  it('Mulai perawatan memanggil RPC mulai_perawatan lalu membuka halaman perawatan', async () => {
    supabaseFake.prosedur = (nama, args) =>
      nama === 'mulai_perawatan'
        ? { data: { id: 'kasus-budi', pasien_id: args.p_pasien_id }, error: null }
        : { data: null, error: null };
    const { user, lokasi } = await bukaDashboard();

    await user.click(
      within(baris('Budi Santoso')).getByRole('button', { name: 'Mulai perawatan' }),
    );

    await waitFor(() => expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.budi}/perawatan`));
    expect(supabaseFake.rpcCalls).toEqual([
      { nama: 'mulai_perawatan', args: { p_pasien_id: ID_PASIEN.budi } },
    ]);
  });

  it('Mulai perawatan gagal → toast error, tetap di dashboard', async () => {
    supabaseFake.prosedur = () => ({
      data: null,
      error: { message: 'Pasien ini bukan pasien Anda.', code: '42501', hint: 'spk_psa' },
    });
    const { user, lokasi } = await bukaDashboard();

    await user.click(
      within(baris('Budi Santoso')).getByRole('button', { name: 'Mulai perawatan' }),
    );

    expect(await screen.findByText('Pasien ini bukan pasien Anda.')).toBeVisible();
    expect(lokasi()).toBe('/dokter');
  });
});

// ---------------------------------------------------------------------------
// Angka dashboard konsisten (review desain 2026-12-14, prompt 17): kartu, label tab, isi tab, dan
// subjudul dari satu kelompokkanPasien(); berubah serentak setelah aksi yang mengubah status.
// ---------------------------------------------------------------------------

const ID_NUR_AINI = '10000000-0000-4000-8000-000000000006';
const URUTAN_TAB = ['Pasien baru', 'Dalam perawatan', 'Menunggu kontrol', 'Selesai'] as const;

/** Pasien kedua di Pasien baru drg.andi, seperti skenario Figma (Nur Aini, gigi 36). */
function tambahNurAini(): void {
  supabaseFake.baris('v_pasien').push({
    id: ID_NUR_AINI,
    no_rm: 'RM-2026-0006',
    nama: 'Nur Aini',
    tgl_lahir: '1997-09-09',
    umur: 29,
    jenis_kelamin: 'P',
    gigi: '36',
    dokter_id: idDemo('drg.andi'),
    dokter_nama: 'drg. Andi Wijaya',
    status: 'baru',
    created_at: hariIni(-1),
    keluhan: 'Gigi berlubang besar, sakit berdenyut malam hari',
  });
}

function angkaKartu(): number[] {
  return URUTAN_TAB.map((label) => Number(/\d+/.exec(kartu(label).textContent ?? '')?.[0]));
}

function angkaTab(): number[] {
  return URUTAN_TAB.map((label) =>
    Number(
      /\((\d+)\)$/.exec(
        screen.getByRole('tab', { name: new RegExp(`^${label}`) }).textContent ?? '',
      )?.[1],
    ),
  );
}

function angkaPerluDitangani(): number {
  return Number(
    /· (\d+) pasien perlu ditangani$/.exec(
      screen.getByRole('heading', { level: 1 }).parentElement?.textContent ?? '',
    )?.[1],
  );
}

/** Jumlah baris di tab yang sedang terbuka (0 jika empty state). */
function barisTabAktif(label: string): number {
  const daftar = screen.queryByRole('list', { name: label });
  return daftar ? within(daftar).getAllByRole('listitem').length : 0;
}

function cekAngka(harapan: number[]): void {
  expect(angkaKartu()).toEqual(harapan);
  expect(angkaTab()).toEqual(harapan);
  expect(angkaPerluDitangani()).toBe((harapan[0] ?? 0) + (harapan[1] ?? 0) + (harapan[2] ?? 0));
}

/**
 * Status v_pasien fake mengikuti kasus fake, seperti CASE di view v_pasien (FSD §9.3). Baris
 * diganti objek baru (bukan diubah di tempat), karena fake mengembalikan objek baris yang sama ke
 * cache TanStack Query: perubahan di tempat akan terlihat tanpa refetch.
 */
function sinkronkanVPasien(pasienId: string): void {
  const rows = supabaseFake.baris('v_pasien');
  const i = rows.findIndex((r) => r.id === pasienId);
  const p = rows[i];
  const k = kasusFake(pasienId);
  if (!p || !k) return;
  const terakhir = riwayatFake(pasienId).at(-1);
  const status =
    Number(k.jumlah_langkah ?? 0) === 0
      ? 'baru'
      : k.status !== 'aktif'
        ? k.status
        : k.current_node === 'P06' || k.current_node === 'P07'
          ? 'menunggu_kontrol'
          : 'dalam_perawatan';
  rows[i] = {
    ...p,
    status,
    kasus_id: k.id,
    kasus_status: k.status,
    current_node: k.current_node,
    siklus: k.siklus,
    jalur: k.jalur,
    kunjungan_ke: k.kunjungan_ke,
    kunjungan_terbuka: k.kunjungan_terbuka,
    jadwal_kontrol: k.jadwal_kontrol,
    jumlah_langkah: k.jumlah_langkah,
    langkah_terakhir_node_id: terakhir?.node_id ?? null,
    langkah_terakhir_tindakan_id: terakhir?.tindakan_id ?? null,
    langkah_terakhir_at: terakhir?.created_at ?? null,
    kasus_updated_at: new Date().toISOString(),
  };
}

describe('Angka dashboard konsisten antar tab (prompt 17)', () => {
  beforeEach(() => {
    tambahNurAini();
  });

  it('angka kartu = label tab = jumlah baris tab, dan tidak berubah setelah keempat tab diklik', async () => {
    const { user, lokasi } = await bukaDashboard();
    const awal = [2, 1, 1, 0];
    cekAngka(awal);
    expect(barisTabAktif('Pasien baru')).toBe(2);
    const panggilanAwal = supabaseFake.rpcCalls.length;

    // Tab bergantian, lalu kartu dengan urutan terbalik: hanya ?tab= yang berubah.
    for (const [i, label] of URUTAN_TAB.entries()) {
      await user.click(screen.getByRole('tab', { name: new RegExp(`^${label}`) }));
      expect(screen.getByRole('tab', { name: new RegExp(`^${label}`) })).toHaveAttribute(
        'aria-selected',
        'true',
      );
      cekAngka(awal);
      expect(barisTabAktif(label)).toBe(awal[i]);
    }
    for (const [i, label] of [...URUTAN_TAB.entries()].reverse()) {
      await user.click(kartu(label));
      expect(kartu(label)).toHaveAttribute('aria-pressed', 'true');
      cekAngka(awal);
      expect(barisTabAktif(label)).toBe(awal[i]);
    }
    expect(lokasi()).toBe('/dokter?tab=baru');
    expect(supabaseFake.rpcCalls).toHaveLength(panggilanAwal);
  });

  it('Nur Aini mulai dirawat lalu kunjungan diakhiri → kartu dan tab serentak 2/1/1/0 → 1/2/1/0', async () => {
    isiKasusDemo();
    supabaseFake.prosedur = (nama, args) => {
      const hasil = prosedurPerawatan(nama, args);
      const kasus = supabaseFake.baris('kasus_psa').find((k) => k.id === args.p_kasus_id);
      sinkronkanVPasien(String(args.p_pasien_id ?? kasus?.pasien_id));
      return hasil;
    };
    // staleTime produksi (30 detik): tanpa invalidasi KUNCI_PASIEN, dashboard yang dibuka lagi
    // memakai cache lama.
    const staleTime = Number(queryClientProduksi.getDefaultOptions().queries?.staleTime);
    expect(staleTime).toBeGreaterThan(0);
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const { user, lokasi } = renderApp('/dokter', { staleTime });
    await screen.findByRole('tablist', { name: 'Kelompok pasien' });
    cekAngka([2, 1, 1, 0]);

    await user.click(within(baris('Nur Aini')).getByRole('button', { name: 'Mulai perawatan' }));
    await waitFor(() => expect(lokasi()).toBe(`/dokter/pasien/${ID_NUR_AINI}/perawatan`));
    await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' });
    await user.click(
      within(screen.getByRole('radiogroup', { name: 'Kebersihan mulut dan gigi' })).getByRole(
        'radio',
        { name: /^Bersih/ },
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    await screen.findByRole('heading', { level: 2, name: 'Cek sakit gigi' });
    await user.click(screen.getByRole('button', { name: 'Akhiri kunjungan' }));
    const dialog = await screen.findByRole('dialog', { name: 'Akhiri kunjungan ini?' });
    await user.click(within(dialog).getByRole('button', { name: 'Akhiri kunjungan' }));

    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    await screen.findByRole('tablist', { name: 'Kelompok pasien' });
    // Kartu dan tab selalu sama, juga sebelum data baru tiba.
    expect(angkaKartu()).toEqual(angkaTab());
    await waitFor(() => cekAngka([1, 2, 1, 0]));

    await user.click(screen.getByRole('tab', { name: 'Dalam perawatan (2)' }));
    cekAngka([1, 2, 1, 0]);
    expect(
      within(baris('Nur Aini')).getByRole('button', { name: 'Lanjutkan dari P02' }),
    ).toBeVisible();
    expect(barisTabAktif('Dalam perawatan')).toBe(2);
  });
});
