# Prompt 14 — Halaman Tentang, polish, dan uji penerimaan

```
Fitur: halaman Tentang, perapian, dan verifikasi seluruh kriteria penerimaan.
Prasyarat: prompt 01–13 selesai.

## Baca dulu
- docs/DESIGN.md §5.8, docs/SRS.md FR-SYS-03, NFR-SEC-04
- docs/PRD.md §12 (kriteria penerimaan 1–12)
- docs/UI-UX-DESIGN-SYSTEM.md §A7 (pola interaksi), §B13 (checklist aksesibilitas)
- docs/DESIGN.md §8 (state yang wajib didesain)
- docs/USER-WORKFLOW.md §10 (skenario demo)
- docs/figma-map.md → frame Tentang (Web), jika ada

## Kerjakan

1. /tentang (semua peran): info TA acuan (Zulfahmi 2014, pembimbing Dr. Sri Kusumadewi, Teknik
   Informatika UII, link DSpace), anggota kelompok, tabel kategori CDSS (solicited ya; unsolicited
   dan autonomous tidak, beserta alasan), batasan sistem, disclaimer, keterbatasan keamanan
   prototype (NFR-SEC-04), dan tiga kartu "Fitur pengembangan — belum tersedia".
2. Perapian
   - Semua empty state dan error state di DESIGN.md §8 sudah ada.
   - Semua teks pesan sama persis dengan FSD §11 (buat skrip kecil yang mencari string MSG di kode
     dan membandingkan dengan katalog jika memungkinkan).
   - Loading state data Supabase: skeleton di tabel dan kartu, bukan layar kosong.
   - Halaman /_ui hanya ada di mode dev.
   - Hapus semua placeholder "Segera dibangun".
3. Aksesibilitas: jalankan checklist §B13. Tambahkan @axe-core/react di mode dev dan perbaiki
   pelanggaran yang muncul.
4. Uji penerimaan
   - Tulis docs/QA-REPORT.md: tabel PRD §12 kriteria 1–12 dengan kolom Langkah, Hasil, Status (lulus/gagal),
     catatan. Jalankan semuanya terhadap data seed segar (npm run seed).
   - Tambahkan test end-to-end Playwright untuk jalur bahagia (kriteria 5) dan multikunjungan
     (kriteria 8) jika memungkinkan, memakai project Supabase yang sama dengan data seed.
   - Jalankan skenario demo USER-WORKFLOW §10 dari awal sampai akhir dan catat hambatan.
5. Bandingkan setiap layar dengan frame Figma (get_screenshot) dan tulis perbedaan yang tersisa
   di docs/figma-map.md.

## Selesai jika
- [ ] Semua 12 kriteria PRD §12 berstatus lulus di docs/QA-REPORT.md.
- [ ] Tidak ada pelanggaran axe dengan tingkat serious/critical.
- [ ] Build, lint, typecheck, test lulus.

Pesan commit: "feat: halaman tentang, polish, laporan QA"
```
