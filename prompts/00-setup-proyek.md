# Prompt 00 — Setup proyek, aturan kerja, dan peta Figma

```
Kamu akan membangun SPK PSA, web app Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi
berbasis pohon keputusan (forward chaining). Ini prototype tugas kuliah SPKK, bukan alat klinis.
Kita membangunnya satu fitur per prompt. Prompt ini hanya untuk SETUP. Jangan membangun fitur apa pun dulu.

## 1. Baca dokumentasi

Baca semua file ini sampai selesai sebelum menulis kode:
- AGENT.md (root)
- docs/PRD.md, docs/SRS.md, docs/FSD.md, docs/USER-WORKFLOW.md
- docs/UI-UX-DESIGN-SYSTEM.md, docs/DESIGN.md

## 2. Keputusan baru: backend memakai Supabase

Dokumen menyebut prototype tanpa backend dan memakai localStorage (SRS C-05, SI-01, FSD §2.4,
AGENT.md §1 dan §6). Keputusan itu DIGANTI:
- Database: Supabase Postgres. Auth: Supabase Auth. Logika admin: Supabase Edge Functions.
- Semua perilaku, validasi, aturan bisnis, dan pesan di FSD tetap berlaku. Yang berubah hanya
  tempat data disimpan.
- Mesin inferensi tetap fungsi TypeScript murni di frontend (src/engine), sesuai AGENT.md §4–5.

Perbarui dokumentasi supaya tidak bertentangan:
- AGENT.md §1: ganti baris "Zustand persist" dengan Supabase JS v2 + TanStack Query v5 untuk data
  server, Zustand hanya untuk state UI kecil. Hapus kalimat yang melarang Supabase.
- AGENT.md §6: ganti isinya dengan ringkasan "Data di Supabase, lihat prompt 02 / supabase/migrations".
- AGENT.md §12 Keputusan: tambah baris
  "2026-12-07 — Backend memakai Supabase (Auth, Postgres, Edge Functions) menggantikan localStorage — permintaan pemilik proyek".
- docs/SRS.md tabel 2.5: ubah C-05 menjadi "Data disimpan di Supabase (Postgres) dengan Row Level Security".
Jangan ubah bagian dokumen lain.

## 3. Peta Figma

File Figma: https://www.figma.com/design/TeQRaFNm3G2NjqFpUJBojx/SPK-PSA-%E2%80%94-Desain-Antarmuka--Web---Mobile-?node-id=5-51

Jika Figma MCP tersedia:
1. Panggil get_metadata untuk file itu (mulai dari node 5:51, lalu halaman lain jika ada) untuk
   mendapatkan semua halaman dan frame.
2. Pisahkan frame Web dan frame Mobile.
3. Panggil get_variable_defs untuk mengambil variabel warna, tipografi, spasi, dan radius.
4. Buat docs/figma-map.md berisi:
   - Tabel: Nama frame | node-id | Web/Mobile | Layar aplikasi (route dari FSD §2.1) | Prompt fitur (01–15)
   - Daftar variabel Figma, lalu bandingkan dengan token di docs/UI-UX-DESIGN-SYSTEM.md §B2–B5.
     Tandai yang berbeda.
   - Daftar layar di FSD yang TIDAK ada frame-nya di Figma, dan frame Figma yang TIDAK ada di FSD.
   Untuk menebak layar, pakai nama frame dan isi teksnya.

Jika Figma MCP tidak tersedia:
- Cek folder docs/figma/ untuk file PNG. Buat docs/figma-map.md yang sama dengan memakai nama file
  PNG sebagai pengganti node-id.
- Jika folder itu juga kosong, BERHENTI dan minta saya mengaktifkan Figma MCP atau mengekspor frame.

Aturan prioritas desain (tulis juga ke AGENT.md di bawah bagian UI):
- Layout, susunan, dan gaya visual layar: ikuti Figma.
- Perilaku, validasi, teks pesan: ikuti FSD (teks pesan persis dari FSD §11).
- Token: jika variabel Figma berbeda dengan token dokumen, pakai nilai Figma, KECUALI pasangan
  teks/latar jadi di bawah kontras 4.5:1 (atau 3:1 untuk border kontrol). Untuk kasus itu,
  pakai varian -strong seperti di UI-UX-DESIGN-SYSTEM §B2.4 dan catat di figma-map.md.
- Elemen yang ada di FSD tapi tidak ada di Figma: buat mengikuti komponen yang paling mirip di
  Figma, lalu catat di figma-map.md.

## 4. Scaffold proyek

Buat proyek dengan stack ini:
- Vite + React 18 + TypeScript (strict, noUncheckedIndexedAccess)
- Tailwind CSS v3, PostCSS, autoprefixer
- React Router v6
- @supabase/supabase-js v2, @tanstack/react-query v5, zustand
- react-hook-form, zod, @hookform/resolvers
- lucide-react, date-fns
- @xyflow/react (dipakai nanti di prompt 13)
- Dev: vitest, @testing-library/react, @testing-library/jest-dom, jsdom, eslint, prettier, tsx

Struktur folder sesuai AGENT.md §3, ditambah:
- src/lib/supabase.ts — membuat client dari VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY
- src/lib/queryClient.ts
- supabase/ — hasil `supabase init`
- scripts/ — skrip Node (seed)

Script npm: dev, build, preview, test (vitest run), test:watch, lint, format, typecheck,
db:types (supabase gen types typescript --linked > src/types/database.ts), seed (tsx scripts/seed.ts).

Environment:
- .env.example berisi VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY (hanya untuk skrip),
  dengan komentar bahwa SUPABASE_SERVICE_ROLE_KEY TIDAK BOLEH diberi awalan VITE_ dan tidak boleh
  di-import dari folder src/.
- .gitignore memuat .env, .env.local, node_modules, dist, supabase/.temp.

Buat halaman sementara di "/" yang menampilkan "SPK PSA — setup OK" dan hasil
`supabase.auth.getSession()` di console, untuk membuktikan koneksi Supabase.

Tambahkan README.md singkat: cara install, isi .env, cara menjalankan, daftar prompt.

## 5. Jangan

- Jangan membangun halaman fitur, komponen UI, skema database, atau mesin inferensi. Itu prompt berikutnya.
- Jangan menjalankan perintah ke project Supabase yang menghapus data.

## Selesai jika

- [ ] npm run dev jalan dan halaman "/" tampil tanpa error console.
- [ ] npm run build, npm run lint, npm run typecheck lulus.
- [ ] docs/figma-map.md ada dan setiap layar di FSD §2.1 sudah dipetakan ke frame atau ditandai "tidak ada di Figma".
- [ ] AGENT.md dan docs/SRS.md sudah diperbarui sesuai bagian 2.
- [ ] Tidak ada kunci rahasia di file yang ter-commit.

Di akhir, tampilkan: ringkasan isi figma-map.md (jumlah frame Web/Mobile, layar yang belum ada
desainnya, token yang berbeda) dan daftar file yang dibuat.
Pesan commit: "chore: setup proyek, aturan kerja, peta figma"
```
