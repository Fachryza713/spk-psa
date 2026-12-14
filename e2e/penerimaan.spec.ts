// Uji penerimaan PRD §12 kriteria 1–4, 6, 7, 9–11 di browser terhadap Supabase asli.
// Kriteria 5 dan 8 ada di psa.spec.ts; kriteria 12 adalah unit test mesin inferensi (Vitest).
// Uji yang saling bergantung digabung dalam grup serial: K3 → K6/K7 → K11 (pasien "Nur Aini")
// dan K4 → K10 (Ahmad dipindah ke drg.sinta). Uji lain berdiri sendiri.
import { expect, test, type Page } from '@playwright/test';
import {
  barisDashboard,
  entriSiklus,
  kartu,
  keluar,
  login,
  normalSampaiP05,
  p04,
  pilih,
  seedSegar,
  simpanHasil,
} from './helpers';

test.beforeAll(seedSegar);

const P05 = 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar';

async function bukaPerawatanDari(page: Page, tab: string, nama: string, tombol: string | RegExp) {
  const baris = await barisDashboard(page, tab, nama);
  await baris.getByRole('button', { name: tombol }).click();
  await expect(page).toHaveURL(/\/perawatan$/);
}

async function bukaRekamMedis(page: Page) {
  await page.getByRole('link', { name: 'Rekam medis', exact: true }).first().click();
  await expect(page).toHaveURL(/\/rekam-medis$/);
}

