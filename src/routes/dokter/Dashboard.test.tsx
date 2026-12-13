import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo, tanggalDari } from '@/test/pasien-demo';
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
