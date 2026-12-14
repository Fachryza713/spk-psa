# Laporan QA — SPK PSA

Tanggal uji: 2026-12-14. Prompt 14 (halaman Tentang, perapian, uji penerimaan).

## Lingkungan

| | |
|---|---|
| Aplikasi | `npm run dev` (Vite) di http://localhost:5173 |
| Backend | Project Supabase yang di-link (`zsvtvmlnodjldodlcmca`), skema dari `supabase/migrations` |
| Data | Seed segar: setiap file uji e2e menjalankan `npm run seed` di `beforeAll`, dan data demo dipulihkan lagi setelah uji (`e2e/global-teardown.ts`) |
| Browser | Google Chrome terpasang, lewat Playwright 1.66.0 (`channel: 'chrome'`), 1440 × 1024, locale `id-ID`, zona `Asia/Jakarta` |
| Perintah | `npm run test:e2e` (Playwright), `npm run test` (Vitest), `npm run cek:pesan`, sapuan axe-core (lihat Aksesibilitas) |

## Kriteria penerimaan PRD §12

| # | Kriteria | Langkah | Hasil | Status | Catatan |
|---|---|---|---|---|---|
| 1 | Login keempat akun demo membuka dashboard yang benar; login salah menampilkan error | `e2e/penerimaan.spec.ts` K1: login `admin`, `resepsionis`, `drg.andi`, `drg.sinta` bergantian, lalu `admin` + password salah | `/admin/users`, `/resepsionis/pasien`, `/dokter`, `/dokter`; password salah → "Username atau password salah. Periksa kembali lalu coba lagi." (MSG-03), tetap di `/login` | Lulus | |
| 2 | Admin menambah resepsionis baru, lalu akun itu bisa login | K2: admin → Tambah user → "Rina Dua", `resep.dua`, peran Resepsionis → Simpan → login `resep.dua` | Sheet tetap terbuka, toast "Tidak bisa terhubung ke server. Periksa koneksi internet, lalu coba lagi." Console: preflight CORS ke `functions/v1/admin-users` gagal | **Gagal** | Bukan bug kode: Edge Function `admin-users` dan `reset-demo` belum di-deploy ke project (`npx supabase functions list` kosong, `OPTIONS` → 404). Perbaikan: `npx supabase functions deploy admin-users reset-demo --use-api` (README "Edge Functions"), lalu jalankan ulang K2. Logika function lulus unit test Vitest (`supabase/functions/**/*.test.ts`). |
| 3 | Resepsionis mendaftarkan pasien ke `drg.andi`; muncul di "Pasien baru" `drg.andi`, tidak di `drg.sinta` | K3: resepsionis → Daftarkan pasien "Nur Aini", gigi 36, `drg. Andi Wijaya` → cek tab Pasien baru kedua dokter | Toast "Pasien Nur Aini terdaftar dengan nomor RM-…" (MSG-28, nomor otomatis); tampil di Pasien baru `drg.andi`; tidak ada di `drg.sinta` | Lulus | |
| 4 | Resepsionis memindahkan pasien ke `drg.sinta`; pasien dan riwayatnya ikut | K4: catat entri rekam medis Ahmad (drg.andi) → resepsionis "Pindahkan" ke `drg. Sinta Maharani` → cek kedua dokter | Toast "Ahmad Fauzi dipindahkan ke drg. Sinta Maharani."; hilang dari dashboard `drg.andi`; di `drg.sinta` entri rekam medis siklus 1 sama persis + baris log pindah | Lulus | |
| 5 | Jalur bahagia sampai **PSA Berhasil** | `e2e/psa.spec.ts` kriteria 5 (Budi): P01 Bersih → P02 Tidak sakit → P03 Negatif → P04 semua negatif → P05 Sekali kunjungan, Selesai → jadwal +1 minggu → P06 Tidak sakit (tombol demo) → jadwal +6 bulan → P07 Tidak sakit | Layar `/hasil` "PSA Berhasil", alasan "(aturan R13)" | Lulus | Kontrol dibuka dengan tombol "Isi hasil kontrol sekarang (demo)" karena jadwal belum tiba. |
| 6 | Loop: P03 Positif → T03 dengan R06 → konfirmasi → kembali ke P03 | K6 (Nur Aini): P01 Bersih → P02 Tidak sakit → P03 Positif | Kartu "T03 Matikan saraf" dengan R06 → "Tindakan sudah dilakukan — cek ulang P03" → kartu P03 lagi | Lulus | |
| 7 | P04 perkusi negatif, palpasi positif → T03 (R08) → kembali ke P03 | K7 (lanjutan K6): P03 Negatif → P04 perkusi −, palpasi +, mobilitas − | Kartu T03 dengan R08 → konfirmasi → kartu P03 | Lulus | |
| 8 | Multikunjungan: P05 Belum selesai → T04 → "Simpan & akhiri kunjungan" → "Lanjutkan dari P05" | `e2e/psa.spec.ts` kriteria 8 (Siti): P05 (jalur Multikunjungan terisi) Belum selesai | Kartu T04 dengan R10 → Simpan & akhiri → toast MSG-39 → tab Dalam perawatan menampilkan "Lanjutkan dari P05" → kartu P05 terbuka lagi | Lulus | Dashboard tidak punya tab bernama "Pasien lama"; pasien lama ada di tab "Dalam perawatan" (FSD §6). |
| 9 | P06 Sakit → T05 → siklus 2 dari P01; rekam medis memisahkan siklus 1 dan 2 | K9 (Budi): P01–P05 normal → jadwal → P06 Sakit → "Mulai ulang dari P01" → P01 Bersih → rekam medis | Kartu "T05 Ulangi perawatan dari P01" dengan R12; stepper siklus 2; rekam medis: kartu "Siklus 1" diakhiri `P06 R12 T05`, kartu "Siklus 2" berisi `P01 R01` | Lulus | |
| 10 | P07 Sakit → **PSA Gagal** dengan tombol mulai siklus baru | K10 (Ahmad, sekarang milik `drg.sinta`): Buka kontrol → demo → P07 Sakit | `/hasil` "PSA Gagal pada siklus 1" dan tombol "Mulai siklus baru dari P01" | Lulus | |
| 11 | Rekam medis menampilkan semua langkah berurutan dengan aturan dan tindakan yang benar | K11 (Nur Aini setelah K6/K7 dan P05) | Siklus 1: `P01 R01`, `P02 R03`, `P03 R06 T03`, `P03 R05`, `P04 R08 T03`, `P03 R05`, `P04 R07`, `P05 R10 T04`, `P05 R09` | Lulus | |
| 12 | Unit test mesin inferensi lulus untuk R01–R14 | `npx vitest run src/engine` | 43 test lulus, termasuk satu test per aturan R01–R14 (SRS A.3), konsistensi basis pengetahuan, dan contoh forward chaining FSD §8.3 | Lulus | Seluruh Vitest: 42 file, 398 test lulus. |

