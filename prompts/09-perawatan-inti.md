# Prompt 09 — Petunjuk perawatan: pemeriksaan dan rekomendasi (inti SPK)

```
Fitur: halaman petunjuk perawatan per tahap. Ini inti SPK.
Prasyarat: prompt 03 dan 08 selesai.

Prompt ini hanya mencakup alur pemeriksaan → evaluasi → rekomendasi → konfirmasi.
Multikunjungan, jadwal kontrol, dan akhiri kunjungan dikerjakan di prompt 10. Untuk sementara,
jika evaluasi menghasilkan jadwal kontrol (R09/R11) atau status akhir (R13/R14), simpan saja
lewat RPC lalu tampilkan kartu sederhana "Lanjutan dikerjakan di prompt 10/12".

## Baca dulu
- docs/FSD.md §7.1, §7.2, §7.3, §7.5, §7.6, BR-08, BR-09, §11 MSG-32, 34, 35
- docs/FSD.md §8 dan src/engine/inference.ts (jangan menulis ulang logika aturan)
- docs/SRS.md FR-PRW-01..07, FR-KB-02..04
- docs/UI-UX-DESIGN-SYSTEM.md §A6.6 (keadaan 1 dan 2), §B10.3, §B10.4, §B10.16, §B10.17, §B10.18
- docs/USER-WORKFLOW.md §6, §6.1, §8 (sequence diagram), UC-11, UC-12
- docs/figma-map.md → frame Perawatan (pemeriksaan, rekomendasi, P04, P05) (Web)

## Figma
Ambil semua frame halaman perawatan dengan get_design_context + get_screenshot. Ikuti susunan
stepper, kartu pemeriksaan, dan kartu rekomendasi di Figma.

## Kerjakan

1. Route /dokter/pasien/:id/perawatan
   - Saat dibuka: ambil pasien (v_pasien), kasus, dan riwayat siklus aktif. Panggil RPC
     buka_kunjungan sekali (FSD §7.6 A2). Jika kasus.status ≠ aktif → /dokter/pasien/:id/hasil.
   - Layout: HeaderPasien (sticky), kolom Stepper, panel utama, "Langkah terakhir" (3 entri + tautan
     rekam medis).
2. Stepper — status selesai/aktif/belum dan penanda ×n dihitung dari riwayat siklus aktif sesuai
   FSD §7.2. Fungsi hitungnya ditaruh di src/features/perawatan/stepper.ts dan dites.
3. KartuPemeriksaan — dibangun dinamis dari NODES[current_node]; tidak ada if per node di JSX
   kecuali memilih jenis kontrol (RadioCard untuk 1 field, Segmented per baris untuk P04, gabungan
   untuk P05). Catatan opsional maks 500. Tombol "Simpan hasil" aktif saat validateInput() kosong.
4. Simpan hasil (sesuai sequence diagram USER-WORKFLOW §8):
   result = evaluate(node, input) → patch = applyEffects(kasus, result, now) →
   entry = buildEntry(...) → RPC simpan_langkah(kasus.id, entry, patch).
   - Tombol nonaktif selama request berjalan (cegah klik ganda).
   - Error dari RPC (misal tahap tidak cocok karena tab lain) → toast error lalu refetch data.
   - Tanpa tindakan → toast MSG-35 dan kartu pemeriksaan berikutnya (transisi 150 ms).
   - Dengan tindakan → KartuRekomendasi.
   - BR-08 → banner info MSG-32.
5. KartuRekomendasi — chip T + nama, "Alasan": chip R + describeRule(), penjelasan tindakan,
   MSG-34. Tombol utama sesuai tabel FSD §7.5 (T01–T03: "Tindakan sudah dilakukan — cek ulang {next}";
   T05 dari R12: "Mulai ulang dari P01"). T04 ditangani prompt 10; untuk sekarang tampilkan tombol
   "Lanjut di sesi ini" saja.
   Konfirmasi → RPC konfirmasi_tindakan → kartu pemeriksaan node tujuan.
   aria-live="polite", fokus pindah ke judul kartu.
   BR-09: refresh halaman saat entri terakhir punya tindakan yang belum dikonfirmasi → kartu
   rekomendasi tampil lagi.
6. Langkah terakhir: 3 entri terbaru, format seperti timeline (chip P, ringkasan input, chip R, chip T).

## Test
- stepper.ts: status dan ×n untuk riwayat contoh.
- Komponen KartuPemeriksaan: P04 butuh tiga pilihan sebelum simpan aktif.
- Alur dengan mock RPC: P03 Positif → kartu rekomendasi T03 dengan "JIKA P03 = Positif MAKA T03"
  → konfirmasi → kartu P03.

## Jangan
- Jangan menulis aturan klinis di komponen. Semua lewat src/engine dan src/knowledge.
- Jangan mengizinkan klik stepper untuk melompat tahap.

## Selesai jika
- [ ] PRD §12 kriteria 6 dan 7 (loop P03 dan R08) lulus manual.
- [ ] Jalur P01 → P05 untuk pasien Budi bisa dijalankan, setiap langkah tersimpan di riwayat_entry.
- [ ] Refresh di tengah kartu rekomendasi mempertahankan kartu itu.
- [ ] Tampilan cocok dengan Figma. Build, lint, typecheck, test lulus.

Pesan commit: "feat(perawatan): pemeriksaan per tahap dan rekomendasi"
```
