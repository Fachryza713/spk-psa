# Software Requirements Specification (SRS)

## SPK PSA — Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 7 Desember 2026 |
| Mata kuliah | Sistem Pendukung Keputusan Klinis (SPKK) |
| Penyusun | Fachryza Manggalih Enno Dellavito (24523074), Muhammad Yusril Irawan (24523118), Janu Farras Saguna (24523135) |
| Acuan format | ISO/IEC/IEEE 29148 (struktur disederhanakan dari IEEE 830) |
| Dokumen terkait | `PRD.md`, `FSD.md`, `USER-WORKFLOW.md`, `UI-UX-DESIGN-SYSTEM.md`, `AGENT.md` |

### Riwayat revisi

| Versi | Tanggal | Perubahan |
|---|---|---|
| 1.0 | 2026-12-07 | Versi pertama, diturunkan dari PRD v1 |

---

## 1. Pendahuluan

### 1.1 Tujuan dokumen

Dokumen ini mendefinisikan kebutuhan perangkat lunak untuk prototype web SPK PSA secara lengkap dan dapat diuji. SRS menjawab **apa** yang harus dilakukan sistem. Detail **bagaimana** sistem berperilaku di tiap layar (field, validasi, pesan, algoritma) ada di `FSD.md`.

Pembaca dokumen:

- Anggota kelompok (pengembang dan penguji).
- Dosen pengampu SPKK (penilai).
- Coding agent yang membangun prototype.

### 1.2 Lingkup produk

SPK PSA adalah aplikasi web yang memandu dokter gigi melakukan perawatan saluran akar (PSA) tahap demi tahap. Sistem menampilkan pemeriksaan yang harus dilakukan, menerima hasilnya, lalu memberi rekomendasi tindakan berdasarkan pohon keputusan dengan penalaran maju (forward chaining). Riwayat setiap tahap disimpan sebagai rekam medis sampai status akhir PSA diketahui.

Produk ini adalah **prototype akademik** berdasarkan tugas akhir Zulfahmi (2014). Prototype berjalan sepenuhnya di browser tanpa server.

Manfaat yang diharapkan:

- Dokter gigi pemula bisa menjalankan PSA sesuai teori tanpa konsultasi di setiap langkah.
- Rekomendasi konsisten dan bisa dijelaskan (aturan yang terpicu ditampilkan).
- Perawatan multikunjungan bisa dilanjutkan dari tahap terakhir.

### 1.3 Definisi, akronim, dan singkatan

| Istilah | Arti |
|---|---|
| PSA | Perawatan Saluran Akar, terapi endodontik untuk mempertahankan gigi yang kerusakannya sudah mencapai akar |
| SPK / SPKK | Sistem Pendukung Keputusan / Sistem Pendukung Keputusan Klinis |
| CDSS | Clinical Decision Support System |
| Solicited advice | Kategori CDSS yang memberi saran hanya ketika diminta pengguna |
| Forward chaining | Penalaran maju: dari fakta menuju kesimpulan dengan mencocokkan aturan JIKA–MAKA |
| Node P | Pemeriksaan, P01–P07 |
| Tindakan T | Daun pohon keputusan, T01–T06 |
| Aturan R | Aturan JIKA–MAKA, R01–R14 |
| Siklus | Satu putaran perawatan dari P01 sampai P06/P07. Siklus baru dimulai setelah T05 |
| Kunjungan | Satu kali kedatangan pasien ke dokter |
| Kasus PSA | Satu episode perawatan PSA untuk satu pasien, bisa berisi beberapa siklus |
| CE | Chlor ethyl, cairan untuk tes vitalitas saraf |
| FDI | Notasi penomoran gigi dua digit (contoh: 36 = molar pertama kiri bawah) |
| No. RM | Nomor rekam medis |
| Seed | Data contoh yang dimuat otomatis saat aplikasi pertama dibuka |

### 1.4 Referensi

