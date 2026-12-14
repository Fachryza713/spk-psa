import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

// Siti pasien drg.andi, Dewi pasien drg.sinta (FSD §10.7).
const ID_SITI = ID_PASIEN.siti;
const ID_DEWI = ID_PASIEN.dewi;

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
});

describe('RequireRole (FSD §2.1)', () => {
  it('belum login membuka /dokter → /login?redirect=/dokter', async () => {
    const { lokasi } = renderApp('/dokter');

    expect(await screen.findByRole('heading', { name: 'Masuk' })).toBeInTheDocument();
    expect(lokasi()).toBe('/login?redirect=/dokter');
  });

  it('redirect membawa path lengkap, lalu kembali ke sana setelah login', async () => {
    const path = `/dokter/pasien/${ID_SITI}/rekam-medis`;
    const { user, lokasi } = renderApp(path);
    await screen.findByRole('heading', { name: 'Masuk' });
    expect(lokasi()).toBe(`/login?redirect=${path}`);

    await user.click(screen.getByRole('button', { name: /drg\.andi/ }));
    await user.click(screen.getByRole('button', { name: 'Masuk' }));

    await waitFor(() => expect(lokasi()).toBe(path));
  });

  it('resepsionis membuka /admin/users → /403 dengan MSG-06', async () => {
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    const { lokasi } = renderApp('/admin/users');

    expect(await screen.findByRole('heading', { name: 'Akses ditolak' })).toBeInTheDocument();
    expect(screen.getByText('Halaman ini tidak tersedia untuk peran Anda.')).toBeInTheDocument();
    expect(lokasi()).toBe('/403');
  });

  it.each(['resepsionis', 'admin'])(
    '%s membuka /pohon-keputusan → /403 (pohon keputusan khusus dokter)',
    async (akun) => {
      supabaseFake.sesiAktif(idDemo(akun));
      const { lokasi } = renderApp(`/pohon-keputusan?pasien=${ID_SITI}`);

      expect(await screen.findByRole('heading', { name: 'Akses ditolak' })).toBeInTheDocument();
      expect(lokasi()).toBe('/403');
      expect(supabaseFake.rpcCalls).toHaveLength(0);
    },
  );

  it('sidebar admin: tanpa Pohon keputusan, Reset data demo di grup "Data demo"', async () => {
    supabaseFake.sesiAktif(idDemo('admin'));
    renderApp('/admin/users');

    const nav = await screen.findByRole('navigation', { name: 'Menu utama' });
    expect(within(nav).queryByRole('link', { name: 'Pohon keputusan' })).not.toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Manajemen user' })).toBeInTheDocument();
    expect(within(nav).getByRole('link', { name: 'Tentang' })).toBeInTheDocument();
    const grupDemo = within(nav).getByRole('list', { name: 'Data demo' });
    expect(within(grupDemo).getByRole('button', { name: 'Reset data demo' })).toBeInTheDocument();
    expect(within(grupDemo).getAllByRole('listitem')).toHaveLength(1);
  });

  it('sidebar resepsionis: Data pasien, Daftarkan pasien, Tentang', async () => {
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    renderApp('/resepsionis/pasien');

    const nav = await screen.findByRole('navigation', { name: 'Menu utama' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Data pasien', 'Daftarkan pasien', 'Tentang']);
  });

  it('sidebar dokter tetap punya Pohon keputusan', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    renderApp('/dokter');

    const nav = await screen.findByRole('navigation', { name: 'Menu utama' });
    expect(
      within(nav)
        .getAllByRole('link')
        .map((a) => a.textContent),
    ).toEqual(['Dashboard pasien', 'Pohon keputusan', 'Tentang']);
  });

  it('tombol di halaman 403 kembali ke halaman awal peran', async () => {
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    const { user, lokasi } = renderApp('/403');

    await user.click(await screen.findByRole('button', { name: 'Kembali ke halaman awal' }));
    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
  });

  it('sesi tersimpan bertahan setelah refresh (FR-AUTH-07)', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const { lokasi } = renderApp('/pohon-keputusan');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Pohon keputusan PSA' }),
    ).toBeInTheDocument();
    expect(lokasi()).toBe('/pohon-keputusan');
  });

  it('topbar menampilkan nama dan peran dari profil', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    renderApp('/dokter');

    const topbar = await screen.findByRole('banner');
    expect(within(topbar).getByText('drg. Andi Wijaya')).toBeInTheDocument();
    expect(within(topbar).getByText('Dokter gigi PSA')).toBeInTheDocument();
  });

  it('dokter membuka pasiennya sendiri', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const { lokasi } = renderApp(`/dokter/pasien/${ID_SITI}/perawatan`);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Siti Rahmawati' }),
    ).toBeInTheDocument();
    expect(lokasi()).toBe(`/dokter/pasien/${ID_SITI}/perawatan`);
  });

  it.each([
    ['pasien dokter lain (disembunyikan RLS)', ID_DEWI],
    ['id yang tidak ada', '33333333-3333-4333-8333-333333333333'],
    ['id yang bukan UUID', 'bukan-id'],
  ])('dokter membuka %s → /dokter + toast MSG-40', async (_, id) => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const { lokasi } = renderApp(`/dokter/pasien/${id}/hasil`);

    expect(await screen.findByText('Pasien tidak ditemukan.')).toBeInTheDocument();
    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    expect(screen.getAllByText('Pasien tidak ditemukan.')).toHaveLength(1);
  });

  it('route tidak dikenal saat login → halaman awal peran', async () => {
    supabaseFake.sesiAktif(idDemo('admin'));
    const { lokasi } = renderApp('/tidak-ada');

    await waitFor(() => expect(lokasi()).toBe('/admin/users'));
  });

  it('route tidak dikenal saat belum login → /login', async () => {
    const { lokasi } = renderApp('/');

    await waitFor(() => expect(lokasi()).toBe('/login'));
  });

  it('profil yang sudah dihapus dikeluarkan ke /login', async () => {
    supabaseFake.tambahUser({
      id: '00000000-0000-4000-8000-0000000000d1',
      email: 'lama@spk-psa.local',
      password: 'lama123',
      username: 'lama',
      nama: 'User Lama',
      role: 'resepsionis',
      deleted_at: '2026-12-09T00:00:00Z',
    });
    supabaseFake.sesiAktif('00000000-0000-4000-8000-0000000000d1');
    const { lokasi } = renderApp('/resepsionis/pasien');

    await waitFor(() => expect(lokasi()).toBe('/login?redirect=/resepsionis/pasien'));
    expect(supabaseFake.sesi).toBeNull();
  });
});

