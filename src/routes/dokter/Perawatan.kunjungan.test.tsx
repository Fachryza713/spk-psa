// Prompt 10: multikunjungan, jadwal kontrol, kontrol belum waktunya, akhiri kunjungan (FSD §7.3–7.8).
import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { formatHari, formatJarakTanggal, formatTanggalSingkat } from '@/lib/format';
import { ID_PASIEN, isiPasienDemo, tanggalDari } from '@/test/pasien-demo';
import { ID_KASUS, isiKasusDemo, kasusFake, riwayatFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  isiKasusDemo();
  supabaseFake.sesiAktif(idDemo('drg.andi'));
});

const MSG_39 = 'Kunjungan disimpan. Pasien ada di daftar "Dalam perawatan".';

async function bukaPerawatan(pasienId: string) {
  const app = renderApp(`/dokter/pasien/${pasienId}/perawatan`);
  await screen.findByRole('navigation', { name: 'Tahap perawatan' });
  return app;
}

function pilih(grup: string, opsi: string) {
  return within(screen.getByRole('radiogroup', { name: grup })).getByRole('radio', {
    name: new RegExp(`^${opsi}`),
  });
}

function kartuP05() {
  return screen.findByRole('heading', {
    level: 2,
    name: 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar',
  });
}

function infoStepper(label: string): string | null | undefined {
  const stepper = screen.getByRole('navigation', { name: 'Tahap perawatan' });
  const dt = within(stepper).getByText(label, { selector: 'dt' });
  return dt.nextElementSibling?.textContent;
}

function panggilan(nama: string) {
  return supabaseFake.rpcCalls.filter((c) => c.nama === nama);
}

