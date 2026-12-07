# PRD — SPK PSA (Prototype Web)

**Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi dengan Model Pohon Keputusan**

| | |
|---|---|
| Mata kuliah | Sistem Pendukung Keputusan Klinis (SPKK) |
| Kelompok | Fachryza Manggalih Enno Dellavito (24523074), Muhammad Yusril Irawan (24523118), Janu Farras Saguna (24523135) |
| Kasus acuan | Zulfahmi (2014), TA S1 Teknik Informatika UII, pembimbing Dr. Sri Kusumadewi |
| Jenis produk | Prototype web untuk demo tugas (bukan untuk pemakaian klinis) |
| Status dokumen | Draft v1 |

---

## 1. Ringkasan

SPK PSA adalah aplikasi web yang memandu dokter gigi langkah demi langkah saat melakukan perawatan saluran akar (PSA). Di setiap tahap, sistem menampilkan pemeriksaan yang harus dilakukan. Dokter mengisi hasilnya, lalu sistem menampilkan tindakan yang disarankan berdasarkan pohon keputusan dengan penalaran maju (forward chaining). Semua hasil tersimpan sebagai rekam medis sampai status akhir PSA (berhasil atau gagal) diketahui.

Prototype ini dibuat untuk mendemokan konsep SPK dari TA di atas: alur antar pengguna, mesin pohon keputusan, dan rekam medis, dalam bentuk web app yang bisa dijalankan di browser tanpa backend.

## 2. Masalah

- PSA terdiri dari banyak tahap. Setiap tahap menghasilkan fakta yang menentukan tindakan berikutnya.
- Dokter gigi pemula (mahasiswa S2 Konservasi Gigi) harus berkonsultasi dengan dokter senior di setiap langkah, sehingga perawatan memakan waktu lama.
- PSA bisa berlangsung beberapa kali kunjungan, jadi riwayat tiap tahap harus tersimpan supaya perawatan bisa dilanjutkan dari titik terakhir.

## 3. Tujuan

| # | Tujuan | Ukuran keberhasilan (untuk demo) |
|---|---|---|
| G1 | Membantu dokter mengambil keputusan di setiap tahap PSA sesuai teori PSA | Semua jalur pohon keputusan P01–P07 / T01–T06 bisa dijalankan dan hasilnya sama dengan tabel basis pengetahuan |
| G2 | Memberi rekomendasi tindakan untuk setiap fakta hasil pemeriksaan | Setiap jawaban yang memicu tindakan menampilkan kode T, nama tindakan, dan aturan yang terpicu |
| G3 | Mengurangi ketergantungan pada konsultasi dokter senior | Dokter bisa menyelesaikan satu siklus PSA tanpa keluar dari aplikasi |
| G4 | Menyimpan riwayat perawatan pasien | Pasien lama bisa dilanjutkan dari tahap terakhir, dan rekam medis menampilkan semua langkah berurutan |

### Non-goals (di luar cakupan)

Sesuai batasan masalah TA:

- Sistem **tidak** menganalisis hasil diagnosis. Analisis dilakukan dokter, lalu hasilnya dimasukkan ke aplikasi.
- Sistem **tidak** melakukan pengolahan citra rontgen. Hasil rontgen dibaca dokter.
- Sistem **tidak** memantau data pasien di latar belakang dan **tidak** memunculkan peringatan klinis sendiri (bukan unsolicited advice).
- Sistem **tidak** mengambil keputusan sendiri. Keputusan dan tindakan tetap di tangan dokter (bukan autonomous system).

Untuk prototype:

- Tanpa backend, tanpa database server. Data disimpan di `localStorage` browser.
- Tanpa keamanan produksi (password disimpan apa adanya, tanpa hashing). Cukup untuk demo.

## 4. Kategori CDSS

**Solicited advice.** Saran hanya muncul setelah dokter membuka perawatan pasien dan memasukkan hasil pemeriksaan. Saran hanya tampil di halaman tahap yang sedang dibuka.

Konsekuensi untuk desain:

