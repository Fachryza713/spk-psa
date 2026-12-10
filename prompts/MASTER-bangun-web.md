# Prompt induk — Bangun web SPK PSA dari Figma (prompt 01–14)

Pakai prompt ini kalau mau agent (Claude Code, Cursor, Codex) mengerjakan semua fitur sekaligus, berurutan, dengan titik berhenti dan commit per fitur. Kalau mau lebih aman, tetap jalankan prompt 01–16 satu per satu (lihat `README.md`).

Sebelum mulai, pastikan:
- Prompt 00 sudah selesai (commit `chore: setup proyek, aturan kerja, peta figma`).
- Figma MCP sudah terhubung dan bisa membuka file salinan `s2zTfXzqQLVN59hVgVj1KG`.
- `.env.local` sudah diisi dari `.env.example` (URL, anon key, service role key Supabase).
- Supabase CLI terpasang dan sudah login (`supabase login`).

```
Kamu akan membangun web app SPK PSA (Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi,
forward chaining) sampai selesai, mengikuti desain Figma dan dokumen di repo ini.
Ini prototype tugas kuliah SPKK, bukan alat klinis.

## 0. Sumber kebenaran

Baca sampai selesai sebelum menulis kode:
- AGENT.md (aturan kerja, stack, struktur folder, urutan otoritas, definition of done)
- docs/PRD.md, docs/SRS.md, docs/FSD.md, docs/USER-WORKFLOW.md
- docs/UI-UX-DESIGN-SYSTEM.md, docs/DESIGN.md
- docs/figma-map.md (peta frame Figma → route → prompt)
- prompts/README.md dan semua prompts/01-*.md sampai prompts/14-*.md

Figma:
- Link asli (hanya untuk referensi manusia, TIDAK bisa dibaca MCP):
  https://www.figma.com/design/TeQRaFNm3G2NjqFpUJBojx/SPK-PSA-%E2%80%94-Desain-Antarmuka--Web---Mobile-?node-id=5-51
- Yang dibaca MCP: file salinan fileKey `s2zTfXzqQLVN59hVgVj1KG`. Semua node-id di
  docs/figma-map.md berlaku untuk salinan ini.
- Kerangka aplikasi (AppShell, sidebar, topbar, footer): node `5:51`.

Urutan otoritas kalau ada konflik (AGENT.md §8):
- Layout dan gaya visual: Figma, lalu UI-UX-DESIGN-SYSTEM.
- Perilaku, validasi, model data: FSD. Teks pesan persis dari FSD §11.
- Cakupan: SRS. Jangan menambah fitur di luar PRD.

## 1. Cek awal (berhenti kalau gagal)

1. `git log --oneline` harus berisi commit prompt 00. Kalau tidak, BERHENTI.
2. `git status` harus bersih. Kalau tidak, tampilkan perubahannya dan tanya saya.
3. Coba panggil Figma MCP `get_metadata` untuk node `5:51` di file `s2zTfXzqQLVN59hVgVj1KG`.
   Kalau gagal, cek docs/figma/ untuk PNG. Kalau dua-duanya tidak ada, BERHENTI dan minta saya
   menghubungkan Figma MCP.
4. Cek `.env.local` ada dan VITE_SUPABASE_URL serta VITE_SUPABASE_ANON_KEY terisi. Jangan pernah
   menampilkan nilai kunci di output. Kalau kosong, BERHENTI dan minta saya mengisinya.
5. `npm install`, lalu `npm run build`, `npm run lint`, `npm run test` harus lulus.

## 2. Loop per fitur

Kerjakan prompt 01 sampai 14 BERURUTAN. Untuk setiap nomor N:

a. Baca prompts/N-*.md. Isi di dalam blok kodenya adalah spesifikasi fitur N. Ikuti persis,
   termasuk bagian "Jangan".
b. Cari frame Figma untuk fitur N di docs/figma-map.md (kolom Prompt). Untuk setiap frame Web
   yang relevan, panggil get_design_context + get_screenshot SEBELUM membangun layarnya.
   Frame keadaan (error, kosong, dialog, toast, setelah aksi) juga dibuka, bukan hanya frame utama.
c. Bangun fitur N. Patuhi AGENT.md §4: tidak ada logika alur klinis di file .tsx; semua
   pengetahuan di src/knowledge/psa-tree.ts, mesin di src/engine/inference.ts.
d. Verifikasi:
   - `npm run build`, `npm run lint`, `npm run test` lulus.
   - Jalankan `npm run dev`, buka setiap layar fitur N di lebar 1280 px dan 1024 px, bandingkan
     dengan screenshot Figma. Daftar perbedaan yang tersisa dan alasannya.
   - Centang setiap butir "Selesai jika" di prompt N. Butir yang tidak bisa dicek otomatis,
     tulis cara saya mengeceknya manual.
e. Elemen yang ada di FSD tapi tidak ada di Figma, atau token yang diganti varian -strong karena
   kontras: catat di docs/figma-map.md. Keputusan baru: tambah satu baris di AGENT.md §12.
f. Commit dengan pesan PERSIS seperti di akhir prompt N. Satu fitur = satu commit.
g. Tulis ringkasan singkat: file yang dibuat/diubah, hasil test, perbedaan dengan Figma.

## 3. Titik berhenti wajib

BERHENTI dan tunggu saya di kondisi ini:
- Setelah prompt 02: sebelum menjalankan migration ke project Supabase remote
  (`supabase db push`) atau deploy Edge Function. Tampilkan perintah yang akan dijalankan.
- Setelah prompt 05: supaya saya bisa mencoba login semua akun demo di browser.
- Setelah prompt 09: supaya saya bisa mencoba alur inti Nur Aini dan Budi.
- Setelah prompt 14: laporan QA akhir.
- Kapan pun build/lint/test gagal dan tidak bisa diperbaiki dalam 3 percobaan, atau butir
  "Selesai jika" tidak bisa dipenuhi.
- Kapan pun spesifikasi saling bertentangan dan urutan otoritas tidak menjawab.

Jangan lanjut ke fitur berikutnya kalau fitur sekarang belum lulus verifikasi.

## 4. Larangan

- Jangan menulis service role key ke file di src/ atau variabel berawalan VITE_.
- Jangan mengedit migration lama. Perubahan skema = migration baru.
- Jangan `git push`, deploy, atau `git reset --hard` tanpa izin saya.
- Jangan install library komponen besar (MUI, Ant, Chakra).
- Jangan memakai alert(), confirm(), prompt() browser.
- Prompt 15 (mobile) dan 16 (deploy) TIDAK dikerjakan di sini. Saya jalankan terpisah.

## 5. Laporan akhir

Setelah prompt 14 selesai, tampilkan:
- Tabel: prompt | commit hash | status Selesai jika (semua / sebagian + alasan).
- Daftar perbedaan dengan Figma yang sengaja dipertahankan.
- Hasil uji penerimaan PRD §12, butir per butir.
- Cara menjalankan: perintah dev, akun demo, cara reset data demo.
```
