# UI/UX & Design System

## SPK PSA — Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 7 Desember 2026 |
| Dokumen terkait | `FSD.md` (perilaku), `USER-WORKFLOW.md` (alur), `DESIGN.md` (ringkasan dokumen ini untuk coding agent) |

Dokumen ini terdiri dari dua bagian:

- **Bagian A — UI/UX:** siapa penggunanya, bagaimana informasi disusun, wireframe setiap layar, pola interaksi, dan rencana uji.
- **Bagian B — Design system:** token, komponen, pola, dan aturan implementasi.

Semua nilai token di sini sama dengan `DESIGN.md`. Jika berbeda, dokumen ini yang benar.

---

# Bagian A — UI/UX

## A1. Tujuan dan prinsip UX

**Tujuan:** dokter gigi pemula bisa menjalankan PSA sesuai teori, tanpa ragu tentang langkah berikutnya, dan tanpa kehilangan jejak saat perawatan terputus di beberapa kunjungan.

| # | Prinsip | Artinya di layar |
|---|---|---|
| 1 | **Satu langkah, satu fokus** | Halaman perawatan hanya menampilkan satu pemeriksaan aktif atau satu rekomendasi. Info lain dikecilkan di samping. |
| 2 | **Selalu tahu posisi** | Stepper, siklus, kunjungan, dan identitas pasien selalu terlihat. |
| 3 | **Saran yang bisa dijelaskan** | Setiap rekomendasi menampilkan aturan JIKA–MAKA yang terpicu. |
| 4 | **Dokter yang memutuskan** | Sistem menyarankan; dokter mengonfirmasi. Tidak ada aksi otomatis tanpa klik dokter. |
| 5 | **Cegah kesalahan, bukan hanya laporkan** | Tidak bisa melompati tahap; tombol simpan baru aktif saat input lengkap; aksi berisiko butuh konfirmasi. |
| 6 | **Bahasa visual yang konsisten** | P selalu teal, T selalu amber, R selalu outline abu-abu, di semua layar. |

## A2. Persona

### Persona 1 — drg. Andi (Dokter gigi PSA, pengguna utama)

| | |
|---|---|
| Profil | 27 tahun, mahasiswa S2 Konservasi Gigi, praktik di RSGM |
| Konteks | Menangani 4–6 pasien PSA per hari, sering di sela tindakan, sarung tangan terpasang |
| Tujuan | Menjalankan PSA sesuai teori tanpa menunggu konsultasi dokter senior |
| Frustrasi | Lupa sampai mana perawatan pasien multikunjungan; ragu tindakan apa setelah hasil tes tertentu |
| Kebutuhan desain | Target klik besar, hasil pemeriksaan bisa dipilih dengan sekali klik, posisi tahap jelas, alasan rekomendasi terlihat |

### Persona 2 — Mbak Rina (Resepsionis)

| | |
|---|---|
| Profil | 31 tahun, petugas pendaftaran |
| Konteks | Melayani antrean, mengetik cepat, tidak paham istilah klinis |
| Tujuan | Mendaftarkan pasien dengan cepat dan mengarahkannya ke dokter yang tepat |
| Frustrasi | Form panjang, pesan error yang tidak jelas, tidak tahu dokter mana yang sedang sibuk |
| Kebutuhan desain | Form satu halaman, contoh format di setiap field, jumlah pasien aktif per dokter terlihat |

### Persona 3 — Pak Dimas (Admin)

| | |
|---|---|
| Profil | 35 tahun, staf IT klinik |
| Konteks | Membuka aplikasi hanya saat ada pegawai baru atau keluar |
| Tujuan | Menambah dan menghapus akun tanpa merusak data pasien |
| Kebutuhan desain | Tabel user sederhana, penjelasan jelas kenapa akun tidak bisa dihapus |

## A3. Arsitektur informasi

```mermaid
flowchart TD
    L["/login"] --> AD["Admin"]
    L --> RS["Resepsionis"]
    L --> DK["Dokter gigi PSA"]

    AD --> AD1["Manajemen user"]
    AD1 --> AD1a["Sheet: Tambah user"]
    AD1 --> AD1b["Dialog: Hapus user"]
    AD --> AD2["Reset data demo (dialog)"]

    RS --> RS1["Data pasien"]
    RS1 --> RS1a["Dialog: Pindahkan dokter"]
    RS --> RS2["Daftarkan pasien"]

    DK --> DK1["Dashboard pasien"]
    DK1 --> DK2["Petunjuk perawatan"]
    DK2 --> DK3["Rekam medis"]
    DK2 --> DK4["Hasil akhir"]
    DK1 --> DK4
    DK2 --> PH

    DK --> PH["Pohon keputusan"]
    AD & RS & DK --> TT["Tentang"]
```

## A4. Navigasi per peran

| Admin | Resepsionis | Dokter gigi PSA |
|---|---|---|
| Manajemen user (`users`) | Data pasien (`users-round`) | Dashboard pasien (`layout-dashboard`) |
| Tentang (`info`) | Daftarkan pasien (`user-plus`) | Pohon keputusan (`git-fork`) |
| Grup "DATA DEMO": Reset data demo (`rotate-ccw`) | Tentang (`info`) | Tentang (`info`) |

Pohon keputusan hanya untuk dokter; admin dan resepsionis yang membuka `/pohon-keputusan` diarahkan ke 403. Label grup "DATA DEMO" (Figma `7:254`) memakai gaya header tabel (12 px, 600, huruf kapital), warna `--ink-subtle`.

Nama ikon dari Lucide. Halaman perawatan, rekam medis, dan hasil tidak ada di sidebar; dibuka dari dashboard. Breadcrumb di topbar: `Dashboard pasien / Siti Rahmawati / Perawatan`.

## A5. User journey — melanjutkan pasien multikunjungan

| Tahap | Aksi dokter | Yang dipikirkan | Emosi | Keputusan desain |
|---|---|---|---|---|
| Datang ke ruang praktik | Login | "Siapa saja pasien hari ini?" | Netral | Dashboard langsung terbuka setelah login |
| Pasien masuk | Cari pasien di dashboard | "Bu Siti kemarin sampai mana ya?" | Cemas | Baris pasien lama menampilkan "Terakhir: P05 · T04 Tambal sementara · 3 hari lalu" |
| Membuka perawatan | Klik "Lanjutkan dari P05" | "Jalurnya multi, berarti lanjut preparasi" | Lega | Jalur sudah terisi, stepper menunjukkan P01–P04 selesai |
| Pemeriksaan | Ambil & isi saluran akar, pilih "Selesai" | "Sudah selesai, lalu apa?" | Fokus | Satu klik hasil, tombol simpan besar |
| Jadwal kontrol | Terima saran +7 hari, ubah tanggal | "Pasien bisa datang hari Senin" | Puas | Tanggal bisa diubah, default sudah benar |
| Pasien pulang | Klik "Simpan & akhiri kunjungan" | "Tercatat semua" | Yakin | Toast konfirmasi; pasien pindah ke tab Menunggu kontrol |