- Tidak ada notifikasi klinis otomatis, pop-up peringatan, atau pengingat di luar halaman perawatan.
- Notifikasi "pasien baru" di dashboard dokter adalah notifikasi administratif, bukan saran klinis.
- Setiap rekomendasi butuh konfirmasi dokter ("Tindakan sudah dilakukan") sebelum alur lanjut.

## 5. Pengguna dan peran

| Peran | Siapa | Kebutuhan utama |
|---|---|---|
| Admin | Pengelola sistem di klinik / RSGM | Membuat dan menghapus akun dokter gigi PSA dan resepsionis |
| Resepsionis | Petugas pendaftaran | Mendaftarkan pasien baru, mengarahkan ke dokter tertentu, memindahkan pasien ke dokter lain |
| Dokter gigi PSA | Dokter / mahasiswa S2 Konservasi Gigi | Melihat pasien baru dan pasien lama, menjalankan petunjuk perawatan per tahap, melihat rekam medis dan hasil akhir |

### Akun demo (seed)

| Username | Password | Peran |
|---|---|---|
| `admin` | `admin123` | Admin |
| `resepsionis` | `resep123` | Resepsionis |
| `drg.andi` | `dokter123` | Dokter gigi PSA |
| `drg.sinta` | `dokter123` | Dokter gigi PSA |

Seed juga berisi minimal 4 pasien dalam status berbeda (baru, di tengah perawatan multikunjungan, menunggu kontrol 6 bulan, sudah berhasil) supaya semua layar bisa didemokan tanpa input manual.

## 6. Alur antar pengguna

1. Admin membuat akun dokter gigi PSA dan resepsionis.
2. Resepsionis mendaftarkan pasien baru dan mengarahkannya ke dokter tertentu.
3. Dokter gigi login, lalu melihat pasien baru atau melanjutkan pasien lama dari tahap perawatan terakhir.
4. Di setiap tahap, sistem menampilkan pemeriksaan yang harus dilakukan. Dokter mengisi hasilnya, lalu sistem menampilkan tindakan berikutnya.
5. Hasil setiap tahap disimpan ke riwayat perawatan sampai status akhir PSA (berhasil atau gagal) diketahui.

## 7. Basis pengetahuan dan pohon keputusan

### 7.1 Tabel relasi pemeriksaan dan tindakan (dari tugas)

| Pemeriksaan (node) | Hasil yang memicu tindakan | Tindakan (daun) |
|---|---|---|
| P01 Cek kebersihan mulut dan gigi | Kotor | T01 Rujuk ke bagian perio, lalu cek kebersihan lagi |
| P02 Cek sakit gigi | Sakit | T02 Beri obat penghilang rasa sakit, lalu cek sakit lagi |
| P03 Cek saraf dengan cairan CE | Positif (terasa sakit) | T03 Matikan saraf, lalu cek saraf lagi |
| P04 Cek saraf dengan perkusi, palpasi, mobilitas | Positif | T03 Matikan saraf, lalu cek saraf lagi |
| P05 Cek saluran akar dengan rontgen, ambil dan isi saluran akar | Belum selesai | T04 Tambal sementara, lalu kembali ke P05 |
| P06 Kontrol paska 1 minggu | Sakit | T05 Ulangi perawatan dari P01 |
| P07 Kontrol paska 6 bulan | Sakit / tidak sakit | T05 Ulangi dari P01 / T06 PSA berhasil |

### 7.2 Aturan lengkap (rule base untuk mesin inferensi)

Aturan ditulis dalam bentuk JIKA–MAKA. Setiap aturan punya ID supaya bisa ditampilkan di UI sebagai penjelasan ("aturan yang terpicu").