**Ringkasan:** 11 dari 12 kriteria lulus. Kriteria 2 gagal karena Edge Function belum di-deploy ke project Supabase; kodenya sudah ada dan teruji unit. Setelah deploy, jalankan `npx playwright test e2e/penerimaan.spec.ts -g K2`.

## Skenario demo USER-WORKFLOW §10

Diotomasi di `e2e/demo.spec.ts` (seed segar, satu sesi).

| # | Langkah | Status | Hambatan |
|---|---|---|---|
| — | "Reset data demo" sebelum presentasi | Hambatan | Butuh Edge Function `reset-demo` yang belum di-deploy. Sementara pakai `npm run seed`. |
| 1 | `/login`, kotak akun demo | Lulus | |
| 2 | Admin tambah `resep.dua`, lalu coba username `admin` | **Gagal** | Sama dengan kriteria 2 (Edge Function `admin-users`). Cek username unik (MSG-12) juga dilakukan function, jadi belum bisa didemokan. |
| 3 | Admin coba hapus `drg.andi` | Lulus | Dialog MSG-17 "drg. Andi Wijaya masih menangani 3 pasien" muncul tanpa memanggil function. |
| 4 | Resepsionis daftarkan "Nur Aini", gigi 36; gigi kosong dulu | Lulus | MSG-26 tampil saat gigi kosong. |
| 5 | Pindahkan Budi ke `drg.sinta`, lalu kembalikan | Lulus | |
| 6 | `drg.andi` dashboard, badge pasien baru | Lulus | |
| 7 | Nur Aini: P01 Bersih → P02 Tidak sakit → P03 Positif | Lulus | T03 + R06 + "Keputusan tetap di tangan dokter." |
| 8 | Konfirmasi T03 → P03 Negatif → P04 palpasi Positif | Lulus | T03 (R08). |
| 9 | P03 Negatif → P04 semua negatif → P05 Multikunjungan, Belum selesai → T04 → Simpan & akhiri | Lulus | |
| 10 | "Lanjutkan dari P05" → Selesai → jadwal kontrol 1 minggu | Lulus | Toast MSG-37. |
| 11 | Ahmad: kontrol (demo) P07 Tidak sakit | Lulus | PSA Berhasil. |
| 12 | Rekam medis Siti | Lulus | Kunjungan 1 dan 2, loop `P02 R04 T02` dan `P03 R06 T03`. |
| 13 | Pohon keputusan dari halaman Nur Aini | Lulus | Tombol "Jalur di pohon" di header pasien; P03, kedua T03, P05, T04, jadwal kontrol disorot; P07 redup. |
| 14 | Halaman Tentang | Lulus | |

