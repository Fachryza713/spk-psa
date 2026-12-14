# SPK PSA

Prototype web Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi berbasis pohon keputusan (forward chaining). Tugas kuliah Sistem Pendukung Keputusan Klinis (SPKK).

> Prototype untuk keperluan akademik. Bukan alat bantu klinis yang tervalidasi.

Stack: Vite, React 18, TypeScript (strict), Tailwind CSS v3, React Router v6, Supabase (Auth, Postgres, Edge Functions), TanStack Query v5, Zustand, React Hook Form + Zod.

## Kebutuhan

- Node.js 22.12 atau lebih baru.
- Project Supabase (gratis di https://supabase.com).

## Instalasi

```bash
npm install
```

## Isi `.env.local`

1. Salin `.env.example` menjadi `.env.local`.
2. Buka Supabase Dashboard → Project Settings → API Keys, lalu isi:
   - `VITE_SUPABASE_URL`: URL project.
   - `VITE_SUPABASE_ANON_KEY`: publishable key (`sb_publishable_...`) atau legacy anon key.
   - `SUPABASE_SERVICE_ROLE_KEY`: hanya untuk skrip Node di `scripts/`. Jangan diberi awalan `VITE_` dan jangan dipakai di `src/`. ESLint menolak pemakaiannya di `src/`.
   - `VITE_SHOW_DEMO_ACCOUNTS` (opsional): `false` menyembunyikan kotak akun demo di halaman login. Default tampil.
3. Hubungkan Supabase CLI ke project (dibutuhkan `npm run db:types`):

```bash
npx supabase login
npx supabase link --project-ref <project-ref>
```

`.env`, `.env.local`, dan `supabase/.temp` tidak di-commit.

## Database

Skema (tabel, view, RLS, fungsi RPC) ada di `supabase/migrations/`. Semua perubahan skema lewat file migration baru, tidak dari dashboard.

```bash
npx supabase db push --remote         # terapkan migration baru ke project yang di-link
npm run db:types                      # buat ulang src/types/database.ts setelah skema berubah
npx supabase test db                  # test pgTAP di database lokal (butuh Docker Desktop)
npx supabase test db --remote --yes   # test pgTAP di project yang di-link; semua perubahan di-rollback
```

Supabase CLI v3 memakai `--remote` untuk project yang di-link (dulu `--linked`).

## Auth

Login memakai username. Supabase Auth butuh email, jadi setiap username diberi email sintetis `username@spk-psa.local` (`supabase/functions/_shared/auth-email.ts`, dipakai frontend lewat `src/lib/auth-email.ts`). Email ini tidak pernah dipakai untuk mengirim surat.

Pendaftaran mandiri (sign up) **harus mati**: akun hanya dibuat admin. Jika project Supabase baru, matikan dengan salah satu cara berikut:

- **Dashboard:** Authentication → Sign In / Providers → matikan **Allow new users to sign up** (di dashboard lama: Authentication → Settings → **Enable email signups**), lalu **Save**. Provider Email tetap aktif, karena login memakai email + password.
- **CLI:** `supabase/config.jsonc` sudah berisi `"auth": { "enable_signup": false }`. Jangan langsung `npx supabase config push`: perintah itu juga mengirim pengaturan lokal lain (site URL, MFA, pooler). Jalankan `npx supabase config diff` dulu dan pastikan hanya `auth.enable_signup` yang berubah.

Cek hasilnya (harus `true`):

```bash
curl -s "$VITE_SUPABASE_URL/auth/v1/settings" -H "apikey: $VITE_SUPABASE_ANON_KEY" | grep -o '"disable_signup":[a-z]*'
```

Dengan sign up mati, `auth.admin.createUser` (service role, dipakai `npm run seed` dan Edge Function admin) tetap bisa membuat user.

## Edge Functions (admin)

Tambah user, hapus user, dan reset data demo butuh service role, jadi dijalankan di Edge Function, bukan di browser:

| Function      | Metode   | Isi                                                                                                                                                                                            |
| ------------- | -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `admin-users` | `POST`   | Buat user (FSD §4.2): validasi sama dengan form (`_shared/validation.ts`), username unik (MSG-12), peran hanya dokter/resepsionis (BR-02). Jika profil gagal disimpan, user Auth dihapus lagi. |
| `admin-users` | `DELETE` | Hapus user (FSD §4.3) secara soft delete: `profiles.deleted_at` diisi dan login diblokir (`ban_duration`). Admin (BR-03) dan dokter yang masih punya pasien (BR-04) ditolak.                   |
| `reset-demo`  | `POST`   | Isi ulang data demo (FSD §4.4), sama dengan `npm run seed`.                                                                                                                                    |

Keduanya hanya menerima admin yang login (JWT user di header `Authorization`, `verify_jwt` tetap aktif). Error dikembalikan sebagai `{ code, message }` dengan pesan dari katalog FSD §11. Logikanya ada di `supabase/functions/_shared` dan diuji Vitest; `index.ts` tiap function hanya membaca env.

Deploy (perlu `npx supabase login` sekali, dan project sudah di-link):

```bash
npx supabase functions deploy admin-users reset-demo --use-api
```

`--use-api` membundel function di server Supabase, jadi tidak perlu Docker. Dependensi tiap function ada di `supabase/functions/<nama>/deno.json` (versinya sama dengan `package.json`). Deploy ulang setiap kali isi `supabase/functions` berubah, termasuk `seed-data.json`.

CORS hanya mengizinkan origin aplikasi. Default-nya `http://localhost:5173` dan `http://127.0.0.1:5173` (Vite dev). Saat aplikasi di-hosting, tambahkan origin-nya (dipisah koma):

```bash
npx supabase secrets set APP_ORIGINS=https://spk-psa.example.com,http://localhost:5173
```

`SUPABASE_URL` dan kunci service role/secret key diisi otomatis oleh Supabase di environment function, jadi tidak perlu di-set.

## Data demo

```bash
npm run seed            # hapus SEMUA data dan user Auth, lalu isi 4 akun demo + 5 pasien
npm run seed:generate   # bangun ulang supabase/functions/_shared/seed-data.json dari mesin inferensi
```

`npm run seed` membutuhkan `SUPABASE_SERVICE_ROLE_KEY` di `.env.local` dan aman dijalankan berulang. Riwayat pasien demo dibentuk dengan menjalankan `evaluate()`, jadi jalankan `npm run seed:generate` setiap kali aturan atau skenario seed berubah. Test `scripts/seed-builder.test.ts` gagal jika `seed-data.json` belum diperbarui.

| Username      | Password    | Peran           |
| ------------- | ----------- | --------------- |
| `admin`       | `admin123`  | Admin           |
| `resepsionis` | `resep123`  | Resepsionis     |
| `drg.andi`    | `dokter123` | Dokter gigi PSA |
| `drg.sinta`   | `dokter123` | Dokter gigi PSA |

## Menjalankan

```bash
npm run dev
```

Buka http://localhost:5173 lalu login dengan salah satu akun demo. Di mode dev, `@axe-core/react` mencatat masalah aksesibilitas di console browser; halaman contoh komponen ada di `/_ui` (hanya mode dev).

| Script                                | Fungsi                                                                |
| ------------------------------------- | --------------------------------------------------------------------- |
| `npm run dev`                         | Server pengembangan                                                   |
| `npm run build`                       | Typecheck lalu build produksi ke `dist/`                              |
| `npm run preview`                     | Menjalankan hasil build                                               |
| `npm run test` / `npm run test:watch` | Vitest                                                                |
| `npm run test:e2e`                    | Playwright (butuh `.env.local` dan Edge Function; mengubah data demo) |
| `npm run cek:pesan`                   | Bandingkan teks pesan di kode dengan katalog FSD §11                  |
| `npm run lint`                        | ESLint                                                                |
| `npm run format`                      | Prettier                                                              |
| `npm run typecheck`                   | `tsc -b`                                                              |
| `npm run db:types`                    | Membuat `src/types/database.ts` dari project Supabase yang di-link    |
| `npm run seed`                        | Mengisi ulang data demo (hapus semua data dan user Auth)              |
| `npm run seed:generate`               | Membangun ulang `seed-data.json` dari mesin inferensi                 |

## Uji end-to-end

`npm run test:e2e` menjalankan Playwright (`e2e/`) dengan Google Chrome yang terpasang (tanpa unduhan browser) terhadap project Supabase yang sama. Setiap file uji menjalankan `npm run seed` lebih dulu, dan data demo dipulihkan lagi setelah uji selesai, jadi **jangan jalankan saat demo berlangsung**. Server dev dipakai ulang jika sudah jalan.

| File                     | Isi                                                             |
| ------------------------ | --------------------------------------------------------------- |
| `e2e/psa.spec.ts`        | Kriteria PRD §12 nomor 5 (jalur bahagia) dan 8 (multikunjungan) |
| `e2e/penerimaan.spec.ts` | Kriteria 1–4, 6, 7, 9–11                                        |
| `e2e/demo.spec.ts`       | Skenario demo USER-WORKFLOW §10                                 |

Hasil terakhir dan checklist aksesibilitas ada di `docs/QA-REPORT.md`.

## Keterbatasan keamanan (prototype)

Aplikasi ini prototype tugas kuliah, bukan sistem rekam medis produksi (NFR-SEC-04, juga di halaman Tentang):

- Akun demo memakai password pendek dan ditampilkan di halaman login (sembunyikan dengan `VITE_SHOW_DEMO_ACCOUNTS=false`).
- Password minimal 6 karakter, tanpa aturan kekuatan dan tanpa verifikasi dua langkah. Password disimpan Supabase Auth dalam bentuk hash.
- Token sesi login disimpan di `localStorage` browser; orang lain di browser yang sama bisa melanjutkan sesi sampai pengguna keluar.
- Hak akses dijaga Row Level Security, tetapi belum diaudit secara independen dan tidak ada log akses data pasien.
- "Reset data demo" dan `npm run seed` menghapus seluruh data tanpa cadangan.
- Jangan memasukkan data pasien sungguhan.

## Dokumen

| File                                            | Isi                                                         |
| ----------------------------------------------- | ----------------------------------------------------------- |
| `AGENT.md`                                      | Aturan kerja coding agent                                   |
| `docs/PRD.md`                                   | Tujuan produk dan kriteria penerimaan                       |
| `docs/SRS.md`                                   | Kebutuhan ber-ID dan basis pengetahuan                      |
| `docs/FSD.md`                                   | Perilaku tiap layar, validasi, aturan bisnis, katalog pesan |
| `docs/USER-WORKFLOW.md`                         | Alur per peran dan use case                                 |
| `docs/UI-UX-DESIGN-SYSTEM.md`, `docs/DESIGN.md` | Token, komponen, wireframe                                  |
| `docs/figma-map.md`                             | Peta frame Figma ke layar dan perbandingan token            |
| `docs/QA-REPORT.md`                             | Hasil uji penerimaan, skenario demo, aksesibilitas          |

Desain Figma: [SPK PSA — Desain Antarmuka (Web & Mobile)](https://www.figma.com/design/s2zTfXzqQLVN59hVgVj1KG/SPK-PSA-%E2%80%94-Desain-Antarmuka--Web---Mobile---Copy---Copy-).

## Urutan pembangunan

Aplikasi dibangun satu fitur per prompt (folder `prompts/`, cara pakai di `prompts/README.md`). Setiap prompt diakhiri commit, jadi setiap commit adalah titik aman untuk rollback.

| No  | Fitur                                        |
| --- | -------------------------------------------- |
| 00  | Setup proyek, aturan kerja, peta Figma       |
| 01  | Design system, komponen UI dasar, layout     |
| 02  | Database Supabase: skema, RLS, RPC, tipe     |
| 03  | Basis pengetahuan dan mesin inferensi        |
| 04  | Seed data demo                               |
| 05  | Login, guard peran, 403                      |
| 06  | Admin: manajemen user                        |
| 07  | Resepsionis: data pasien                     |
| 08  | Dokter: dashboard                            |
| 09  | Perawatan: pemeriksaan dan rekomendasi       |
| 10  | Perawatan: multikunjungan dan jadwal kontrol |
| 11  | Rekam medis                                  |
| 12  | Hasil akhir dan siklus baru                  |
| 13  | Pohon keputusan                              |
| 14  | Halaman Tentang dan QA                       |
| 15  | (Opsional) Tampilan mobile                   |
| 16  | (Opsional) Deploy                            |