| ID | JIKA | MAKA | Lanjut ke |
|---|---|---|---|
| R01 | P01 = Bersih | — | P02 |
| R02 | P01 = Kotor | T01 Rujuk ke bagian perio | P01 (cek ulang) |
| R03 | P02 = Tidak sakit | — | P03 |
| R04 | P02 = Sakit | T02 Beri obat penghilang rasa sakit | P02 (cek ulang) |
| R05 | P03 = Negatif | — | P04 |
| R06 | P03 = Positif | T03 Matikan saraf | P03 (cek ulang) |
| R07 | P04 perkusi = Negatif DAN palpasi = Negatif DAN mobilitas = Negatif | — | P05 |
| R08 | P04 perkusi = Positif ATAU palpasi = Positif ATAU mobilitas = Positif | T03 Matikan saraf | P03 (cek saraf ulang) |
| R09 | P05 = Selesai (saluran akar sudah diisi) | — | P06 (jadwalkan kontrol +7 hari) |
| R10 | P05 = Belum selesai | T04 Tambal sementara | P05 (kunjungan berikutnya) |
| R11 | P06 = Tidak sakit | — | P07 (jadwalkan kontrol +6 bulan) |
| R12 | P06 = Sakit | T05 Ulangi perawatan dari P01 | P01 (siklus baru) |
| R13 | P07 = Tidak sakit | T06 PSA berhasil | Selesai, status **Berhasil** |
| R14 | P07 = Sakit | T05 Ulangi perawatan dari P01 | Status siklus **Gagal**, dokter bisa membuka siklus baru dari P01 |

Contoh forward chaining dari TA: gigi diberi cairan CE (P03). Jika pasien tidak merasa sakit (R05), gigi dicek dengan perkusi, palpasi, dan mobilitas (P04). Jika salah satunya terasa sakit (R08), saraf dianggap masih hidup, sehingga sistem menyarankan T03 Matikan saraf.

### 7.3 Jalur sekali kunjungan vs multikunjungan

Ditentukan dokter di P05 berdasarkan hasil rontgen (dibaca dokter, bukan sistem):

- **Sekali kunjungan.** Rontgen, pengambilan, dan pengisian saluran akar selesai di kunjungan yang sama. P05 langsung diisi "Selesai" dan lanjut ke P06.
- **Multikunjungan.** Jika P05 "Belum selesai", sistem menyarankan T04 Tambal sementara. Dokter lalu memilih:
  - **Simpan** — kunjungan diakhiri, pasien masuk daftar pasien lama dengan tautan "Lanjutkan dari P05".
  - **Lanjut** — dokter tetap di P05 pada sesi yang sama (misal tahap pengambilan selesai, lanjut pengisian).

### 7.4 Asumsi yang perlu dicek ke TA asli

- **A1.** Setelah T03 di P04, alur kembali ke P03 (tes CE ulang), mengikuti teks "lalu cek saraf lagi". Kalau di TA kembalinya ke P04, cukup ubah `returnTo` di file basis pengetahuan.
- **A2.** Dokumen tugas menyebut rekam medis "perawatan 1–8", sedangkan tabel hanya P01–P07. Prototype memecah P05 menjadi dua sub-langkah untuk rekam medis (5 = rontgen & pengambilan saluran akar, 6 = pengisian saluran akar), sehingga P06 = perawatan 7 dan P07 = perawatan 8. Entri P05 dengan hasil "Belum selesai" dicatat sebagai perawatan 5, sedangkan entri P05 "Selesai" dicatat sebagai perawatan 6. Mapping ini disimpan di satu file konfigurasi supaya mudah diganti.
- **A3.** P06 "Sakit" mengulang dari P01 di kasus yang sama (siklus +1) tanpa menandai gagal. Status **Gagal** hanya diberikan di P07.

## 8. Kebutuhan fungsional

Prioritas: **P0** wajib untuk demo, **P1** sebaiknya ada, **P2** opsional.

### F1. Login multi-level (Semua) — P0

- Login dengan username dan password.
- Setelah login, user diarahkan ke dashboard sesuai peran.
- Route dilindungi per peran. Membuka halaman peran lain mengarah ke halaman "Akses ditolak".
- Logout menghapus sesi.
- **Validasi:** username/password kosong atau salah menampilkan pesan "Username atau password salah."