## A6. Wireframe

Wireframe low-fidelity. Ukuran dan warna mengikuti Bagian B.

### A6.1 Login

```
┌────────────────────────────┬─────────────────────────────────────┐
│                            │                                     │
│  SPK PSA                   │   Masuk                             │
│                            │                                     │
│  Panduan langkah demi      │   ┌ Banner error (jika gagal) ────┐ │
│  langkah perawatan         │   └───────────────────────────────┘ │
│  saluran akar gigi.        │   Username *                        │
│                            │   [___________________________]     │
│                            │   Password *                        │
│                            │   [______________________] [👁]     │
│                            │                                     │
│  Berbasis TA Zulfahmi      │   [          Masuk            ]     │
│  (2014), Teknik            │                                     │
│  Informatika UII           │   ┌ Akun demo ────────────────────┐ │
│                            │   │ admin        admin123   Admin │ │
│  (panel --primary,         │   │ resepsionis  resep123   Resep │ │
│   teks putih)              │   │ drg.andi     dokter123  Dokter│ │
│                            │   │ drg.sinta    dokter123  Dokter│ │
│                            │   └───────────────────────────────┘ │
└────────────────────────────┴─────────────────────────────────────┘
   40%                          60%
```

### A6.2 Admin — Manajemen user

```
Manajemen user                                    [+ Tambah user]
4 user terdaftar

┌───────────────┬──────────────┬───────────┬────────┬──────────┬───┐
│ NAMA          │ USERNAME     │ PERAN     │ PASIEN │ DIBUAT   │   │
├───────────────┼──────────────┼───────────┼────────┼──────────┼───┤
│ Administrator │ admin        │ (Admin)   │ —      │ 1 Des    │   │
│ drg. Andi     │ drg.andi     │ (Dokter)  │ 3      │ 1 Des    │ 🗑 │
│ drg. Sinta    │ drg.sinta    │ (Dokter)  │ 1      │ 1 Des    │ 🗑 │
│ Rina          │ resepsionis  │ (Resep.)  │ —      │ 1 Des    │ 🗑 │
└───────────────┴──────────────┴───────────┴────────┴──────────┴───┘
```

Sheet tambah user (kanan, 420 px): Nama lengkap, Username, Password, Konfirmasi password, Peran (kartu radio Dokter / Resepsionis), tombol Batal / Simpan.

### A6.3 Resepsionis — Data pasien

```
Data pasien                                    [+ Daftarkan pasien]

[🔍 Cari nama atau no. RM_______]  [Dokter: Semua ▾] [Status: Semua ▾]

┌──────────────┬─────────────────┬──────┬───────────┬──────────────┬─────────┬────┐
│ NO. RM       │ NAMA            │ GIGI │ DOKTER    │ STATUS       │ DAFTAR  │    │
├──────────────┼─────────────────┼──────┼───────────┼──────────────┼─────────┼────┤
│ RM-2026-0001 │ Budi Santoso    │ 36   │ drg. Andi │ (✦ Baru)     │ hari ini│ ⇄  │
│              │ 36 th · L       │      │           │              │         │    │
│ RM-2026-0002 │ Siti Rahmawati  │ 46   │ drg. Andi │ (Dalam per.) │ 10 hr   │ ⇄  │
└──────────────┴─────────────────┴──────┴───────────┴──────────────┴─────────┴────┘
```

### A6.4 Resepsionis — Daftarkan pasien

```
← Data pasien
Daftarkan pasien

┌ Identitas ─────────────────────┐  ┌ Perawatan ─────────────────────┐
│ Nama lengkap *                 │  │ Keluhan utama                  │
│ [____________________________] │  │ [____________________________] │
│ Tanggal lahir *   Jenis kel. * │  │ [____________________________] │
│ [__/__/____]      (L) (P)      │  │ Gigi yang dirawat *            │
│ No. telepon                    │  │ [__]  Notasi FDI, contoh 36    │
│ [08__________]                 │  │ Dokter tujuan *                │
│ Alamat                         │  │ ┌──────────────┐┌─────────────┐│
│ [____________________________] │  │ │ drg. Andi    ││ drg. Sinta  ││
│                                │  │ │ 3 pasien     ││ 1 pasien    ││
│                                │  │ └──────────────┘└─────────────┘│
└────────────────────────────────┘  └────────────────────────────────┘
                                          [Batal]  [Daftarkan pasien]
```

### A6.5 Dokter — Dashboard

```
Selamat pagi, drg. Andi
Senin, 7 Desember 2026

┌──────────────┐┌──────────────┐┌──────────────┐┌──────────────┐
│ Pasien baru ●││ Dalam        ││ Menunggu     ││ Selesai      │
│      1       ││ perawatan  1 ││ kontrol    1 ││      0       │
└──────────────┘└──────────────┘└──────────────┘└──────────────┘

[ Pasien baru (1) | Dalam perawatan (1) | Menunggu kontrol (1) | Selesai ]

┌──────────────────────────────────────────────────────────────────┐
│ Siti Rahmawati · RM-2026-0002 · Gigi 46                          │
│ Terakhir: [P05] · [T04] Tambal sementara · 3 hari lalu           │
│ Siklus 1 · Kunjungan 2                  [ Lanjutkan dari P05 → ] │
└──────────────────────────────────────────────────────────────────┘
```

### A6.6 Dokter — Petunjuk perawatan

**Keadaan 1: pemeriksaan**

