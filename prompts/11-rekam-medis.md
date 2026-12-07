# Prompt 11 — Rekam medis (riwayat perawatan)

```
Fitur: halaman rekam medis per pasien.
Prasyarat: prompt 09 selesai.

## Baca dulu
- docs/FSD.md §9.1, §9.4, §11 MSG-41
- docs/SRS.md FR-RM-01..06
- docs/UI-UX-DESIGN-SYSTEM.md §A6.7, §B10.19 (Timeline)
- docs/figma-map.md → frame Rekam medis (Web)

## Figma
Ambil frame Rekam medis dengan get_design_context + get_screenshot dan ikuti layout-nya.

## Kerjakan

1. Route /dokter/pasien/:id/rekam-medis
   - Kartu identitas: semua field pasien, dokter saat ini, status, tanggal mulai kasus.
   - Timeline dikelompokkan siklus → kunjungan → entri, urut naik (FSD §9.1).
     Heading siklus diberi badge: Gagal (ada R14), Diulang (ada R12), Berhasil (ada R13).
   - Baris entri: jam (tabular-nums) · "Perawatan n" · chip P · ringkasan input (label opsi; P04
     "Perkusi −, Palpasi +, Mobilitas −") · chip R · chip T · nama dokter. Catatan di baris kedua.
   - Titik timeline: amber jika ada tindakan, teal jika tidak.
   - Log pindah dokter disisipkan sesuai waktunya: "Dipindahkan dari drg. A ke drg. B oleh {nama}".
   - Tidak ada tombol edit/hapus.
   - Empty state MSG-41 + tombol "Mulai perawatan".
2. Logika pengelompokan di src/features/rekam-medis/group.ts (fungsi murni, dites).
3. Nama dokter diambil dari profiles (join di query). Jika akun dokter sudah dihapus admin
   (profiles.deleted_at terisi, lihat prompt 06), tetap tampilkan namanya dengan tambahan
   "(akun nonaktif)".
4. Tombol "Cetak" → window.print(). Stylesheet print: sembunyikan sidebar, topbar, tombol; tampilkan
   kop "SPK PSA — Rekam Medis", no. RM, tanggal cetak.

## Selesai jika
- [ ] PRD §12 kriteria 11: rekam medis Siti menampilkan semua langkah berurutan dengan aturan dan
      tindakan yang benar, terbagi 2 kunjungan.
- [ ] Pasien yang pernah dipindah dokter menampilkan baris log pindah.
- [ ] Pratinjau cetak rapi (1 kolom, tanpa navigasi).
- [ ] Tampilan cocok dengan Figma. Build, lint, typecheck, test lulus.

Pesan commit: "feat(rekam-medis): timeline riwayat perawatan"
```