### F2. Manajemen data user (Admin) — P0

- Melihat daftar user (nama, username, peran).
- Menambah akun dokter gigi PSA atau resepsionis (nama lengkap, username, password, peran).
- Menghapus akun, dengan dialog konfirmasi.
- Tidak bisa menghapus akun sendiri. Dokter yang masih punya pasien aktif tidak bisa dihapus sebelum pasiennya dipindahkan (tampilkan pesan).
- **Validasi:** semua field wajib; username harus unik; password minimal 6 karakter.

### F3. Manajemen data pasien (Resepsionis) — P0

- Melihat daftar pasien (no. RM, nama, dokter, status, tanggal daftar), dengan pencarian nama / no. RM dan filter dokter.
- Mendaftarkan pasien baru: nama, tanggal lahir, jenis kelamin, no. telepon, alamat, keluhan utama, gigi yang dirawat (nomor gigi FDI), dokter tujuan. No. RM dibuat otomatis (`RM-YYYY-0001`).
- Memindahkan pasien ke dokter lain. Riwayat perawatan ikut pindah; tercatat di rekam medis siapa yang memindahkan dan kapan.
- **Validasi:** nama, tanggal lahir, jenis kelamin, gigi yang dirawat, dan dokter tujuan wajib diisi.

### F4. Daftar pasien baru dan pasien lama (Dokter) — P0

- Dashboard dokter hanya menampilkan pasien miliknya.
- Bagian **Pasien baru**: pasien yang belum pernah diperiksa, dengan badge jumlah. Tombol "Mulai perawatan" → P01.
- Bagian **Pasien lama**: pasien dengan perawatan berjalan. Tiap baris menampilkan tahap terakhir (misal "Terakhir: P05 · Tambal sementara") dan tombol "Lanjutkan dari P05".
- Bagian **Menunggu kontrol**: pasien di P06/P07 beserta tanggal kontrol yang dijadwalkan.
- Bagian **Selesai**: pasien dengan status akhir berhasil atau gagal.

### F5. Petunjuk perawatan per tahap (Dokter) — P0, inti SPK

- Menampilkan stepper P01–P07 dengan tahap aktif, tahap selesai, dan tahap belum.
- Kartu pemeriksaan berisi: kode dan nama pemeriksaan, petunjuk singkat cara pemeriksaan, input hasil (pilihan tunggal; P04 berupa tiga pilihan positif/negatif), dan catatan opsional.
- Setelah dokter menekan "Simpan hasil", mesin inferensi mengevaluasi aturan:
  - Jika ada tindakan (T), tampil **kartu rekomendasi**: kode dan nama tindakan, penjelasan aturan yang terpicu ("JIKA P03 = Positif MAKA T03"), dan tombol "Tindakan sudah dilakukan — cek ulang P03".
  - Jika tidak ada tindakan, tampil konfirmasi singkat lalu lanjut ke node berikutnya.
- Dokter tidak bisa melompati tahap. Tahap berikutnya hanya terbuka jika hasil tahap sebelumnya baik.
- Setiap evaluasi (input, aturan, tindakan, node berikutnya) langsung disimpan ke riwayat.

### F6. Jalur sekali kunjungan dan multikunjungan (Dokter) — P0

- Di P05 dokter memilih jalur berdasarkan hasil rontgen: Sekali kunjungan / Multikunjungan.
- Multikunjungan dengan hasil "Belum selesai": setelah T04, tampil dua tombol **Simpan & akhiri kunjungan** dan **Lanjut**.
- Nomor kunjungan bertambah setiap kali dokter memilih "Simpan & akhiri kunjungan" atau menyimpan P05/P06 yang menjadwalkan kontrol.

### F7. Rekam medis / riwayat perawatan (Dokter) — P0

