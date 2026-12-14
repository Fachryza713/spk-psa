import { screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { renderApp, siapkanAkunDemo, idDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

const MSG_03 = 'Username atau password salah. Periksa kembali lalu coba lagi.';

beforeEach(() => {
  siapkanAkunDemo();
});

async function isiDanMasuk(
  user: ReturnType<typeof renderApp>['user'],
  username: string,
  password: string,
) {
  const kolomUsername = await screen.findByLabelText(/^Username/);
  await user.clear(kolomUsername);
  if (username) await user.type(kolomUsername, username);
  const kolomPassword = screen.getByLabelText(/^Password/);
  await user.clear(kolomPassword);
  if (password) await user.type(kolomPassword, password);
  await user.click(screen.getByRole('button', { name: 'Masuk' }));
}

describe('Login (FSD §3.1)', () => {
  it.each([
    ['admin', 'admin123', '/admin/users', 'Manajemen user'],
    ['resepsionis', 'resep123', '/resepsionis/pasien', 'Data pasien'],
    ['drg.andi', 'dokter123', '/dokter', /^Selamat (pagi|siang|sore|malam), drg\. Andi$/],
    ['drg.sinta', 'dokter123', '/dokter', /^Selamat (pagi|siang|sore|malam), drg\. Sinta$/],
  ])('%s masuk ke halaman awal perannya', async (username, password, tujuan, judul) => {
    const { user, lokasi } = renderApp('/login');
    await isiDanMasuk(user, username, password);

    expect(await screen.findByRole('heading', { level: 1, name: judul })).toBeInTheDocument();
    expect(lokasi()).toBe(tujuan);
  });

  it('password salah: banner MSG-03, password dikosongkan dan difokuskan', async () => {
    const { user, lokasi } = renderApp('/login');
    await isiDanMasuk(user, 'drg.andi', 'salah123');

    expect(await screen.findByRole('alert')).toHaveTextContent(MSG_03);
    const kolomPassword = screen.getByLabelText(/^Password/);
    expect(kolomPassword).toHaveValue('');
    expect(kolomPassword).toHaveFocus();
    expect(screen.getByLabelText(/^Username/)).toHaveValue('drg.andi');
    expect(lokasi()).toBe('/login');
  });

  it('username tidak ada memakai pesan yang sama (BR-01)', async () => {
    const { user } = renderApp('/login');
    await isiDanMasuk(user, 'tidakada', 'dokter123');

    expect(await screen.findByRole('alert')).toHaveTextContent(MSG_03);
  });

  it('username beda huruf besar ditolak walaupun email Auth sama (case-sensitive)', async () => {
    const { user, lokasi } = renderApp('/login');
    await isiDanMasuk(user, 'Admin', 'admin123');

    expect(await screen.findByRole('alert')).toHaveTextContent(MSG_03);
    expect(lokasi()).toBe('/login');
    expect(supabaseFake.sesi).toBeNull();
  });

  it('spasi di ujung username dibuang', async () => {
    const { user, lokasi } = renderApp('/login');
    await isiDanMasuk(user, '  admin ', 'admin123');

    await waitFor(() => expect(lokasi()).toBe('/admin/users'));
  });

  it('kolom kosong: MSG-01 dan MSG-02, tanpa memanggil Supabase', async () => {
    const { user } = renderApp('/login');
    await isiDanMasuk(user, '   ', '');

    expect(await screen.findByText('Username wajib diisi.')).toBeInTheDocument();
    expect(screen.getByText('Password wajib diisi.')).toBeInTheDocument();
    expect(screen.getByLabelText(/^Username/)).toHaveFocus();
    expect(supabaseFake.signInCalls).toBe(0);
  });

  it('jaringan putus: pesan jaringan, bukan MSG-03', async () => {
    supabaseFake.jaringanPutus = true;
    const { user } = renderApp('/login');
    await isiDanMasuk(user, 'admin', 'admin123');

    expect(await screen.findByRole('alert')).toHaveTextContent('Tidak bisa terhubung ke server');
  });

  it('klik akun demo mengisi form dan memfokuskan tombol Masuk (FR-AUTH-08)', async () => {
    const { user } = renderApp('/login');
    await user.click(await screen.findByRole('button', { name: /drg\.sinta/ }));

    expect(screen.getByLabelText(/^Username/)).toHaveValue('drg.sinta');
    expect(screen.getByLabelText(/^Password/)).toHaveValue('dokter123');
    expect(screen.getByRole('button', { name: 'Masuk' })).toHaveFocus();
  });

  it('kotak akun demo menampilkan 4 akun', async () => {
    renderApp('/login');
    const tombol = await screen.findAllByRole('button', { name: /dokter123|admin123|resep123/ });
    expect(tombol).toHaveLength(4);
  });

  it('tombol mata menampilkan dan menyembunyikan password', async () => {
    const { user } = renderApp('/login');
    const kolomPassword = await screen.findByLabelText(/^Password/);
    expect(kolomPassword).toHaveAttribute('type', 'password');

    await user.click(screen.getByRole('button', { name: 'Tampilkan password' }));
    expect(kolomPassword).toHaveAttribute('type', 'text');

    await user.click(screen.getByRole('button', { name: 'Sembunyikan password' }));
    expect(kolomPassword).toHaveAttribute('type', 'password');
  });

  it('?redirect yang diizinkan untuk peran itu dipakai setelah login', async () => {
    const { user, lokasi } = renderApp('/login?redirect=/tentang');
    await isiDanMasuk(user, 'resepsionis', 'resep123');

    await waitFor(() => expect(lokasi()).toBe('/tentang'));
  });

  it('?redirect milik peran lain diganti halaman awal peran', async () => {
    const { user, lokasi } = renderApp('/login?redirect=/admin/users');
    await isiDanMasuk(user, 'drg.andi', 'dokter123');

    await waitFor(() => expect(lokasi()).toBe('/dokter'));
  });

  it('admin dengan ?redirect=/pohon-keputusan berakhir di /admin/users', async () => {
    const { user, lokasi } = renderApp('/login?redirect=/pohon-keputusan');
    await isiDanMasuk(user, 'admin', 'admin123');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Manajemen user' }),
    ).toBeInTheDocument();
    expect(lokasi()).toBe('/admin/users');
  });

  it('sudah login lalu membuka /login → halaman awal peran', async () => {
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    const { lokasi } = renderApp('/login');

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
  });
});
