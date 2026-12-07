# Prompt 08 — Dokter: dashboard pasien

```
Fitur: dashboard dokter gigi PSA.
Prasyarat: prompt 05 dan 07 selesai.

## Baca dulu
- docs/FSD.md §6 (6.1–6.3), BR-07
- docs/SRS.md FR-DSB-01..05
- docs/UI-UX-DESIGN-SYSTEM.md §A6.5, §B10.8 (StatCard), §B10.9 (Tabs)
- docs/USER-WORKFLOW.md §5.3
- docs/figma-map.md → frame Dashboard dokter (Web)

## Figma
Ambil frame Dashboard dokter dengan get_design_context + get_screenshot dan ikuti layout-nya.

## Kerjakan

1. /dokter
   - Salam "Selamat pagi/siang/sore/malam, {nama}" (berdasarkan jam lokal) dan tanggal hari ini.
   - Empat StatCard (Pasien baru dengan titik notifikasi jika > 0, Dalam perawatan, Menunggu kontrol,
     Selesai). Klik kartu = pindah tab.
   - Tabs dengan isi dan urutan sesuai FSD §6.2. Tab aktif disimpan di query string (?tab=).
     Default: Pasien baru jika > 0, selain itu Dalam perawatan.
   - Data dari v_pasien (RLS hanya mengembalikan pasien dokter ini). Satu query, dikelompokkan di klien.
   - Baris Dalam perawatan: "Terakhir: [chip node] · [chip tindakan + nama] · waktu relatif", siklus,
     kunjungan, tombol "Lanjutkan dari Pxx".
   - Baris Menunggu kontrol: jenis kontrol (P06 = 1 minggu, P07 = 6 bulan) dan tanggal; lewat jadwal
     ditandai sesuai BR-07.
   - Empty state per tab.
2. Aksi
   - Mulai perawatan → RPC mulai_perawatan → /dokter/pasien/:id/perawatan.
   - Lanjutkan / Buka kontrol → /dokter/pasien/:id/perawatan.
   - Lihat hasil → /dokter/pasien/:id/hasil.
3. Refetch data saat jendela kembali fokus (TanStack Query refetchOnWindowFocus), supaya pasien baru
   dari resepsionis muncul tanpa reload. Jangan pakai notifikasi push atau realtime (sistem ini
   solicited advice, SRS C-03).

## Jangan
- Jangan membangun halaman perawatan di prompt ini (placeholder dari prompt 05 tetap).

## Selesai jika
- [ ] drg.andi melihat Budi (baru), Siti (dalam perawatan, terakhir P05 · T04), Ahmad (menunggu kontrol).
- [ ] drg.sinta hanya melihat pasiennya sendiri.
- [ ] Mulai perawatan membuat kasus dan membuka halaman perawatan.
- [ ] Tampilan cocok dengan Figma. Build, lint, typecheck, test lulus.

Pesan commit: "feat(dokter): dashboard pasien"
```
