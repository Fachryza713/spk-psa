# Prompt 07 — Resepsionis: data pasien, daftarkan pasien, pindah dokter

```
Fitur: manajemen data pasien oleh resepsionis.
Prasyarat: prompt 05 selesai.

## Baca dulu
- docs/FSD.md §5 (5.1–5.3), BR-05, BR-06, §11 MSG-10, 22..31
- docs/SRS.md FR-PSN-01..07
- docs/UI-UX-DESIGN-SYSTEM.md §A6.3, §A6.4, §B11.1, §B11.2
- docs/USER-WORKFLOW.md §5.2 dan UC-08
- docs/figma-map.md → frame Data pasien, Daftarkan pasien, dialog Pindahkan dokter (Web)

## Figma
Ambil frame terkait dengan get_design_context + get_screenshot dan ikuti layout-nya.

## Kerjakan

1. /resepsionis/pasien
   - Data dari view v_pasien (status sudah dihitung di database).
   - Filter: cari nama atau no. RM (debounce 200 ms), dokter, status. Nilai filter disimpan di query
     string (?q=&dokter=&status=). Filter dijalankan di query Supabase (ilike / eq), bukan di klien.
   - Kolom sesuai FSD §5.1, urut terdaftar terbaru. Nama + "umur th · JK" di baris kedua.
   - Empty state: belum ada pasien (dengan tombol daftar) vs hasil filter kosong (tombol "Hapus filter").
2. /resepsionis/pasien/baru
   - Form dua kolom (Identitas | Perawatan) sesuai FSD §5.2, validasi V-01..V-09 dengan zod.
   - Kartu pilihan dokter: nama + jumlah pasien aktif.
   - Simpan → insert ke tabel pasien (no_rm dibuat trigger) → /resepsionis/pasien + toast MSG-28
     memakai no_rm hasil insert.
   - Batal dengan form berubah → dialog MSG-29.
   - Pesan error constraint database (misalnya check gigi) dipetakan ke pesan field yang sama.
3. Dialog Pindahkan dokter (FSD §5.3)
   - Info pasien dan dokter sekarang, select dokter tujuan (tanpa dokter sekarang), info MSG-30.
   - Panggil RPC pindah_dokter → toast MSG-31 → invalidasi query.

## Jangan
- Jangan menampilkan atau mengubah data perawatan dari halaman resepsionis.
- Jangan update pasien.dokter_id langsung; selalu lewat RPC pindah_dokter.

## Selesai jika
- [ ] PRD §12 kriteria 3: pasien yang didaftarkan ke drg.andi muncul di data drg.andi, tidak di drg.sinta
      (cek dengan query sebagai dokter; dashboard dibuat di prompt 08).
- [ ] PRD §12 kriteria 4: pindah dokter memindahkan pasien dan tercatat di log_pindah_dokter.
- [ ] Nomor RM berurutan dan unik.
- [ ] Semua validasi menampilkan pesan FSD. Tampilan cocok dengan Figma.
- [ ] Build, lint, typecheck, test lulus.

Pesan commit: "feat(resepsionis): data pasien, pendaftaran, pindah dokter"
```
