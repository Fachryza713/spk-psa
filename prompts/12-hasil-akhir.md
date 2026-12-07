# Prompt 12 — Hasil akhir PSA dan siklus baru

```
Fitur: halaman hasil akhir (berhasil/gagal) dan memulai siklus baru.
Prasyarat: prompt 10 selesai.

## Baca dulu
- docs/FSD.md §9.2, §11 MSG-42
- docs/SRS.md FR-HSL-01..03, FR-PRW-13
- docs/UI-UX-DESIGN-SYSTEM.md §A6.8
- docs/USER-WORKFLOW.md UC-16
- docs/figma-map.md → frame Hasil berhasil, Hasil gagal (Web)

## Figma
Ambil frame hasil akhir dengan get_design_context + get_screenshot dan ikuti layout-nya.

## Kerjakan

1. Route /dokter/pasien/:id/hasil
   - Jika kasus.status = aktif → /dokter/pasien/:id/perawatan.
   - Berhasil: ikon circle-check 56 px, "PSA Berhasil", chip T06.
   - Gagal: ikon circle-x, "PSA Gagal pada siklus {n}", chip T05, tombol utama
     "Mulai siklus baru dari P01".
   - Ringkasan (FSD §9.2): jumlah kunjungan, jumlah siklus, mulai, selesai, durasi hari, daftar
     tindakan unik + jumlah. Fungsi hitung di src/features/hasil/summary.ts (murni, dites).
   - Tombol "Lihat rekam medis" dan "Kembali ke dashboard".
2. Mulai siklus baru → dialog MSG-42 → RPC mulai_siklus_baru → /dokter/pasien/:id/perawatan di P01.
3. Halaman perawatan: hapus kartu sementara "Lanjutan dikerjakan di prompt 10/12" dari prompt 09;
   setelah R13/R14 langsung arahkan ke halaman ini.

## Selesai jika
- [ ] PRD §12 kriteria 5: jalur bahagia P01 → P07 menghasilkan layar PSA Berhasil.
- [ ] PRD §12 kriteria 10: P07 Sakit → PSA Gagal + tombol siklus baru; setelah dipakai, pasien
      kembali ke Dalam perawatan siklus 2.
- [ ] Pasien Dewi (berhasil) dan Rizky (gagal) dari seed tampil benar.
- [ ] Tampilan cocok dengan Figma. Build, lint, typecheck, test lulus.

Pesan commit: "feat(hasil): hasil akhir psa dan siklus baru"
```