```
Dashboard pasien / Siti Rahmawati / Perawatan
┌──────────────────────────────────────────────────────────────────────┐
│ Siti Rahmawati · RM-2026-0002 · Gigi 46 · 41 th · P  (Dalam perawatan)│
│                                     [Rekam medis] [Akhiri kunjungan] │
├──────────────┬───────────────────────────────────────────────────────┤
│ ✓ P01        │ [P05] Cek saluran akar dengan rontgen,   Perawatan 5  │
│ ✓ P02  ×2    │       ambil dan isi saluran akar                     │
│ ✓ P03  ×2    │                                                       │
│ ✓ P04        │ Petunjuk                                              │
│ ● P05        │ Baca rontgen, tentukan jalur, lakukan preparasi ...   │
│ ○ P06        │                                                       │
│ ○ P07        │ Jalur (dari hasil rontgen)                            │
│              │ [ Sekali kunjungan | ■ Multikunjungan ]               │
│ Jalur: Multi │                                                       │
│ Siklus 1     │ Status saluran akar                                   │
│ Kunjungan 2  │ ┌─────────────────────┐ ┌─────────────────────┐       │
│              │ │ ○ Selesai diisi     │ │ ○ Belum selesai     │       │
│              │ └─────────────────────┘ └─────────────────────┘       │
│              │ Catatan (opsional) [______________________________]   │
│              │                                    [ Simpan hasil → ] │
│              ├───────────────────────────────────────────────────────┤
│              │ Langkah terakhir                                      │
│              │ 3 hari lalu  [P05] Belum selesai  [R10] [T04]         │
│              │ 10 hari lalu [P05] Belum selesai  [R10] [T04]         │
│              │ 10 hari lalu [P04] Semua negatif  [R07]               │
│              │                        Lihat rekam medis lengkap →    │
└──────────────┴───────────────────────────────────────────────────────┘
```

**Keadaan 2: rekomendasi** — kartu pemeriksaan diganti kartu rekomendasi (lihat B10.17).

**Keadaan 3: jadwal kontrol**

```
┌──────────────────────────────────────────────────────────┐
│ 📅 Jadwalkan kontrol paska 1 minggu                      │
│ Saluran akar selesai diisi. Pasien perlu kontrol.        │
│                                                          │
│ Tanggal kontrol                                          │
│ [ 14/12/2026 ]   Senin · dalam 7 hari                    │
│                                                          │
│                         [ Simpan & akhiri kunjungan ]    │
└──────────────────────────────────────────────────────────┘
```

**Keadaan 4: kontrol belum waktunya**

```
┌──────────────────────────────────────────────────────────┐
│ ⏳ Kontrol paska 6 bulan dijadwalkan 7 Mei 2027          │
│    (dalam 5 bulan)                                       │
│                                                          │
│              Isi hasil kontrol sekarang (demo)           │
└──────────────────────────────────────────────────────────┘
```

### A6.7 Dokter — Rekam medis

```
← Perawatan
Rekam medis · Siti Rahmawati                              [🖨 Cetak]

┌ Identitas ───────────────────────────────────────────────────────┐
│ RM-2026-0002 · P · 41 th · Gigi 46 · drg. Andi · Mulai 27 Nov    │
└──────────────────────────────────────────────────────────────────┘

Siklus 1
  Kunjungan 1 · 27 Nov 2026
  │ 09.10  Perawatan 1  [P01] Bersih          [R01]               drg. Andi
  │ 09.14  Perawatan 2  [P02] Sakit           [R04] [T02]         drg. Andi
  │ 09.40  Perawatan 2  [P02] Tidak sakit     [R03]               drg. Andi
  │ 09.45  Perawatan 3  [P03] Positif         [R06] [T03]         drg. Andi
  │        Catatan: pasien merasa ngilu tajam
  │ ...
  Kunjungan 2 · 4 Des 2026
  │ 10.02  Perawatan 5  [P05] Multi, Belum selesai [R10] [T04]    drg. Andi
```

### A6.8 Dokter — Hasil akhir

```
                         ✓ (ikon 56 px, --success)
                         PSA Berhasil
                         [T06] PSA berhasil

┌──────────────┬──────────────┬──────────────┬──────────────┐
│ Kunjungan    │ Siklus       │ Mulai        │ Selesai      │
│ 4            │ 1            │ 2 Jun 2026   │ 7 Des 2026   │
└──────────────┴──────────────┴──────────────┴──────────────┘

Tindakan yang diberikan
[T02] Beri obat penghilang rasa sakit ×1
[T03] Matikan saraf ×1

       [Lihat rekam medis]   [Kembali ke dashboard]
```

### A6.9 Pohon keputusan

```
Pohon keputusan PSA              Pasien: Nur Aini (jalur disorot)  [Tutup sorotan]

┌──────────────────────────────────────────────┐ ┌ Aturan (R01–R14) ▾ ─────┐
│            [P01]                              │ │ R01 P01=Bersih → P02    │
│           ↙     ↘                             │ │ R02 P01=Kotor → T01     │
│       [T01]     [P02]                         │ │ ...                     │
│                ↙     ↘                        │ │                         │
│            [T02]     [P03] ...                │ │                         │
│  (canvas React Flow, bisa zoom & geser)       │ │                         │
└──────────────────────────────────────────────┘ └─────────────────────────┘
```

## A7. Pola interaksi

| Situasi | Pola | Durasi / detail |
|---|---|---|
| Simpan berhasil | Toast sukses kanan bawah | 3 detik, bisa ditutup |
| Gagal karena aturan bisnis | Toast error atau pesan inline | 5 detik |
| Input salah | Pesan inline di bawah field, fokus ke field pertama yang salah | Validasi saat blur dan submit |
| Aksi berisiko | Dialog konfirmasi dengan tombol aksi yang menyebut kata kerjanya ("Hapus akun") | Fokus awal di tombol Batal |
| Rekomendasi muncul | Kartu menggantikan kartu pemeriksaan, transisi fade 150 ms, `aria-live` | — |
| Lanjut ke tahap berikutnya | Toast hijau singkat + kartu baru geser masuk dari kanan 150 ms | — |
| Baris baru di tabel | Highlight `--primary-soft` yang memudar | 2 detik |
| Daftar kosong | Empty state dengan satu aksi utama | — |
| Kembali dengan form berubah | Dialog "Batalkan perubahan?" | — |

Tidak ada loading spinner karena semua data lokal. Jika nanti ada backend, pakai skeleton di tabel dan kartu.

## A8. Pemetaan heuristik Nielsen