Catatan lain selama skenario: saat membuka halaman pasien, breadcrumb masih menampilkan halaman sebelumnya selama kerangka loading guard pasien tampil (< 1 detik); tidak memengaruhi alur.

## Pesan (FSD §11)

`npm run cek:pesan` (juga dijalankan Vitest lewat `scripts/pesan-katalog.test.ts`) membaca tabel FSD §11 dan membandingkannya dengan `src/lib/pesan.ts` + `supabase/functions/_shared/pesan.ts`, termasuk pesan bertemplat dan dialog yang dipecah judul + isi.

- 39 pesan sama persis dengan katalog. MSG-50 dan MSG-51 (data localStorage rusak / versi berubah) tidak dipakai karena data ada di Supabase.
- Rujukan `MSG-xx` di kode semuanya ada di katalog.
- Teks pesan yang ditulis ulang di luar file pesan (5 di `/_ui`) diganti konstanta.

## State wajib (DESIGN.md §8)

| Layar | State | Ada | Bukti |
|---|---|---|---|
| Daftar user | Empty "Belum ada user selain admin"; konfirmasi hapus | Ya | `routes/admin/Users.tsx`, test `Users.test.tsx` |
| Daftar pasien | Empty "Belum ada pasien terdaftar" + tombol daftar; hasil cari kosong | Ya | `routes/resepsionis/Pasien.tsx`, `Pasien.test.tsx` |
| Dashboard dokter | Per tab "Tidak ada pasien di kategori ini"; badge pasien baru | Ya | `Dashboard.tsx`, demo langkah 6 |
| Perawatan | Input belum lengkap; loop ×n; multikunjungan; jadwal kontrol | Ya | Tombol "Simpan hasil" nonaktif disertai teks "Belum diisi: …" (baru di prompt 14, terhubung lewat `aria-describedby`) |
| Rekam medis | "Belum ada langkah perawatan untuk pasien ini." (MSG-41); multi-siklus | Ya | `RekamMedis.tsx`, kriteria 9 |
| Login | Username/password salah | Ya | Kriteria 1 |
| Route terlarang | Halaman 403 dengan tombol kembali | Ya | `Forbidden.tsx` |
| Semua data Supabase | Loading | Ya | Kerangka (skeleton) di tabel user dan pasien, dashboard dokter, halaman pasien (`components/ui/Skeleton.tsx`); error memakai banner + "Coba lagi" |

## Aksesibilitas

### Pemeriksaan otomatis (axe-core 4.14.1)

`@axe-core/react` aktif di mode dev (`src/main.tsx`, import dinamis, tidak ikut build produksi). Selain itu axe-core dijalankan langsung di Chrome pada 29 layar/keadaan: login (kosong, error validasi, password salah), admin (daftar user, sheet tambah user + error, dialog reset), 403, resepsionis (daftar pasien, form pasien + error), dokter (dashboard 4 tab, perawatan Siti, rekam medis Siti, pohon keputusan: tanpa sorotan, sorotan, detail P03, panel dilipat, daftar), hasil berhasil (Dewi) dan gagal (Rizky) + dialog siklus baru, Tentang (admin dan dokter).

| Temuan awal | Tingkat | Perbaikan |
|---|---|---|
| `label-content-name-mismatch`: tombol node P di diagram memakai `aria-label` yang tidak memuat teks terlihat | serious | Nama dari isi tombol + teks tersembunyi ", tampilkan petunjuk" |
| `scrollable-region-focusable`: isi panel aturan bergulir tanpa elemen yang bisa difokus | serious | Area gulir `tabIndex=0`, `role="region"`, berlabel judul panel |
| `color-contrast`: "Tutup sorotan" (ghost, `primary` di atas `primary-soft`) 4,38:1 | serious | Varian `secondary` |
| `landmark-one-main`, `page-has-heading-one` saat layar memuat sesi | moderate | `MemuatHalaman penuh` memakai `<main>` dan `<h1>` tersembunyi |

Hasil akhir: **0 pelanggaran** (semua tingkat) di 29 keadaan, dan console `@axe-core/react` bersih.

### Checklist §B13

