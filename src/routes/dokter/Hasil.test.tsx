// Prompt 12: hasil akhir (FSD §9.2, FR-HSL-01..03) dan siklus baru (FR-PRW-13).
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { isiKasusDemo, isiKasusSelesai, kasusFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  isiKasusDemo();
  isiKasusSelesai();
});

const path = (pasienId: string) => `/dokter/pasien/${pasienId}/hasil`;

function bukaHasil(pasienId: string, dokter = 'drg.sinta') {
  supabaseFake.sesiAktif(idDemo(dokter));
  return renderApp(path(pasienId));
}

/** Nilai kartu ringkasan berlabel `label` (dt → dd pertama). */
function nilaiRingkasan(label: string): string | null | undefined {
  return screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;
}

function barisTindakan(): string[] {
  const kartu = screen.getByRole('region', { name: 'Tindakan yang diberikan' });
  return within(kartu)
    .getAllByRole('listitem')
    .map((li) => li.textContent ?? '');
}

function panggilan(nama: string) {
  return supabaseFake.rpcCalls.filter((c) => c.nama === nama);
}

describe('Hasil akhir (FSD §9.2)', () => {
  it('Dewi berhasil: ikon centang, T06, ringkasan, tindakan, dua tombol', async () => {
    bukaHasil(ID_PASIEN.dewi);

    expect(await screen.findByRole('heading', { level: 1, name: 'PSA Berhasil' })).toBeVisible();
    // Chip T06 + nama tindakan di bawah judul (dan sekali lagi di daftar tindakan).
    const status = screen.getByText('PSA berhasil', { selector: 'p span' }).parentElement!;
    expect(within(status).getByText('T06')).toBeVisible();
    expect(
      screen.getByText('Kontrol paska 6 bulan: pasien tidak merasakan sakit (aturan R13).'),
    ).toBeVisible();

    expect(nilaiRingkasan('Kunjungan')).toBe('3');
    expect(nilaiRingkasan('Siklus')).toBe('1');
    expect(nilaiRingkasan('Mulai')).toBe('2 Jun 2026');
    expect(nilaiRingkasan('Selesai')).toBe('7 Des 2026');
    expect(screen.getByText('Durasi 188 hari')).toBeVisible();
    expect(barisTindakan()).toEqual(['T06PSA berhasil×11 kali']);

    expect(screen.getByRole('link', { name: 'Lihat rekam medis' })).toHaveAttribute(
      'href',
      `/dokter/pasien/${ID_PASIEN.dewi}/rekam-medis`,
    );
    expect(screen.getByRole('link', { name: 'Kembali ke dashboard' })).toHaveAttribute(
      'href',
      '/dokter',
    );
    expect(screen.queryByRole('button', { name: /Mulai siklus/ })).not.toBeInTheDocument();
  });

  it('Rizky gagal: judul dengan siklus, T05, tindakan urut kode, tombol siklus baru', async () => {
    bukaHasil(ID_PASIEN.rizky);

    expect(
      await screen.findByRole('heading', { level: 1, name: 'PSA Gagal pada siklus 1' }),
    ).toBeVisible();
    expect(screen.getByText('Ulangi perawatan dari P01', { selector: 'p span' })).toBeVisible();
    expect(
      screen.getByText('Kontrol paska 6 bulan: pasien merasakan sakit (aturan R14).'),
    ).toBeVisible();
    expect(nilaiRingkasan('Kunjungan')).toBe('3');
    expect(screen.getByText('Durasi 191 hari')).toBeVisible();
    expect(barisTindakan()).toEqual([
      'T01Rujuk ke bagian perio×11 kali',
      'T03Matikan saraf×11 kali',
      'T05Ulangi perawatan dari P01×11 kali',
    ]);
    expect(screen.getByRole('button', { name: 'Mulai siklus baru dari P01' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Lihat rekam medis' })).toBeVisible();
    expect(screen.getByRole('link', { name: 'Kembali ke dashboard' })).toBeVisible();
    expect(screen.getByText(/Riwayat siklus 1 tetap tersimpan di rekam medis\./)).toBeVisible();
  });

  it('siklus baru: dialog MSG-42 → RPC → perawatan P01 siklus 2 (kriteria 10)', async () => {
    const { user, lokasi } = bukaHasil(ID_PASIEN.rizky);
    await user.click(await screen.findByRole('button', { name: 'Mulai siklus baru dari P01' }));

    const dialog = await screen.findByRole('dialog', { name: 'Mulai siklus 2 dari P01?' });
    expect(within(dialog).getByText('Riwayat siklus sebelumnya tetap tersimpan.')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Mulai siklus baru' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' }),
    ).toBeVisible();
    expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.rizky}/perawatan`);
    const stepper = screen.getByRole('navigation', { name: 'Tahap perawatan' });
    expect(
      within(stepper).getByText('Siklus', { selector: 'dt' }).nextElementSibling,
    ).toHaveTextContent('2');
    expect(panggilan('mulai_siklus_baru')).toHaveLength(1);
    expect(kasusFake(ID_PASIEN.rizky)).toMatchObject({
      siklus: 2,
      status: 'aktif',
      current_node: 'P01',
      selesai: null,
      kunjungan_terbuka: true,
    });
  });

  it('Batal di dialog MSG-42 tidak memanggil RPC', async () => {
    const { user } = bukaHasil(ID_PASIEN.rizky);
    await user.click(await screen.findByRole('button', { name: 'Mulai siklus baru dari P01' }));
    const dialog = await screen.findByRole('dialog', { name: 'Mulai siklus 2 dari P01?' });
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(panggilan('mulai_siklus_baru')).toHaveLength(0);
    expect(
      screen.getByRole('heading', { level: 1, name: 'PSA Gagal pada siklus 1' }),
    ).toBeVisible();
  });

  it('kasus masih aktif → diarahkan ke halaman perawatan', async () => {
    const { lokasi } = bukaHasil(ID_PASIEN.siti, 'drg.andi');

    await screen.findByRole('navigation', { name: 'Tahap perawatan' });
    expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.siti}/perawatan`);
  });
});