| Heuristik | Penerapan |
|---|---|
| 1. Visibilitas status sistem | Stepper, badge status, "Siklus · Kunjungan", toast setelah simpan |
| 2. Kesesuaian dengan dunia nyata | Istilah klinis dari teori PSA (perkusi, palpasi, CE); notasi gigi FDI |
| 3. Kontrol dan kebebasan pengguna | "Akhiri kunjungan" kapan saja; Batal di setiap form dan dialog |
| 4. Konsistensi dan standar | Chip P/T/R yang sama di semua layar; katalog pesan tunggal (FSD §11) |
| 5. Pencegahan kesalahan | Tidak bisa melompati tahap; simpan aktif hanya saat input lengkap; dokter dengan pasien tidak bisa dihapus |
| 6. Mengenali, bukan mengingat | Baris pasien lama menampilkan tahap terakhir; jalur P05 terisi otomatis |
| 7. Fleksibilitas dan efisiensi | Akun demo bisa diklik; kartu radio bisa dipilih dengan keyboard panah |
| 8. Desain estetis dan minimalis | Satu pemeriksaan per layar; tanpa dekorasi |
| 9. Membantu mengenali dan memperbaiki error | Pesan menyebut field dan contoh format yang benar |
| 10. Bantuan dan dokumentasi | Petunjuk di setiap pemeriksaan; halaman pohon keputusan dan Tentang |

## A9. Rencana uji usability

| | |
|---|---|
| Peserta | 5 orang (minimal 2 mahasiswa kedokteran gigi jika ada; sisanya mahasiswa informatika berperan sebagai dokter) |
| Metode | Think-aloud, moderator satu orang, rekaman layar |
| Metrik | Tingkat keberhasilan tugas, waktu per tugas, jumlah kesalahan, skor SUS |
| Target | Keberhasilan ≥ 90%, tugas T3 ≤ 5 menit, SUS ≥ 70 (NFR-USA-01, 02) |

| Tugas | Instruksi ke peserta | Berhasil jika |
|---|---|---|
| T1 | Sebagai resepsionis, daftarkan pasien baru ke drg. Andi | Pasien muncul di daftar dengan no. RM |
| T2 | Sebagai dokter, temukan pasien yang perawatannya belum selesai dan lanjutkan | Membuka halaman perawatan di P05 |
| T3 | Jalankan perawatan pasien baru dengan hasil yang diberikan di kertas sampai jadwal kontrol 1 minggu | Kartu jadwal kontrol tersimpan |
| T4 | Jelaskan kenapa sistem menyarankan "Matikan saraf" | Peserta menyebut aturan dari kartu rekomendasi |
| T5 | Temukan berapa kali pasien Siti diberi obat penghilang sakit | Jawaban benar dari rekam medis |

---

# Bagian B — Design system

## B1. Struktur token

Token disusun tiga lapis:

```
Primitive (nilai mentah)      →  Semantic (makna)            →  Component (pemakaian)
--teal-600: #0E7C74              --primary: var(--teal-600)     --button-primary-bg: var(--primary)
```

- Komponen **hanya** memakai token semantic atau component, tidak pernah primitive atau hex langsung.
- Nama semantic memakai kebab-case tanpa awalan merek.

## B2. Warna

### B2.1 Primitive

| Token | Hex | | Token | Hex |
|---|---|---|---|---|
| `--neutral-0` | `#FFFFFF` | | `--teal-50` | `#E3F2F0` |
| `--neutral-25` | `#F6F8F8` | | `--teal-600` | `#0E7C74` |
| `--neutral-50` | `#EEF3F2` | | `--teal-700` | `#0A635D` |
| `--neutral-100` | `#D9E2E0` | | `--amber-50` | `#FDF1E2` |
| `--neutral-400` | `#869592` | | `--amber-600` | `#B45F06` |
| `--neutral-500` | `#647471` | | `--amber-700` | `#8F4A04` |
| `--neutral-600` | `#5A6B68` | | `--green-50` | `#E4F4E9` |
| `--neutral-900` | `#13201E` | | `--green-700` | `#1F7A3F` |
| `--blue-50` | `#E7EFF9` | | `--red-50` | `#FDECEA` |
| `--blue-700` | `#2563A8` | | `--red-700` | `#B42318` |

### B2.2 Semantic

| Token | Nilai | Pemakaian |
|---|---|---|
| `--bg` | neutral-25 | Latar halaman |
| `--surface` | neutral-0 | Kartu, tabel, sidebar, dialog |
| `--surface-muted` | neutral-50 | Header tabel, input nonaktif, hover baris |
| `--border` | neutral-100 | Garis kartu dan divider (dekoratif) |
| `--border-strong` | neutral-400 | Border input, checkbox, radio |
| `--ink` | neutral-900 | Teks utama |
| `--ink-muted` | neutral-600 | Teks sekunder, label field |
| `--ink-subtle` | neutral-500 | Placeholder, metadata, ikon empty state |
| `--primary` | teal-600 | Tombol utama, link, tahap aktif, fokus |
| `--primary-strong` | teal-700 | Hover tombol utama, teks di atas `--primary-soft` |
| `--primary-soft` | teal-50 | Latar chip P, menu aktif, baris terpilih |
| `--action` | amber-600 | Latar chip T, border kartu rekomendasi |
| `--action-strong` | amber-700 | Teks amber di atas `--action-soft` |
| `--action-soft` | amber-50 | Latar kartu rekomendasi |
| `--success` | green-700 | Berhasil, tahap selesai |
| `--success-soft` | green-50 | Latar badge berhasil |
| `--danger` | red-700 | Gagal, error, tombol hapus |
| `--danger-soft` | red-50 | Latar badge gagal, latar banner error |
| `--info` | blue-700 | Menunggu kontrol, banner info |
| `--info-soft` | blue-50 | Latar badge menunggu kontrol |

**Aturan warna khusus:**

- Amber (`--action*`) **hanya** untuk tindakan T01–T06. Peringatan umum memakai `--info` atau `--danger`.
- Teks di atas latar `-soft` selalu memakai varian `-strong` atau warna status 700, bukan warna 600.
- Status tidak boleh dibedakan dengan warna saja; selalu ada teks dan/atau ikon.

### B2.3 Pemetaan status

| Konsep | Teks | Latar | Ikon Lucide |
|---|---|---|---|
| Pasien baru | `--primary-strong` | `--primary-soft` | `sparkles` |
| Dalam perawatan | `--ink` | `--surface-muted` | `activity` |
| Menunggu kontrol | `--info` | `--info-soft` | `calendar-clock` |
| PSA berhasil | `--success` | `--success-soft` | `circle-check` |
| PSA gagal | `--danger` | `--danger-soft` | `circle-x` |
| Lewat jadwal | `--danger` | — | `alert-circle` |

