// Skenario demo presentasi USER-WORKFLOW §10, langkah 1–14, terhadap Supabase asli dan seed segar.
// Langkah 4 dan 7–10 saling bergantung (pasien "Nur Aini"), jadi dijalankan serial; langkah lain
// berdiri sendiri supaya satu hambatan tidak menghentikan seluruh skenario.
import { expect, test } from '@playwright/test';
import {
  barisDashboard,
  entriSiklus,
  kartu,
  keluar,
  login,
  p04,
  pilih,
  seedSegar,
  simpanHasil,
} from './helpers';

test.beforeAll(seedSegar);

const P05 = 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar';

test('langkah 1: halaman login menampilkan kotak akun demo', async ({ page }) => {
  await page.goto('/login');
  const kotak = page.getByRole('region', { name: 'Akun demo' });
  for (const u of ['admin', 'resepsionis', 'drg.andi', 'drg.sinta'])
    await expect(kotak).toContainText(u);
});

test('langkah 2: admin menambah resepsionis resep.dua, lalu username admin ditolak', async ({
  page,
}) => {
  await login(page, 'admin', 'admin123');
  await page.getByRole('button', { name: 'Tambah user' }).click();
  let sheet = page.getByRole('dialog');
  await sheet.getByLabel('Nama lengkap').fill('Rina Dua');
  await sheet.getByLabel('Username').fill('resep.dua');
  await sheet.getByLabel(/^Password/).fill('resep456');
  await sheet.getByLabel(/^Konfirmasi password/).fill('resep456');
  await sheet.getByRole('radio', { name: /^Resepsionis/ }).click();
  await sheet.getByRole('button', { name: 'Simpan' }).click();
  await expect(page.getByText('Akun Rina Dua berhasil dibuat.')).toBeVisible();

  await page.getByRole('button', { name: 'Tambah user' }).click();
  sheet = page.getByRole('dialog');
  await sheet.getByLabel('Nama lengkap').fill('Admin Kedua');
  await sheet.getByLabel('Username').fill('admin');
  await sheet.getByLabel(/^Password/).fill('rahasia1');
  await sheet.getByLabel(/^Konfirmasi password/).fill('rahasia1');
  await sheet.getByRole('radio', { name: /^Resepsionis/ }).click();
  await sheet.getByRole('button', { name: 'Simpan' }).click();
  await expect(
    sheet.getByText('Username "admin" sudah dipakai. Pilih username lain.'),
  ).toBeVisible();
});

test('langkah 3: admin mencoba menghapus drg.andi → BR-04 (MSG-17)', async ({ page }) => {
  await login(page, 'admin', 'admin123');
  await page.getByRole('button', { name: 'Hapus akun drg. Andi Wijaya' }).click();
  const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
  await expect(dialog).toContainText('drg. Andi Wijaya masih menangani 3 pasien');
  await expect(dialog).toContainText(
    'Minta resepsionis memindahkan pasiennya ke dokter lain sebelum akun ini dihapus.',
  );
});

