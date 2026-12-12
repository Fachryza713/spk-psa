import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake, type FungsiFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

const ID_BARU = '33333333-3333-4333-8333-333333333333';

/** Edge Function admin-users palsu: tambah dan soft delete di tabel profiles fake. */
const adminUsersFake: FungsiFake = (nama, method, body) => {
  if (nama !== 'admin-users') return { status: 404, body: {} };
  const profiles = supabaseFake.baris('profiles');
  if (method === 'DELETE') {
    const { userId } = body as { userId: string };
    const target = profiles.find((p) => p.id === userId);
    if (target) target.deleted_at = '2026-12-12T00:00:00Z';
    return { status: 200, body: { id: userId, nama: target?.nama } };
  }
  const data = body as { nama: string; username: string; role: string };
  if (profiles.some((p) => p.username === data.username)) {
    return {
      status: 409,
      body: {
        code: 'username_dipakai',
        field: 'username',
        message: `Username "${data.username}" sudah dipakai. Pilih username lain.`,
      },
    };
  }
  const user = {
    id: ID_BARU,
    nama: data.nama,
    username: data.username,
    role: data.role,
    created_at: '2026-12-12T00:00:00Z',
    deleted_at: null,
  };
  profiles.push(user);
  return { status: 201, body: { user } };
};

beforeEach(() => {
  siapkanAkunDemo();
  supabaseFake.isi('v_pasien', [
    { dokter_id: idDemo('drg.andi'), status: 'dalam_perawatan' },
    { dokter_id: idDemo('drg.andi'), status: 'baru' },
    { dokter_id: idDemo('drg.andi'), status: 'berhasil' },
  ]);
  supabaseFake.fungsi = adminUsersFake;
  supabaseFake.sesiAktif(idDemo('admin'));
});

async function bukaHalaman() {
  const app = renderApp('/admin/users');
  await screen.findByRole('table', { name: 'Daftar user' });
  return app;
}

function barisUser(nama: string): HTMLElement {
  const baris = screen.getByRole('cell', { name: nama }).closest('tr');
  if (!baris) throw new Error(`baris ${nama} tidak ada`);
  return baris;
}

describe('Manajemen user: daftar (FSD §4.1)', () => {
  it('urut admin, dokter, resepsionis; pasien aktif hanya untuk dokter; tanpa tombol hapus admin', async () => {
    await bukaHalaman();

    expect(screen.getByRole('heading', { level: 1, name: 'Manajemen user' })).toBeInTheDocument();
    expect(screen.getByText('4 user terdaftar')).toBeInTheDocument();

    const nama = screen
      .getAllByRole('row')
      .slice(1)
      .map((r) => within(r).getAllByRole('cell')[0]?.textContent);
    expect(nama).toEqual([
      'Admin Klinik',
      'drg. Andi Wijaya',
      'drg. Sinta Maharani',
      'Rina Wulandari',
    ]);

    // Pasien aktif = status ≠ berhasil.
    expect(within(barisUser('drg. Andi Wijaya')).getByRole('cell', { name: '2' })).toBeVisible();
    expect(within(barisUser('Rina Wulandari')).getByRole('cell', { name: '—' })).toBeVisible();
    expect(within(barisUser('Rina Wulandari')).getByText('Resepsionis')).toBeVisible();

    // BR-03
    expect(within(barisUser('Admin Klinik')).queryByRole('button')).not.toBeInTheDocument();
    expect(screen.getAllByRole('button', { name: /^Hapus akun / })).toHaveLength(3);
  });

  it('user yang sudah dihapus tidak tampil', async () => {
    const sinta = supabaseFake.baris('profiles').find((p) => p.username === 'drg.sinta');
    if (sinta) sinta.deleted_at = '2026-12-11T00:00:00Z';
    await bukaHalaman();

    expect(screen.getByText('3 user terdaftar')).toBeInTheDocument();
    expect(screen.queryByText('drg. Sinta Maharani')).not.toBeInTheDocument();
  });
});