### B2.4 Hasil cek kontras

Dihitung dengan rumus relative luminance WCAG 2.1.

| Pasangan | Rasio | Syarat | Hasil |
|---|---|---|---|
| `--ink` di `--surface` | 16.76 | 4.5 | ✓ |
| `--ink` di `--bg` | 15.72 | 4.5 | ✓ |
| `--ink-muted` di `--surface` | 5.62 | 4.5 | ✓ |
| `--ink-muted` di `--surface-muted` | 5.01 | 4.5 | ✓ |
| `--ink-subtle` di `--surface` | 4.91 | 4.5 | ✓ |
| `--ink-subtle` di `--bg` | 4.60 | 4.5 | ✓ |
| Putih di `--primary` | 5.06 | 4.5 | ✓ |
| Putih di `--primary-strong` | 7.10 | 4.5 | ✓ |
| `--primary-strong` di `--primary-soft` | 6.17 | 4.5 | ✓ |
| `--primary` di `--surface` (link) | 5.06 | 4.5 | ✓ |
| Putih di `--action` | 4.58 | 4.5 | ✓ |
| `--action-strong` di `--action-soft` | 5.99 | 4.5 | ✓ |
| `--success` di `--success-soft` | 4.71 | 4.5 | ✓ |
| `--danger` di `--danger-soft` | 5.75 | 4.5 | ✓ |
| `--info` di `--info-soft` | 5.28 | 4.5 | ✓ |
| `--border-strong` di `--surface` (kontrol) | 3.12 | 3.0 | ✓ |

Pasangan yang **tidak** boleh dipakai untuk teks:

| Pasangan | Rasio | Ganti dengan |
|---|---|---|
| `--primary` di `--primary-soft` | 4.39 | `--primary-strong` |
| `--action` di `--action-soft` | 4.12 | `--action-strong` |
| `--primary-soft` di `--primary` (teks pucat di panel login) | 4.39 | Putih |
| `--border` sebagai border input | 1.32 | `--border-strong` |

## B3. Tipografi

| Token | Font | Ukuran / line-height | Berat | Pemakaian |
|---|---|---|---|---|
| `text-display` | Plus Jakarta Sans | 24 / 32 | 700 | Judul halaman |
| `text-title` | Plus Jakarta Sans | 20 / 28 | 600 | Judul kartu utama, hasil akhir |
| `text-heading` | Plus Jakarta Sans | 16 / 24 | 600 | Judul seksi, heading siklus |
| `text-body` | Plus Jakarta Sans | 15 / 24 | 400 | Teks umum |
| `text-body-strong` | Plus Jakarta Sans | 15 / 24 | 600 | Nama pasien di baris |
| `text-label` | Plus Jakarta Sans | 13 / 20 | 500 | Label field, header tabel, badge |
| `text-caption` | Plus Jakarta Sans | 12 / 16 | 400 | Footer, metadata kecil |
| `text-stat` | Plus Jakarta Sans | 32 / 40 | 700 | Angka di kartu ringkasan |
| `text-code` | JetBrains Mono | 13 / 20 | 600 | P01, T03, R08, no. RM, username |

Aturan:

- Panjang baris teks body maksimal ± 75 karakter (konten panel perawatan max 720 px).
- Header tabel memakai `text-label`, huruf besar, `letter-spacing: 0.02em`.
- Angka di tabel memakai `font-variant-numeric: tabular-nums`.
- Jangan memakai lebih dari tiga ukuran huruf dalam satu kartu.

## B4. Spasi, layout, dan breakpoint

### B4.1 Skala spasi (basis 4 px)

| Token | px | Pemakaian umum |
|---|---|---|
| `space-1` | 4 | Jarak ikon–teks kecil |
| `space-2` | 8 | Jarak dalam chip, antar badge |
| `space-3` | 12 | Jarak label–input |
| `space-4` | 16 | Jarak antar field, antar kartu |
| `space-6` | 24 | Padding kartu |
| `space-8` | 32 | Padding konten halaman |
| `space-12` | 48 | Jarak antar seksi besar |

### B4.2 Layout

| Elemen | Ukuran |
|---|---|
| Sidebar | 240 px (≥ 1280), 72 px ikon saja (1024–1279) |
| Topbar | tinggi 64 px |
| Konten | max-width 1200 px, padding 32 px |
| Kolom stepper | 260 px |
| Panel perawatan | max-width 720 px |
| Sheet kanan | 420 px |
| Dialog | 440 px (konfirmasi), 560 px (form) |

### B4.3 Breakpoint

| Nama | Lebar | Perilaku |
|---|---|---|
| `lg` | ≥ 1024 px | Batas minimum yang didukung; sidebar ikon saja |
| `xl` | ≥ 1280 px | Sidebar penuh |
| `2xl` | ≥ 1536 px | Konten tetap max 1200 px, tengah |

Di bawah 1024 px tampilkan pesan "Gunakan layar minimal 1024 px untuk pengalaman terbaik", tapi aplikasi tetap bisa dipakai dengan scroll.

## B5. Radius, border, elevasi

| Token | Nilai | Pemakaian |
|---|---|---|
| `radius-sm` | 6 px | Input, tombol, chip |
| `radius-md` | 10 px | Kartu, dialog, sheet |
| `radius-full` | 999 px | Badge, avatar, titik notifikasi |
| `border-width` | 1 px | Semua border |
| `border-accent` | 4 px | Border kiri kartu rekomendasi |
| `shadow-card` | `0 1px 2px rgba(19,32,30,.06), 0 1px 1px rgba(19,32,30,.04)` | Kartu |
| `shadow-overlay` | `0 12px 32px rgba(19,32,30,.18)` | Dialog, sheet, toast, dropdown |
| `focus-ring` | `0 0 0 2px var(--surface), 0 0 0 4px var(--primary)` | Fokus keyboard |

## B6. Motion

| Token | Nilai | Pemakaian |
|---|---|---|
| `duration-fast` | 120 ms | Hover, warna tombol |
| `duration-base` | 150 ms | Pergantian kartu, toast masuk |
| `duration-slow` | 240 ms | Dialog, sheet |
| `ease-standard` | `cubic-bezier(.2, 0, 0, 1)` | Semua transisi |

Hormati `prefers-reduced-motion: reduce`: ganti semua geser dan skala dengan fade, atau tanpa animasi.

## B7. Ikonografi

