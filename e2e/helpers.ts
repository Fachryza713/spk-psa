import { execSync } from 'node:child_process';
import { expect, type Page } from '@playwright/test';

/** Login lewat form (akun demo, README "Data demo"). */
export async function login(page: Page, username: string, password: string) {
  await page.goto('/login');
  await page.getByLabel('Username').fill(username);
  await page.getByLabel(/^Password/).fill(password);
  await page.getByRole('button', { name: 'Masuk' }).click();
  await expect(page).not.toHaveURL(/\/login/);
}

/** Pilih opsi di grup RadioCard (nama grup = label field basis pengetahuan). */
export async function pilih(page: Page, grup: string, opsi: string) {
  await page
    .getByRole('radiogroup', { name: grup })
    .getByRole('radio', { name: new RegExp(`^${opsi}`) })
    .click();
}

/** Tunggu kartu pemeriksaan node (judul h2 = nama node). */
export async function kartu(page: Page, nama: string) {
  await expect(page.getByRole('heading', { level: 2, name: nama })).toBeVisible();
}

export async function simpanHasil(page: Page) {
  await page.getByRole('button', { name: 'Simpan hasil' }).click();
}

/** Baris pasien di dashboard dokter, dalam tab tertentu (`?tab=`). */
export async function barisDashboard(page: Page, tab: string, nama: string) {
  await page.goto(`/dokter?tab=${tab}`);
  const daftar = page.getByRole('tabpanel');
  const baris = daftar.getByRole('listitem').filter({ hasText: nama });
  await expect(baris).toBeVisible();
  return baris;
}

/** Isi ulang data demo (`npm run seed`) supaya tiap file uji mulai dari seed segar. */
export function seedSegar() {
  execSync('npm run seed', { stdio: 'ignore' });
}

/** Keluar tanpa dialog: hapus sesi tersimpan, lalu muat ulang halaman login. */
export async function keluar(page: Page) {
  await page.evaluate(() => localStorage.clear());
  await page.goto('/login');
  await expect(page.getByLabel('Username')).toBeVisible();
}

/** P01 Bersih → P02 Tidak sakit → P03 Negatif → P04 semua negatif, berhenti di kartu P05. */
export async function normalSampaiP05(page: Page) {
  await kartu(page, 'Cek kebersihan mulut dan gigi');
  await pilih(page, 'Kebersihan mulut dan gigi', 'Bersih');
  await simpanHasil(page);
  await kartu(page, 'Cek sakit gigi');
  await pilih(page, 'Keluhan sakit gigi', 'Tidak sakit');
  await simpanHasil(page);
  await kartu(page, 'Cek saraf dengan cairan CE');
  await pilih(page, 'Hasil tes CE', 'Negatif');
  await simpanHasil(page);
  await p04(page, { palpasi: 'Negatif' });
  await kartu(page, 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar');
}

/** Isi P04; default semua negatif. */
export async function p04(page: Page, ubah: { palpasi?: 'Negatif' | 'Positif' } = {}) {
  await kartu(page, 'Cek saraf dengan perkusi, palpasi, mobilitas');
  await pilih(page, 'Perkusi', 'Negatif');
  await pilih(page, 'Palpasi', ubah.palpasi ?? 'Negatif');
  await pilih(page, 'Mobilitas', 'Negatif');
  await simpanHasil(page);
}

/** Kode chip tiap entri di kartu "Siklus n" rekam medis, misal ["P03 R06 T03", ...]. */
export async function entriSiklus(page: Page, siklus: number): Promise<string[]> {
  const kartuSiklus = page.getByRole('region', { name: new RegExp(`^Siklus ${siklus}`) });
  await expect(kartuSiklus).toBeVisible();
  const baris = kartuSiklus.locator('li').filter({ has: page.locator('span[title]') });
  const hasil: string[] = [];
  for (const li of await baris.all()) {
    hasil.push((await li.locator('span[title]').allInnerTexts()).join(' '));
  }
  return hasil;
}