test.describe.serial('langkah 4–11: dari pendaftaran sampai hasil akhir', () => {
  test('langkah 4: daftarkan "Nur Aini" gigi 36 ke drg.andi, validasi gigi kosong', async ({
    page,
  }) => {
    await login(page, 'resepsionis', 'resep123');
    await page.goto('/resepsionis/pasien/baru');
    await page.getByLabel('Nama lengkap').fill('Nur Aini');
    await page.getByLabel('Tanggal lahir').fill('1998-04-12');
    await page.getByRole('radio', { name: /^Perempuan/ }).click();
    await page.getByRole('radio', { name: /^drg\. Andi Wijaya/ }).click();
    await page.getByRole('button', { name: 'Daftarkan pasien' }).click();
    await expect(
      page.getByText('Nomor gigi wajib diisi dengan notasi FDI, contoh 36.'),
    ).toBeVisible();

    await page.getByPlaceholder('Contoh: 36').fill('36');
    await page.getByRole('button', { name: 'Daftarkan pasien' }).click();
    await expect(
      page.getByText(/^Pasien Nur Aini terdaftar dengan nomor RM-\d{4}-\d{4}\.$/),
    ).toBeVisible();
  });

  test('langkah 5: pindahkan Budi Santoso ke drg.sinta, lalu kembalikan', async ({ page }) => {
    await login(page, 'resepsionis', 'resep123');
    for (const tujuan of ['drg. Sinta Maharani', 'drg. Andi Wijaya']) {
      await page.getByRole('button', { name: 'Pindahkan Budi Santoso ke dokter lain' }).click();
      const dialog = page.getByRole('alertdialog').or(page.getByRole('dialog'));
      await dialog.getByLabel(/^Dokter tujuan/).selectOption({ label: tujuan });
      await dialog.getByRole('button', { name: 'Pindahkan' }).click();
      await expect(page.getByText(`Budi Santoso dipindahkan ke ${tujuan}.`)).toBeVisible();
    }
  });

  test('langkah 6–9: dashboard, loop T03 (R06, R08), multikunjungan T04', async ({ page }) => {
    await login(page, 'drg.andi', 'dokter123');
    await expect(page.getByRole('group', { name: 'Ringkasan pasien' })).toContainText(
      'Ada pasien baru',
    );
    const baris = await barisDashboard(page, 'baru', 'Nur Aini');
    await baris.getByRole('button', { name: 'Mulai perawatan' }).click();

    // 7: P01 Bersih → P02 Tidak sakit → P03 Positif → T03 + R06.
    await kartu(page, 'Cek kebersihan mulut dan gigi');
    await pilih(page, 'Kebersihan mulut dan gigi', 'Bersih');
    await simpanHasil(page);
    await kartu(page, 'Cek sakit gigi');
    await pilih(page, 'Keluhan sakit gigi', 'Tidak sakit');
    await simpanHasil(page);
    await kartu(page, 'Cek saraf dengan cairan CE');
    await pilih(page, 'Hasil tes CE', 'Positif');
    await simpanHasil(page);
    let t03 = page.getByRole('region', { name: 'T03 Matikan saraf' });
    await expect(t03).toContainText('R06');
    await expect(t03).toContainText('Keputusan tetap di tangan dokter.');

    // 8: konfirmasi T03 → P03 Negatif → P04 palpasi Positif → T03 (R08).
    await t03.getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }).click();
    await kartu(page, 'Cek saraf dengan cairan CE');
    await pilih(page, 'Hasil tes CE', 'Negatif');
    await simpanHasil(page);
    await p04(page, { palpasi: 'Positif' });
    t03 = page.getByRole('region', { name: 'T03 Matikan saraf' });
    await expect(t03).toContainText('R08');

    // 9: P03 Negatif → P04 semua negatif → P05 Multikunjungan, Belum selesai → T04 → akhiri.
    await t03.getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }).click();
    await kartu(page, 'Cek saraf dengan cairan CE');
    await pilih(page, 'Hasil tes CE', 'Negatif');
    await simpanHasil(page);
    await p04(page);
    await kartu(page, P05);
    await pilih(page, 'Jalur perawatan', 'Multikunjungan');
    await pilih(page, 'Status saluran akar', 'Belum selesai');
    await simpanHasil(page);
    const t04 = page.getByRole('region', { name: 'T04 Tambal sementara' });
    await t04.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
    await expect(page).toHaveURL(/\/dokter(\?|$)/);
  });

  test('langkah 10: lanjutkan dari P05 → Selesai → jadwal kontrol 1 minggu', async ({ page }) => {
    await login(page, 'drg.andi', 'dokter123');
    const baris = await barisDashboard(page, 'dalam_perawatan', 'Nur Aini');
    await baris.getByRole('button', { name: 'Lanjutkan dari P05' }).click();
    await kartu(page, P05);
    await pilih(page, 'Status saluran akar', 'Selesai');
    await simpanHasil(page);
    await expect(
      page.getByRole('heading', { name: 'Jadwalkan kontrol paska 1 minggu' }),
    ).toBeVisible();
    await page.getByRole('button', { name: 'Simpan & akhiri kunjungan' }).click();
    await expect(page.getByText(/^Kontrol dijadwalkan .+\. Kunjungan selesai\.$/)).toBeVisible();
  });

  test('langkah 11: Ahmad Fauzi kontrol (demo) P07 Tidak sakit → PSA Berhasil', async ({
    page,
  }) => {
    await login(page, 'drg.andi', 'dokter123');
    const baris = await barisDashboard(page, 'menunggu_kontrol', 'Ahmad Fauzi');
    await baris.getByRole('button', { name: 'Buka kontrol' }).click();
    await page.getByRole('button', { name: 'Isi hasil kontrol sekarang (demo)' }).click();
    await kartu(page, 'Kontrol paska 6 bulan');
    await pilih(page, 'Keluhan saat kontrol', 'Tidak sakit');
    await simpanHasil(page);
    await expect(page.getByRole('heading', { level: 1, name: 'PSA Berhasil' })).toBeVisible();
  });
});

test('langkah 12: rekam medis Siti — multikunjungan, loop T02 dan T03', async ({ page }) => {
  await login(page, 'drg.andi', 'dokter123');
  const baris = await barisDashboard(page, 'dalam_perawatan', 'Siti Rahmawati');
  await baris.getByRole('button', { name: /^Lanjutkan dari/ }).click();
  await page.getByRole('link', { name: 'Rekam medis', exact: true }).first().click();
  const entri = await entriSiklus(page, 1);
  expect(entri).toContain('P02 R04 T02');
  expect(entri).toContain('P03 R06 T03');
  await expect(page.getByRole('heading', { level: 3, name: /^Kunjungan 2/ })).toBeVisible();
});

test('langkah 13: pohon keputusan dari halaman pasien "Nur Aini", jalur disorot', async ({
  page,
}) => {
  await login(page, 'drg.andi', 'dokter123');
  const baris = await barisDashboard(page, 'menunggu_kontrol', 'Nur Aini');
  await baris.getByRole('button', { name: 'Buka kontrol' }).click();
  await page.getByRole('link', { name: 'Jalur di pohon' }).click();
  const bar = page.getByRole('region', { name: 'Sorotan jalur pasien' });
  await expect(bar).toContainText('Pasien: Nur Aini (jalur disorot)');
  for (const id of ['P03', 'T03-R06', 'T03-R08', 'P05', 'T04-R10', 'kontrol-R09']) {
    await expect(page.locator(`.react-flow__node[data-id="${id}"]`)).not.toHaveClass(/opacity-35/);
  }
  await expect(page.locator('.react-flow__node[data-id="P07"]')).toHaveClass(/opacity-35/);
});

test('langkah 14: halaman Tentang', async ({ page }) => {
  await login(page, 'drg.andi', 'dokter123');
  await page.getByRole('link', { name: 'Tentang' }).click();
  await expect(page.getByRole('heading', { level: 1, name: 'Tentang SPK PSA' })).toBeVisible();
  await expect(page.getByRole('table', { name: /Kategori clinical decision/ })).toBeVisible();
  await expect(
    page.getByRole('region', { name: 'Fitur pengembangan — belum tersedia' }).getByRole('listitem'),
  ).toHaveCount(3);
  await keluar(page);
});
