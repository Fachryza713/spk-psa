import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { isiPasienDemo } from '@/test/pasien-demo';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

const ID_BARU = '10000000-0000-4000-8000-000000000006';

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  supabaseFake.sesiAktif(idDemo('resepsionis'));
  // Seperti trigger set_no_rm dan view v_pasien: no. RM berikutnya, status baru.
  supabaseFake.penulis = (table, row) => {
    const pasien = {
      ...row,
      id: ID_BARU,
      no_rm: 'RM-2026-0006',
      created_by: idDemo('resepsionis'),
      created_at: new Date().toISOString(),
    };
    supabaseFake.isi('v_pasien', [
      {
        ...pasien,
        umur: 30,
        dokter_nama: 'drg. Andi Wijaya',
        status: 'baru',
      },
    ]);
    return { data: table === 'pasien' ? pasien : null, error: null };
  };
});

async function bukaForm() {
  const app = renderApp('/resepsionis/pasien/baru');
  await screen.findByRole('heading', { level: 1, name: 'Daftarkan pasien' });
  await screen.findByRole('radio', { name: /drg\. Andi Wijaya/ });
  return app;
}

type UserEvent = Awaited<ReturnType<typeof bukaForm>>['user'];

async function isiValid(user: UserEvent) {
  await user.type(screen.getByLabelText(/^Nama lengkap/), 'Nur Aini');
  await user.type(screen.getByLabelText(/^Tanggal lahir/), '1996-03-14');
  await user.type(screen.getByLabelText(/^No\. telepon/), '081234567890');
  await user.click(screen.getByRole('radio', { name: 'Perempuan' }));
  await user.type(screen.getByLabelText(/^Alamat/), 'Jl. Kaliurang Km 14, Sleman');
  await user.type(screen.getByLabelText(/^Keluhan utama/), 'Nyeri berdenyut sejak 3 hari.');
  await user.type(screen.getByLabelText(/^Gigi yang dirawat/), '36');
  await user.click(screen.getByRole('radio', { name: /drg\. Andi Wijaya/ }));
}