Lucide, stroke 1.75. Ukuran: 16 px (dalam tombol kecil/badge), 18 px (tombol), 20 px (navigasi), 40 px (empty state), 56 px (hasil akhir).

| Konsep | Ikon |
|---|---|
| Pemeriksaan | `stethoscope` |
| Tindakan / rekomendasi | `lightbulb` |
| Aturan | `git-branch` |
| Jadwal kontrol | `calendar-clock` |
| Rekam medis | `file-text` |
| Pindah dokter | `arrow-left-right` |
| Hapus | `trash-2` |
| Cetak | `printer` |
| Akhiri kunjungan | `log-out` (di header perawatan diberi label teks) |
| Gigi | `scan-line` (hindari ikon gigi kartun) |

Ikon tanpa teks wajib punya `aria-label` dan tooltip.

## B8. Z-index

| Token | Nilai | Elemen |
|---|---|---|
| `z-sticky` | 10 | Header pasien, header tabel |
| `z-sidebar` | 20 | Sidebar |
| `z-dropdown` | 30 | Select, menu |
| `z-overlay` | 40 | Latar gelap dialog/sheet |
| `z-modal` | 50 | Dialog, sheet |
| `z-toast` | 60 | Toast |

## B9. Implementasi token

### B9.1 `src/index.css`

```css
@import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&family=JetBrains+Mono:wght@600&display=swap');

@tailwind base;
@tailwind components;
@tailwind utilities;

:root {
  /* primitive */
  --neutral-0: #FFFFFF;  --neutral-25: #F6F8F8; --neutral-50: #EEF3F2;
  --neutral-100: #D9E2E0; --neutral-400: #869592; --neutral-500: #647471;
  --neutral-600: #5A6B68; --neutral-900: #13201E;
  --teal-50: #E3F2F0; --teal-600: #0E7C74; --teal-700: #0A635D;
  --amber-50: #FDF1E2; --amber-600: #B45F06; --amber-700: #8F4A04;
  --green-50: #E4F4E9; --green-700: #1F7A3F;
  --red-50: #FDECEA;   --red-700: #B42318;
  --blue-50: #E7EFF9;  --blue-700: #2563A8;

  /* semantic */
  --bg: var(--neutral-25);
  --surface: var(--neutral-0);
  --surface-muted: var(--neutral-50);
  --border: var(--neutral-100);
  --border-strong: var(--neutral-400);
  --ink: var(--neutral-900);
  --ink-muted: var(--neutral-600);
  --ink-subtle: var(--neutral-500);
  --primary: var(--teal-600);
  --primary-strong: var(--teal-700);
  --primary-soft: var(--teal-50);
  --action: var(--amber-600);
  --action-strong: var(--amber-700);
  --action-soft: var(--amber-50);
  --success: var(--green-700);
  --success-soft: var(--green-50);
  --danger: var(--red-700);
  --danger-soft: var(--red-50);
  --info: var(--blue-700);
  --info-soft: var(--blue-50);

  --shadow-card: 0 1px 2px rgba(19,32,30,.06), 0 1px 1px rgba(19,32,30,.04);
  --shadow-overlay: 0 12px 32px rgba(19,32,30,.18);
  --ease-standard: cubic-bezier(.2, 0, 0, 1);
}

body { background: var(--bg); color: var(--ink); font-family: 'Plus Jakarta Sans', system-ui, sans-serif; font-size: 15px; line-height: 24px; }

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation-duration: 1ms !important; transition-duration: 1ms !important; }
}

@media print {
  aside, header, .no-print { display: none !important; }
  body { background: #fff; }
}
```

### B9.2 `tailwind.config.ts`

```ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: { DEFAULT: 'var(--surface)', muted: 'var(--surface-muted)' },
        border: { DEFAULT: 'var(--border)', strong: 'var(--border-strong)' },
        ink: { DEFAULT: 'var(--ink)', muted: 'var(--ink-muted)', subtle: 'var(--ink-subtle)' },
        primary: { DEFAULT: 'var(--primary)', strong: 'var(--primary-strong)', soft: 'var(--primary-soft)' },
        action: { DEFAULT: 'var(--action)', strong: 'var(--action-strong)', soft: 'var(--action-soft)' },
        success: { DEFAULT: 'var(--success)', soft: 'var(--success-soft)' },
        danger: { DEFAULT: 'var(--danger)', soft: 'var(--danger-soft)' },
        info: { DEFAULT: 'var(--info)', soft: 'var(--info-soft)' },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['24px', { lineHeight: '32px', fontWeight: '700' }],
        title: ['20px', { lineHeight: '28px', fontWeight: '600' }],
        heading: ['16px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['15px', { lineHeight: '24px' }],
        label: ['13px', { lineHeight: '20px', fontWeight: '500' }],
        caption: ['12px', { lineHeight: '16px' }],
        stat: ['32px', { lineHeight: '40px', fontWeight: '700' }],
      },
      borderRadius: { sm: '6px', md: '10px' },
      boxShadow: { card: 'var(--shadow-card)', overlay: 'var(--shadow-overlay)' },
      transitionTimingFunction: { standard: 'var(--ease-standard)' },
      transitionDuration: { fast: '120ms', base: '150ms', slow: '240ms' },
      zIndex: { sticky: '10', sidebar: '20', dropdown: '30', overlay: '40', modal: '50', toast: '60' },
      maxWidth: { content: '1200px', panel: '720px' },
    },
  },
  plugins: [],
} satisfies Config;
```

## B10. Komponen

Setiap komponen ditulis sebagai file sendiri di `src/components/ui` (dasar) atau `src/components/perawatan` dan `src/components/rekam-medis` (khusus domain).

### B10.1 Button

| Varian | Default | Hover | Pemakaian |
|---|---|---|---|
| `primary` | bg `primary`, teks putih | bg `primary-strong` | Satu aksi utama per area |
| `secondary` | bg `surface`, border `border-strong`, teks `ink` | bg `surface-muted` | Aksi alternatif, Batal |
| `danger` | bg `danger`, teks putih | gelap 8% | Hapus, Reset |
| `ghost` | transparan, teks `primary` | bg `primary-soft` | Aksi minor, tautan aksi |

| Ukuran | Tinggi | Padding X | Teks |
|---|---|---|---|
| `md` | 40 px | 16 px | 15 px 600 |
| `sm` | 36 px | 12 px | 13 px 600 |
| `icon` | 36 × 36 px | — | ikon 18 px |

