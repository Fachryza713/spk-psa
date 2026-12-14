# Peta Figma — SPK PSA

| | |
|---|---|
| File Figma | `SPK PSA — Desain Antarmuka (Web & Mobile)` (salinan) |
| URL yang dipakai | https://www.figma.com/design/s2zTfXzqQLVN59hVgVj1KG/SPK-PSA-%E2%80%94-Desain-Antarmuka--Web---Mobile---Copy---Copy- |
| fileKey | `s2zTfXzqQLVN59hVgVj1KG` |
| File asli | `TeQRaFNm3G2NjqFpUJBojx` (node `5:51`). Tidak bisa dibaca Figma MCP karena hanya akses *can view*. Diperbarui 2026-12-14 setelah review desain; salinan di atas **belum** ikut diperbarui, lihat [Hasil prompt 17](#hasil-prompt-17). |
| Dibuat | 2026-12-07, prompt 00 |
| Cara | `get_metadata` untuk halaman `0:1`, `1:4`, `1:5`; `get_variable_defs` pada node `3:2`, `5:51`, `6:207`, `9:1020`, `10:1745`, `16:2329`, `16:2454`, `16:3157`, `17:5493`, `20:7788` |

Pemetaan frame ke layar memakai **nama frame**. `get_metadata` tidak mengembalikan isi teks, jadi setiap prompt fitur wajib membuka frame-nya dengan `get_design_context` + `get_screenshot` sebelum membangun layar. Node-id di bawah berlaku untuk file salinan di atas. File asli punya node-id berbeda.

Aturan prioritas desain ada di `AGENT.md` §8.

## Ringkasan

| | Jumlah |
|---|---|
| Halaman | 3: `0:1` 01 · Design System, `1:4` 02 · Web (1440), `1:5` 03 · Mobile (390) |
| Frame layar Web (1440 px) | 70, dalam 12 section |
| Frame layar Mobile (390 px) | 67, dalam 6 section |
| Layar FSD §2.1 tanpa frame Web | 0 (route `*` hanya redirect, tidak butuh layar) |
| Keadaan FSD tanpa frame | 12, lihat [Elemen FSD yang tidak ada di Figma](#elemen-fsd-yang-tidak-ada-di-figma) |
| Variabel warna | 21: 20 **sama** dengan token dokumen, 1 tambahan (`color/on-primary`) |
| Variabel tipografi | 11, **beda**: `Code` (berat 700, dokumen 600) dan `Table Header` (12/16 600, dokumen 13/20 500). Tambahan: `Label Strong` |
| Variabel spasi | Tidak ada. Pakai UI-UX-DESIGN-SYSTEM §B4.1 |
| Variabel radius dan bayangan | Sama dengan dokumen |

## Layar FSD §2.1 → frame

| Route | Frame Web utama | Frame Web lain | Frame Mobile | Prompt |
|---|---|---|---|---|
| `/login` | `6:207` Login | `6:299` gagal, `25:20259` kolom kosong, `43:21002` setelah keluar, `43:21098` setelah reset, `43:21194` MSG-50, `43:21298` MSG-51 | `16:3099`, `25:18900`, `43:21699`, `43:21775`, `43:21840`, `43:21905`, `43:21978` | 05 |
| `/admin/users` | `7:254` Manajemen user | `7:422` sheet tambah, `25:20366` semua error, `20:8287` setelah tambah, `7:588` dialog hapus, `7:694` dialog tolak hapus, `20:7875` dialog reset | `17:5038`, `17:5171`, `43:22051`, `43:22192`, `22:15133`, `22:15210`, `25:18963` | 06 |
| `/resepsionis/pasien` | `8:645` Data pasien | `8:1171` dialog pindah, `20:8452` setelah daftar, `25:16989` pencarian kosong, `25:17197` filter dokter | `17:4591`, `17:4913`, `25:19203`, `25:19670` | 07 |
| `/resepsionis/pasien/baru` | `8:907` Daftarkan pasien | `25:20658` semua error, `20:8089` dialog batal | `17:4782`, `43:22343`, `43:22569` | 07 |
| `/dokter` | `9:1020` Dashboard (Pasien baru) | `9:1150`, `9:1265`, `20:8815`, `25:16701`, `25:16838`, `20:8673`, `43:21402`, `43:21552` | `16:3157`, `20:9766`, `20:9890`, `25:19110`, `43:22814`, `43:22945`, `43:23227` | 08 (setelah aksi: 10, guard: 05) |
| `/dokter/pasien/:id/perawatan` | `10:1233` Perawatan P05 | `10:1974` jadwal kontrol, `10:2212` kontrol belum waktunya, `20:7979` dialog akhiri, 26 frame alur Nur Aini, Budi, Siti (total 30 frame) | 30 frame (Nur Aini, Budi, Siti, Ahmad, dialog akhiri) | 09, 10 |
| `/dokter/pasien/:id/rekam-medis` | `16:1999` Rekam medis | `25:17879` tampilan cetak A4 | `17:4047`, `43:23058` kosong | 11 |
| `/dokter/pasien/:id/hasil` | `16:2216` berhasil | `16:2329` gagal, `20:8229` dialog siklus baru | `17:4241`, `22:14965`, `22:15069` | 12 |
| `/pohon-keputusan` | `16:2454` jalur pasien disorot | — | `17:4322` | 13 |
| `/tentang` | `16:2838` Tentang | — | `17:5266` | 14 |
| `/403` | `16:3017` Akses ditolak | — | `25:19627` | 05 |
| `*` | tidak ada di Figma (redirect saja, tanpa layar) | — | — | 05 |
| Kerangka (AppShell, sidebar, topbar, footer) | `5:51` Komponen · Kerangka aplikasi | `20:7802` dialog keluar | `5:268` App Bar, `5:404` Bottom Nav | 01, 05 |

## Frame Web

| Nama frame | node-id | Web/Mobile | Route (FSD §2.1) | Prompt |
|---|---|---|---|---|
| **Autentikasi** | | | | |
| Web / Login | `6:207` | Web | `/login` | 05 |
| Web / Login · Gagal | `6:299` | Web | `/login` (banner MSG-03) | 05 |
| **Admin** | | | | |
| Web / Admin · Manajemen user | `7:254` | Web | `/admin/users` | 06 |
| Web / Admin · Tambah user (sheet, validasi) | `7:422` | Web | `/admin/users` | 06 |
| Web / Admin · Dialog hapus akun | `7:588` | Web | `/admin/users` (dialog MSG-18) | 06 |
| Web / Admin · Dialog tolak hapus dokter | `7:694` | Web | `/admin/users` (dialog MSG-17) | 06 |
| **Resepsionis** | | | | |
| Web / Resepsionis · Data pasien | `8:645` | Web | `/resepsionis/pasien` | 07 |
| Web / Resepsionis · Daftarkan pasien (validasi) | `8:907` | Web | `/resepsionis/pasien/baru` | 07 |
| Web / Resepsionis · Dialog pindahkan dokter | `8:1171` | Web | `/resepsionis/pasien` (dialog pindah, MSG-30) | 07 |
| **Dokter gigi PSA · Dashboard** | | | | |
| Web / Dokter · Dashboard (Pasien baru) | `9:1020` | Web | `/dokter` | 08 |
| Web / Dokter · Dashboard (Dalam perawatan) | `9:1150` | Web | `/dokter` | 08 |
| Web / Dokter · Dashboard (Menunggu kontrol) | `9:1265` | Web | `/dokter` | 08 |
| **Dokter gigi PSA · Petunjuk perawatan** | | | | |
| Web / Dokter · Perawatan P05 (pemeriksaan) | `10:1233` | Web | `/dokter/pasien/:id/perawatan` | 09, 10 |
| Web / Dokter · Perawatan jadwal kontrol (R09) | `10:1974` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Dokter · Perawatan kontrol belum waktunya (P07) | `10:2212` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| **Dokter gigi PSA · Rekam medis & hasil akhir** | | | | |
| Web / Dokter · Rekam medis | `16:1999` | Web | `/dokter/pasien/:id/rekam-medis` | 11 |
| Web / Dokter · Hasil akhir (berhasil) | `16:2216` | Web | `/dokter/pasien/:id/hasil` | 12 |
| Web / Dokter · Hasil akhir (gagal) | `16:2329` | Web | `/dokter/pasien/:id/hasil` | 12 |
| **Umum · Pohon keputusan, Tentang, 403** | | | | |
| Web / Umum · Pohon keputusan (jalur pasien disorot) | `16:2454` | Web | `/pohon-keputusan` | 13 |
| Web / Umum · Tentang | `16:2838` | Web | `/tentang` | 14 |
| Web / Umum · 403 Akses ditolak | `16:3017` | Web | `/403` | 05 |
| **Dokter gigi PSA · Alur pasien baru (Nur Aini, skenario demo)** | | | | |
| Web / Nur Aini · 1 P01 pemeriksaan | `18:5670` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 2 P02 pemeriksaan | `18:5878` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 3 P03 pemeriksaan | `18:6101` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 5 P03 cek ulang | `18:6333` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 7 Rekomendasi T03 (R08) | `18:6574` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 8 P03 cek ulang kedua | `18:6802` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 9 P04 semua negatif | `18:7045` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 10 P05 multikunjungan | `18:7303` | Web | `/dokter/pasien/:id/perawatan` | 09, 10 |
| Web / Nur Aini · 11 Rekomendasi T04 (R10) | `18:7558` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Nur Aini · 4 Rekomendasi T03 (R06) | `10:1745` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Nur Aini · 6 P04 palpasi positif | `10:1489` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| **Dialog & keadaan setelah aksi** | | | | |
| Web / Dialog · Keluar | `20:7802` | Web | semua route setelah login (sidebar, MSG-04) | 05 |
| Web / Dialog · Reset data demo | `20:7875` | Web | `/admin/users` (dialog MSG-20) | 06 |
| Web / Dialog · Akhiri kunjungan | `20:7979` | Web | `/dokter/pasien/:id/perawatan` (dialog MSG-38) | 10 |
| Web / Dialog · Batalkan pendaftaran | `20:8089` | Web | `/resepsionis/pasien/baru` (dialog MSG-29) | 07 |
| Web / Dialog · Mulai siklus baru | `20:8229` | Web | `/dokter/pasien/:id/hasil` (dialog MSG-42) | 12 |
| Web / Admin · Manajemen user (setelah tambah) | `20:8287` | Web | `/admin/users` (toast MSG-16) | 06 |
| Web / Resepsionis · Data pasien (setelah daftar) | `20:8452` | Web | `/resepsionis/pasien` (toast MSG-28) | 07 |
| Web / Dokter · Dashboard (setelah akhiri kunjungan) | `20:8673` | Web | `/dokter` (toast MSG-39) | 10 |
| Web / Dokter · Dashboard (Selesai, kosong) | `20:8815` | Web | `/dokter` | 08 |
| Web / Dokter · Perawatan P07 kontrol 6 bulan | `20:8953` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| **Dokter gigi PSA · Cabang aturan lain (T01, T02, R11, T05, MSG-32)** | | | | |
| Web / Budi · 1 P01 kotor | `22:11685` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 2 Rekomendasi T01 (R02) | `22:11895` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 3 P01 cek ulang | `22:12103` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 4 P02 sakit | `22:12326` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 5 Rekomendasi T02 (R04) | `22:12558` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 6 P02 cek ulang | `22:12784` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Budi · 7 P03 belum diisi (tombol nonaktif) | `22:13025` | Web | `/dokter/pasien/:id/perawatan` | 09 |
| Web / Siti · P06 kontrol 1 minggu | `22:13265` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Siti · Jadwal kontrol 6 bulan (R11) | `22:13517` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Siti · P06 sakit | `22:13751` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Siti · Rekomendasi T05 (R12) | `22:14003` | Web | `/dokter/pasien/:id/perawatan` | 09, 10 |
| Web / Siti · P01 siklus 2 | `22:14238` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Nur Aini · 10b P05 sekali, belum selesai | `22:14458` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| Web / Nur Aini · 11b Rekomendasi T04 + jalur diubah (MSG-32) | `22:14683` | Web | `/dokter/pasien/:id/perawatan` | 10 |
| **Keadaan tambahan · Selesai, jadwal terlewat, pencarian, cetak** | | | | |
| Web / Dokter · Dashboard (Selesai, setelah Ahmad berhasil) | `25:16701` | Web | `/dokter` | 08 |
| Web / Dokter · Dashboard (Menunggu kontrol, jadwal terlewat) | `25:16838` | Web | `/dokter` | 08 |
| Web / Resepsionis · Data pasien (pencarian tidak ditemukan) | `25:16989` | Web | `/resepsionis/pasien` | 07 |
| Web / Resepsionis · Data pasien (filter drg. Sinta) | `25:17197` | Web | `/resepsionis/pasien` | 07 |
| Web / Dokter · Rekam medis (tampilan cetak A4) | `25:17879` | Web | `/dokter/pasien/:id/rekam-medis` | 11 |
| **Validasi & pesan sistem (katalog pesan FSD §11)** | | | | |
| Web / Login · Kolom kosong (MSG-01, MSG-02) | `25:20259` | Web | `/login` | 05 |
| Web / Admin · Tambah user (semua kolom error) | `25:20366` | Web | `/admin/users` | 06 |
| Web / Resepsionis · Daftarkan pasien (semua kolom error) | `25:20658` | Web | `/resepsionis/pasien/baru` | 07 |
| Web / Login · Setelah keluar (MSG-05) | `43:21002` | Web | `/login` (toast MSG-05) | 05 |
| Web / Login · Setelah reset data demo (MSG-21) | `43:21098` | Web | `/login` (toast MSG-21) | 06 |
| Web / Login · Data tersimpan rusak (MSG-50) | `43:21194` | Web | `/login` (toast MSG-50/51, FSD §2.4 — lihat catatan) | — (05 jika dipakai) |
| Web / Login · Versi data berubah (MSG-51) | `43:21298` | Web | `/login` (toast MSG-50/51, FSD §2.4 — lihat catatan) | — (05 jika dipakai) |
| Web / Dokter · Dashboard setelah jadwal kontrol (MSG-37) | `43:21402` | Web | `/dokter` (toast MSG-37) | 10 |
| Web / Dokter · Pasien tidak ditemukan (MSG-40) | `43:21552` | Web | `/dokter` (guard, toast MSG-40) | 05 |

## Frame Mobile

Semua frame Mobile dikerjakan di prompt 15 (opsional). Kolom Prompt menyebut prompt fitur Web pasangannya.

| Nama frame | node-id | Web/Mobile | Route (FSD §2.1) | Prompt |
|---|---|---|---|---|
| **Mobile · Login & Dokter gigi PSA** | | | | |
| Mobile / Login | `16:3099` | Mobile | `/login` | 15 (fitur 05) |
| Mobile / Dokter · Dashboard | `16:3157` | Mobile | `/dokter` | 15 (fitur 08) |
| Mobile / Dokter · Perawatan P03 (pemeriksaan) | `16:3280` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Dokter · Perawatan rekomendasi T03 | `16:3363` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Dokter · Perawatan jadwal kontrol (R09) | `17:3958` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Dokter · Rekam medis | `17:4047` | Mobile | `/dokter/pasien/:id/rekam-medis` | 15 (fitur 11) |
| Mobile / Dokter · Hasil akhir (berhasil) | `17:4241` | Mobile | `/dokter/pasien/:id/hasil` | 15 (fitur 12) |
| Mobile / Umum · Pohon keputusan | `17:4322` | Mobile | `/pohon-keputusan` | 15 (fitur 13) |
| Mobile / Nur Aini · P01 pemeriksaan | `20:10711` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Nur Aini · P02 pemeriksaan | `20:10792` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| **Mobile · Resepsionis, Admin & Umum** | | | | |
| Mobile / Resepsionis · Data pasien | `17:4591` | Mobile | `/resepsionis/pasien` | 15 (fitur 07) |
| Mobile / Resepsionis · Daftarkan pasien (validasi) | `17:4782` | Mobile | `/resepsionis/pasien/baru` | 15 (fitur 07) |
| Mobile / Resepsionis · Pindahkan dokter (sheet) | `17:4913` | Mobile | `/resepsionis/pasien` (dialog pindah, MSG-30) | 15 (fitur 07) |
| Mobile / Admin · Manajemen user | `17:5038` | Mobile | `/admin/users` | 15 (fitur 06) |
| Mobile / Admin · Tambah user (validasi) | `17:5171` | Mobile | `/admin/users` | 15 (fitur 06) |
| Mobile / Umum · Tentang | `17:5266` | Mobile | `/tentang` | 15 (fitur 14) |
| **Mobile · Alur lanjutan dokter (P03 ulang → T04, Siti, Ahmad)** | | | | |
| Mobile / Dokter · Dashboard (Dalam perawatan) | `20:9766` | Mobile | `/dokter` | 15 (fitur 08) |
| Mobile / Dokter · Dashboard (Menunggu kontrol) | `20:9890` | Mobile | `/dokter` | 15 (fitur 08) |
| Mobile / Nur Aini · P03 cek ulang | `20:9986` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Nur Aini · P04 perkusi, palpasi, mobilitas | `20:10073` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Nur Aini · P05 multikunjungan | `20:10162` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09, 10) |
| Mobile / Nur Aini · Rekomendasi T04 | `20:10250` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Dialog · Akhiri kunjungan | `20:10340` | Mobile | `/dokter/pasien/:id/perawatan` (dialog MSG-38) | 15 (fitur 10) |
| Mobile / Siti · P05 selesai diisi | `20:10401` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09, 10) |
| Mobile / Ahmad · Kontrol belum waktunya | `20:10490` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Ahmad · P07 kontrol 6 bulan | `20:10561` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| **Mobile · Status lain (hasil gagal, hapus user, keluar)** | | | | |
| Mobile / Dokter · Hasil akhir (gagal) | `22:14965` | Mobile | `/dokter/pasien/:id/hasil` | 15 (fitur 12) |
| Mobile / Dialog · Mulai siklus baru | `22:15069` | Mobile | `/dokter/pasien/:id/hasil` (dialog MSG-42) | 15 (fitur 12) |
| Mobile / Admin · Dialog hapus akun | `22:15133` | Mobile | `/admin/users` (dialog MSG-18) | 15 (fitur 06) |
| Mobile / Admin · Dialog tolak hapus dokter | `22:15210` | Mobile | `/admin/users` (dialog MSG-17) | 15 (fitur 06) |
| Mobile / Dialog · Keluar | `22:15285` | Mobile | semua route setelah login (sidebar, MSG-04) | 15 (fitur 05) |
| **Mobile · Cabang aturan lain (Budi T01/T02, Siti P06/R11/R12) & keadaan tambahan** | | | | |
| Mobile / Budi · 1 P01 kotor | `25:18095` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Budi · 2 Rekomendasi T01 (R02) | `25:18181` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Budi · 3 P02 sakit | `25:18259` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Budi · 4 Rekomendasi T02 (R04) | `25:18344` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Siti · P06 kontrol 1 minggu (tidak sakit) | `25:18438` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Siti · P06 sakit | `25:18522` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Siti · Jadwal kontrol 6 bulan (R11) | `25:18617` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Siti · Rekomendasi T05 (R12) | `25:18703` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09, 10) |
| Mobile / Siti · P01 siklus 2 | `25:18781` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Login · Gagal | `25:18900` | Mobile | `/login` (banner MSG-03) | 15 (fitur 05) |
| Mobile / Admin · Dialog reset data demo | `25:18963` | Mobile | `/admin/users` (dialog MSG-20) | 15 (fitur 06) |
| Mobile / Dokter · Dashboard (Selesai) | `25:19110` | Mobile | `/dokter` | 15 (fitur 08) |
| Mobile / Resepsionis · Data pasien (pencarian tidak ditemukan) | `25:19203` | Mobile | `/resepsionis/pasien` | 15 (fitur 07) |
| Mobile / Nur Aini · P04 palpasi positif | `25:19389` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Nur Aini · Rekomendasi T03 (R08) | `25:19471` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Nur Aini · P03 cek ulang kedua | `25:19546` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Umum · 403 Akses ditolak | `25:19627` | Mobile | `/403` | 15 (fitur 05) |
| Mobile / Resepsionis · Data pasien (setelah daftar) | `25:19670` | Mobile | `/resepsionis/pasien` (toast MSG-28) | 15 (fitur 07) |
| Mobile / Budi · 2b P01 cek ulang (bersih) | `25:19889` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Budi · 5 P02 cek ulang (tidak sakit) | `25:19994` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| Mobile / Budi · 6 P03 belum diisi (tombol nonaktif) | `25:20090` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 09) |
| **Mobile · Validasi & pesan sistem (katalog pesan FSD §11)** | | | | |
| Mobile / Login · Kolom kosong (MSG-01, MSG-02) | `43:21699` | Mobile | `/login` | 15 (fitur 05) |
| Mobile / Login · Setelah keluar (MSG-05) | `43:21775` | Mobile | `/login` (toast MSG-05) | 15 (fitur 05) |
| Mobile / Login · Setelah reset data demo (MSG-21) | `43:21840` | Mobile | `/login` (toast MSG-21) | 15 (fitur 06) |
| Mobile / Login · Data tersimpan rusak (MSG-50) | `43:21905` | Mobile | `/login` (toast MSG-50/51, FSD §2.4 — lihat catatan) | 15 (—, lihat catatan) |
| Mobile / Login · Versi data berubah (MSG-51) | `43:21978` | Mobile | `/login` (toast MSG-50/51, FSD §2.4 — lihat catatan) | 15 (—, lihat catatan) |
| Mobile / Admin · Tambah user (semua kolom error) | `43:22051` | Mobile | `/admin/users` | 15 (fitur 06) |
| Mobile / Admin · Manajemen user (setelah tambah, MSG-16) | `43:22192` | Mobile | `/admin/users` (toast MSG-16) | 15 (fitur 06) |
| Mobile / Resepsionis · Daftarkan pasien (semua kolom error) | `43:22343` | Mobile | `/resepsionis/pasien/baru` | 15 (fitur 07) |
| Mobile / Dialog · Batalkan pendaftaran (MSG-29) | `43:22569` | Mobile | `/resepsionis/pasien/baru` (dialog MSG-29) | 15 (fitur 07) |
| Mobile / Nur Aini · P05 sekali, belum selesai | `43:22627` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Nur Aini · Rekomendasi T04 + jalur diubah (MSG-32) | `43:22713` | Mobile | `/dokter/pasien/:id/perawatan` | 15 (fitur 10) |
| Mobile / Dokter · Dashboard setelah akhiri kunjungan (MSG-39) | `43:22814` | Mobile | `/dokter` (toast MSG-39) | 15 (fitur 10) |
| Mobile / Dokter · Dashboard setelah jadwal kontrol (MSG-37) | `43:22945` | Mobile | `/dokter` (toast MSG-37) | 15 (fitur 10) |
| Mobile / Dokter · Rekam medis kosong (MSG-41) | `43:23058` | Mobile | `/dokter/pasien/:id/rekam-medis` | 15 (fitur 11) |
| Mobile / Dokter · Pasien tidak ditemukan (MSG-40) | `43:23227` | Mobile | `/dokter` (guard, toast MSG-40) | 15 (fitur 05) |