describe('Manajemen user: hapus (FSD §4.3)', () => {
  it('dokter yang masih punya pasien → dialog MSG-17 tanpa tombol hapus (BR-04)', async () => {
    const { user } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Hapus akun drg. Andi Wijaya' }));

    const dialog = screen.getByRole('dialog', {
      name: 'drg. Andi Wijaya masih menangani 3 pasien',
    });
    expect(dialog).toHaveTextContent(
      'Minta resepsionis memindahkan pasiennya ke dokter lain sebelum akun ini dihapus.',
    );
    expect(within(dialog).queryByRole('button', { name: 'Hapus akun' })).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole('button', { name: 'Mengerti' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(supabaseFake.invokeCalls).toEqual([]);
  });

  it('konfirmasi MSG-18 (fokus di Batal) → hapus → toast MSG-19, baris hilang', async () => {
    const { user } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Hapus akun Rina Wulandari' }));
    const dialog = screen.getByRole('dialog', {
      name: 'Hapus akun Rina Wulandari (Resepsionis)?',
    });
    expect(dialog).toHaveTextContent(
      'Akun ini tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan.',
    );
    expect(within(dialog).getByRole('button', { name: 'Batal' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Hapus akun' }));

    expect(await screen.findByText('Akun Rina Wulandari dihapus.')).toBeInTheDocument();
    expect(supabaseFake.invokeCalls).toEqual([
      { nama: 'admin-users', method: 'DELETE', body: { userId: idDemo('resepsionis') } },
    ]);
    await waitFor(() => expect(screen.queryByText('Rina Wulandari')).not.toBeInTheDocument());
    expect(screen.getByText('3 user terdaftar')).toBeInTheDocument();
  });

  it('server menolak karena pasien baru masuk → dialog MSG-17 dengan jumlah dari server', async () => {
    supabaseFake.fungsi = () => ({
      status: 409,
      body: {
        code: 'dokter_punya_pasien',
        jumlah: 1,
        message: 'drg. Sinta Maharani masih menangani 1 pasien. …',
      },
    });
    const { user } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Hapus akun drg. Sinta Maharani' }));
    await user.click(screen.getByRole('button', { name: 'Hapus akun' }));

    expect(
      await screen.findByRole('dialog', { name: 'drg. Sinta Maharani masih menangani 1 pasien' }),
    ).toBeInTheDocument();
  });
});

describe('Manajemen user: tambah (FSD §4.2)', () => {
  it('kolom kosong saat Simpan → semua pesan validasi, fokus ke Nama lengkap', async () => {
    const { user } = await bukaHalaman();
    await user.click(screen.getByRole('button', { name: 'Tambah user' }));
    const sheet = screen.getByRole('dialog', { name: 'Tambah user' });

    await user.type(within(sheet).getByLabelText(/^Password/), 'abc');
    await user.type(within(sheet).getByLabelText(/^Konfirmasi password/), 'abcd');
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));

    expect(await within(sheet).findByText('Nama wajib diisi, 3–60 karakter.')).toBeVisible();
    expect(
      within(sheet).getByText(
        'Username 3–20 karakter, hanya huruf kecil, angka, titik, dan garis bawah.',
      ),
    ).toBeVisible();
    expect(within(sheet).getByText('Password minimal 6 karakter.')).toBeVisible();
    expect(within(sheet).getByText('Konfirmasi password tidak sama.')).toBeVisible();
    expect(within(sheet).getByText('Pilih peran user.')).toBeVisible();
    expect(within(sheet).getByLabelText(/^Nama lengkap/)).toHaveFocus();
    expect(supabaseFake.invokeCalls).toEqual([]);
  });

  it('validasi saat blur', async () => {
    const { user } = await bukaHalaman();
    await user.click(screen.getByRole('button', { name: 'Tambah user' }));
    const sheet = screen.getByRole('dialog', { name: 'Tambah user' });

    await user.type(within(sheet).getByLabelText(/^Username/), 'Dewi A');
    await user.tab();

    expect(
      await within(sheet).findByText(
        'Username 3–20 karakter, hanya huruf kecil, angka, titik, dan garis bawah.',
      ),
    ).toBeVisible();
    // Field yang belum disentuh belum divalidasi.
    expect(within(sheet).queryByText('Password minimal 6 karakter.')).not.toBeInTheDocument();
  });

  async function isiForm(user: Awaited<ReturnType<typeof bukaHalaman>>['user'], username: string) {
    await user.click(screen.getByRole('button', { name: 'Tambah user' }));
    const sheet = screen.getByRole('dialog', { name: 'Tambah user' });
    await user.type(within(sheet).getByLabelText(/^Nama lengkap/), 'Dewi Anggraini');
    await user.type(within(sheet).getByLabelText(/^Username/), username);
    await user.type(within(sheet).getByLabelText(/^Password/), 'rahasia1');
    await user.type(within(sheet).getByLabelText(/^Konfirmasi password/), 'rahasia1');
    await user.click(within(sheet).getByRole('radio', { name: /Resepsionis/ }));
    await user.click(within(sheet).getByRole('button', { name: 'Simpan' }));
    return sheet;
  }

  it('berhasil → sheet tertutup, toast MSG-16, baris baru disorot', async () => {
    const { user } = await bukaHalaman();

    await isiForm(user, 'dewi');

    expect(await screen.findByText('Akun Dewi Anggraini berhasil dibuat.')).toBeInTheDocument();
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    // Konfirmasi password tidak dikirim ke server.
    expect(supabaseFake.invokeCalls).toEqual([
      {
        nama: 'admin-users',
        method: 'POST',
        body: {
          nama: 'Dewi Anggraini',
          username: 'dewi',
          password: 'rahasia1',
          role: 'resepsionis',
        },
      },
    ]);
    await waitFor(() => expect(barisUser('Dewi Anggraini')).toHaveAttribute('data-sorot', 'true'));
    expect(screen.getByText('5 user terdaftar')).toBeInTheDocument();
  });

  it('username duplikat → MSG-12 di bawah Username, fokus ke Username, sheet tetap terbuka', async () => {
    const { user } = await bukaHalaman();

    const sheet = await isiForm(user, 'drg.andi');

    expect(
      await within(sheet).findByText('Username "drg.andi" sudah dipakai. Pilih username lain.'),
    ).toBeVisible();
    expect(within(sheet).getByLabelText(/^Username/)).toHaveFocus();
    expect(screen.getByRole('dialog', { name: 'Tambah user' })).toBeInTheDocument();
  });
});

describe('Reset data demo (FSD §4.4)', () => {
  it('menu → dialog MSG-20 → reset-demo → /login + toast MSG-21', async () => {
    supabaseFake.fungsi = () => ({ status: 200, body: { users: 4, pasien: 5 } });
    const { user, lokasi } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Reset data demo' }));
    const dialog = screen.getByRole('dialog', { name: 'Reset semua data ke data demo awal?' });
    expect(dialog).toHaveTextContent(
      'Semua user, pasien, dan riwayat perawatan yang Anda buat akan hilang.',
    );
    expect(within(dialog).getByRole('button', { name: 'Batal' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Reset data' }));

    expect(
      await screen.findByText('Data demo sudah dipulihkan. Silakan login kembali.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(lokasi()).toBe('/login'));
    expect(supabaseFake.invokeCalls).toEqual([
      { nama: 'reset-demo', method: 'POST', body: undefined },
    ]);
    expect(supabaseFake.sesi).toBeNull();
  });

  it('reset gagal → toast error, tetap login', async () => {
    supabaseFake.fungsi = () => ({
      status: 500,
      body: { code: 'gagal', message: 'Terjadi kesalahan. Coba lagi beberapa saat lagi.' },
    });
    const { user, lokasi } = await bukaHalaman();

    await user.click(screen.getByRole('button', { name: 'Reset data demo' }));
    await user.click(screen.getByRole('button', { name: 'Reset data' }));

    expect(
      await screen.findByText('Terjadi kesalahan. Coba lagi beberapa saat lagi.'),
    ).toBeInTheDocument();
    expect(lokasi()).toBe('/admin/users');
    expect(supabaseFake.sesi).not.toBeNull();
  });
});
