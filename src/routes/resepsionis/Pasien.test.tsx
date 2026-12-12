import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  supabaseFake.sesiAktif(idDemo('resepsionis'));
});

async function bukaHalaman(path = '/resepsionis/pasien') {
  const app = renderApp(path);
  await screen.findByRole('table', { name: 'Data pasien' });
  return app;
}

function namaBaris(): string[] {
  return screen
    .getAllByRole('row')
    .slice(1)
    .map((r) => within(r).getAllByRole('cell')[1]?.textContent ?? '');
}

function barisPasien(nama: string): HTMLElement {
  const baris = screen.getByText(nama).closest('tr');
  if (!baris) throw new Error(`baris ${nama} tidak ada`);
  return baris;
}

describe('Data pasien (FSD §5.1)', () => {
  it('kolom FSD, terdaftar terbaru di atas, umur dan jenis kelamin di baris kedua', async () => {
    await bukaHalaman();

    expect(screen.getByRole('heading', { level: 1, name: 'Data pasien' })).toBeInTheDocument();
    expect(screen.getByText('5 pasien terdaftar')).toBeInTheDocument();
    expect(namaBaris()).toEqual([
      'Budi Santoso36 th · Laki-laki',
      'Siti Rahmawati41 th · Perempuan',
      'Ahmad Fauzi48 th · Laki-laki',
      'Dewi Lestari31 th · Perempuan',
      'Rizky Pratama38 th · Laki-laki',
    ]);

    const budi = within(barisPasien('Budi Santoso'));
    expect(budi.getByText('RM-2026-0001')).toBeVisible();
    expect(budi.getByText('36 th · Laki-laki')).toBeVisible();
    expect(budi.getByText('drg. Andi Wijaya')).toBeVisible();
    expect(budi.getByText('Baru')).toBeVisible();
    expect(budi.getByText('Hari ini')).toBeVisible();
    expect(within(barisPasien('Siti Rahmawati')).getByText('27 Nov 2026')).toBeVisible();
    expect(within(barisPasien('Rizky Pratama')).getByText('Gagal')).toBeVisible();
    expect(screen.getAllByRole('button', { name: /^Pindahkan .* ke dokter lain$/ })).toHaveLength(
      5,
    );
  });

  it('cari nama (debounce) disimpan di ?q= dan hanya menampilkan yang cocok', async () => {
    const { user, lokasi } = await bukaHalaman();

    await user.type(screen.getByRole('searchbox', { name: 'Cari nama atau no. RM' }), 'siti');

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien?q=siti'));
    await waitFor(() => expect(namaBaris()).toEqual(['Siti Rahmawati41 th · Perempuan']));
    expect(screen.getByText('1 hasil untuk “siti” dari 5 pasien')).toBeInTheDocument();
  });

  it('cari no. RM sebagian', async () => {
    await bukaHalaman('/resepsionis/pasien?q=0004');

    expect(namaBaris()).toEqual(['Dewi Lestari31 th · Perempuan']);
    expect(screen.getByRole('searchbox')).toHaveValue('0004');
  });

  it('filter dokter → ?dokter=, subjudul filter aktif, "Hapus filter" mengembalikan semua', async () => {
    const { user, lokasi } = await bukaHalaman();

    await user.selectOptions(
      screen.getByRole('combobox', { name: 'Filter dokter' }),
      'Dokter: drg. Sinta Maharani',
    );

    await waitFor(() => expect(lokasi()).toBe(`/resepsionis/pasien?dokter=${idDemo('drg.sinta')}`));
    await waitFor(() =>
      expect(namaBaris()).toEqual([
        'Dewi Lestari31 th · Perempuan',
        'Rizky Pratama38 th · Laki-laki',
      ]),
    );
    expect(screen.getByText('2 dari 5 pasien · filter dokter aktif')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Hapus filter' }));

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
    await waitFor(() => expect(namaBaris()).toHaveLength(5));
  });

  it('filter status dan dokter digabung AND', async () => {
    await bukaHalaman(`/resepsionis/pasien?dokter=${idDemo('drg.andi')}&status=menunggu_kontrol`);

    expect(namaBaris()).toEqual(['Ahmad Fauzi48 th · Laki-laki']);
    expect(screen.getByRole('combobox', { name: 'Filter status' })).toHaveValue('menunggu_kontrol');
    expect(screen.getByText('1 dari 5 pasien · filter dokter dan status aktif')).toBeVisible();
  });

  it('pencarian kosong → pesan dengan kata kunci, "Hapus pencarian"', async () => {
    const { user, lokasi } = await bukaHalaman('/resepsionis/pasien?q=Joko');

    expect(screen.getByText('Tidak ada pasien dengan nama atau no. RM “Joko”')).toBeVisible();
    expect(screen.getByText('0 hasil untuk “Joko” dari 5 pasien')).toBeVisible();

    await user.click(screen.getByRole('button', { name: 'Hapus pencarian' }));

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
    expect(screen.getByRole('searchbox')).toHaveValue('');
    await waitFor(() => expect(namaBaris()).toHaveLength(5));
  });

  it('filter status kosong → "Hapus filter"', async () => {
    await bukaHalaman(`/resepsionis/pasien?dokter=${idDemo('drg.sinta')}&status=baru`);

    expect(screen.getByText('Tidak ada pasien yang cocok dengan pencarian.')).toBeVisible();
    expect(screen.getAllByRole('button', { name: 'Hapus filter' }).length).toBeGreaterThan(0);
  });

  it('belum ada pasien → tombol daftar ke /resepsionis/pasien/baru', async () => {
    siapkanAkunDemo();
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    const { user, lokasi } = await bukaHalaman();

    const kosong = screen.getByText('Belum ada pasien terdaftar').closest('td');
    if (!kosong) throw new Error('baris kosong tidak ada');
    await user.click(within(kosong).getByRole('button', { name: 'Daftarkan pasien' }));

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien/baru'));
  });
});

describe('Pindahkan dokter (FSD §5.3)', () => {
  it('info pasien, pilihan tanpa dokter sekarang, MSG-30, wajib pilih (MSG-27), RPC → MSG-31', async () => {
    supabaseFake.prosedur = (nama, args) => {
      const siti = supabaseFake.baris('v_pasien').find((p) => p.id === args.p_pasien_id);
      if (nama === 'pindah_dokter' && siti) {
        siti.dokter_id = args.p_dokter_baru;
        siti.dokter_nama = 'drg. Sinta Maharani';
      }
      return { data: null, error: null };
    };
    const { user } = await bukaHalaman();

    await user.click(
      screen.getByRole('button', { name: 'Pindahkan Siti Rahmawati ke dokter lain' }),
    );
    const dialog = screen.getByRole('dialog', {
      name: 'Pindahkan Siti Rahmawati ke dokter lain?',
    });
    expect(dialog).toHaveTextContent('RM-2026-0002');
    expect(dialog).toHaveTextContent('Dokter sekarangdrg. Andi Wijaya');
    expect(dialog).toHaveTextContent(
      'Seluruh riwayat perawatan ikut dipindahkan ke dokter tujuan.',
    );
    const select = within(dialog).getByRole('combobox', { name: /Dokter tujuan/ });
    expect(
      within(select)
        .getAllByRole('option')
        .map((o) => o.textContent),
    ).toEqual(['Pilih dokter', 'drg. Sinta Maharani']);

    await user.click(within(dialog).getByRole('button', { name: 'Pindahkan' }));
    expect(within(dialog).getByText('Pilih dokter tujuan.')).toBeVisible();
    expect(supabaseFake.rpcCalls).toEqual([]);

    await user.selectOptions(select, 'drg. Sinta Maharani');
    await user.click(within(dialog).getByRole('button', { name: 'Pindahkan' }));

    expect(
      await screen.findByText('Siti Rahmawati dipindahkan ke drg. Sinta Maharani.'),
    ).toBeInTheDocument();
    expect(supabaseFake.rpcCalls).toEqual([
      {
        nama: 'pindah_dokter',
        args: { p_pasien_id: ID_PASIEN.siti, p_dokter_baru: idDemo('drg.sinta') },
      },
    ]);
    // Tidak ada update langsung ke tabel pasien.
    expect(supabaseFake.insertCalls).toEqual([]);
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    await waitFor(() =>
      expect(within(barisPasien('Siti Rahmawati')).getByText('drg. Sinta Maharani')).toBeVisible(),
    );
  });

  it('RPC menolak → toast pesan server, dialog tetap terbuka', async () => {
    supabaseFake.prosedur = () => ({
      data: null,
      error: {
        message: 'Dokter tujuan tidak ditemukan atau bukan dokter.',
        code: 'P0001',
        hint: 'spk_psa',
      },
    });
    const { user } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Pindahkan Dewi Lestari ke dokter lain' }));
    const dialog = screen.getByRole('dialog');
    await user.selectOptions(within(dialog).getByRole('combobox'), 'drg. Andi Wijaya');
    await user.click(within(dialog).getByRole('button', { name: 'Pindahkan' }));

    expect(
      await screen.findByText('Dokter tujuan tidak ditemukan atau bukan dokter.'),
    ).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toBeInTheDocument();
  });
});