## Halaman Design System (`0:1`)

| Frame / komponen Figma | node-id | Padanan di kode | Prompt |
|---|---|---|---|
| Ikon (Lucide, stroke 1.75) | `2:2` | `lucide-react`, `strokeWidth={1.75}` | 01 |
| Button (primary/secondary/danger/ghost × md/sm) | `3:43` | `components/ui/Button` | 01 |
| Chip Kode (P/T/R) | `3:50` | `components/ui/CodeChip` | 01 |
| Badge Status (Baru, Dalam perawatan, Menunggu kontrol, Berhasil, Gagal, **Netral**) | `3:83` | `components/ui/StatusBadge` | 01 |
| Input (Default, Fokus, Error, Nonaktif) | `3:128` | `components/ui/Input`, `Field` | 01 |
| Toast (Sukses, Error, Info) | `3:155` | `components/ui/Toast` | 01 |
| Radio Card (Default, Terpilih) | `4:45` | `components/ui/RadioCard` | 01 |
| Radio Group (Horizontal/Vertikal × Pertama/Kedua/Kosong) | `20:11399` | `components/ui/RadioCardGroup` | 01 |
| Segmented (Kiri, Kanan) | `4:56` | `components/ui/Segmented` | 01 |
| Nav Item (Default, Aktif) | `4:71` | `components/layout/Sidebar` | 01 |
| Stepper Item (Selesai, Aktif, Belum) | `4:93` | `components/perawatan/Stepper` | 09 |
| Tab (Default, Aktif) | `4:98` | `components/ui/Tabs` | 01 |
| Stat Card (Default, Aktif) | `4:107` | `components/ui/StatCard` | 01 |
| Tab Bar Item (mobile) | `4:124` | navigasi bawah mobile | 15 |
| Sidebar | `5:52` | `components/layout/Sidebar` | 01 |
| Topbar | `5:252` | `components/layout/Topbar` | 01 |
| Footer disclaimer | `5:255` | `components/layout/AppShell` | 01 |
| Status Bar (mobile) | `5:261` | tidak dibuat (bagian perangkat) | — |
| App Bar (mobile), Bottom Nav (mobile) | `5:268`, `5:281` | navigasi mobile | 15 |
| Panduan untuk tim | `17:5493` | bukan layar, acuan tim | — |
| Dokumentasi · ERD (desain basis data) | `23:15743` | acuan skema | 02 |
| Dokumentasi · Model sistem | `23:16114` | acuan arsitektur | — |
| Poster · SPK PSA (A2) | `23:16251` | bukan layar | — |