| Butir | Hasil | Cara cek |
|---|---|---|
| Kontras teks/latar memenuhi B2.4 | Lulus | axe `color-contrast` 0 pelanggaran |
| Semua elemen interaktif terjangkau `Tab`, urutan logis | Lulus | Komponen native/Radix; area gulir panel aturan kini bisa difokus; node diagram selain P01–P07 sengaja tidak interaktif |
| Fokus terlihat | Lulus | `focus-visible:shadow-focus` di komponen + cadangan `:focus-visible` global |
| Target klik ≥ 40 × 40 px (36 px di tabel) | Sebagian | Diperbaiki: tombol zoom diagram 26 → 40 px, tutup toast 24 → 40 px. Tersisa: tombol ikon 36 px (tutup sheet/dialog, tampilkan password, lipat panel aturan) mengikuti ukuran komponen Figma; tombol peta gigi 26 px (ada input teks nomor gigi sebagai alternatif); tautan atribusi React Flow. Semua ≥ 24 px (WCAG 2.2 AA) kecuali atribusi. |
| Input punya `<label>`; error `aria-invalid` + `aria-describedby` | Lulus | `Field`/`useFieldControl`, test `Field.test.tsx`; axe `label` 0 pelanggaran |
| RadioCard dan Segmented dengan panah | Lulus | Radix RadioGroup, test `RadioCardGroup.test.tsx` |
| Dialog/sheet: focus trap, `Esc`, fokus kembali | Lulus | Radix Dialog + `use-return-focus`, test `Dialog.test.tsx` |
| Kartu rekomendasi dan toast diumumkan | Lulus | `aria-live`/`role` di kartu rekomendasi dan toast; skeleton mengumumkan "Memuat …" lewat `role="status"` |
| Ikon tanpa teks punya `aria-label` | Lulus | axe `button-name`/`link-name` 0 pelanggaran |
| Status punya teks, bukan hanya warna | Lulus | Badge status, tabel CDSS ("Ya"/"Tidak"), sorotan pohon (baris tabel diberi teks tersembunyi "(dilalui)", daftar "Dilalui pasien") |
| `prefers-reduced-motion` | Lulus | Aturan global di `index.css` (animasi dan transisi 1 ms) |
| `lang="id"` di `<html>` | Lulus | `index.html`; axe `html-has-lang`/`html-lang-valid` |

## Gerbang kode

| Gerbang | Hasil |
|---|---|
| `npx prettier --check .` | Lulus |
| `npm run lint` | Lulus, 0 masalah |
| `npm run typecheck` | Lulus |
| `npm run test` | 42 file, 398 test lulus |
| `npm run build` | Lulus (peringatan ukuran chunk utama > 500 kB, sudah ada sejak prompt sebelumnya; React Flow dipisah ke chunk sendiri) |
| `npm run test:e2e` | 19 dari 21 lulus; 2 gagal karena Edge Function belum di-deploy (kriteria 2, demo langkah 2) |

## Perbaikan UI/UX (prompt 17)

Tanggal uji: 2026-12-14. Tiga temuan review desain kelompok pada file Figma asli (`TeQRaFNm3G2NjqFpUJBojx`). Spesifikasi diambil dari teks prompt 17, karena salinan Figma `s2zTfXzqQLVN59hVgVj1KG` belum diperbarui (lihat `docs/figma-map.md` § Hasil prompt 17). Dokumen diperbarui lebih dulu: FSD §2.1, BR-06, §5.1, §5.3, §11 (MSG-52); PRD F10 dan §10; SRS §2.3, §3.2.9, FR-PSN-06; USER-WORKFLOW UC-09, UC-17, diagram use case dan alur resepsionis; UI-UX-DESIGN-SYSTEM §A3–A4; DESIGN.md tabel menu; AGENT.md §12.

### Temuan