describe('Logout (FSD §3.2)', () => {
  it('dialog MSG-04 → keluar → /login + toast MSG-05', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const { user, lokasi } = renderApp('/dokter');

    await user.click(await screen.findByRole('button', { name: 'Keluar' }));
    const dialog = screen.getByRole('dialog', { name: 'Keluar dari SPK PSA?' });
    expect(dialog).toHaveTextContent('Anda perlu login lagi untuk melanjutkan.');

    await user.click(within(dialog).getByRole('button', { name: 'Keluar' }));

    expect(await screen.findByText('Anda sudah keluar.')).toBeInTheDocument();
    await waitFor(() => expect(lokasi()).toBe('/login'));
    expect(supabaseFake.sesi).toBeNull();
    // Keluar dari perangkat ini saja; akun demo dipakai bersama di banyak perangkat.
    expect(supabaseFake.signOutCalls).toEqual([{ scope: 'local' }]);
  });

  it('Batal menutup dialog tanpa keluar', async () => {
    supabaseFake.sesiAktif(idDemo('admin'));
    const { user, lokasi } = renderApp('/admin/users');

    await user.click(await screen.findByRole('button', { name: 'Keluar' }));
    await user.click(screen.getByRole('button', { name: 'Batal' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(lokasi()).toBe('/admin/users');
    expect(supabaseFake.sesi).not.toBeNull();
  });
});