Komponen yang **tidak** ada sebagai komponen library di Figma, tetapi muncul di dalam frame layar. Bangun dengan mengikuti frame acuan ini:

| Komponen (UI-UX-DESIGN-SYSTEM §B10) | Frame acuan |
|---|---|
| Dialog | `20:7802` Keluar, `7:588` hapus akun (varian danger) |
| Sheet | `7:422` Tambah user |
| Table | `7:254` Manajemen user, `8:645` Data pasien |
| Select (filter) | `8:645`, `25:17197` |
| Textarea | `8:907` Daftarkan pasien |
| Banner | `6:299` Login gagal (error), `22:14683` MSG-32 (info) |
| EmptyState | `20:8815` tab Selesai kosong, `25:16989` pencarian kosong |
| Card | `10:1233` kartu pemeriksaan |
| HeaderPasien | `10:1233` |
| KartuRekomendasi | `10:1745` T03 (R06), `18:7558` T04 |
| KartuJadwalKontrol | `10:1974` |
| Timeline | `16:1999` |
| Tooltip | tidak ada. Ikuti Toast Info `3:146` (warna dan radius), ukuran teks `Caption`. Hasil prompt 01: `surface`, border `border`, radius `md`, `shadow-overlay`, teks `Caption` `ink` |
| Spinner / skeleton loading (data Supabase) | tidak ada. Pakai `color/surface-muted` dengan bentuk kartu/baris tabel. Prompt 01 membuat `Spinner` kecil (ikon `loader-circle` 16/20 px, `ink-muted`, `role="status"`); skeleton dibuat di prompt fitur jika perlu |

## Variabel Figma vs token dokumen

Sumber pembanding: `docs/UI-UX-DESIGN-SYSTEM.md` §B2–B5. Kolom **Status**: ✓ sama, **BEDA** berbeda, **BARU** hanya ada di Figma, **—** tidak ada di Figma.

### Warna (§B2.2)

| Variabel Figma | Nilai Figma | Token dokumen | Nilai dokumen | Status |
|---|---|---|---|---|
| `color/bg` | `#F6F8F8` | `--bg` | `#F6F8F8` | ✓ |
| `color/surface` | `#FFFFFF` | `--surface` | `#FFFFFF` | ✓ |
| `color/surface-muted` | `#EEF3F2` | `--surface-muted` | `#EEF3F2` | ✓ |
| `color/border` | `#D9E2E0` | `--border` | `#D9E2E0` | ✓ |
| `color/border-strong` | `#869592` | `--border-strong` | `#869592` | ✓ |
| `color/ink` | `#13201E` | `--ink` | `#13201E` | ✓ |
| `color/ink-muted` | `#5A6B68` | `--ink-muted` | `#5A6B68` | ✓ |
| `color/ink-subtle` | `#647471` | `--ink-subtle` | `#647471` | ✓ |
| `color/primary` | `#0E7C74` | `--primary` | `#0E7C74` | ✓ |
| `color/primary-strong` | `#0A635D` | `--primary-strong` | `#0A635D` | ✓ |
| `color/primary-soft` | `#E3F2F0` | `--primary-soft` | `#E3F2F0` | ✓ |
| `color/on-primary` | `#FFFFFF` | (teks putih di §B10.1, §B10.5) | `#FFFFFF` | **BARU** |
| `color/action` | `#B45F06` | `--action` | `#B45F06` | ✓ |
| `color/action-strong` | `#8F4A04` | `--action-strong` | `#8F4A04` | ✓ |
| `color/action-soft` | `#FDF1E2` | `--action-soft` | `#FDF1E2` | ✓ |
| `color/success` | `#1F7A3F` | `--success` | `#1F7A3F` | ✓ |
| `color/success-soft` | `#E4F4E9` | `--success-soft` | `#E4F4E9` | ✓ |
| `color/danger` | `#B42318` | `--danger` | `#B42318` | ✓ |
| `color/danger-soft` | `#FDECEA` | `--danger-soft` | `#FDECEA` | ✓ |
| `color/info` | `#2563A8` | `--info` | `#2563A8` | ✓ |
| `color/info-soft` | `#E7EFF9` | `--info-soft` | `#E7EFF9` | ✓ |

Primitive §B2.1 (`--teal-600` dan seterusnya) tidak ada sebagai variabel di Figma. Nilainya sama, jadi struktur primitive → semantic di §B9.1 tetap dipakai.

### Tipografi (§B3)

| Style Figma | Nilai Figma | Token dokumen | Nilai dokumen | Status |
|---|---|---|---|---|
| `Display` | Plus Jakarta Sans 24/32, 700 | `text-display` | 24/32, 700 | ✓ |
| `Title` | Plus Jakarta Sans 20/28, 600 | `text-title` | 20/28, 600 | ✓ |
| `Heading` | Plus Jakarta Sans 16/24, 600 | `text-heading` | 16/24, 600 | ✓ |
| `Body` | Plus Jakarta Sans 15/24, 400 | `text-body` | 15/24, 400 | ✓ |
| `Body Strong` | Plus Jakarta Sans 15/24, 600 | `text-body-strong` | 15/24, 600 | ✓ |
| `Label` | Plus Jakarta Sans 13/20, 500 | `text-label` | 13/20, 500 | ✓ |
| `Label Strong` | Plus Jakarta Sans 13/20, 600 | (tombol `sm` 13 px 600 di §B10.1) | — | **BARU** |
| `Caption` | Plus Jakarta Sans 12/16, 400 | `text-caption` | 12/16, 400 | ✓ |
| `Stat` | Plus Jakarta Sans 32/40, 700 | `text-stat` | 32/40, 700 | ✓ |
| `Code` | JetBrains Mono 13/20, **700** (Bold) | `text-code` | 13/20, **600** | **BEDA** |
| `Table Header` | Plus Jakarta Sans **12/16, 600**, letter-spacing 2 | header tabel = `text-label` huruf besar, 0.02em (§B3, §B10.10) | **13/20, 500**, 0.02em | **BEDA** |

### Spasi (§B4.1)

Tidak ada variabel spasi di Figma. Pakai skala dokumen: 4, 8, 12, 16, 24, 32, 48 px. Ukuran layout §B4.2 (sidebar 240 px, topbar 64 px, dan seterusnya) dicek per layar lewat `get_design_context`.

### Radius, border, bayangan (§B5)

| Variabel Figma | Nilai Figma | Token dokumen | Nilai dokumen | Status |
|---|---|---|---|---|
| `radius/sm` | 6 | `radius-sm` | 6 px | ✓ |
| `radius/md` | 10 | `radius-md` | 10 px | ✓ |
| `radius/full` | 999 | `radius-full` | 999 px | ✓ |
| `shadow/card` | `0 1 2 #13201E0F`, `0 1 1 #13201E0A` | `shadow-card` | `0 1px 2px rgba(19,32,30,.06), 0 1px 1px rgba(19,32,30,.04)` | ✓ (0x0F = .06, 0x0A = .04) |
| `shadow/overlay` | `0 12 32 #13201E2E` | `shadow-overlay` | `0 12px 32px rgba(19,32,30,.18)` | ✓ (0x2E = .18) |
| — | — | `border-width`, `border-accent`, `focus-ring` | 1 px, 4 px, ring 2+2 px | — (pakai dokumen) |

Motion (§B6) dan z-index (§B8) tidak ada di Figma. Pakai dokumen.

### Keputusan token untuk prompt 01

Sesuai aturan prioritas di `AGENT.md` §8 (pakai nilai Figma, kecuali kontras turun):