1. Zulfahmi. (2014). *Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi dengan Model Pohon Keputusan* [Tugas akhir, Universitas Islam Indonesia]. https://dspace.uii.ac.id/123456789/65176
2. Turban, E., dkk. (2005). *Decision Support System and Intelligent Systems* (ed. 7, Jilid 1). Yogyakarta: Penerbit Andi.
3. ISO/IEC/IEEE 29148:2018. *Systems and software engineering — Life cycle processes — Requirements engineering*.
4. W3C. *Web Content Accessibility Guidelines (WCAG) 2.1*.
5. Dokumen tugas kelompok "Tugas SPKK – SPK Perawatan Saluran Akar Gigi".

### 1.5 Sistematika dokumen

Bab 2 menjelaskan gambaran umum produk. Bab 3 berisi kebutuhan spesifik (fungsional, antarmuka, non-fungsional, data). Bab 4 berisi matriks keterlacakan. Lampiran berisi basis pengetahuan.

---

## 2. Deskripsi umum

### 2.1 Perspektif produk

SPK PSA adalah produk mandiri (standalone). Prototype tidak terhubung ke sistem rumah sakit, sistem rekam medis elektronik, atau perangkat radiologi.

```
┌──────────────────────── Browser ────────────────────────┐
│                                                         │
│  ┌──────────────┐   ┌───────────────┐   ┌────────────┐  │
│  │  Antarmuka   │──▶│ Store (state) │──▶│ localStorage│  │
│  │  (React)     │◀──│               │◀──│ spk-psa:v1 │  │
│  └──────┬───────┘   └───────┬───────┘   └────────────┘  │
│         │                   │                           │
│         │           ┌───────▼────────┐  ┌────────────┐  │
│         └──────────▶│ Mesin inferensi│◀─│ Basis      │  │
│                     │ (forward chain)│  │ pengetahuan│  │
│                     └────────────────┘  └────────────┘  │
└─────────────────────────────────────────────────────────┘
```

### 2.2 Fungsi utama produk

1. Autentikasi multi-level (admin, resepsionis, dokter gigi PSA).
2. Manajemen akun dokter dan resepsionis.
3. Pendaftaran pasien, penugasan ke dokter, dan pemindahan antar dokter.
4. Dashboard dokter: pasien baru, pasien lama, menunggu kontrol, selesai.
5. Petunjuk perawatan per tahap berbasis pohon keputusan (inti SPK).
6. Jalur sekali kunjungan dan multikunjungan.
7. Penjadwalan kontrol paska 1 minggu dan 6 bulan.
8. Rekam medis (riwayat perawatan) per pasien.
9. Informasi hasil akhir PSA (berhasil / gagal).
10. Visualisasi pohon keputusan.

### 2.3 Kelas dan karakteristik pengguna

| Kelas pengguna | Karakteristik | Frekuensi | Hak akses |
|---|---|---|---|
| Admin | Staf IT atau pengelola klinik. Paham komputer, tidak perlu paham klinis | Jarang (saat ada pegawai baru/keluar) | Manajemen user, reset data demo |
| Resepsionis | Petugas pendaftaran. Paham komputer dasar, tidak perlu paham klinis | Sering (setiap pasien datang) | Manajemen data pasien |
| Dokter gigi PSA | Dokter gigi atau mahasiswa S2 Konservasi Gigi. Paham teori PSA, belum tentu berpengalaman | Sering (setiap tindakan) | Pasien miliknya, perawatan, rekam medis, hasil akhir, pohon keputusan |

### 2.4 Lingkungan operasi

| Aspek | Ketentuan |
|---|---|
| Perangkat | PC/laptop klinik; tablet landscape sebagai pendukung |
| Resolusi minimum | 1024 × 768 px |
| Browser | Chrome, Edge, Firefox versi stabil terbaru; Safari 16+ |
| Jaringan | Tidak dibutuhkan setelah aplikasi dimuat (kecuali memuat font) |
| Penyimpanan | `localStorage` browser, ± 5 MB per origin |

### 2.5 Batasan desain dan implementasi