- Halaman per pasien: identitas pasien, status saat ini, lalu timeline langkah yang dikelompokkan per siklus dan per kunjungan.
- Setiap entri: tanggal & jam, perawatan ke-n (1–8), kode node, hasil input, aturan terpicu, tindakan (jika ada), catatan, nama dokter.
- Read-only. Entri tidak bisa diedit atau dihapus (prinsip rekam medis).
- Tombol cetak memakai stylesheet print (P1).

### F8. Informasi hasil akhir (Dokter) — P0

- Setelah P07 diisi, tampil layar hasil akhir: **PSA Berhasil** (T06) atau **PSA Gagal** (T05).
- Untuk Gagal: tombol "Mulai siklus baru dari P01".
- Ringkasan: jumlah kunjungan, jumlah siklus, tanggal mulai dan selesai, daftar tindakan yang pernah diberikan.

### F9. Validasi input (Semua) — P0

- Pesan kesalahan untuk login salah.
- Pesan kesalahan inline per field untuk form tambah pasien dan tambah user yang tidak lengkap.
- Tombol submit tetap aktif. Validasi jalan saat submit dan saat field ditinggalkan (on blur), lalu fokus pindah ke field pertama yang error.

### F10. Visualisasi pohon keputusan (Semua peran login) — P1

- Halaman yang menggambar pohon P01–P07 dan T01–T06 lengkap dengan panah dan label hasil.
- Bila dibuka dari halaman perawatan pasien, jalur yang sudah dilalui pasien di-highlight.
- Berguna untuk presentasi tugas: menunjukkan bahwa UI dan basis pengetahuan konsisten.

### F11. Reset data demo — P1

- Tombol di menu admin untuk menghapus `localStorage` dan memuat ulang data seed.

### Fitur pengembangan (dari saran TA) — P2, tidak dibangun

- Analisis citra rontgen gigi dengan teknik pengolahan citra.
- Integrasi dengan bagian kedokteran gigi lain (perio, scaling).
- Petunjuk pelaksanaan PSA yang lebih detail, disertai animasi.

Boleh ditampilkan sebagai kartu "Segera hadir" di halaman Tentang.

## 9. Model data

```ts
type Role = 'admin' | 'resepsionis' | 'dokter';

interface User {
  id: string;
  nama: string;
  username: string;      // unik
  password: string;      // plain text, khusus prototype
  role: Role;
  createdAt: string;     // ISO
}

type StatusPasien =
  | 'baru'               // belum pernah diperiksa
  | 'dalam_perawatan'    // ada siklus aktif di P01–P05
  | 'menunggu_kontrol'   // di P06 atau P07
  | 'berhasil'
  | 'gagal';

interface Pasien {
  id: string;
  noRM: string;          // RM-2026-0001
  nama: string;
  tglLahir: string;
  jenisKelamin: 'L' | 'P';
  telepon?: string;
  alamat?: string;
  keluhan?: string;
  gigi: string;          // nomor gigi FDI, misal "36"
  dokterId: string;
  status: StatusPasien;
  createdAt: string;
}

type NodeId = 'P01' | 'P02' | 'P03' | 'P04' | 'P05' | 'P06' | 'P07';
type TindakanId = 'T01' | 'T02' | 'T03' | 'T04' | 'T05' | 'T06';

interface KasusPSA {
  id: string;
  pasienId: string;
  siklus: number;        // mulai 1, +1 setiap T05
  jalur?: 'sekali' | 'multi';
  currentNode: NodeId | 'SELESAI';
  kunjunganKe: number;
  jadwalKontrol?: string; // tanggal kontrol P06/P07
  status: 'aktif' | 'berhasil' | 'gagal';
  mulai: string;
  selesai?: string;
}

interface RiwayatEntry {
  id: string;
  kasusId: string;
  pasienId: string;
  siklus: number;
  kunjunganKe: number;
  perawatanKe: number;   // 1–8, lihat asumsi A2
  nodeId: NodeId;
  input: Record<string, string>;  // misal { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' }
  ruleId: string;        // R01–R14
  tindakanId?: TindakanId;
  nextNode: NodeId | 'SELESAI';
  catatan?: string;
  dokterId: string;
  createdAt: string;
}

interface LogPindahDokter {
  id: string;
  pasienId: string;
  dariDokterId: string;
  keDokterId: string;
  olehUserId: string;
  createdAt: string;
}
```

