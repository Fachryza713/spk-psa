// Uji penerimaan PRD §12 kriteria 5 (jalur bahagia) dan 8 (multikunjungan), di browser
// terhadap Supabase asli dan data seed. Jalankan: npm run test:e2e
import { expect, test } from '@playwright/test';
import { barisDashboard, kartu, login, pilih, seedSegar, simpanHasil } from './helpers';

test.beforeAll(seedSegar);

test.beforeEach(async ({ page }) => {
  await login(page, 'drg.andi', 'dokter123');
});

test('kriteria 5: jalur bahagia P01 → P07 sampai PSA Berhasil (Budi)', async ({ page }) => {
  const baru = await barisDashboard(page, 'baru', 'Budi Santoso');
  await baru.getByRole('button', { name: 'Mulai perawatan' }).click();
  await expect(page).toHaveURL(/\/dokter\/pasien\/[^/]+\/perawatan$/);

  await kartu(page, 'Cek kebersihan mulut dan gigi');
  await pilih(page, 'Kebersihan mulut dan gigi', 'Bersih');
  await simpanHasil(page);
  await expect(page.getByText('P01 normal → lanjut ke P02.')).toBeVisible();

  await kartu(page, 'Cek sakit gigi');
  await pilih(page, 'Keluhan sakit gigi', 'Tidak sakit');
  await simpanHasil(page);

  await kartu(page, 'Cek saraf dengan cairan CE');
  await pilih(page, 'Hasil tes CE', 'Negatif');
  await simpanHasil(page);

  await kartu(page, 'Cek saraf dengan perkusi, palpasi, mobilitas');
  for (const grup of ['Perkusi', 'Palpasi', 'Mobilitas']) await pilih(page, grup, 'Negatif');
  await simpanHasil(page);

  await kartu(page, 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar');
  await pilih(page, 'Jalur perawatan', 'Sekali kunjungan');
  await pilih(page, 'Status saluran akar', 'Selesai');
  await simpanHasil(page);

  // R09 → jadwal kontrol 1 minggu → kunjungan selesai.
  await expect(
    page.getByRole('heading', { name: 'Jadwalkan kontrol paska 1 minggu' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
  await expect(page).toHaveURL(/\/dokter(\?|$)/);

  // P06 lewat tombol demo (kontrol belum waktunya).
  let kontrol = await barisDashboard(page, 'menunggu_kontrol', 'Budi Santoso');
  await kontrol.getByRole('button', { name: 'Buka kontrol' }).click();
  await page.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }).click();
  await kartu(page, 'Kontrol paska 1 minggu');
  await pilih(page, 'Keluhan saat kontrol', 'Tidak sakit');
  await simpanHasil(page);
  await expect(
    page.getByRole('heading', { name: 'Jadwalkan kontrol paska 6 bulan' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
  await expect(page).toHaveURL(/\/dokter(\?|$)/);

  // P07 → R13 → PSA Berhasil (T06).
  kontrol = await barisDashboard(page, 'menunggu_kontrol', 'Budi Santoso');
  await kontrol.getByRole('button', { name: 'Buka kontrol' }).click();
  await page.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }).click();
  await kartu(page, 'Kontrol paska 6 bulan');
  await pilih(page, 'Keluhan saat kontrol', 'Tidak sakit');
  await simpanHasil(page);

  await expect(page).toHaveURL(/\/hasil$/);
  await expect(page.getByRole('heading', { level: 1, name: 'PSA Berhasil' })).toBeVisible();
  await expect(page.getByText('(aturan R13)')).toBeVisible();
});

test('kriteria 8: multikunjungan P05 Belum selesai → T04 → Simpan & akhiri (Siti)', async ({
  page,
}) => {
  const baris = await barisDashboard(page, 'dalam_perawatan', 'Siti Rahmawati');
  await baris.getByRole('button', { name: 'Lanjutkan dari P05' }).click();

  await kartu(page, 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar');
  await expect(
    page.getByRole('radiogroup', { name: 'Jalur perawatan' }).getByRole('radio', {
      name: /^Multikunjungan/,
    }),
  ).toBeChecked();
  await pilih(page, 'Status saluran akar', 'Belum selesai');
  await simpanHasil(page);

  const rekomendasi = page.getByRole('region', { name: 'T04 Tambal sementara' });
  await expect(rekomendasi).toBeVisible();
  await expect(rekomendasi).toContainText('R10');
  await rekomendasi.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();

  await expect(page).toHaveURL(/\/dokter(\?|$)/);
  await expect(
    page.getByText('Kunjungan disimpan. Pasien ada di daftar "Dalam perawatan".'),
  ).toBeVisible();

  const lagi = await barisDashboard(page, 'dalam_perawatan', 'Siti Rahmawati');
  await expect(lagi.getByRole('button', { name: 'Lanjutkan dari P05' })).toBeVisible();
  await lagi.getByRole('button', { name: 'Lanjutkan dari P05' }).click();
  await kartu(page, 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar');
});