describe('Multikunjungan (UC-13)', () => {
  it('P05 multi belum selesai → T04 → Simpan & akhiri → dibuka lagi: kunjungan +1, jalur terisi', async () => {
    const { user, lokasi } = await bukaPerawatan(ID_PASIEN.siti);
    await kartuP05();
    expect(infoStepper('Kunjungan')).toBe('3');
    // BR-08: jalur dari kasus sudah terpilih dan tetap bisa diubah.
    expect(pilih('Jalur perawatan', 'Multikunjungan')).toBeChecked();
    await user.click(pilih('Status saluran akar', 'Belum selesai'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    const kartu = await screen.findByRole('region', { name: 'T04 Tambal sementara' });
    expect(within(kartu).getByRole('button', { name: 'Lanjut di sesi ini' })).toBeVisible();
    await user.click(within(kartu).getByRole('button', { name: 'Simpan & akhiri kunjungan' }));

    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    expect(await screen.findByText(MSG_39)).toBeVisible();
    expect(panggilan('akhiri_kunjungan')).toEqual([
      { nama: 'akhiri_kunjungan', args: { p_kasus_id: ID_KASUS.siti } },
    ]);
    expect(kasusFake(ID_PASIEN.siti)).toMatchObject({
      current_node: 'P05',
      kunjungan_ke: 3,
      kunjungan_terbuka: false,
    });
    expect(riwayatFake(ID_PASIEN.siti).at(-1)).toMatchObject({
      rule_id: 'R10',
      kunjungan_ke: 3,
      tindakan_dikonfirmasi: true,
    });

    cleanup();
    await bukaPerawatan(ID_PASIEN.siti);
    await kartuP05();
    expect(kasusFake(ID_PASIEN.siti)).toMatchObject({ kunjungan_ke: 4, kunjungan_terbuka: true });
    expect(infoStepper('Kunjungan')).toBe('4');
    expect(pilih('Jalur perawatan', 'Multikunjungan')).toBeChecked();
    expect(pilih('Status saluran akar', 'Belum selesai')).not.toBeChecked();
  });

  it('T04 "Lanjut di sesi ini" kembali ke P05 di kunjungan yang sama', async () => {
    const { user } = await bukaPerawatan(ID_PASIEN.siti);
    await kartuP05();
    await user.click(pilih('Status saluran akar', 'Belum selesai'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    await user.click(await screen.findByRole('button', { name: 'Lanjut di sesi ini' }));
    expect(await kartuP05()).toHaveFocus();
    expect(kasusFake(ID_PASIEN.siti)).toMatchObject({ kunjungan_ke: 3, kunjungan_terbuka: true });
    expect(panggilan('akhiri_kunjungan')).toHaveLength(0);
  });

  it('P05 sekali + belum selesai → jalur multi + MSG-32', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P05' });
    const { user } = await bukaPerawatan(ID_PASIEN.budi);
    await kartuP05();
    expect(pilih('Jalur perawatan', 'Sekali kunjungan')).not.toBeChecked();
    await user.click(pilih('Jalur perawatan', 'Sekali kunjungan'));
    await user.click(pilih('Status saluran akar', 'Belum selesai'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    expect(
      await screen.findByText('Jalur diubah ke multikunjungan karena saluran akar belum selesai.'),
    ).toBeVisible();
    expect(screen.getByRole('region', { name: 'T04 Tambal sementara' })).toBeVisible();
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({ jalur: 'multi' });
    expect(riwayatFake(ID_PASIEN.budi)[0]).toMatchObject({
      input: { jalur: 'multi', status: 'belum_selesai' },
    });
    expect(infoStepper('Jalur')).toBe('Multikunjungan');
  });
});

describe('Jadwal kontrol (UC-14)', () => {
  it('R09 → kartu jadwal +7 hari; kemarin ditolak (MSG-36); simpan → dashboard + MSG-37', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P05' });
    const { user, lokasi } = await bukaPerawatan(ID_PASIEN.budi);
    await kartuP05();
    await user.click(pilih('Jalur perawatan', 'Sekali kunjungan'));
    await user.click(pilih('Status saluran akar', 'Selesai'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    const judul = await screen.findByRole('heading', {
      level: 2,
      name: 'Jadwalkan kontrol paska 1 minggu',
    });
    expect(judul).toHaveFocus();
    const tanggal = screen.getByLabelText(/^Tanggal kontrol/);
    expect(tanggal).toHaveValue(tanggalDari(7));
    expect(screen.getByText(`${formatHari(tanggalDari(7))} · dalam 7 hari`)).toBeVisible();

    fireEvent.change(tanggal, { target: { value: tanggalDari(-1) } });
    expect(screen.getByText('Tanggal kontrol tidak boleh sebelum hari ini.')).toBeVisible();
    expect(tanggal).toHaveAttribute('aria-invalid', 'true');
    await user.click(screen.getByRole('button', { name: 'Simpan & akhiri kunjungan' }));
    expect(panggilan('akhiri_kunjungan')).toHaveLength(0);

    fireEvent.change(tanggal, { target: { value: tanggalDari(10) } });
    expect(
      screen.queryByText('Tanggal kontrol tidak boleh sebelum hari ini.'),
    ).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Simpan & akhiri kunjungan' }));

    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    expect(
      await screen.findByText(
        `Kontrol dijadwalkan ${formatTanggalSingkat(tanggalDari(10))}. Kunjungan selesai.`,
      ),
    ).toBeVisible();
    expect(panggilan('akhiri_kunjungan')).toEqual([
      {
        nama: 'akhiri_kunjungan',
        args: { p_kasus_id: ID_KASUS.budi, p_jadwal_kontrol: tanggalDari(10) },
      },
    ]);
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({
      current_node: 'P06',
      jadwal_kontrol: tanggalDari(10),
      kunjungan_terbuka: false,
    });
  });

  it('refresh setelah R09 tetap menampilkan kartu jadwal', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P05', jalur: 'sekali' });
    const { user } = await bukaPerawatan(ID_PASIEN.budi);
    await kartuP05();
    await user.click(pilih('Status saluran akar', 'Selesai'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    await screen.findByRole('heading', { name: 'Jadwalkan kontrol paska 1 minggu' });

    cleanup();
    await bukaPerawatan(ID_PASIEN.budi);
    expect(
      await screen.findByRole('heading', { name: 'Jadwalkan kontrol paska 1 minggu' }),
    ).toBeVisible();
  });

  it('Ahmad: kontrol belum waktunya (MSG-33) → tombol demo → kartu P07', async () => {
    const { user } = await bukaPerawatan(ID_PASIEN.ahmad);
    const jadwal = String(kasusFake(ID_PASIEN.ahmad)?.jadwal_kontrol);
    expect(
      await screen.findByText(
        `Kontrol paska 6 bulan dijadwalkan ${formatTanggalSingkat(jadwal)} (${formatJarakTanggal(jadwal)}).`,
      ),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Simpan hasil' })).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Kontrol paska 6 bulan' }),
    ).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Simpan hasil' })).toBeDisabled();
  });
});

describe('Akhiri kunjungan (FSD §7.8)', () => {
  it('tombol header → dialog MSG-38 → dashboard + MSG-39', async () => {
    const { user, lokasi } = await bukaPerawatan(ID_PASIEN.budi);
    await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' });
    await user.click(screen.getByRole('button', { name: 'Akhiri kunjungan' }));

    const dialog = await screen.findByRole('dialog', { name: 'Akhiri kunjungan ini?' });
    expect(within(dialog).getByText('Perawatan berikutnya dilanjutkan dari P01.')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Akhiri kunjungan' }));

    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    expect(await screen.findByText(MSG_39)).toBeVisible();
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({ kunjungan_terbuka: false });
  });

  it('batal di dialog tidak mengakhiri kunjungan', async () => {
    const { user } = await bukaPerawatan(ID_PASIEN.budi);
    await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' });
    await user.click(screen.getByRole('button', { name: 'Akhiri kunjungan' }));
    const dialog = await screen.findByRole('dialog', { name: 'Akhiri kunjungan ini?' });
    await user.click(within(dialog).getByRole('button', { name: 'Batal' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(panggilan('akhiri_kunjungan')).toHaveLength(0);
  });

  it('kartu T03: "Akhiri kunjungan" → tindakan dianggap dilakukan', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P03' });
    const { user, lokasi } = await bukaPerawatan(ID_PASIEN.budi);
    await user.click(pilih('Hasil tes CE', 'Positif'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    const kartu = await screen.findByRole('region', { name: 'T03 Matikan saraf' });
    await user.click(within(kartu).getByRole('button', { name: 'Akhiri kunjungan' }));

    const dialog = await screen.findByRole('dialog', { name: 'Akhiri kunjungan ini?' });
    expect(within(dialog).getByText('Perawatan berikutnya dilanjutkan dari P03.')).toBeVisible();
    await user.click(within(dialog).getByRole('button', { name: 'Akhiri kunjungan' }));
    await waitFor(() => expect(lokasi()).toBe('/dokter'));
    expect(riwayatFake(ID_PASIEN.budi)[0]).toMatchObject({ tindakan_dikonfirmasi: true });
  });
});

describe('Siklus baru (R12)', () => {
  it('P06 Sakit → T05 → "Mulai ulang dari P01" → stepper kembali, siklus 2', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, {
      current_node: 'P06',
      jalur: 'sekali',
      jadwal_kontrol: tanggalDari(0),
    });
    const { user } = await bukaPerawatan(ID_PASIEN.budi);
    await screen.findByRole('heading', { level: 2, name: 'Kontrol paska 1 minggu' });
    await user.click(pilih('Keluhan saat kontrol', 'Sakit'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    const kartu = await screen.findByRole('region', { name: 'T05 Ulangi perawatan dari P01' });
    expect(within(kartu).getByText('R12')).toBeVisible();
    expect(within(kartu).getByRole('button', { name: 'Akhiri kunjungan' })).toBeVisible();
    expect(infoStepper('Siklus')).toBe('2');
    await user.click(within(kartu).getByRole('button', { name: 'Mulai ulang dari P01' }));

    await screen.findByRole('heading', { level: 2, name: 'Cek kebersihan mulut dan gigi' });
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({
      siklus: 2,
      current_node: 'P01',
      jalur: null,
      jadwal_kontrol: null,
    });
    expect(infoStepper('Siklus')).toBe('2');
    expect(infoStepper('Jalur')).toBe('—');
    const stepper = screen.getByRole('navigation', { name: 'Tahap perawatan' });
    expect(within(stepper).getAllByRole('listitem')[0]).toHaveAttribute('aria-current', 'step');
    expect(within(stepper).queryByText(/, selesai/)).not.toBeInTheDocument();
  });
});
