import { defineConfig } from '@playwright/test';

// Uji end-to-end (prompt 14): jalan terhadap project Supabase yang sama dengan `npm run seed`.
// Setiap file uji mengisi ulang data demo di beforeAll (seedSegar), dan data demo dipulihkan
// lagi setelah semua uji, karena uji mengubah data pasien seed.
// Browser: Google Chrome yang terpasang (channel `chrome`), tanpa unduhan browser Playwright.
export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: 0,
  timeout: 180_000,
  expect: { timeout: 15_000 },
  reporter: [['list']],
  globalTeardown: './e2e/global-teardown.ts',
  use: {
    baseURL: 'http://localhost:5173',
    channel: 'chrome',
    locale: 'id-ID',
    timezoneId: 'Asia/Jakarta',
    viewport: { width: 1440, height: 1024 },
    trace: 'retain-on-failure',
  },
  webServer: {
    command: 'npm run dev',
    url: 'http://localhost:5173',
    reuseExistingServer: true,
    timeout: 60_000,
  },
});