| ID | Batasan |
|---|---|
| C-01 | Sistem tidak menganalisis hasil diagnosis. Dokter menganalisis, lalu memasukkan hasilnya. |
| C-02 | Sistem tidak melakukan pengolahan citra rontgen. |
| C-03 | Sistem termasuk kategori **solicited advice**: tidak memantau data di latar belakang dan tidak memunculkan peringatan klinis sendiri. |
| C-04 | Sistem tidak mengambil keputusan otomatis. Setiap tindakan butuh konfirmasi dokter. |
| C-05 | Data disimpan di Supabase (Postgres) dengan Row Level Security. |
| C-06 | Stack: React 18, TypeScript, Vite, Tailwind CSS (lihat `AGENT.md`). |
| C-07 | Seluruh antarmuka berbahasa Indonesia. |
| C-08 | Alur klinis hanya boleh didefinisikan di basis pengetahuan, tidak di komponen antarmuka. |

### 2.6 Dokumentasi pengguna

- Halaman **Tentang** di dalam aplikasi (latar belakang TA, kategori CDSS, batasan, disclaimer).
- Kotak **Akun demo** di halaman login.
- `README.md` di repositori (cara menjalankan).

### 2.7 Asumsi dan ketergantungan

| ID | Asumsi |
|---|---|
| AS-01 | Setelah T03 yang dipicu P04, alur kembali ke P03. |
| AS-02 | Rekam medis "perawatan 1–8" dipetakan: P01–P04 = 1–4, P05 belum selesai = 5, P05 selesai = 6, P06 = 7, P07 = 8. |
| AS-03 | P06 "Sakit" memulai siklus baru tanpa status gagal. Status gagal hanya diberikan di P07. |
| AS-04 | Satu pasien hanya dirawat untuk satu gigi dalam satu kasus PSA. |
| AS-05 | Satu browser dipakai bersama oleh semua peran saat demo; tidak ada sinkronisasi antar perangkat. |
| AS-06 | Teks petunjuk pemeriksaan dan penjelasan tindakan adalah ringkasan umum dan akan disesuaikan dengan TA asli. |

---

## 3. Kebutuhan spesifik