State: `disabled` opacity 50%, kursor not-allowed; `focus-visible` memakai `focus-ring`; `loading` tidak dipakai di prototype.

✓ Label tombol berupa kata kerja: "Simpan hasil", "Pindahkan".
✗ Jangan dua tombol `primary` berdampingan.

### B10.2 Input, Textarea, Select

| Bagian | Spesifikasi |
|---|---|
| Label | `text-label`, `ink-muted`, di atas field, jarak 6 px. Wajib: `*` warna `danger` |
| Field | tinggi 40 px (input/select), min 88 px (textarea), border `border-strong`, radius `sm`, padding 12 px |
| Helper | `text-caption`, `ink-subtle`, di bawah field |
| Error | border `danger`, pesan `text-label` `danger` dengan ikon `alert-circle` 16 px menggantikan helper |
| Fokus | border `primary` + `focus-ring` |
| Disabled | bg `surface-muted`, teks `ink-subtle` |

A11y: `<label for>` selalu ada; error dihubungkan dengan `aria-describedby` dan `aria-invalid="true"`.

### B10.3 RadioCard

Pilihan besar untuk hasil pemeriksaan dan pilihan peran/dokter.

```
┌─────────────────────────────┐
│ ◉  Positif                  │   tinggi min 56 px
│    Terasa sakit             │   padding 16 px
└─────────────────────────────┘
```

| State | Tampilan |
|---|---|
| Default | bg `surface`, border `border-strong` |
| Hover | bg `surface-muted` |
| Terpilih | border 2 px `primary`, bg `primary-soft`, lingkaran radio terisi `primary` |
| Fokus | `focus-ring` |

A11y: grup memakai `role="radiogroup"` dengan `aria-labelledby`; tiap kartu `role="radio"` dan `aria-checked`; panah kiri/kanan/atas/bawah memindah pilihan.

### B10.4 Segmented control

Dua sampai tiga pilihan pendek dalam satu baris (P04, jalur P05).

| Bagian | Spesifikasi |
|---|---|
| Wadah | tinggi 40 px, bg `surface-muted`, radius `sm`, padding 4 px |
| Segmen | teks `text-label`; terpilih: bg `surface`, `shadow-card`, teks `ink`; tidak terpilih: teks `ink-muted` |

Di P04, setiap baris: label kiri (Perkusi) dan segmented kanan `Negatif | Positif`. Positif terpilih menampilkan titik `danger` kecil di samping label.

### B10.5 Chip kode

| Varian | Tampilan |
|---|---|
| `P` | font mono 13/600, teks `primary-strong`, bg `primary-soft`, radius `sm`, padding 2 × 6 px |
| `T` | font mono 13/600, teks putih, bg `action`, radius `sm`, padding 2 × 6 px |
| `R` | font mono 13/600, teks `ink-muted`, border `border-strong`, bg transparan |

Chip boleh memakai `title` berisi nama lengkap (contoh `T03 Matikan saraf`).

### B10.6 Badge status

Pill (`radius-full`), tinggi 24 px, padding 0 × 10 px, `text-label`, ikon 14 px di kiri. Warna sesuai B2.3.

### B10.7 Card

bg `surface`, border `border`, radius `md`, `shadow-card`, padding 24 px. Header kartu opsional: `text-heading` + aksi kanan.

### B10.8 StatCard

Kartu ringkasan di dashboard dokter: label `text-label` `ink-muted`, angka `text-stat`, titik notifikasi 8 px `danger` di kanan atas jika `notify`. Seluruh kartu adalah tombol (`role="tab"` ke tab terkait); state aktif: border 2 px `primary`.

### B10.9 Tabs

Tinggi 40 px, garis bawah 2 px `primary` untuk tab aktif, teks aktif `ink` 600, lainnya `ink-muted`. Jumlah item di tab ditulis dalam kurung.

### B10.10 Table

| Bagian | Spesifikasi |
|---|---|
| Header | bg `surface-muted`, `text-label` huruf besar, sticky (`z-sticky`) |
| Baris | tinggi 52 px, border bawah `border`, hover bg `bg` |
| Aksi | kolom paling kanan, tombol `icon` + tooltip |
| Kosong | baris tunggal berisi EmptyState |

### B10.11 Dialog

Lebar 440 px; overlay `rgba(19,32,30,.4)`; judul `text-title` berupa pertanyaan; isi `text-body`; tombol kanan bawah (Batal `secondary`, aksi `primary`/`danger`). Fokus awal di Batal untuk dialog destruktif. `Esc` menutup. Fokus terkunci di dalam dialog (focus trap).

### B10.12 Sheet

Panel kanan 420 px untuk form singkat (tambah user). Header dengan judul dan tombol tutup; footer sticky dengan tombol.

### B10.13 Toast

Kanan bawah, lebar 360 px, `shadow-overlay`, radius `md`, border kiri 4 px warna status, ikon status, teks `text-body`. Varian: `success`, `error`, `info`. Tumpuk maksimal 3. `role="status"` (success/info) atau `role="alert"` (error).

### B10.14 Banner (inline alert)

Penuh lebar wadah, padding 12 × 16 px, radius `sm`, bg `*-soft`, teks `*` 700, ikon di kiri. Dipakai untuk error login dan info MSG-32.

### B10.15 EmptyState

Tengah, ikon 40 px `ink-subtle`, judul `text-heading`, satu kalimat `ink-muted`, satu tombol `primary` opsional.

### B10.16 Stepper (domain)

| Bagian | Spesifikasi |
|---|---|
| Baris | tinggi 44 px, gap 12 px, garis vertikal 2 px `border` antar lingkaran |
| Lingkaran | 24 px |
| Selesai | lingkaran `success`, ikon `check` putih; label `ink` |
| Aktif | lingkaran `primary`; label `ink` 600; strip kiri 3 px `primary`; bg `primary-soft` |
| Belum | lingkaran outline `border-strong`; label `ink-subtle` |
| Percobaan | `×n` `text-caption` `ink-muted` di kanan jika n ≥ 2 |
| Info bawah | Jalur, Siklus, Kunjungan dalam `text-label` |

Baris selesai bisa diklik untuk membuka detail entri di popover; baris belum tidak bisa diklik. `aria-current="step"` pada baris aktif.

### B10.17 KartuRekomendasi (domain)