1. **`Code` → 700.** Font kode memakai JetBrains Mono 700. URL Google Fonts di §B9.1 hanya memuat `wght@600`, jadi ganti menjadi `wght@700`. Kontras tidak terpengaruh.
2. **`Table Header` → 12/16, 600, huruf besar.** Letter-spacing `2` dari `get_variable_defs` belum jelas satuannya (px atau %). Cek di `get_design_context` frame `7:254`, lalu catat hasilnya di sini. Kontras tetap memakai `--ink-muted` di `--surface-muted` (5.01:1).
   *Prompt 01:* frame `7:254` belum bisa dibuka (batas panggilan Figma MCP, lihat [Hasil prompt 01](#hasil-prompt-01)). Dipakai **2 % = 0.02em**, sama dengan dokumen §B3. Cek ulang di prompt 06.
3. **`--on-primary: #FFFFFF`** ditambahkan sebagai token semantic untuk teks/ikon di atas `--primary`, `--action`, dan `--danger`.
4. **`text-label-strong`** (13/20, 600) ditambahkan ke `tailwind.config.ts`.

### Cek kontras

Semua nilai warna Figma sama dengan dokumen, jadi tabel §B2.4 tetap berlaku. Rasio dihitung ulang dengan rumus WCAG 2.1 dan hasilnya cocok. Belum ada token yang perlu diganti ke varian `-strong`.

Dua pasangan baru ditemukan saat menghitung ulang. Keduanya tidak tercantum di §B2.4:

| Pasangan | Rasio | Syarat | Tindakan |
|---|---|---|---|
| `--ink-subtle` di `--surface-muted` | 4.38 | 4.5 | Hanya boleh untuk teks kontrol nonaktif (§B10.2; WCAG 1.4.3 mengecualikan kontrol nonaktif). Teks aktif di atas `--surface-muted` (header tabel, baris hover, segmented) memakai `--ink-muted` (5.01) atau `--ink`. |
| `--border-strong` di `--bg` | 2.93 | 3.0 | Input, select, dan RadioCard yang diletakkan langsung di latar halaman (`--bg`) gagal 3:1. Letakkan kontrol di atas `--surface` (kartu), atau beri latar `--surface` pada baris filter. Cek baris filter `8:645` di prompt 07. |

Pasangan terlarang dari §B2.4 tetap berlaku: `--primary` di `--primary-soft` (4.39), `--action` di `--action-soft` (4.12), `--primary-soft` di `--primary` (4.39), `--border` sebagai border input (1.32). Setiap prompt fitur yang menemukan pasangan ini di frame Figma wajib mengganti ke varian `-strong` lalu mencatatnya di tabel berikut.

| Layar / frame | Elemen | Pasangan di Figma | Diganti dengan | Prompt |
|---|---|---|---|---|
| Semua (komponen `Button`) | Hover tombol `ghost` | `--primary` di `--primary-soft` (4.39) | Teks hover `--primary-strong` (6.17) | 01 |

## Elemen FSD yang tidak ada di Figma

Ikuti komponen Figma yang paling mirip (aturan `AGENT.md` §8). Catat hasil akhirnya di sini saat prompt fitur dikerjakan.

| Elemen FSD | Sumber | Frame acuan terdekat | Prompt |
|---|---|---|---|
| Route `*` (redirect) | FSD §2.1 | Tidak butuh layar. Hasil prompt 05: `/` dan route tak dikenal → halaman awal peran, atau `/login` | 05 |
| Rekam medis kosong (MSG-41) versi Web | FSD §9.1 | Mobile `43:23058` + layout Web `16:1999` + EmptyState `20:8815` | 11 |
| Data pasien kosong ("Belum ada pasien terdaftar") | DESIGN.md §8 | `25:16989` pencarian kosong | 07 |
| Daftar user kosong ("Belum ada user selain admin") | DESIGN.md §8 | `25:16989` | 06 |
| Tab dashboard kosong: Pasien baru, Dalam perawatan, Menunggu kontrol | FSD §6.2, DESIGN.md §8 | `20:8815` tab Selesai kosong | 08 |
| Kontrol belum waktunya untuk P06 (1 minggu) | FSD §7.4 | `10:2212` (versi P07) | 10 |
| Kartu jadwal kontrol dengan error MSG-36 | FSD §7.7 | `10:1974` + Input State=Error `3:104` | 10 |
| Popover detail entri saat klik tahap selesai di stepper | UI-UX §B10.16 | "Langkah terakhir" di `10:1233` | 09 |
| Toast MSG-19 (hapus user), MSG-31 (pindah dokter), MSG-35 (lanjut tahap) | FSD §11 | Toast `3:129` dengan posisi seperti `20:8287` | 06, 07, 09 |
| Toast error teknis basis pengetahuan (UC-11 E1) dan error RPC Supabase | USER-WORKFLOW §9, prompt 02 | Toast Error `3:137` | 09 |
| Pohon keputusan tanpa sorotan (dibuka dari menu) | FSD §2.1, DESIGN.md §5.7 | `16:2454` tanpa efek redup | 13 |
| Sidebar mode ikon saja 72 px (1024–1279 px) dan pesan "Gunakan layar minimal 1024 px" | UI-UX §B4.2–B4.3 | Nav Item `4:57`/`4:64` tanpa label + tooltip. Semua frame Web berukuran 1440 px. Hasil prompt 01: item 40 × 40 px, label `sr-only` + tooltip kanan; badge peran disembunyikan (peran tetap tampil di topbar); pesan < 1024 px berupa strip `info-soft` di atas topbar, aplikasi `min-width` 1024 px | 01 |

## Frame Figma yang tidak ada di FSD

| Frame | node-id | Catatan |
|---|---|---|
| Semua frame Mobile (67) | halaman `1:5` | FSD dan UI-UX §B4.3 menetapkan lebar minimum 1024 px. Dipakai di prompt 15 (opsional). |
| Login · Data tersimpan rusak (MSG-50), Versi data berubah (MSG-51) | `43:21194`, `43:21298`, `43:21905`, `43:21978` | Berasal dari FSD §2.4 (localStorage), yang diganti Supabase (AGENT.md §12). **Diputuskan di prompt 05: tidak dipakai.** Data tidak lagi disimpan di localStorage, jadi tidak ada data rusak atau versi data lokal. |
| Panel brand login: daftar "Alur pemeriksaan" P01–P07 | `6:216` (di dalam `6:207`) | Tidak ada di wireframe §A6.1 maupun FSD §3.1. Ikuti Figma (layout dan gaya visual). |
| Badge Status = Netral | `3:81` | Tidak ada di §B2.3. Deskripsi komponen Figma: "Netral untuk badge peran". Prompt 01: `Badge tone="neutral"` untuk badge peran di sidebar. |
| Tab Bar Item, App Bar, Bottom Nav, Status Bar (mobile) | `4:124`, `5:268`, `5:281`, `5:261` | Khusus mobile (prompt 15). Status Bar adalah bagian perangkat, tidak dibuat. |
| Dokumentasi · Model sistem | `23:16114` | Kolom "Arsitektur (berjalan penuh di browser)" sudah tidak sesuai setelah pindah ke Supabase. |
| Dokumentasi · ERD | `23:15743` | Menggambar entitas Pemeriksaan, Aturan, Tindakan sebagai tabel. Basis pengetahuan tetap di `src/knowledge` (AGENT.md §4), bukan tabel database (prompt 02). |
| Panduan untuk tim, Poster A2, Ikon | `17:5493`, `23:16251`, `2:2` | Bukan layar aplikasi. |
| Web / Admin · Dialog reset data demo, Login setelah reset (MSG-21) | `20:7875`, `43:21098` | Ada di FSD §4.4, tetapi mekanismenya berubah: reset tidak lagi menghapus localStorage. Reset lewat Edge Function (prompt 06). Tampilan tetap ikuti Figma. |

## Hasil prompt 01

Tanggal 2026-12-10. Komponen ada di `src/components/ui` dan `src/components/layout`, dibandingkan di `/_ui` (hanya mode pengembangan) dan `/_ui/app-shell`.

### Sumber Figma yang terbaca

Figma MCP paket Starter berhenti memberi akses setelah beberapa panggilan (pesan "tool call limit on the Starter plan"). Yang sempat terbaca:

| Panggilan | Node | Hasil |
|---|---|---|
| `get_variable_defs` | `5:51` | Sama dengan tabel variabel di atas (warna, tipografi, radius) |
| `get_metadata` | `0:1` | Ukuran semua komponen library (dipakai untuk ukuran di bawah) |
| `get_design_context` | `3:43` Button, `3:50` Chip Kode, `3:83` Badge Status, `3:128` Input | Kode acuan + screenshot, diikuti persis |

Belum terbaca: Toast `3:155`, Radio Card `4:45`, Radio Group `20:11399`, Segmented `4:56`, Nav Item `4:71`, Tab `4:98`, Stat Card `4:107`, Sidebar `5:52`, Topbar `5:252`, Footer `5:255`, dan frame dashboard `9:1020`. Komponen ini dibangun dari ukuran `get_metadata` + UI-UX-DESIGN-SYSTEM §B10. **Bandingkan ulang dengan Figma** saat kuota MCP tersedia (atau buka `/_ui` berdampingan dengan file Figma).

Ukuran dari `get_metadata` yang dipakai: Toast 360 × 48, Radio Card 280 × 76 (terpilih 78), Radio Group vertikal 2 kartu = 162 (jarak 8), Segmented 240 × 40, Nav Item 208 × 40, Stat Card 240 × 98 (aktif 100), Sidebar 240 × 900, Topbar 1200 × 64, Footer 1200 × 48.

### Perbedaan yang sengaja dipertahankan

| Komponen | Figma | Kode | Alasan |
|---|---|---|---|
| Input fokus, RadioCard terpilih, StatCard aktif | Border 2 px (tinggi bertambah 2 px: 76 → 78, 98 → 100) | Border 1 px + inset shadow 1 px (`shadow-inset-primary`) | Tampilan sama, tetapi layout tidak bergeser saat memilih |
| Tombol `ghost` hover | (tidak ada state hover di Figma) | Teks `primary-strong` di `primary-soft` | `primary` di `primary-soft` 4.39:1 |
| Fokus keyboard tombol, tab, kartu | (tidak ada state fokus di Figma kecuali Input) | `focus-ring` 2 px `surface` + 2 px `primary` (§B5) | Wajib terlihat (§B13). Input mengikuti state Fokus Figma (border primary 2 px) |
| Label StatusBadge | "Berhasil", "Gagal" | Sama dengan Figma | DESIGN.md §3.2 menulis "PSA berhasil"/"PSA gagal"; Figma menang untuk tampilan |
| Chip `R` | Border `border-strong` (tinggi 26) | Sama dengan Figma | DESIGN.md §3.1 menulis `--border`; `--border` hanya 1.32:1 |
| Ikon | SVG Lucide dari Figma | `lucide-react` `strokeWidth={1.75}` | Pustaka ikon yang sama (frame `2:2`), tidak perlu mengunduh aset |
| Logo sidebar | Belum terbaca | Kotak 32 px `primary` berisi "P" (mono) | Placeholder; samakan dengan `5:52` saat bisa dibuka |
| Topbar kanan | Belum terbaca | Nama user (`Label Strong`) + badge peran netral (sejak prompt 05; prompt 01: teks `Caption`) + avatar inisial | Peran tetap terlihat saat sidebar mode ikon; prompt 05 meminta badge peran |

## Hasil prompt 05

Tanggal 2026-12-10. Login, 403, dialog Keluar, dan guard route.

### Sumber Figma

Figma MCP masih terkena batas panggilan paket Starter (`get_screenshot` `6:207` ditolak). **Tidak ada frame prompt 05 yang terbaca.** Atas pilihan pemilik proyek, layar dibangun dari UI-UX-DESIGN-SYSTEM §A6.1, DESIGN.md §5.1, FSD §3, catatan peta ini (panel merek `6:216`), dan komponen `src/components/ui` yang sudah dicocokkan dengan Figma di prompt 01.

**Bandingkan ulang dengan Figma** saat kuota tersedia: `6:207` Login, `6:299` Login gagal, `25:20259` kolom kosong, `43:21002` setelah keluar, `16:3017` 403, `20:7802` dialog Keluar, `43:21552` pasien tidak ditemukan, `5:252` Topbar.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Login: panel `primary` 40 % (nama, kalimat tujuan, "Alur pemeriksaan" P01–P07 dari basis pengetahuan, keterangan TA) dan kolom form 60 % | `src/routes/Login.tsx` | §A6.1, DESIGN.md §5.1, `6:216` (nama layer saja) |
| Form login di dalam `Card`, lebar maks. 420 px; banner MSG-03 di atas field | `Login.tsx`, `Banner`, `Field`, `Input` | DESIGN.md §5.1 ("kartu form login", "banner merah di atas field") |
| Tombol tampil/sembunyi password: tombol ikon 36 px di dalam input, ikon `ink-muted` | `src/components/ui/PasswordInput.tsx` | §B10.1 tombol ikon, warna ikon Input `3:128` |
| Kotak "Akun demo": kartu di bawah form, 4 baris yang bisa diklik (username dan password mono, badge peran netral) | `Login.tsx` | §A6.1, `Badge` netral `3:81` |
| 403: tengah layar, ikon `ShieldX` di lingkaran `danger-soft`, "403" mono, judul, MSG-06, tombol primary | `src/routes/Forbidden.tsx` | FSD §3.3; pola EmptyState §B10.15 |
| Dialog Keluar (MSG-04), tombol "Keluar" primary | `src/components/layout/AppLayout.tsx` + `Dialog` | `Dialog` prompt 01 (acuan `20:7802` dari deskripsi komponen) |
| Topbar kanan: nama + `Badge` peran netral + avatar inisial | `src/components/layout/Topbar.tsx` | Prompt 05 meminta badge peran; prompt 01 memakai teks Caption |
| Placeholder halaman yang belum dibuat ("Segera dibangun (prompt NN)") | `src/routes/Segera.tsx` (dihapus di prompt 14) | `EmptyState` di dalam `Card` |

## Hasil prompt 06

Tanggal 2026-12-12. Manajemen user dan reset data demo.

### Sumber Figma

Kuota Figma MCP sudah tersedia lagi. Yang terbaca dengan `get_design_context` (kode acuan + screenshot): `7:254` daftar user, `7:422` sheet Tambah user, `7:588` dialog hapus (MSG-18), `7:694` dialog tolak hapus (MSG-17), `20:7875` dialog reset data demo. Screenshot saja: `25:20366` sheet dengan semua error.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Tabel user: Nama (Body Strong), Username mono 180 px, Peran `Badge` netral 200 px, Pasien aktif 120 px ("—" selain dokter), Dibuat 140 px `ink-muted` ("1 Des 2026"), Aksi 64 px tombol ikon ghost `Trash2` | `src/routes/admin/Users.tsx` | `7:254` |
| Catatan di bawah tabel (ikon info 16 px, Caption `ink-subtle`) | `Users.tsx` | `7:254` |
| Baris user baru disorot `primary-soft` selama 2 detik | `Users.tsx` | FSD §4.2 (tidak ada di Figma) |
| Baris kosong "Belum ada user selain admin" | `Users.tsx` + `EmptyState` | `25:16989` (pola) |
| Sheet 420 px: Nama lengkap, Username, Password (helper "Minimal 6 karakter."), Konfirmasi password, Peran (dua `RadioCard` mendatar dengan hint), footer Batal + Simpan | `src/features/admin/TambahUserSheet.tsx` | `7:422`, `25:20366` |
| Error peran di bawah kartu | `RadioCardGroup` prop `error` | `25:20366` |
| Dialog hapus: ikon `Trash2` di lingkaran `danger-soft`, tombol Batal + danger "Hapus akun" | `Users.tsx` + `Dialog` prop `icon` | `7:588` |
| Dialog tolak: ikon `Info` di lingkaran `info-soft`, satu tombol primary "Mengerti" | `Users.tsx` | `7:694` |
| Dialog reset: ikon `RotateCcw` `danger-soft`, Batal + danger "Reset data" dengan ikon | `src/features/admin/ResetDemoDialog.tsx` | `20:7875` |

### Perbedaan yang sengaja dipertahankan

| Figma | Kode | Alasan |
|---|---|---|
| Sidebar `7:254` punya label seksi "MENU" / "DATA DEMO", subjudul merek, dan kartu user di bawah | Sidebar prompt 01 tanpa itu | Di luar cakupan prompt 06; sidebar dibangun di prompt 01. Samakan di prompt penyempurnaan tampilan. |
| Deskripsi dialog `ink-muted` | `Dialog` diubah ke `ink-muted` | Semua frame dialog Figma memakai warna ini; dialog Keluar ikut berubah. |

## Hasil prompt 07

Tanggal 2026-12-12. Data pasien, Daftarkan pasien, dan dialog Pindahkan dokter (resepsionis).

### Sumber Figma

Dibaca dengan `get_design_context` (kode acuan + screenshot): `8:645` Data pasien, `8:907` Daftarkan pasien, `8:1171` dialog Pindahkan dokter. Screenshot saja: `25:20658` semua kolom error, `25:16989` pencarian kosong, `25:17197` filter drg. Sinta, `20:8089` dialog batal, `20:8452` setelah daftar.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Baris filter: cari 360 px dengan ikon, select "Dokter: Semua" dan "Status: Semua" 220 px; kontrol yang aktif berbingkai `primary`; ghost "Hapus filter" | `src/routes/resepsionis/Pasien.tsx` | `8:645`, `25:17197` |
| Tabel: No. RM mono 150, Nama (Body Strong + Caption "36 th · Laki-laki"), Gigi 72, Dokter 190, Status `StatusBadge` 180, Terdaftar 120 `ink-muted`, Aksi 140 ghost sm "Pindahkan" (`ArrowLeftRight`) | `Pasien.tsx` | `8:645` |
| Subjudul jumlah ("5 pasien terdaftar", "2 dari 5 pasien · filter dokter aktif", "0 hasil untuk “Joko” dari 5 pasien") | `Pasien.tsx` | `8:645`, `25:17197`, `25:16989` |
| Kosong karena pencarian: ikon cari, judul dengan kata kunci, "Hapus pencarian" + "Daftarkan pasien" | `Pasien.tsx` + `EmptyState` | `25:16989` |
| Baris pasien baru disorot `primary-soft`, toast MSG-28 | `Pasien.tsx` | `20:8452` |
| Form: tombol ghost "← Data pasien", judul + subjudul, dua `Card` (Identitas | Perawatan) berjarak 24 px, tombol Batal + "Daftarkan pasien" di kanan bawah | `src/routes/resepsionis/PasienBaru.tsx` | `8:907` |
| Tanggal lahir + No. telepon sebaris; umur ("30 th") sebagai helper tanggal lahir; helper "Contoh: 081234567890" | `PasienBaru.tsx` | `8:907` |
| Jenis kelamin dan Dokter tujuan: `RadioCard` mendatar; kartu dokter dengan "{n} pasien aktif" | `PasienBaru.tsx` | `8:907` |
| Peta gigi FDI: kotak 26 px, garis tengah `border-strong`, latar `surface-muted` | `src/features/resepsionis/PetaGigi.tsx` | `8:1072` |
| Dialog batal MSG-29: ikon `CircleAlert` `danger-soft`, "Kembali ke form" + danger "Batalkan" | `PasienBaru.tsx` + `Dialog` | `20:8089` |
| Dialog Pindahkan dokter 560 px: info No. RM / Gigi / Dokter sekarang di kotak `surface-muted`, select Dokter tujuan, banner info MSG-30, Batal + "Pindahkan" | `src/features/resepsionis/PindahDokterDialog.tsx` | `8:1171` |

### Perbedaan yang sengaja dipertahankan

| Figma | Kode | Alasan |
|---|---|---|
| Sidebar dengan seksi "MENU", subjudul merek, kartu user | Sidebar prompt 01 | Sama dengan catatan prompt 06. |
| Ikon kalender di kanan kolom tanggal lahir | Ikon bawaan `<input type="date">` | Pemilih tanggal native lebih aksesibel; ikon browser sudah ada. |
| Keterangan kartu dokter Caption 12 px | `RadioCard` hint Label 13 px | Komponen prompt 01 dipakai juga oleh kartu peran dan pemeriksaan. |
| Di `25:20658`, kartu jenis kelamin dan dokter tidak selebar kolom | Kartu tetap selebar kolom | Frame error tampaknya hanya mengecil karena teks error; `8:907` memakai lebar penuh. |


## Hasil prompt 08

Tanggal 2026-12-13. Dashboard dokter (`/dokter`).

### Sumber Figma

Dibaca dengan `get_design_context` (kode acuan + screenshot): `9:1150` Dashboard (Dalam perawatan), `25:16838` Dashboard (Menunggu kontrol, jadwal terlewat). Panggilan berikutnya (`9:1020` Pasien baru) ditolak batas paket Starter. **Belum terbaca:** `9:1020`, `9:1265`, `20:8815` (Selesai, kosong), `25:16701` (Selesai). Baris Pasien baru, Selesai, dan keadaan kosong dibangun dari pola baris `9:1150` + FSD §6.2 + DESIGN.md §8. Bandingkan ulang saat kuota tersedia.

Hasil dicek di browser (1440 px, data Supabase asli, akun `drg.andi`): tab Dalam perawatan dan Menunggu kontrol sama dengan `9:1150` dan `25:16838`.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Sapaan `Display` "Selamat {pagi/siang/sore/malam}, drg. Andi" + subjudul "{hari, tanggal} · {n} pasien perlu ditangani" | `src/routes/dokter/Dashboard.tsx` | `9:1150` |
| Empat `StatCard` selebar kolom (gap 16), padding 20 × 16, titik `danger` 8 px di 19 px dari tepi | `Dashboard.tsx`, `StatCard` | `9:1150` (komponen `StatCard` disesuaikan: sebelumnya padding 16) |
| Tab di dalam kartu (`surface`, border, `shadow-card`), daftar tab padding 12, tab padding 12 tanpa jarak antar-tab | `Dashboard.tsx`, `Tabs` | `9:1150` (komponen `Tabs` disesuaikan: sebelumnya padding 16 dan jarak 4) |
| Baris pasien: avatar inisial 44 px `surface-muted`, identitas 240 px (nama `Body Strong`, no. RM mono + "Gigi n" `Label` `ink-muted`), keterangan dua baris `Label`, tombol di kanan; baris dipisah garis `border` | `Dashboard.tsx` | `9:1236`, `25:16858` |
| Dalam perawatan: "Terakhir: [P] [T] {nama tindakan} · {relatif}", "Siklus n · Kunjungan k · Jalur …", "Lanjutkan dari Pxx" | `Dashboard.tsx` | `9:1236` |
| Menunggu kontrol: badge `info` "Kontrol paska …" (ikon `CalendarClock`), tanggal, "· dalam 5 bulan"; baris kedua "Siklus n · P06 tidak sakit pada {tanggal}" | `Dashboard.tsx` | `25:16858` |
| Satu tombol primary per daftar: baris pertama primary, baris lain secondary | `Dashboard.tsx` | `25:16838` |

### Elemen tanpa frame terbaca dan perbedaan yang sengaja dipertahankan

| Figma / dokumen | Kode | Alasan |
|---|---|---|
| `25:16838`: tanggal `ink`, "· terlewat 7 hari" tebal `danger` | Tanggal `danger` + "· Lewat jadwal 7 hari" tebal `danger` | BR-07 dan DESIGN.md §5.4 meminta teks tanggal `danger` dan label "Lewat jadwal". |
| `25:16838`: "P05 selesai diisi pada 7 Des 2026" | "P05 selesai pada 7 Des 2026" | Diturunkan dari aturan pemicu jadwal kontrol (`hasilPemicuKontrol()`, R09/R11) dan label opsi basis pengetahuan; tanggal = langkah terakhir. |
| Baris Pasien baru (`9:1020` belum terbaca) | Keluhan 1 baris terpotong (`ink`; "Keluhan tidak dicatat" jika kosong), "Didaftarkan {relatif}", tombol "Mulai perawatan" | FSD §6.2 + pola `9:1236` |
| Baris Selesai (`25:16701` belum terbaca) | `StatusBadge` + "Selesai {tanggal}", "Siklus n · k kunjungan", tombol "Lihat hasil" | FSD §6.2 + pola `9:1236` |
| Tab kosong (`20:8815` belum terbaca) | `EmptyState` "Tidak ada pasien di kategori ini" + satu kalimat per tab, tanpa tombol | DESIGN.md §8 |
| Topbar `9:1150`: tanggal di kanan | Topbar prompt 05 (nama, badge peran, avatar) | Di luar cakupan prompt 08; tanggal sudah ada di subjudul sapaan. |
| Sidebar dengan seksi "MENU", subjudul merek, kartu user | Sidebar prompt 01 | Sama dengan catatan prompt 06. |

## Hasil prompt 09

Tanggal 2026-12-13. Halaman perawatan inti (`/dokter/pasien/:id/perawatan`): pemeriksaan per tahap dan kartu rekomendasi.

### Sumber Figma

Batas paket Starter masih aktif di awal prompt: `get_design_context` untuk `10:1233` ditolak. **Belum terbaca:** `10:1233` (P05), `10:1745` (T03/R06), `18:7558` (T04), `22:14458`, `22:14683`, `22:14003`, `22:14238`, dan frame alur Nur Aini/Budi. Semua elemen dibangun dari DESIGN.md §3.3–3.6 dan §5.5, UI-UX §A6.6 (keadaan 1–2), §B10.3, §B10.4, §B10.16–B10.18, ditambah pola frame dashboard yang sudah terbaca (kartu, chip, tombol). Bandingkan ulang saat kuota tersedia.

Hasil dicek di browser (1440 px, Supabase asli, `drg.andi`, pasien Budi): P01 → P02 → P03 Positif (kartu T03/R06) → konfirmasi → P03 Negatif → P04 (titik `danger` di Palpasi Positif) → P05 Sekali + Belum selesai (MSG-32, kartu T04) → muat ulang halaman (kartu T04 tetap) → "Lanjut di sesi ini" → kartu P05. Enam entri tersimpan di `riwayat_entry`.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Header pasien sticky 64 px: nama `text-heading`, no. RM mono · gigi · umur · JK, badge status, tombol secondary sm "Rekam medis" | `components/perawatan/HeaderPasien.tsx` | §B10.18, A6.6 |
| Kolom stepper 260 px, baris 44 px, lingkaran 24 px (selesai `success` + centang, aktif `primary` + titik putih, belum outline `border-strong`), strip kiri 3 px + `primary-soft` di baris aktif, `×n`, info Jalur/Siklus/Kunjungan | `components/perawatan/Stepper.tsx` | §B10.16, DESIGN.md §3.3 |
| Kartu pemeriksaan: chip P + nama (`text-title`), "Perawatan n" di kanan, Petunjuk, kontrol per field, catatan (maks 500, penghitung), "Simpan hasil →" | `components/perawatan/KartuPemeriksaan.tsx` | DESIGN.md §3.4, A6.6 keadaan 1 |
| P04: tiga baris label + segmented `Negatif / Positif`; pilihan pemicu tindakan diberi titik `danger` 8 px | `KartuPemeriksaan.tsx` | §B10.4 |
| P05: segmented jalur + kartu radio status | `KartuPemeriksaan.tsx` | A6.6, FSD §7.3 |
| Kartu rekomendasi: border kiri 4 px `action`, latar `action-soft`, "Rekomendasi sistem" + ikon lampu, judul chip T + nama (`action-strong`), Alasan chip R + kalimat mono, penjelasan, garis, MSG-34 (`caption`), tombol utama kanan | `components/perawatan/KartuRekomendasi.tsx` | §B10.17, DESIGN.md §3.5 |
| Langkah terakhir: 3 entri (waktu relatif, chip P, ringkasan input, chip R, chip T) + tautan "Lihat rekam medis lengkap →" | `components/perawatan/LangkahTerakhir.tsx` | A6.6, FSD §9.1 (ringkasan input) |
| Banner info MSG-32 di atas kartu | `routes/dokter/Perawatan.tsx` | FSD §7.3 BR-08 |
| Transisi: kartu pemeriksaan berikutnya geser masuk 150 ms, kartu rekomendasi fade 150 ms; toast MSG-35 2 detik | `tailwind.config.ts` (`animate-slide-in`), `Perawatan.tsx` | UI-UX §A7, DESIGN.md §3.5 |

### Perbedaan yang sengaja dipertahankan

| Dokumen | Kode | Alasan |
|---|---|---|
| A6.6: baris stepper hanya kode ("✓ P01") | Kode mono + nama pemeriksaan terpotong (`title` berisi nama lengkap) | Kolom 260 px masih cukup untuk awal nama; dokter tidak perlu hafal kode. |
| §B10.16: baris selesai bisa diklik untuk popover detail | Baris tidak bisa diklik | Di luar cakupan prompt 09; prompt meminta stepper tidak bisa dipakai melompat tahap. Detail entri ada di rekam medis (prompt 11). |
| A6.6: "Jalur (dari hasil rontgen)" | Label field dari basis pengetahuan: "Jalur perawatan" | Label kontrol diambil dari `NODES`, tidak ditulis di komponen. |
| A6.6: tombol "Akhiri kunjungan" di header dan tombol sekunder kartu rekomendasi | Belum ada | Dikerjakan di prompt 10. |
| Kartu jadwal kontrol (R09/R11) | Kartu sederhana "Lanjutan dikerjakan di prompt 10" | Sesuai prompt 09. |
| Status akhir (R13/R14) | Langsung ke `/dokter/pasien/:id/hasil` (placeholder prompt 12) | FSD §7.6 B6. |

## Hasil prompt 10

Tanggal 2026-12-13. Multikunjungan, jadwal kontrol, kontrol belum waktunya, akhiri kunjungan.

### Sumber Figma

Kuota Figma MCP masih habis (lihat "Hasil prompt 09"), jadi tidak ada frame yang dibaca. **Belum terbaca:** `18:7558` (T04), `10:1974` (jadwal kontrol), `10:2212` (kontrol belum waktunya), `20:7979` (dialog akhiri kunjungan), `22:14003` (T05/R12), `22:14238` (P01 siklus 2). Dibangun dari UI-UX §A6.6 keadaan 3–4, §A5, §B10.11 (dialog), §B10.17–B10.18, dan DESIGN.md §3.5, §5.5.

Hasil dicek di browser (1440 px, Supabase asli, `drg.andi`), lalu data demo dipulihkan dengan `npm run seed`:

- Budi P05 Sekali + Selesai (R09) → kartu jadwal (saran +7 hari, "Senin · dalam 7 hari"), tanggal kemarin ditolak MSG-36, tanggal 21 Des 2026 → dashboard + toast MSG-37; Budi muncul di tab Menunggu kontrol dengan tanggal 21 Des 2026.
- Siti "Lanjutkan dari P05" → kunjungan 3, jalur Multikunjungan sudah terpilih → Belum selesai → kartu T04 dengan "Simpan & akhiri kunjungan" dan "Lanjut di sesi ini" → simpan & akhiri → dashboard + toast MSG-39.
- Ahmad "Buka kontrol" → kartu MSG-33 "Kontrol paska 6 bulan dijadwalkan 11 Mei 2027 (dalam 5 bulan)." → tombol demo → kartu P07 → tombol header "Akhiri kunjungan" → dialog MSG-38.

### Yang dibangun dan sumbernya

| Layar / elemen | Kode | Sumber tampilan |
|---|---|---|
| Kartu jadwal kontrol: ikon `CalendarClock` `info` + judul "Jadwalkan kontrol paska …", chip P + ringkasan hasil + "Pasien perlu kontrol.", field tanggal (min hari ini, error MSG-36), "{hari} · {jarak}" di samping, tombol primary "Simpan & akhiri kunjungan" | `components/perawatan/KartuJadwalKontrol.tsx` | A6.6 keadaan 3, FSD §7.7 |
| Kartu kontrol belum waktunya: ikon `Hourglass` dalam lingkaran `info-soft` 40 px, MSG-33 `Body Strong`, tombol ghost sm "Isi hasil kontrol sekarang (demo)", semua rata tengah | `components/perawatan/KartuKontrolBelumWaktunya.tsx` | A6.6 keadaan 4, FSD §7.4 |
| Tombol ghost sm "Akhiri kunjungan" (ikon `LogOut`) di header, hanya saat kunjungan terbuka | `routes/dokter/Perawatan.tsx` | §B10.18 |
| Tombol sekunder kartu rekomendasi: T04 "Simpan & akhiri kunjungan" (langsung), T01–T03/T05 "Akhiri kunjungan" (dialog) | `Perawatan.tsx`, `features/perawatan/panel.ts` | FSD §7.5, §B10.17 |
| Dialog MSG-38: ikon `LogOut` di lingkaran `info-soft`, judul "Akhiri kunjungan ini?", isi "Perawatan berikutnya dilanjutkan dari {node}.", Batal + "Akhiri kunjungan" | `Perawatan.tsx` (komponen `Dialog`) | §B10.11, FSD §7.8 |

### Perbedaan dan pilihan yang sengaja dipertahankan

| Dokumen | Kode | Alasan |
|---|---|---|
| A6.6 keadaan 3: "Saluran akar selesai diisi. Pasien perlu kontrol." | Chip P + ringkasan input entri pemicu ("P05 Sekali kunjungan, Selesai.") + "Pasien perlu kontrol." | Teks hasil diambil dari basis pengetahuan, sama untuk R09 dan R11, tanpa kalimat klinis di komponen. |
| A6.6 keadaan 4: "7 Mei 2027" | Tanggal singkat "11 Mei 2027" (`d MMM yyyy`) | Format sama dengan dashboard dan toast MSG-37. |
| Setelah mengakhiri kunjungan dari kartu jadwal | `/dokter` dengan tab default | FSD §7.7 hanya menyebut `/dokter`; tab tidak dipaksa ke Menunggu kontrol. |
| Tombol demo kontrol | Berlaku sampai halaman ditutup atau di-refresh | Tombol demo hanya memperlihatkan kartu pemeriksaan; tidak mengubah data. |

## Hasil prompt 11

Tanggal 2026-12-13. Rekam medis per pasien.

### Sumber Figma

Kuota Figma MCP masih habis: `get_screenshot` `16:1999` ditolak (batas panggilan paket Starter). **Belum terbaca:** `16:1999` (Rekam medis Web), `25:17879` (tampilan cetak A4), `43:23058` (kosong, Mobile). Dibangun dari UI-UX §A6.7, §B10.19, DESIGN.md §3.7, FSD §9.1, dan EmptyState `20:8815` yang sudah dipakai sebelumnya. Cocokkan ulang dengan ketiga frame saat kuota kembali.

Hasil dicek di browser (1440 px, Supabase asli), lalu data demo dipulihkan dengan `npm run seed`:

- `drg.andi` → rekam medis Siti: identitas lengkap, Siklus 1, Kunjungan 1 (7 langkah P01 → P05, catatan di baris kedua) dan Kunjungan 2 (P05 R10 T04), titik amber untuk langkah bertindakan.
- Resepsionis memindahkan Siti ke `drg.sinta` (RPC `pindah_dokter`) → `drg.sinta` membuka rekam medis Siti: langkah lama tetap atas nama drg. Andi Wijaya, baris log "Dipindahkan dari drg. Andi Wijaya ke drg. Sinta Maharani oleh Rina Wulandari · 13 Des 2026" di akhir Kunjungan 2, dokter saat ini drg. Sinta Maharani.
- Budi (belum ada langkah) → MSG-41 + "Mulai perawatan".
- Cetak (Chrome `printToPDF`, A4): kop logo + "SPK PSA — Rekam Medis" + no. RM + tanggal cetak, satu kolom, tanpa sidebar, topbar, dan tombol; judul kunjungan tidak terpisah dari barisnya di pergantian halaman.

### Yang dibangun dan sumbernya

| Elemen | Kode | Sumber tampilan |
|---|---|---|
| Tautan kembali ghost sm "← Perawatan" / "← Hasil akhir", judul `text-display` "Rekam medis · {nama}", tombol secondary "Cetak" (ikon `Printer`) | `routes/dokter/RekamMedis.tsx` | A6.7 |
| Kartu "Identitas pasien": grid 4 kolom (No. RM mono, tanggal lahir + umur, jenis kelamin, gigi, telepon, dokter saat ini, badge status, mulai perawatan; alamat dan keluhan 2 kolom) | `components/rekam-medis/IdentitasPasien.tsx` | A6.7, FSD §9.1 |
| Kartu per siklus: heading `text-heading` + badge Gagal/Diulang/Berhasil; subheading kunjungan `text-label` `ink-muted` + tanggal; garis kiri 2 px `border`; titik 10 px `action`/`primary` | `components/rekam-medis/TimelineRekamMedis.tsx` | §B10.19, DESIGN.md §3.7 |
| Baris entri: jam `text-caption` tabular-nums · "Perawatan n" · chip P · ringkasan input · chip R · chip T · nama dokter (kanan); catatan `text-caption` `ink-muted` di baris kedua, sejajar chip P | `TimelineRekamMedis.tsx` | §B10.19 |
| Baris log pindah: titik `border-strong`, ikon `ArrowLeftRight`, teks miring `ink-subtle` | `TimelineRekamMedis.tsx` | §B10.19 |
| Kosong: EmptyState ikon `ClipboardList`, MSG-41, tombol primary "Mulai perawatan" | `RekamMedis.tsx` | `20:8815`, FSD §9.1 |
| Kop cetak: logo mark 32 px, "SPK PSA — Rekam Medis", No. RM, "Dicetak {tanggal}" | `RekamMedis.tsx`, `index.css` | prompt 11, FR-RM-06 |

### Perbedaan dan pilihan yang sengaja dipertahankan

| Dokumen | Kode | Alasan |
|---|---|---|
| DESIGN.md §3.6: header pasien sticky juga di rekam medis | Judul halaman A6.7 + kartu identitas | A6.7 lebih spesifik untuk layar ini; identitas lengkap sudah ada di kartu, dan tombol "Rekam medis" di header sticky tidak berguna di halaman ini. |
| A6.7: identitas satu baris | Kartu dengan grid label–nilai | FSD §9.1 meminta semua field pasien (termasuk telepon, alamat, keluhan); satu baris tidak muat. |
| §B10.19: baris log pindah tanpa tanggal | Tanggal singkat di akhir kalimat log | Log bisa terjadi di hari lain dari kunjungan tempatnya disisipkan. |
| A6.7: jam "09.10" | `HH.mm` zona perangkat | Sama dengan contoh; zona perangkat sama dengan tampilan waktu lain di aplikasi. |

## Hasil prompt 12

Tanggal 2026-12-14. Hasil akhir (`/dokter/pasien/:id/hasil`) dan siklus baru.

### Sumber Figma

Kuota Figma MCP habis setelah dua panggilan (`create_session` dan `get_screenshot` `16:2329`); `get_design_context` `16:2329` ditolak. **Terbaca:** screenshot `16:2329` (Hasil akhir gagal, Web). **Belum terbaca:** `16:2216` (berhasil), `20:8229` (dialog siklus baru), `17:4241`, `22:14965`, `22:15069` (Mobile). Ukuran diukur dari screenshot `16:2329`; varian berhasil memakai susunan yang sama dengan warna `success` (UI-UX §A6.8). Cocokkan ulang `16:2216` dan `20:8229` saat kuota kembali.

Hasil dicek di browser (1440 px dan 1024 px, Supabase asli), lalu data demo dipulihkan dengan `npm run seed`:

- `drg.sinta` → Dewi (seed): "PSA Berhasil", T06, "Kontrol paska 6 bulan: pasien tidak merasakan sakit (aturan R13).", 3 kunjungan, siklus 1, durasi 191 hari, tindakan T06 ×1.
- Rizky (seed): "PSA Gagal pada siklus 1", T05, tindakan T01, T03, T05 ×1 → "Mulai siklus baru dari P01" → dialog MSG-42 "Mulai siklus 2 dari P01?" → halaman perawatan kartu P01, stepper Siklus 2; dashboard menampilkan Rizky di tab Dalam perawatan "Siklus 2 · Kunjungan 3 · Lanjutkan dari P01".
- `drg.andi` → Ahmad "Buka kontrol" → tombol demo → P07 Tidak sakit → layar PSA Berhasil.

### Yang dibangun dan sumbernya

| Elemen | Kode | Sumber tampilan |
|---|---|---|
| Kolom tengah 720 px (`max-w-panel`), rata tengah, jarak atas 24 px | `routes/dokter/Hasil.tsx` | `16:2329` |
| Lingkaran 88 px `danger-soft`/`success-soft` dengan ikon `CircleX`/`CircleCheck` 56 px | `Hasil.tsx` | `16:2329`, A6.8 |
| Judul `text-stat` (32/40 700) | `Hasil.tsx` | `16:2329` |
| Chip T + nama tindakan `text-body-strong` `danger`/`success` | `Hasil.tsx` | `16:2329` |
| Kalimat alasan `ink-muted`: nama node + petunjuk opsi + aturan | `features/hasil/summary.ts` (`alasanHasil`) | `16:2329` |
| Empat kartu ringkasan 4 kolom, jarak 12 px, label `text-label` `ink-muted`, nilai `text-title` | `Hasil.tsx` (`Ringkasan`) | `16:2329`, A6.8 |
| Kartu "Tindakan yang diberikan": judul `text-label-strong`, baris dipisah garis `border`, chip T + nama + "×n" `text-caption` di kanan | `Hasil.tsx` (`DaftarTindakan`) | `16:2329` |
| Tombol secondary "Lihat rekam medis" (ikon `FileText`) + primary "Mulai siklus baru dari P01" (ikon `RotateCcw`); baris info `text-caption` dengan ikon `Info` | `Hasil.tsx` | `16:2329` |
| Dialog MSG-42: ikon `RotateCcw` di lingkaran `info-soft`, "Mulai siklus {n+1} dari P01?", isi "Riwayat siklus sebelumnya tetap tersimpan.", Batal + "Mulai siklus baru" | `Hasil.tsx` (komponen `Dialog`) | §B10.11, FSD §9.2 (`20:8229` belum terbaca) |

### Perbedaan dan pilihan yang sengaja dipertahankan

| Figma / dokumen | Kode | Alasan |
|---|---|---|
| `16:2329`: judul "PSA gagal" | "PSA Gagal pada siklus {n}"; berhasil "PSA Berhasil" | Teks diminta prompt 12 dan A6.8; nomor siklus membantu saat pasien gagal lebih dari sekali. |
| `16:2329`: tombol "Mulai siklus 2 dari P01" | "Mulai siklus baru dari P01"; nomor siklus ada di judul dialog MSG-42 | Label diminta prompt 12. |
| `16:2329`: tanpa "Kembali ke dashboard" | Gagal: tautan ghost "Kembali ke dashboard" di kiri; berhasil: secondary "Lihat rekam medis" + primary "Kembali ke dashboard" (A6.8) | Prompt 12 meminta kedua tombol; satu tombol primary per layar tetap terjaga. |
| `16:2329` dan A6.8: ringkasan tanpa durasi | Keterangan "Durasi {n} hari" di bawah tanggal kartu Selesai (kartu ±20 px lebih tinggi) | FSD §9.2 mewajibkan durasi; kartu kelima membuat tanggal tidak muat di 1024 px. |
| `16:2329`: daftar tindakan tanpa T05 | Semua `tindakan_id` riwayat dihitung, termasuk T05/T06 entri penentu | FSD §9.2: "daftar unik `entry.tindakanId` beserta jumlahnya". |
| `16:2329`: "pasien masih merasa sakit" | "pasien merasakan sakit" | Diambil dari `hint` opsi basis pengetahuan, tidak ditulis di komponen. |
| `16:2329`: topbar dengan tanggal, sidebar bermerek | Kerangka prompt 05 | Di luar cakupan prompt 12 (sama dengan catatan prompt 08). |

## Hasil prompt 13

Tanggal 2026-12-14. Pohon keputusan (`/pohon-keputusan`) dan sorotan jalur pasien (`?pasien=:id`).

### Sumber Figma

Kuota Figma MCP masih habis: `get_screenshot` `16:2454` ditolak. **Belum terbaca:** `16:2454` (Web, jalur disorot) dan `17:4322` (Mobile). Tampilan dibangun dari DESIGN.md §5.7, UI-UX §A6.9, USER-WORKFLOW §6, dan token warna yang sudah dipakai. Cocokkan ulang `16:2454` saat kuota kembali.

Hasil dicek di browser (1440 px dan 1024 px, Supabase asli, data seed tidak diubah):

- `drg.andi` → dashboard → Siti "Lanjutkan" → tombol "Jalur di pohon" → `/pohon-keputusan?pasien=…`: bar "Pasien: Siti Rahmawati (jalur disorot) · Siklus 1"; disorot P01 → P02 ⇄ T02 (loop) → P03 ⇄ T03 (loop) → P04 → P05 ⇄ T04; T01, T03 dari P04, kontrol, P06, P07, dan node akhir redup 35 %; tabel menandai R01, R03–R07, R10.
- Klik P03 → detail di panel: chip, nama, petunjuk tes CE, isian "Hasil tes CE: Negatif / Positif".
- "Tampilkan sebagai daftar" → tujuh kelompok P01–P07 dengan cabang aturan; cabang yang dilalui ditandai "Dilalui pasien".
- Kanvas tetap terang walau sistem memakai mode gelap.
- Uji "ubah satu aturan": R08 di `psa-tree.ts` diubah sementara menjadi T04 → P04; diagram berubah (daun `T04-R08` "Tambal sementara", panah kembali ke P04, label "cek ulang"), lalu file dikembalikan dengan `git checkout`.

### Yang dibangun dan sumbernya

| Elemen | Kode | Sumber tampilan |
|---|---|---|
| Kanvas React Flow (zoom, geser, gulir, fit view; tanpa drag/edit), latar titik `border` 24 px | `components/pohon/DiagramPohon.tsx` | DESIGN.md §5.7, A6.9 |
| Node P: `primary-soft`, garis `primary`, teks `primary-strong`, chip kode di atas `surface`; node T: `action-soft`, garis `action`, teks `action-strong`; berhasil `success`, gagal `danger`, jadwal kontrol `info` (ikon `CalendarClock`), Mulai berbentuk pil (ikon `Flag`) | `DiagramPohon.tsx` (`GAYA_NODE`) | §B2.2, A6.9 |
| Susunan atas-bawah P01–P07 di kolom kiri, tindakan di kolom kanan, kontrol +7 hari dan +6 bulan di antara P05–P06 dan P06–P07, PSA berhasil/gagal di bawah P07 | `knowledge/tree-layout.ts` | USER-WORKFLOW §6 |
| Label edge "hasil · ID aturan", panah kembali di jalur kanan dengan label "cek ulang", "cek ulang P03", "siklus baru", "pilihan dokter" (garis putus-putus) | `features/pohon/buildGraph.ts`, edge `lajur` | USER-WORKFLOW §6, prompt 13 |
| Sorotan: edge dilalui `primary` 2,5 px, lainnya `border-strong` 1,5 px; elemen tidak dilalui `opacity-35` | `DiagramPohon.tsx` (`gayaEdge`), `features/pohon/jalur.ts` | FR-PHN-02, A6.9 |
| Bar sorotan `primary-soft` bergaris `primary`, ikon `Route`, nama pasien, pilihan siklus (jika lebih dari satu), "Tutup sorotan" | `routes/PohonKeputusan.tsx` | A6.9 |
| Panel kanan 360 px bisa dilipat: detail node P, tabel ID / Aturan (`describeRule`, mono) / Lanjut ke; baris dilalui `primary-soft` + garis kiri `primary` | `components/pohon/PanelAturan.tsx` | FR-PHN-03, A6.9 |
| "Tampilkan sebagai daftar": daftar bertingkat node → cabang aturan | `components/pohon/DaftarAturan.tsx`, `features/pohon/daftar.ts` | Prompt 13, aksesibilitas §B13 |
| Tombol "Jalur di pohon" (ikon `GitFork`) di header pasien dan rekam medis | `HeaderPasien.tsx`, `RekamMedis.tsx` | Prompt 13 |

### Perbedaan dan pilihan yang sengaja dipertahankan

| Figma / dokumen | Kode | Alasan |
|---|---|---|
| `16:2454` belum terbaca | Ukuran dan warna dari DESIGN.md §5.7 dan A6.9 | Kuota Figma MCP habis; perlu dicocokkan ulang. |
| Fit view seluruh diagram saat dibuka | Lebar pas dan rata atas, gulir untuk turun; tombol fit view tetap ada | Pohon ±1.400 px tinggi; fit view penuh membuat teks node ±6 px dan tidak terbaca di 1024 px. |
| T03 dan T05 sebagai satu node | Dua node masing-masing (`T03-R06`/`T03-R08`, `T05-R12`/`T05-R14`) | Diminta prompt 13; tiap aturan punya panah kembali sendiri sehingga tidak ada garis bersilangan. |
| Atribusi "React Flow" | Tetap tampil di pojok kanan bawah | Tidak memakai `proOptions.hideAttribution` (paket berbayar). |

## Hasil prompt 14

Tanggal 2026-12-14. Halaman Tentang (`/tentang`), perapian, dan uji penerimaan (`docs/QA-REPORT.md`).

### Sumber Figma

Kuota Figma MCP (paket Starter) habis sejak awal hari: `get_screenshot` `16:2454` ditolak, jadi langkah "bandingkan setiap layar dengan `get_screenshot`" **belum bisa dijalankan**. Frame yang belum pernah terbaca dan perlu dicocokkan saat kuota kembali:

| Layar | Frame |
|---|---|
| Tentang (Web, Mobile) | `16:2838`, `17:5266` |
| Pohon keputusan | `16:2454`, `17:4322` |
| Hasil akhir berhasil, dialog siklus baru | `16:2216`, `20:8229` |
| Rekam medis, cetak, kosong (Mobile) | `16:1999`, `25:17879`, `43:23058` |
| Perawatan | `10:1233`, `10:1745`, `18:7558`, `10:1974`, `10:2212`, `20:7979`, `22:14003`, `22:14238` |
| Dashboard | `9:1020`, `25:16701`, `20:8815` |
| Komponen | lihat "Hasil prompt 01" (Toast `3:155`, Radio Card `4:45`, Sidebar `5:52`, dll.) |

Perbedaan yang tercatat di bagian prompt 01–13 tetap berlaku; tidak ada perbedaan baru yang bisa dipastikan tanpa membaca frame.

Hasil dicek di browser (1440 px dan 1024 px, Supabase asli): halaman Tentang untuk ketiga peran, kerangka loading saat jaringan diperlambat, dan sapuan axe-core di 29 keadaan layar (0 pelanggaran).

### Yang dibangun dan sumbernya

| Elemen | Kode | Sumber tampilan |
|---|---|---|
| Kartu pembuka: `logo-full.png` lebar 240 px, judul "Tentang SPK PSA" `text-display`, ringkasan `ink-muted` | `routes/Tentang.tsx` | Prompt 14, PRD §1 |
| Dua kartu berdampingan: "Tugas akhir acuan" (`dl`: judul `cite`, penulis, prodi, pembimbing, tautan DSpace dengan ikon `ExternalLink`, tab baru) dan "Anggota kelompok" (nama + NIM mono) | `Tentang.tsx` | DESIGN.md §5.8, PRD kepala dokumen dan §13 |
| Tabel "Kategori CDSS": kategori (baris header), badge `success` "Ya" / `neutral` "Tidak" dengan ikon, alasan `ink-muted` | `Tentang.tsx` + `Table`, `Badge` | DESIGN.md §5.8, PRD §4, SRS C-03/C-04 |
| "Batasan sistem" dan "Keterbatasan keamanan prototype" berdampingan, daftar berpoin | `Tentang.tsx` | SRS §2.5, NFR-SEC-04 |
| Disclaimer: `Banner` info (amber khusus tindakan T, §B2.2) dengan MSG-34 | `Tentang.tsx` | DESIGN.md §5.8 |
| Tiga kartu fitur pengembangan bergaris putus-putus `border-strong`, ikon di kotak `surface-muted`, badge netral "Belum tersedia" (ikon `Hourglass`) | `Tentang.tsx` | PRD §8 "Fitur pengembangan", DESIGN.md §5.8 |
| Kerangka loading (bar `border` berdenyut di kartu dan tabel dengan judul kolom asli) | `components/ui/Skeleton.tsx` | §A7 ("pakai skeleton di tabel dan kartu"); tidak ada frame Figma |
| Keterangan "Belum diisi: …" di samping "Simpan hasil" yang nonaktif | `KartuPemeriksaan.tsx` | DESIGN.md §8 (state input belum lengkap) |

### Perbedaan dan pilihan yang sengaja dipertahankan

| Figma / dokumen | Kode | Alasan |
|---|---|---|
| `16:2838` belum terbaca | Tata letak dari DESIGN.md §5.8 dan pola kartu/tabel yang sudah ada | Kuota Figma MCP habis. |
| PRD §8: kartu "Segera hadir" | "Belum tersedia" | Label diminta DESIGN.md §5.8 dan prompt 14. |
| NFR-SEC-04: "password tanpa hash, data di browser" | Daftar keterbatasan sesuai backend Supabase (password di-hash Supabase Auth; sesi di localStorage; akun demo; RLS belum diaudit) | Rumusan lama berasal dari rencana localStorage. |
| Tombol tutup toast 24 px (§B10.13) | Area klik 40 px, ikon tetap 16 px, tinggi toast tidak berubah (margin negatif) | Target klik §B13. |
| Tombol zoom React Flow 26 px | 40 px | Target klik §B13. |
| "Tutup sorotan" ghost (prompt 13) | `secondary` | Kontras `primary` di atas `primary-soft` 4,38:1 (< 4,5:1). |


## Hasil prompt 17

Tanggal 2026-12-14. Perbaikan UI/UX dari review desain kelompok (tiga temuan).

### File asli diperbarui, salinan belum

File asli `TeQRaFNm3G2NjqFpUJBojx` diperbarui 2026-12-14. Salinan `s2zTfXzqQLVN59hVgVj1KG` yang dipakai peta ini **belum** ikut diperbarui, jadi node-id dan isi frame di bawah ini belum ada di salinan. **Duplikat ulang file asli** (lalu perbarui fileKey dan node-id di peta ini) sebelum prompt berikutnya membaca frame lewat Figma MCP.

Perubahan di file asli (node-id file asli):

| Perubahan | Frame file asli |
|---|---|
| Menu sidebar admin: Manajemen user, Tentang, grup "DATA DEMO" berisi Reset data demo. Tanpa Pohon keputusan | `7:254` |
| Menu sidebar resepsionis: Data pasien, Daftarkan pasien, Tentang. Tanpa Pohon keputusan | `8:645` |
| Menu sidebar dokter tidak berubah: Dashboard pasien, Pohon keputusan, Tentang | `9:1020` |
| Data pasien: baris Dewi Lestari (Berhasil) dan Rizky Pratama (Gagal) berisi teks "Tidak dapat dipindah" (12 px, Regular, `color/ink-subtle`), bukan tombol Pindahkan | `8:645` |
| Dashboard dokter: setiap skenario punya set empat tab sendiri dengan angka yang sama. Awal (2/1/1/0): `9:1020`, `9:1150`, `9:1265`, `20:8815`. Setelah akhiri kunjungan Nur Aini (1/2/1/0): `119:11862`, `20:8673`, `119:11972`, `119:12009` | `9:*`, `20:*`, `119:*` |

Figma MCP tidak dipakai di prompt ini: file asli hanya *can view* (keputusan 2026-12-07) dan kuota Starter hari ini sudah habis. Spesifikasi diambil dari teks prompt 17.

### Yang dibangun dan sumbernya

| Elemen | Kode | Sumber tampilan |
|---|---|---|
| Menu admin dan resepsionis tanpa Pohon keputusan; `/pohon-keputusan` hanya untuk dokter (peran lain → `/403`) | `components/layout/menu.ts`, `features/auth/akses.ts` | `7:254`, `8:645` (file asli) |
| Label grup "DATA DEMO" di atas Reset data demo: `text-table-header uppercase text-ink-subtle`. Di sidebar mode ikon (< 1280 px) label hanya untuk pembaca layar, grup dipisah garis `border` | `Sidebar.tsx` (`NavItemDef.grup`) | `7:254` (file asli); gaya teks mengikuti header tabel karena frame belum terbaca |
| Kolom aksi Data pasien: pasien berhasil/gagal menampilkan "Tidak dapat dipindah" (`text-caption text-ink-subtle`), status lain tombol Pindahkan | `routes/resepsionis/Pasien.tsx` | `8:645` (file asli) |
| Angka kartu ringkasan, label tab, dan subjudul dashboard dari satu `kelompokkanPasien()` | `routes/dokter/Dashboard.tsx` (tidak berubah) | `9:1020`, `119:11862` dan set tab lain (file asli) |

### Cek kontras

| Pasangan | Rasio | Syarat | Hasil |
|---|---|---|---|
| `--ink-subtle` di `--surface` (baris tabel) | 4.91 | 4.5 | Lulus |
| `--ink-subtle` di `--bg` (baris tabel saat hover) | 4.60 | 4.5 | Lulus |
| `--ink-subtle` di `--surface` (label grup sidebar) | 4.91 | 4.5 | Lulus |

### Perbedaan yang sengaja dipertahankan

| Figma | Kode | Alasan |
|---|---|---|
| Sidebar `7:254` juga punya label seksi "MENU", subjudul merek, dan kartu user (catatan prompt 06) | Hanya label "DATA DEMO" yang ditambahkan | Prompt 17 hanya meminta grup "DATA DEMO"; tampilan lain di luar tiga temuan tidak diubah. |
