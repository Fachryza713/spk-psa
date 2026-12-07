# Prompt 10 — Perawatan: multikunjungan, jadwal kontrol, akhiri kunjungan

```
Fitur: jalur sekali/multikunjungan, jadwal kontrol, kontrol belum waktunya, akhiri kunjungan.
Prasyarat: prompt 09 selesai.

## Baca dulu
- docs/FSD.md §7.3 (P05 dan BR-08), §7.4, §7.5 (tombol T04), §7.7, §7.8, §11 MSG-32, 33, 36..39
- docs/SRS.md FR-PRW-08..13
- docs/UI-UX-DESIGN-SYSTEM.md §A6.6 (keadaan 3 dan 4), §A5 (journey)
- docs/USER-WORKFLOW.md §6.2, §7.2, UC-13, UC-14
- docs/figma-map.md → frame jadwal kontrol, kontrol belum waktunya, multikunjungan (Web)

## Figma
Ambil frame terkait. Jika tidak ada frame untuk keadaan tertentu, pakai wireframe
UI-UX-DESIGN-SYSTEM §A6.6 dengan komponen yang ada, lalu catat di docs/figma-map.md.

## Kerjakan

1. P05
   - Segmented jalur diisi otomatis dari kasus.jalur jika sudah ada di siklus ini (masih bisa diubah).
   - Kartu rekomendasi T04: tombol utama "Lanjut di sesi ini" (kembali ke P05, kunjungan sama) dan
     sekunder "Simpan & akhiri kunjungan" (RPC akhiri_kunjungan → /dokter + toast MSG-39).
2. KartuJadwalKontrol (setelah R09 atau R11)
   - Judul sesuai jenis kontrol, tanggal default dari kasus.jadwal_kontrol, tampilkan hari dan
     jarak relatif ("Senin · dalam 7 hari"). Validasi ≥ hari ini (MSG-36).
   - "Simpan & akhiri kunjungan" → RPC akhiri_kunjungan(kasus.id, tanggal) → /dokter + toast MSG-37.
3. Kontrol belum waktunya (FSD §7.4)
   - current_node P06/P07 dan hari ini < jadwal_kontrol → kartu info MSG-33 dengan tombol ghost
     "Isi hasil kontrol sekarang (demo)" yang menampilkan kartu pemeriksaan biasa.
4. Akhiri kunjungan
   - Tombol di HeaderPasien (hanya jika kunjungan_terbuka) dan di kartu rekomendasi T01–T03/T05.
   - Dialog MSG-38 → RPC akhiri_kunjungan → /dokter + toast MSG-39.
5. Nomor kunjungan
   - Pastikan buka_kunjungan dipanggil sekali per pembukaan halaman (hindari double-call di
     React StrictMode, misalnya dengan useRef atau mutation yang dijaga).
6. Siklus baru dari R12 (P06 sakit): setelah konfirmasi "Mulai ulang dari P01", stepper reset dan
   label "Siklus 2" tampil.

## Test
- Alur mock: P05 multi belum selesai → T04 → Simpan & akhiri → kasus.kunjungan_terbuka false.
- Buka lagi → kunjungan_ke naik 1, P05 dengan jalur terisi.
- P05 sekali + belum selesai → jalur jadi multi + MSG-32.
- Kartu jadwal kontrol menolak tanggal kemarin.

## Selesai jika
- [ ] PRD §12 kriteria 8: setelah "Simpan & akhiri", pasien muncul di tab Dalam perawatan dengan
      "Lanjutkan dari P05".
- [ ] PRD §12 kriteria 9: P06 Sakit → siklus 2 mulai dari P01.
- [ ] Setelah R09, pasien pindah ke tab Menunggu kontrol dengan tanggal yang dipilih.
- [ ] Tombol demo kontrol bekerja untuk pasien Ahmad.
- [ ] Build, lint, typecheck, test lulus.

Pesan commit: "feat(perawatan): multikunjungan, jadwal kontrol, akhiri kunjungan"
```