describe('Daftarkan pasien (FSD §5.2)', () => {
  it('dua kartu Identitas | Perawatan, kartu dokter dengan jumlah pasien aktif', async () => {
    await bukaForm();

    expect(screen.getByRole('heading', { name: 'Identitas' })).toBeVisible();
    expect(screen.getByRole('heading', { name: 'Perawatan' })).toBeVisible();
    expect(screen.getByRole('radio', { name: /drg\. Andi Wijaya/ })).toHaveTextContent(
      '3 pasien aktif',
    );
    // Gagal masih dihitung aktif (status ≠ berhasil), sama dengan kolom Pasien aktif FSD §4.1.
    expect(screen.getByRole('radio', { name: /drg\. Sinta Maharani/ })).toHaveTextContent(
      '1 pasien aktif',
    );
  });

  it('Simpan dengan kolom kosong → pesan FSD per field, fokus ke Nama lengkap', async () => {
    const { user } = await bukaForm();

    await user.click(screen.getByRole('button', { name: 'Daftarkan pasien' }));

    expect(await screen.findByText('Nama wajib diisi, 3–60 karakter.')).toBeVisible();
    expect(
      screen.getByText('Tanggal lahir wajib diisi dan tidak boleh di masa depan.'),
    ).toBeVisible();
    expect(screen.getByText('Pilih jenis kelamin.')).toBeVisible();
    expect(screen.getByText('Nomor gigi wajib diisi dengan notasi FDI, contoh 36.')).toBeVisible();
    expect(screen.getByText('Pilih dokter tujuan.')).toBeVisible();
    expect(screen.getByLabelText(/^Nama lengkap/)).toHaveFocus();
    expect(supabaseFake.insertCalls).toEqual([]);
  });

  it('format salah → MSG-22, 24, 25, 26', async () => {
    const { user } = await bukaForm();

    await user.type(screen.getByLabelText(/^Tanggal lahir/), '2999-01-01');
    await user.type(screen.getByLabelText(/^No\. telepon/), '08123');
    await user.click(screen.getByLabelText(/^Keluhan utama/));
    await user.paste('k'.repeat(301));
    await user.type(screen.getByLabelText(/^Gigi yang dirawat/), '19');
    await user.click(screen.getByRole('button', { name: 'Daftarkan pasien' }));

    expect(
      await screen.findByText('Tanggal lahir wajib diisi dan tidak boleh di masa depan.'),
    ).toBeVisible();
    expect(screen.getByText('Nomor telepon tidak valid. Contoh: 081234567890.')).toBeVisible();
    expect(screen.getByText('Teks terlalu panjang (maksimal 300 karakter).')).toBeVisible();
    expect(screen.getByText('Nomor gigi wajib diisi dengan notasi FDI, contoh 36.')).toBeVisible();
  });

  it('peta gigi mengisi kolom Gigi yang dirawat; umur tampil di bawah tanggal lahir', async () => {
    const { user } = await bukaForm();

    await user.click(
      within(screen.getByRole('group', { name: 'Peta gigi' })).getByRole('button', { name: '46' }),
    );
    expect(screen.getByLabelText(/^Gigi yang dirawat/)).toHaveValue('46');
    expect(screen.getByRole('button', { name: '46' })).toHaveAttribute('aria-pressed', 'true');

    await user.type(screen.getByLabelText(/^Tanggal lahir/), '1996-03-14');
    expect(screen.getByText(/^\d+ th$/)).toBeVisible();
  });

  it('berhasil → insert kolom pasien saja, ke Data pasien, toast MSG-28 dengan no. RM, baris disorot', async () => {
    const { user, lokasi } = await bukaForm();
    await isiValid(user);

    await user.click(screen.getByRole('button', { name: 'Daftarkan pasien' }));

    expect(
      await screen.findByText('Pasien Nur Aini terdaftar dengan nomor RM-2026-0006.'),
    ).toBeInTheDocument();
    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
    expect(supabaseFake.insertCalls).toEqual([
      {
        table: 'pasien',
        row: {
          nama: 'Nur Aini',
          tgl_lahir: '1996-03-14',
          jenis_kelamin: 'P',
          telepon: '081234567890',
          alamat: 'Jl. Kaliurang Km 14, Sleman',
          keluhan: 'Nyeri berdenyut sejak 3 hari.',
          gigi: '36',
          dokter_id: idDemo('drg.andi'),
        },
      },
    ]);
    const baris = (await screen.findByText('Nur Aini')).closest('tr');
    expect(baris).toHaveAttribute('data-sorot', 'true');
    expect(screen.getByText('6 pasien terdaftar')).toBeInTheDocument();
  });

  it('check constraint database ditolak → pesan di field yang sama, fokus ke field itu', async () => {
    supabaseFake.penulis = () => ({
      data: null,
      error: {
        code: '23514',
        message: 'new row for relation "pasien" violates check constraint "pasien_gigi_check"',
      },
    });
    const { user, lokasi } = await bukaForm();
    await isiValid(user);

    await user.click(screen.getByRole('button', { name: 'Daftarkan pasien' }));

    expect(
      await screen.findByText('Nomor gigi wajib diisi dengan notasi FDI, contoh 36.'),
    ).toBeVisible();
    expect(screen.getByLabelText(/^Gigi yang dirawat/)).toHaveFocus();
    expect(lokasi()).toBe('/resepsionis/pasien/baru');
  });

  it('Batal tanpa perubahan langsung kembali', async () => {
    const { user, lokasi } = await bukaForm();

    await user.click(screen.getByRole('button', { name: 'Batal' }));

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('Batal setelah mengisi → dialog MSG-29; "Kembali ke form" tetap, "Batalkan" keluar', async () => {
    const { user, lokasi } = await bukaForm();
    await user.type(screen.getByLabelText(/^Nama lengkap/), 'Nur');

    await user.click(screen.getByRole('button', { name: 'Batal' }));
    const dialog = screen.getByRole('dialog', { name: 'Batalkan pendaftaran?' });
    expect(dialog).toHaveTextContent('Data yang sudah diisi tidak disimpan.');
    expect(within(dialog).getByRole('button', { name: 'Kembali ke form' })).toHaveFocus();

    await user.click(within(dialog).getByRole('button', { name: 'Kembali ke form' }));
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByLabelText(/^Nama lengkap/)).toHaveValue('Nur');

    await user.click(screen.getByRole('button', { name: 'Data pasien' }));
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Batalkan' }));

    await waitFor(() => expect(lokasi()).toBe('/resepsionis/pasien'));
    expect(supabaseFake.insertCalls).toEqual([]);
  });
});