test('K1: empat akun demo membuka dashboard yang benar; login salah → pesan error', async ({
  page,
}) => {
  const akun: [string, string, RegExp][] = [
    ['admin', 'admin123', /\/admin\/users$/],
    ['resepsionis', 'resep123', /\/resepsionis\/pasien$/],
    ['drg.andi', 'dokter123', /\/dokter(\?.*)?$/],
    ['drg.sinta', 'dokter123', /\/dokter(\?.*)?$/],
  ];
  for (const [u, p, tujuan] of akun) {
    await login(page, u, p);
    await expect(page).toHaveURL(tujuan);
    await keluar(page);
  }
  await page.getByLabel('Username').fill('admin');
  await page.getByLabel(/^Password/).fill('salah123');
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(
    page.getByText('Username atau password salah. Periksa kembali lalu coba lagi.'),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test('K2: admin menambah resepsionis baru, akun itu bisa login', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  await page.getByRole('button', { name: 'Tambah user' }).click();
  const sheet = page.getByRole('dialog');
  await sheet.getByLabel('Nama lengkap').fill('Rina Dua');
  await sheet.getByLabel('Username').fill('resep.dua');
  await sheet.getByLabel(/^Password/).fill('resep456');
  await sheet.getByLabel(/^Konfirmasi password/).fill('resep456');
  await sheet.getByRole('radio', { name: /^Resepsionis/ }).click();
  await sheet.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Akun Rina Dua berhasil dibuat.')).toBeVisible();
  await expect(page.getByRole('row').filter({ hasText: 'resep.dua' })).toBeVisible();

  await keluar(page);
  await login(page, 'resep.dua', 'resep456');
  await expect(page).toHaveURL(/\/resepsionis\/pasien$/);
});

test.describe.serial('K3 → K6 + K7 → K11 (pasien baru "Nur Aini")', () => {
  test('K3: resepsionis mendaftarkan pasien ke drg.andi; tampil di Pasien baru andi, tidak di sinta', async ({
    page,
  }) => {
    await login(page, 'resepsionis', 'resep123');
    await page.goto('/resepsionis/pasien/baru');
    await page.getByLabel('Nama lengkap').fill('Nur Aini');
    await page.getByLabel('Tanggal lahir').fill('1998-04-12');
    await page.getByRole('radio', { name: /^Perempuan/ }).click();
    await page.getByPlaceholder('Contoh: 36').fill('36');
    await page.getByRole('radio', { name: /^drg\. Andi Wijaya/ }).click();
    await page.getByRole('button', { name: 'Daftarkan pasien' }).click();
    await expect(
      page.getByText(/^Pasien Nur Aini terdaftar dengan nomor RM-\d{4}-\d{4}\.$/),
    ).toBeVisible();

    await keluar(page);
    await login(page, 'drg.andi', 'dokter123');
    await barisDashboard(page, 'baru', 'Nur Aini');

    await keluar(page);
    await login(page, 'drg.sinta', 'dokter123');
    await page.goto('/dokter?tab=baru');
    const panel = page.getByRole('tabpanel');
    await expect(panel).toBeVisible();
    await expect(panel.getByText('Nur Aini')).toHaveCount(0);
  });

  test('K6 + K7: loop P03 (R06) dan P04 palpasi positif (R08) kembali ke P03', async ({ page }) => {
    await login(page, 'drg.andi', 'dokter123');
    await bukaPerawatanDari(page, 'baru', 'Nur Aini', 'Mulai perawatan');

    await kartu(page, 'Cek kebersihan mulut dan gigi');
    await pilih(page, 'Kebersihan mulut dan gigi', 'Bersih');
    await simpanHasil(page);
    await kartu(page, 'Cek sakit gigi');
    await pilih(page, 'Keluhan sakit gigi', 'Tidak sakit');
    await simpanHasil(page);

    // K6: P03 Positif → T03 dengan aturan R06 → konfirmasi → kembali ke P03.
    await kartu(page, 'Cek saraf dengan cairan CE');
    await pilih(page, 'Hasil tes CE', 'Positif');
    await simpanHasil(page);
    let t03 = page.getByRole('region', { name: 'T03 Matikan saraf' });
    await expect(t03).toContainText('R06');
    await t03.getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }).click();
    await kartu(page, 'Cek saraf dengan cairan CE');

    // K7: P03 Negatif → P04 perkusi negatif, palpasi positif → T03 (R08) → kembali ke P03.
    await pilih(page, 'Hasil tes CE', 'Negatif');
    await simpanHasil(page);
    await p04(page, { palpasi: 'Positif' });
    t03 = page.getByRole('region', { name: 'T03 Matikan saraf' });
    await expect(t03).toContainText('R08');
    await t03.getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }).click();
    await kartu(page, 'Cek saraf dengan cairan CE');

    // Lanjut sampai P05 (multikunjungan, belum selesai → T04, lanjut di sesi ini, lalu selesai).
    await pilih(page, 'Hasil tes CE', 'Negatif');
    await simpanHasil(page);
    await p04(page);
    await kartu(page, P05);
    await pilih(page, 'Jalur perawatan', 'Multikunjungan');
    await pilih(page, 'Status saluran akar', 'Belum selesai');
    await simpanHasil(page);
    const t04 = page.getByRole('region', { name: 'T04 Tambal sementara' });
    await t04.getByRole('button', { name: 'Lanjut di sesi ini' }).click();
    await kartu(page, P05);
    await pilih(page, 'Status saluran akar', 'Selesai');
    await simpanHasil(page);
    await expect(
      page.getByRole('heading', { name: 'Jadwalkan kontrol paska 1 minggu' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
    await expect(page).toHaveURL(/\/dokter(\?|$)/);
  });

  test('K11: rekam medis menampilkan semua langkah berurutan dengan aturan dan tindakan', async ({
    page,
  }) => {
    await login(page, 'drg.andi', 'dokter123');
    await bukaPerawatanDari(page, 'menunggu_kontrol', 'Nur Aini', 'Buka kontrol');
    await bukaRekamMedis(page);
    expect(await entriSiklus(page, 1)).toEqual([
      'P01 R01',
      'P02 R03',
      'P03 R06 T03',
      'P03 R05',
      'P04 R08 T03',
      'P03 R05',
      'P04 R07',
      'P05 R10 T04',
      'P05 R09',
    ]);
  });
});

test.describe.serial('K4 → K10 (Ahmad Fauzi pindah ke drg.sinta)', () => {
  test('K4: resepsionis memindahkan pasien ke drg.sinta; pasien dan riwayatnya ikut', async ({
    page,
  }) => {
    await login(page, 'drg.andi', 'dokter123');
    await bukaPerawatanDari(page, 'menunggu_kontrol', 'Ahmad Fauzi', 'Buka kontrol');
    await bukaRekamMedis(page);
    const sebelum = await entriSiklus(page, 1);
    expect(sebelum.length).toBeGreaterThan(0);

    await keluar(page);
    await login(page, 'resepsionis', 'resep123');
    await page.getByRole('button', { name: 'Pindahkan Ahmad Fauzi ke dokter lain' }).click();
    const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
    await dialog.getByLabel(/^Dokter tujuan/).selectOption({ label: 'drg. Sinta Maharani' });
    await dialog.getByRole('button', { name: 'Pindahkan' }).click();
    await expect(page.getByText('Ahmad Fauzi dipindahkan ke drg. Sinta Maharani.')).toBeVisible();

    await keluar(page);
    await login(page, 'drg.andi', 'dokter123');
    await page.goto('/dokter?tab=menunggu_kontrol');
    await expect(page.getByRole('tabpanel')).toBeVisible();
    await expect(page.getByRole('tabpanel').getByText('Ahmad Fauzi')).toHaveCount(0);

    await keluar(page);
    await login(page, 'drg.sinta', 'dokter123');
    await bukaPerawatanDari(page, 'menunggu_kontrol', 'Ahmad Fauzi', 'Buka kontrol');
    await bukaRekamMedis(page);
    expect(await entriSiklus(page, 1)).toEqual(sebelum);
    await expect(page.getByText(/drg\. Andi Wijaya.*drg\. Sinta Maharani/)).toBeVisible();
  });

  test('K10: P07 Sakit → layar PSA Gagal dengan tombol mulai siklus baru', async ({ page }) => {
    await login(page, 'drg.sinta', 'dokter123');
    await bukaPerawatanDari(page, 'menunggu_kontrol', 'Ahmad Fauzi', 'Buka kontrol');
    await page.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }).click();
    await kartu(page, 'Kontrol paska 6 bulan');
    await pilih(page, 'Keluhan saat kontrol', 'Sakit');
    await simpanHasil(page);
    await expect(page).toHaveURL(/\/hasil$/);
    await expect(
      page.getByRole('heading', { level: 1, name: 'PSA Gagal pada siklus 1' }),
    ).toBeVisible();
    await expect(page.getByRole('button', { name: 'Mulai siklus baru dari P01' })).toBeVisible();
  });
});