```
┌───┬──────────────────────────────────────────────────────────┐
│ ▌ │ 💡 Rekomendasi sistem                    (text-label)     │
│ ▌ │ [T03]  Matikan saraf                     (text-title)     │
│ ▌ │                                                           │
│ ▌ │ Alasan                                                    │
│ ▌ │ [R06]  JIKA [P03] = Positif  MAKA [T03]                   │
│ ▌ │ Saraf masih vital. Lakukan devitalisasi, lalu cek ulang   │
│ ▌ │ dengan cairan CE.                                         │
│ ▌ │ ─────────────────────────────────────────────             │
│ ▌ │ Keputusan tetap di tangan dokter.   (text-caption, muted) │
│ ▌ │                                                           │
│ ▌ │        [Akhiri kunjungan]  [Tindakan sudah dilakukan — cek ulang P03 →] │
└───┴──────────────────────────────────────────────────────────┘
 border kiri 4 px --action, bg --action-soft, judul --action-strong
```

`role="region"`, `aria-live="polite"`, `aria-labelledby` ke judul tindakan. Fokus pindah ke judul saat kartu muncul.

### B10.18 HeaderPasien (domain)

Sticky (`z-sticky`), tinggi 64 px, bg `surface`, border bawah. Kiri: nama (`text-heading`), lalu no. RM (mono), gigi, umur, JK dipisah `·` dalam `ink-muted`. Kanan: badge status, tombol `secondary sm` "Rekam medis", tombol `ghost sm` "Akhiri kunjungan".

### B10.19 Timeline (domain)

| Bagian | Spesifikasi |
|---|---|
| Heading siklus | `text-heading` + badge hasil siklus |
| Subheading kunjungan | `text-label` `ink-muted`, tanggal |
| Garis | 2 px `border` di kiri |
| Titik entri | 10 px; `action` jika ada tindakan, `primary` jika tidak |
| Baris entri | jam (`text-caption`, tabular-nums) · "Perawatan n" · chip P · ringkasan input · chip R · chip T · nama dokter (kanan) |
| Catatan | baris kedua, `text-caption` `ink-muted` |
| Log pindah dokter | baris `ink-subtle` miring dengan ikon `arrow-left-right` |

### B10.20 NavItem (sidebar)

Tinggi 40 px, radius `sm`, ikon 20 px + label `text-body`. Aktif: bg `primary-soft`, teks dan ikon `primary-strong`, 600. Hover: bg `surface-muted`. Mode ikon saja: tooltip label di kanan.

## B11. Pola

### B11.1 Form

1. Satu kolom per kelompok; maksimal dua kelompok berdampingan (form pasien).
2. Urutan field mengikuti urutan dokumen fisik (identitas dulu, lalu klinis).
3. Field opsional tidak diberi label "(opsional)" kecuali di area klinis (catatan).
4. Validasi saat blur dan submit; jangan saat mengetik kecuali menghapus error yang sudah tampil.
5. Tombol di kanan bawah: Batal (`secondary`), aksi (`primary`).

### B11.2 Tabel dengan filter

Baris filter di atas tabel: cari (lebar 320 px) di kiri, select filter di kanan cari. Jumlah hasil ditulis di bawah judul halaman ("12 pasien"). Hasil kosong karena filter: "Tidak ada pasien yang cocok dengan pencarian." + tombol ghost "Hapus filter".

### B11.3 Konfirmasi destruktif

Judul berupa pertanyaan yang menyebut objek ("Hapus akun drg. Sinta?"), isi menjelaskan akibat dan bahwa tidak bisa dibatalkan, tombol aksi `danger` dengan kata kerja yang sama dengan judul.

### B11.4 Header halaman

Judul `text-display`, subjudul opsional `ink-muted` (jumlah data atau tanggal), aksi utama di kanan sejajar judul. Jarak ke konten 24 px.

## B12. Konten dan istilah

| Pakai | Jangan pakai |
|---|---|
| Pemeriksaan | Cek, tes, step |
| Tindakan | Aksi, treatment |
| Aturan | Rule, logika |
| Rekomendasi sistem | Keputusan sistem, diagnosis |
| Perawatan ke-n | Tahap ke-n (di rekam medis) |
| Kunjungan | Sesi, visit |
| Siklus | Ulangan, round |
| Rekam medis | Riwayat, log |
| Dokter gigi PSA | Dokter, user dokter (di label peran) |
| Akhiri kunjungan | Keluar, tutup |

Gaya:

- Kalimat perintah langsung: "Pilih hasil pemeriksaan." Tanpa "Silakan" berulang.
- Tanpa tanda seru, kecuali tidak ada.
- Angka memakai angka, bukan huruf ("3 pasien").
- Tanggal Indonesia: "7 Des 2026".
- Semua teks pesan diambil dari FSD §11.

## B13. Checklist aksesibilitas

- [ ] Semua pasangan teks/latar memenuhi B2.4.
- [ ] Semua elemen interaktif bisa dijangkau `Tab` dengan urutan logis.
- [ ] Fokus terlihat (`focus-ring`) di semua elemen interaktif.
- [ ] Target klik minimal 40 × 40 px (36 px untuk tombol di tabel dengan jarak antar tombol 8 px).
- [ ] Setiap input punya `<label>`; error memakai `aria-invalid` dan `aria-describedby`.
- [ ] RadioCard dan Segmented bisa dikendalikan dengan tombol panah.
- [ ] Dialog dan sheet: focus trap, `Esc` menutup, fokus kembali ke pemicu.
- [ ] Kartu rekomendasi dan toast diumumkan (`aria-live` / `role`).
- [ ] Ikon tanpa teks punya `aria-label`.
- [ ] Status selalu punya teks, tidak hanya warna.
- [ ] `prefers-reduced-motion` dihormati.
- [ ] `lang="id"` di elemen `<html>`.

## B14. Perubahan dari `DESIGN.md` awal

| Perubahan | Alasan |
|---|---|
| `--ink-subtle` `#8A9996` → `#647471` | Kontras awal 2.97:1, di bawah 4.5:1 |
| Tambah `--border-strong` `#869592` untuk input | `--border` hanya 1.32:1, di bawah 3:1 untuk kontrol |
| `--primary-hover` diganti nama `--primary-strong` dan dipakai juga untuk teks chip P | `--primary` di `--primary-soft` 4.39:1 |
| Tambah `--action-strong` `#8F4A04` | `--action` di `--action-soft` 4.12:1 |

`DESIGN.md` sudah diperbarui sesuai tabel ini.