| # | Temuan | Perbaikan | Bukti | Status |
|---|---|---|---|---|
| 1 | Pohon keputusan tampil untuk admin dan resepsionis | Menu admin: Manajemen user, Tentang, grup "DATA DEMO" (Reset data demo). Menu resepsionis: Data pasien, Daftarkan pasien, Tentang. `RUTE` `/pohon-keputusan` → `['dokter']`. Tautan "Jalur di pohon" hanya ada di halaman dokter | `menu.test.ts` (label per peran, grup), `akses.test.ts` (`bolehDibuka` admin/resepsionis = false, `?redirect`), `RequireRole.test.tsx` (admin dan resepsionis → `/403`, isi sidebar per peran), `Login.test.tsx` (admin + `?redirect=/pohon-keputusan` → `/admin/users`), `PohonKeputusan.test.tsx` (dokter tetap bisa, sorotan jalur tetap). Chrome 1440/1024 px: admin membuka `/pohon-keputusan` → `/403` | Lulus |
| 2 | Pasien selesai masih bisa dipindahkan | Data pasien: status berhasil/gagal menampilkan "Tidak dapat dipindah" (`text-caption`, `ink-subtle`), tanpa tombol. Migration `0006_pindah_dokter_selesai.sql`: `pindah_dokter` menolak kasus berhasil/gagal dengan MSG-52 (`P0001`, hint `spk_psa`, detail `MSG-52`). Dialog: penolakan MSG-52 → toast, dialog ditutup, daftar dimuat ulang | `Pasien.test.tsx` (Dewi dan Rizky tanpa tombol + teks; Rizky setelah siklus baru bisa dipindah; RPC menolak MSG-52 → dialog tertutup dan baris berganti teks setelah daftar dimuat ulang), `errors.test.ts` (pemetaan `details`), pgTAP `02_pindah_dokter_selesai.test.sql` (12 uji: berhasil/gagal ditolak, dokter dan log tidak berubah, dalam perawatan dan baru tetap bisa, gagal → siklus baru → bisa dipindah, hak eksekusi tetap) | Lulus (lokal) |
| 3 | Angka dashboard dokter berubah saat pindah tab | Kartu, label tab, isi tab, dan subjudul sudah dari satu `kelompokkanPasien()` (diberi komentar invarian). Semua aksi sukses yang mengubah status sudah menginvalidasi `KUNCI_PASIEN`; jalur error simpan/konfirmasi/akhiri kunjungan dan siklus baru kini juga menginvalidasi `KUNCI_PASIEN` (sebelumnya hanya kunci pasien itu) | `Dashboard.test.tsx`: dengan Nur Aini (2/1/1/0) angka kartu = label tab = jumlah baris, tetap sama setelah keempat tab dan keempat kartu diklik, tanpa panggilan baru. Alur Mulai perawatan Nur Aini → P01 Bersih → Akhiri kunjungan → kembali ke dashboard dengan `staleTime` produksi (30 detik): kartu dan tab berubah serentak ke 1/2/1/0. Uji ini gagal jika invalidasi di halaman perawatan dihapus (sudah dicoba) | Lulus |

### Kriteria PRD §12 yang diuji ulang

| # | Langkah | Hasil | Status |
|---|---|---|---|
| 1 | `npx playwright test e2e/penerimaan.spec.ts -g "K1:\|K4:"` — K1: login keempat akun demo + password salah | Halaman awal benar; MSG-03 untuk password salah | Lulus |
| 4 | K4: resepsionis memindahkan Ahmad Fauzi (menunggu kontrol) ke `drg.sinta` | Toast MSG-31; pasien dan riwayatnya pindah | Lulus |

Uji e2e berjalan terhadap project Supabase yang di-link, yang **belum** memakai migration `0006` (belum di-push, menunggu persetujuan). K1 dan K4 tidak bergantung pada migration itu. Setelah `npx supabase db push`, jalankan `npx supabase test db --remote --yes` untuk memastikan pgTAP juga lulus di project.

### Tampilan dan aksesibilitas

- Chrome 1440, 1280, dan 1024 px: label "DATA DEMO" tampil di sidebar ≥ 1280 px; di mode ikon grup dipisah garis dan labelnya hanya untuk pembaca layar (daftar diberi nama "Data demo"). "Tidak dapat dipindah" satu baris di ketiga lebar, tanpa gulir horizontal.
- Kontras `ink-subtle`: 4,91:1 di `surface`, 4,60:1 di `bg` (baris hover).
- axe-core 4 keadaan (admin dan Data pasien, 1440 dan 1024 px): **0 pelanggaran**.
- Catatan, tidak diubah: di 1024 px kolom Nama Data pasien sempit (nama dan no. RM terbungkus) karena kolom lain berlebar tetap; teks baru menambah sekitar 10 px pada kolom aksi.

### Gerbang

| Gerbang | Hasil |
|---|---|
| `npx prettier --check .` | Lulus |
| `npm run lint` | Lulus, 0 masalah |
| `npm run typecheck` | Lulus |
| `npm run test` | 43 file, 420 test lulus |
| `npm run build` | Lulus (peringatan ukuran chunk sama seperti sebelumnya) |
| `npm run cek:pesan` | 40 pesan sama persis dengan katalog (MSG-52 baru) |
| `npx supabase test db` (lokal, Docker, setelah `supabase db reset` lokal 0001–0006) | 2 file, 44 test lulus |
| `npx supabase test db --remote` | Belum dijalankan: menunggu `supabase db push` |