test('K9: P06 Sakit → T05 → siklus 2 dari P01; rekam medis memisahkan siklus 1 dan 2', async ({
  page,
}) => {
  await login(page, 'drg.andi', 'dokter123');
  await bukaPerawatanDari(page, 'baru', 'Budi Santoso', 'Mulai perawatan');
  await normalSampaiP05(page);
  await pilih(page, 'Jalur perawatan', 'Sekali kunjungan');
  await pilih(page, 'Status saluran akar', 'Selesai');
  await simpanHasil(page);
  await page.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
  await expect(page).toHaveURL(/\/dokter(\?|$)/);

  await bukaPerawatanDari(page, 'menunggu_kontrol', 'Budi Santoso', 'Buka kontrol');
  await page.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }).click();
  await kartu(page, 'Kontrol paska 1 minggu');
  await pilih(page, 'Keluhan saat kontrol', 'Sakit');
  await simpanHasil(page);
  const t05 = page.getByRole('region', { name: 'T05 Ulangi perawatan dari P01' });
  await expect(t05).toContainText('R12');
  await t05.getByRole('button', { name: 'Mulai ulang dari P01' }).click();

  await kartu(page, 'Cek kebersihan mulut dan gigi');
  await expect(page.getByRole('navigation', { name: 'Tahap perawatan' })).toContainText('2');
  await pilih(page, 'Kebersihan mulut dan gigi', 'Bersih');
  await simpanHasil(page);
  await kartu(page, 'Cek sakit gigi');

  await bukaRekamMedis(page);
  const siklus1 = await entriSiklus(page, 1);
  expect(siklus1.at(-1)).toBe('P06 R12 T05');
  expect(await entriSiklus(page, 2)).toEqual(['P01 R01']);
});