Prioritas mengikuti MoSCoW: **M** (Must), **S** (Should), **C** (Could), **W** (Won't, untuk versi ini).

Setiap kebutuhan diverifikasi dengan metode: **T** (test/uji), **D** (demonstrasi), **I** (inspeksi kode/dokumen).

### 3.1 Kebutuhan antarmuka eksternal

#### 3.1.1 Antarmuka pengguna

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| UI-01 | Sistem harus menyediakan layout dengan sidebar navigasi sesuai peran dan topbar berisi nama pengguna. | M | D |
| UI-02 | Sistem harus menampilkan kode P, T, dan R dengan bentuk visual yang berbeda dan konsisten di semua layar. | M | I |
| UI-03 | Sistem harus menampilkan disclaimer akademik di footer setiap halaman setelah login. | M | I |
| UI-04 | Sistem harus memakai dialog dan toast buatan sendiri, bukan `alert()`, `confirm()`, atau `prompt()` browser. | M | I |
| UI-05 | Layout harus tetap bisa dipakai pada lebar 1024 px tanpa scroll horizontal. | M | D |

Spesifikasi visual lengkap ada di `UI-UX-DESIGN-SYSTEM.md`.

#### 3.1.2 Antarmuka perangkat keras

Tidak ada. Sistem tidak terhubung ke perangkat radiologi, printer khusus, atau pembaca kartu.

#### 3.1.3 Antarmuka perangkat lunak

| ID | Kebutuhan |
|---|---|
| SI-01 | Sistem menyimpan seluruh data di Web Storage API (`localStorage`) dengan satu key `spk-psa:v1`. |
| SI-02 | Sistem memuat font dari Google Fonts; jika gagal, memakai font sistem. |

#### 3.1.4 Antarmuka komunikasi

Tidak ada. Prototype tidak melakukan request jaringan untuk data.

### 3.2 Kebutuhan fungsional

#### 3.2.1 Autentikasi dan otorisasi (AUTH)

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-AUTH-01 | Sistem harus memungkinkan pengguna login dengan username dan password. | M | T |
| FR-AUTH-02 | Sistem harus menolak login jika username tidak ada atau password salah, dengan satu pesan umum yang tidak membedakan keduanya. | M | T |
| FR-AUTH-03 | Sistem harus mengarahkan pengguna ke halaman awal sesuai peran setelah login berhasil. | M | T |
| FR-AUTH-04 | Sistem harus mencegah pengguna membuka halaman peran lain dan menampilkan halaman "Akses ditolak". | M | T |
| FR-AUTH-05 | Sistem harus mengarahkan pengguna yang belum login ke halaman login saat membuka halaman terlindungi. | M | T |
| FR-AUTH-06 | Sistem harus menyediakan logout yang menghapus sesi. | M | T |
| FR-AUTH-07 | Sistem harus mempertahankan sesi saat halaman di-refresh. | S | T |
| FR-AUTH-08 | Halaman login harus menampilkan daftar akun demo yang bisa diklik untuk mengisi form. | S | D |

#### 3.2.2 Manajemen user (USR) — Admin

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-USR-01 | Sistem harus menampilkan daftar semua user beserta nama, username, peran, dan tanggal dibuat. | M | D |
| FR-USR-02 | Sistem harus memungkinkan admin menambah akun dengan peran dokter atau resepsionis. | M | T |
| FR-USR-03 | Sistem harus menolak username yang sudah dipakai. | M | T |
| FR-USR-04 | Sistem harus memungkinkan admin menghapus akun dokter atau resepsionis setelah konfirmasi. | M | T |
| FR-USR-05 | Sistem harus menolak penghapusan akun admin. | M | T |
| FR-USR-06 | Sistem harus menolak penghapusan dokter yang masih punya pasien, dan memberi tahu jumlah pasiennya. | M | T |
| FR-USR-07 | Sistem harus menyediakan fungsi reset data demo yang mengembalikan semua data ke seed, setelah konfirmasi. | S | T |

#### 3.2.3 Manajemen pasien (PSN) — Resepsionis

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-PSN-01 | Sistem harus menampilkan daftar pasien beserta no. RM, nama, gigi, dokter, status, dan tanggal daftar. | M | D |
| FR-PSN-02 | Sistem harus menyediakan pencarian pasien berdasarkan nama atau no. RM. | S | T |
| FR-PSN-03 | Sistem harus menyediakan filter pasien berdasarkan dokter dan status. | S | T |
| FR-PSN-04 | Sistem harus memungkinkan resepsionis mendaftarkan pasien baru dan memilih dokter tujuan. | M | T |
| FR-PSN-05 | Sistem harus membuat no. RM otomatis dan unik dengan format `RM-YYYY-NNNN`. | M | T |
| FR-PSN-06 | Sistem harus memungkinkan resepsionis memindahkan pasien ke dokter lain setelah konfirmasi, kecuali pasien berstatus berhasil atau gagal. | M | T |
| FR-PSN-07 | Sistem harus memindahkan seluruh riwayat perawatan bersama pasien dan mencatat log pemindahan. | M | T |

#### 3.2.4 Dashboard dokter (DSB)

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-DSB-01 | Sistem harus menampilkan hanya pasien yang ditugaskan ke dokter yang sedang login. | M | T |
| FR-DSB-02 | Sistem harus mengelompokkan pasien menjadi: Pasien baru, Dalam perawatan, Menunggu kontrol, Selesai. | M | D |
| FR-DSB-03 | Sistem harus menampilkan jumlah pasien di setiap kelompok, dengan penanda khusus jika ada pasien baru. | M | D |
| FR-DSB-04 | Untuk pasien dalam perawatan, sistem harus menampilkan tahap terakhir dan tautan untuk melanjutkan dari tahap itu. | M | T |
| FR-DSB-05 | Untuk pasien menunggu kontrol, sistem harus menampilkan tanggal kontrol dan menandai jadwal yang sudah lewat. | S | D |

#### 3.2.5 Mesin inferensi dan basis pengetahuan (KB)

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-KB-01 | Sistem harus menyimpan pemeriksaan (P01–P07), tindakan (T01–T06), dan aturan (R01–R14) dalam satu basis pengetahuan terpisah dari antarmuka. | M | I |
| FR-KB-02 | Sistem harus mengevaluasi input pemeriksaan dengan forward chaining dan menghasilkan tepat satu aturan yang cocok. | M | T |
| FR-KB-03 | Hasil evaluasi harus berisi aturan yang terpicu, tindakan (jika ada), node berikutnya, dan efek status (jika ada). | M | T |
| FR-KB-04 | Mesin inferensi harus menolak input yang tidak lengkap atau nilai di luar pilihan yang didefinisikan. | M | T |
| FR-KB-05 | Hasil evaluasi R01–R14 harus sesuai Lampiran A. | M | T |

#### 3.2.6 Petunjuk perawatan per tahap (PRW) — Dokter

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-PRW-01 | Sistem harus menampilkan pemeriksaan aktif beserta petunjuk dan input hasilnya. | M | D |
| FR-PRW-02 | Sistem harus menampilkan progres tahap P01–P07 (selesai, aktif, belum). | M | D |
| FR-PRW-03 | Sistem harus mengevaluasi hasil setelah dokter menyimpan, lalu menampilkan rekomendasi tindakan atau melanjutkan ke tahap berikutnya. | M | T |
| FR-PRW-04 | Setiap rekomendasi harus menampilkan kode dan nama tindakan, aturan yang terpicu, penjelasan, dan pernyataan bahwa keputusan ada di tangan dokter. | M | D |
| FR-PRW-05 | Sistem harus meminta konfirmasi dokter bahwa tindakan sudah dilakukan sebelum kembali ke pemeriksaan tujuan. | M | T |
| FR-PRW-06 | Sistem tidak boleh mengizinkan dokter melompati tahap. | M | T |
| FR-PRW-07 | Sistem harus menyimpan setiap evaluasi ke riwayat secara langsung. | M | T |
| FR-PRW-08 | Sistem harus memungkinkan dokter memilih jalur sekali kunjungan atau multikunjungan di P05. | M | T |
| FR-PRW-09 | Pada hasil P05 "Belum selesai", sistem harus menawarkan pilihan "Simpan & akhiri kunjungan" atau "Lanjut di sesi ini". | M | T |
| FR-PRW-10 | Sistem harus menyarankan tanggal kontrol (+7 hari setelah R09, +6 bulan setelah R11) yang bisa diubah dokter. | M | T |
| FR-PRW-11 | Sistem harus memungkinkan dokter mengakhiri kunjungan kapan saja; kunjungan berikutnya melanjutkan dari node terakhir. | M | T |
| FR-PRW-12 | Sistem harus menyediakan tombol demo untuk mengisi hasil kontrol sebelum tanggalnya tiba. | S | D |
| FR-PRW-13 | Sistem harus menambah nomor siklus saat aturan R12 terpicu atau saat dokter memulai siklus baru setelah R14. | M | T |

#### 3.2.7 Rekam medis (RM) — Dokter

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-RM-01 | Sistem harus menampilkan identitas pasien dan seluruh riwayat perawatan berurutan waktu. | M | D |
| FR-RM-02 | Riwayat harus dikelompokkan per siklus lalu per kunjungan. | M | D |
| FR-RM-03 | Setiap entri harus menampilkan waktu, perawatan ke-n, node, hasil, aturan, tindakan, catatan, dan nama dokter. | M | D |
| FR-RM-04 | Riwayat tidak boleh bisa diubah atau dihapus. | M | I |
| FR-RM-05 | Rekam medis harus menampilkan log pemindahan dokter. | S | D |
| FR-RM-06 | Rekam medis harus bisa dicetak dengan tata letak khusus cetak. | C | D |

#### 3.2.8 Hasil akhir (HSL) — Dokter

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-HSL-01 | Sistem harus menampilkan status PSA berhasil (T06) atau gagal (T05) setelah P07 diisi. | M | T |
| FR-HSL-02 | Halaman hasil harus menampilkan ringkasan: jumlah kunjungan, jumlah siklus, tanggal mulai dan selesai, daftar tindakan yang pernah diberikan. | M | D |
| FR-HSL-03 | Untuk status gagal, sistem harus menyediakan aksi memulai siklus baru dari P01 setelah konfirmasi. | M | T |

#### 3.2.9 Pohon keputusan (PHN)

Halaman pohon keputusan hanya untuk dokter. Admin dan resepsionis tidak melihat menunya, dan membuka `/pohon-keputusan` diarahkan ke halaman 403.

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-PHN-01 | Sistem harus menampilkan diagram pohon keputusan yang dibangun dari basis pengetahuan yang sama dengan mesin inferensi. | S | I |
| FR-PHN-02 | Jika dibuka untuk pasien tertentu, diagram harus menyorot jalur yang sudah dilalui pasien. | S | D |
| FR-PHN-03 | Halaman harus menampilkan tabel aturan R01–R14. | S | D |

#### 3.2.10 Informasi sistem (SYS)

| ID | Kebutuhan | Prioritas | Verifikasi |
|---|---|---|---|
| FR-SYS-01 | Sistem harus memuat data seed saat `localStorage` kosong atau versi skema berbeda. | M | T |
| FR-SYS-02 | Seed harus berisi akun demo dan minimal empat pasien dengan status berbeda, dan riwayatnya dibentuk lewat mesin inferensi. | M | I |
| FR-SYS-03 | Sistem harus menyediakan halaman Tentang berisi acuan TA, kategori CDSS, batasan, disclaimer, dan fitur pengembangan. | S | D |

#### 3.2.11 Di luar cakupan versi ini (W)

| ID | Kebutuhan | Alasan |
|---|---|---|
| FR-W-01 | Analisis citra rontgen | Batasan C-02; saran pengembangan TA |
| FR-W-02 | Integrasi dengan bagian perio dan scaling | Saran pengembangan TA |
| FR-W-03 | Petunjuk PSA detail dengan animasi | Saran pengembangan TA |
| FR-W-04 | Notifikasi atau peringatan klinis otomatis | Bertentangan dengan C-03 |
| FR-W-05 | Backend, multi-perangkat, sinkronisasi data | Batasan C-05 |

### 3.3 Kebutuhan non-fungsional

#### 3.3.1 Kinerja

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-PERF-01 | Evaluasi satu aturan selesai dalam < 50 ms. | T |
| NFR-PERF-02 | Perpindahan halaman di dalam aplikasi < 300 ms pada laptop kelas menengah. | D |
| NFR-PERF-03 | Ukuran bundle JavaScript produksi (gzip) < 400 KB. | I |

#### 3.3.2 Keamanan (tingkat prototype)

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-SEC-01 | Kontrol akses berbasis peran diterapkan di setiap route. | T |
| NFR-SEC-02 | Dokter hanya dapat membuka pasien yang ditugaskan kepadanya. | T |
| NFR-SEC-03 | Password tidak ditampilkan di daftar user. | I |
| NFR-SEC-04 | Keterbatasan keamanan prototype (password tanpa hash, data di browser) dicantumkan di halaman Tentang dan README. | I |

#### 3.3.3 Keandalan dan integritas data

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-REL-01 | Setiap aksi simpan langsung ditulis ke `localStorage`; refresh tidak menghilangkan data. | T |
| NFR-REL-02 | Jika data di `localStorage` rusak (gagal parse), sistem memuat ulang seed dan menampilkan pemberitahuan. | T |
| NFR-REL-03 | Entri riwayat bersifat append-only. | I |
| NFR-REL-04 | Basis pengetahuan lolos pemeriksaan konsistensi: setiap rujukan ID valid dan tidak ada input yang memicu dua aturan. | T |

#### 3.3.4 Usability

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-USA-01 | Dokter baru bisa menyelesaikan jalur bahagia P01–P07 tanpa panduan dalam ≤ 5 menit. | D (uji pengguna) |
| NFR-USA-02 | Skor System Usability Scale (SUS) rata-rata ≥ 70 dari minimal 5 penguji. | D (uji pengguna) |
| NFR-USA-03 | Semua pesan error menyebut field yang salah dan cara memperbaikinya. | I |

#### 3.3.5 Aksesibilitas

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-ACC-01 | Kontras teks minimal 4.5:1, kontrol form minimal 3:1 (WCAG 2.1 AA). | I |
| NFR-ACC-02 | Semua fungsi bisa dijalankan dengan keyboard; fokus selalu terlihat. | D |
| NFR-ACC-03 | Status tidak hanya disampaikan lewat warna. | I |
| NFR-ACC-04 | Rekomendasi baru diumumkan ke pembaca layar (`aria-live`). | I |

#### 3.3.6 Maintainability

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-MNT-01 | Perubahan aturan klinis cukup dilakukan di file basis pengetahuan tanpa mengubah komponen. | I |
| NFR-MNT-02 | Mesin inferensi punya unit test untuk R01–R14. | T |
| NFR-MNT-03 | Kode memakai TypeScript strict tanpa `any` yang tidak dijelaskan. | I |

#### 3.3.7 Portabilitas

| ID | Kebutuhan | Verifikasi |
|---|---|---|
| NFR-POR-01 | Aplikasi berjalan sama di Chrome, Edge, dan Firefox terbaru. | D |
| NFR-POR-02 | Build produksi bisa di-deploy sebagai situs statis (Vercel, Netlify, GitHub Pages). | D |

### 3.4 Kebutuhan data

#### 3.4.1 Entitas

```
User 1 ───< Pasien (dokterId)
Pasien 1 ───< KasusPSA
KasusPSA 1 ───< RiwayatEntry
Pasien 1 ───< LogPindahDokter
```

| Entitas | Keterangan | Atribut kunci |
|---|---|---|
| User | Akun pengguna | id, username (unik), role |
| Pasien | Data identitas pasien | id, noRM (unik), dokterId |
| KasusPSA | Episode perawatan PSA satu pasien | id, pasienId, siklus, currentNode, status |
| RiwayatEntry | Satu langkah evaluasi | id, kasusId, nodeId, ruleId, createdAt |
| LogPindahDokter | Catatan pemindahan pasien | id, pasienId, dariDokterId, keDokterId |

Kamus data lengkap ada di `FSD.md` §10.

#### 3.4.2 Retensi

Data tersimpan selama `localStorage` browser tidak dihapus. Reset data demo menghapus semua data dan memuat ulang seed.

---

## 4. Matriks keterlacakan

### 4.1 Tujuan PRD ke kebutuhan

| Tujuan PRD | Kebutuhan SRS |
|---|---|
| G1 Bantu keputusan sesuai teori PSA | FR-KB-01..05, FR-PRW-01..03, FR-PRW-06 |
| G2 Rekomendasi untuk setiap fakta | FR-KB-03, FR-PRW-04, FR-PRW-05 |
| G3 Kurangi ketergantungan konsultasi | FR-PRW-01..13, FR-PHN-01..03, NFR-USA-01 |
| G4 Simpan riwayat perawatan | FR-PRW-07, FR-RM-01..06, FR-DSB-04 |

### 4.2 Fitur tugas ke kebutuhan

| Fitur (dokumen tugas §4) | Kebutuhan SRS | Use case (`USER-WORKFLOW.md`) |
|---|---|---|
| Login multi-level | FR-AUTH-01..08 | UC-01, UC-02 |
| Manajemen data user | FR-USR-01..07 | UC-03, UC-04, UC-05, UC-06 |
| Manajemen data pasien | FR-PSN-01..07 | UC-07, UC-08, UC-09 |
| Daftar pasien baru dan lama | FR-DSB-01..05 | UC-10 |
| Petunjuk perawatan per tahap | FR-KB-01..05, FR-PRW-01..07 | UC-11, UC-12 |
| Jalur sekali/multikunjungan | FR-PRW-08..11 | UC-13, UC-14 |
| Rekam medis | FR-RM-01..06 | UC-15 |
| Informasi hasil akhir | FR-HSL-01..03 | UC-16 |
| Validasi input | FR-AUTH-02, FR-USR-03, FR-PSN-04, FR-KB-04, NFR-USA-03 | UC-01, UC-04, UC-08 |

### 4.3 Kebutuhan ke kriteria penerimaan PRD §12

| Kriteria PRD | Kebutuhan |
|---|---|
| 1 | FR-AUTH-01..03 |
| 2 | FR-USR-02 |
| 3 | FR-PSN-04, FR-DSB-01 |
| 4 | FR-PSN-06, FR-PSN-07 |
| 5 | FR-KB-05, FR-PRW-03, FR-HSL-01 |
| 6 | FR-PRW-04, FR-PRW-05 |
| 7 | FR-KB-05 (R08) |
| 8 | FR-PRW-09, FR-DSB-04 |
| 9 | FR-PRW-13, FR-RM-02 |
| 10 | FR-HSL-01, FR-HSL-03 |
| 11 | FR-RM-01..03 |
| 12 | NFR-MNT-02 |

---

## Lampiran A — Basis pengetahuan

### A.1 Pemeriksaan

| Kode | Nama | Input | Nilai |
|---|---|---|---|
| P01 | Cek kebersihan mulut dan gigi | hasil | bersih, kotor |
| P02 | Cek sakit gigi | hasil | tidak_sakit, sakit |
| P03 | Cek saraf dengan cairan CE | hasil | negatif, positif |
| P04 | Cek saraf dengan perkusi, palpasi, mobilitas | perkusi, palpasi, mobilitas | negatif, positif (masing-masing) |
| P05 | Cek saluran akar dengan rontgen, ambil dan isi saluran akar | jalur; status | sekali, multi; selesai, belum_selesai |
| P06 | Kontrol paska 1 minggu | hasil | tidak_sakit, sakit |
| P07 | Kontrol paska 6 bulan | hasil | tidak_sakit, sakit |

### A.2 Tindakan

| Kode | Nama |
|---|---|
| T01 | Rujuk ke bagian perio, lalu cek kebersihan lagi |
| T02 | Beri obat penghilang rasa sakit, lalu cek sakit lagi |
| T03 | Matikan saraf, lalu cek saraf lagi |
| T04 | Tambal sementara, lalu kembali ke P05 |
| T05 | Ulangi perawatan dari P01 |
| T06 | PSA berhasil |

### A.3 Aturan

| ID | JIKA | MAKA | Lanjut ke | Efek |
|---|---|---|---|---|
| R01 | P01 = bersih | — | P02 | — |
| R02 | P01 = kotor | T01 | P01 | — |
| R03 | P02 = tidak_sakit | — | P03 | — |
| R04 | P02 = sakit | T02 | P02 | — |
| R05 | P03 = negatif | — | P04 | — |
| R06 | P03 = positif | T03 | P03 | — |
| R07 | P04 perkusi, palpasi, mobilitas semua = negatif | — | P05 | — |
| R08 | P04 salah satu = positif | T03 | P03 | — |
| R09 | P05 status = selesai | — | P06 | Jadwal kontrol +7 hari, akhiri kunjungan |
| R10 | P05 status = belum_selesai | T04 | P05 | Jalur dipaksa multi |
| R11 | P06 = tidak_sakit | — | P07 | Jadwal kontrol +6 bulan, akhiri kunjungan |
| R12 | P06 = sakit | T05 | P01 | Siklus +1 |
| R13 | P07 = tidak_sakit | T06 | SELESAI | Status kasus berhasil |
| R14 | P07 = sakit | T05 | SELESAI | Status kasus gagal |