## 10. Daftar halaman

| Route | Peran | Isi |
|---|---|---|
| `/login` | Publik | Form login |
| `/admin/users` | Admin | Daftar user, tambah, hapus |
| `/resepsionis/pasien` | Resepsionis | Daftar pasien, cari, filter |
| `/resepsionis/pasien/baru` | Resepsionis | Form daftar pasien |
| `/dokter` | Dokter | Dashboard: pasien baru, pasien lama, menunggu kontrol, selesai |
| `/dokter/pasien/:id/perawatan` | Dokter | Petunjuk perawatan per tahap (inti SPK) |
| `/dokter/pasien/:id/rekam-medis` | Dokter | Timeline riwayat perawatan |
| `/dokter/pasien/:id/hasil` | Dokter | Hasil akhir PSA |
| `/pohon-keputusan` | Semua (login) | Visualisasi pohon keputusan |
| `/tentang` | Semua (login) | Info TA acuan, kategori CDSS, disclaimer, fitur pengembangan |
| `/403` | — | Akses ditolak |

## 11. Kebutuhan non-fungsional

- **Platform:** browser desktop modern (Chrome, Edge, Firefox). Layout tetap bisa dipakai di tablet landscape (≥ 1024 px).
- **Bahasa:** seluruh UI dalam Bahasa Indonesia.
- **Penyimpanan:** `localStorage`, dengan versi skema supaya seed bisa di-reset kalau struktur berubah.
- **Kinerja:** evaluasi aturan instan (< 50 ms); tanpa request jaringan.
- **Transparansi:** setiap rekomendasi menampilkan aturan yang terpicu, supaya dokter tahu alasan sistem.
- **Disclaimer:** footer dan halaman Tentang menampilkan "Prototype untuk keperluan akademik. Bukan alat bantu klinis yang tervalidasi."

## 12. Kriteria penerimaan (acceptance)

1. Login dengan keempat akun demo membuka dashboard yang benar; login salah menampilkan pesan error.
2. Admin bisa menambah resepsionis baru, lalu akun itu bisa login.
3. Resepsionis mendaftarkan pasien ke `drg.andi`; pasien muncul di "Pasien baru" milik `drg.andi` dan tidak muncul di `drg.sinta`.
4. Resepsionis memindahkan pasien ke `drg.sinta`; pasien beserta riwayatnya pindah.
5. Jalur bahagia: P01 Bersih → P02 Tidak sakit → P03 Negatif → P04 semua negatif → P05 Sekali kunjungan, Selesai → P06 Tidak sakit → P07 Tidak sakit → layar **PSA Berhasil**.
6. Jalur loop: P03 Positif → T03 tampil dengan aturan R06 → konfirmasi → kembali ke P03.
7. Jalur P04: perkusi negatif, palpasi positif → T03 tampil (R08) → kembali ke P03.
8. Multikunjungan: P05 Belum selesai → T04 → "Simpan & akhiri kunjungan" → pasien muncul di "Pasien lama" dengan tombol "Lanjutkan dari P05".
9. P06 Sakit → T05 → siklus 2 dimulai dari P01; rekam medis menampilkan siklus 1 dan 2 terpisah.
10. P07 Sakit → layar **PSA Gagal** dengan tombol mulai siklus baru.
11. Rekam medis menampilkan semua langkah di atas berurutan dengan aturan dan tindakan yang benar.
12. Unit test mesin inferensi lulus untuk R01–R14.

## 13. Referensi

- Zulfahmi. (2014). *Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi dengan Model Pohon Keputusan* [Tugas akhir, Universitas Islam Indonesia]. https://dspace.uii.ac.id/123456789/65176
- Turban, E., dkk. (2005). *Decision Support System and Intelligent Systems* (ed. 7, Jilid 1). Yogyakarta: Penerbit Andi.