describe('Dari P07 ke hasil akhir (kriteria 5 dan 10)', () => {
  async function isiP07(hasil: 'Tidak sakit' | 'Sakit') {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    const app = renderApp(`/dokter/pasien/${ID_PASIEN.ahmad}/perawatan`);
    await app.user.click(
      await screen.findByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }),
    );
    const grup = await screen.findByRole('radiogroup', { name: 'Keluhan saat kontrol' });
    await app.user.click(within(grup).getByRole('radio', { name: new RegExp(`^${hasil}`) }));
    await app.user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    return app;
  }

  it('P07 Tidak sakit (R13) → layar PSA Berhasil', async () => {
    const { lokasi } = await isiP07('Tidak sakit');

    expect(await screen.findByRole('heading', { level: 1, name: 'PSA Berhasil' })).toBeVisible();
    expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.ahmad}/hasil`);
    expect(kasusFake(ID_PASIEN.ahmad)).toMatchObject({ status: 'berhasil' });
  });

  it('P07 Sakit (R14) → PSA Gagal → siklus baru → kembali dalam perawatan siklus 2', async () => {
    const { user, lokasi } = await isiP07('Sakit');

    expect(
      await screen.findByRole('heading', { level: 1, name: 'PSA Gagal pada siklus 1' }),
    ).toBeVisible();
    await user.click(screen.getByRole('button', { name: 'Mulai siklus baru dari P01' }));
    const dialog = await screen.findByRole('dialog', { name: 'Mulai siklus 2 dari P01?' });
    await user.click(within(dialog).getByRole('button', { name: 'Mulai siklus baru' }));

    expect(
      await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' }),
    ).toBeVisible();
    expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.ahmad}/perawatan`);
    expect(kasusFake(ID_PASIEN.ahmad)).toMatchObject({ siklus: 2, status: 'aktif' });
  });
});
