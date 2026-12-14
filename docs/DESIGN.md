# DESIGN — SPK PSA (Prototype Web)

Dokumen ini menjelaskan arah visual, design token, komponen, dan layout setiap layar. Kebutuhan fungsional ada di `PRD.md`. Aturan implementasi ada di `AGENT.md`.

---

## 1. Arah desain

**Kata kunci:** klinis, tenang, jelas, bisa dipercaya.

Aplikasi ini dipakai dokter di kursi praktik, sering di sela tindakan. Jadi prioritasnya:

1. **Satu hal per layar.** Di halaman perawatan, dokter hanya perlu melihat satu pemeriksaan aktif dan satu rekomendasi. Informasi lain dikecilkan.
2. **Status selalu kelihatan.** Dokter harus tahu tanpa berpikir: pasien siapa, gigi berapa, tahap berapa, kunjungan ke berapa.
3. **Rekomendasi bisa dijelaskan.** Setiap saran menampilkan aturan yang terpicu. Ini juga poin penting saat presentasi SPKK.
4. **Kode P/T jadi bahasa visual.** Pemeriksaan (P) dan tindakan (T) punya bentuk dan warna yang berbeda dan konsisten di semua layar (stepper, kartu, rekam medis, pohon keputusan).

Hindari: gradien dekoratif, ilustrasi gigi kartun, glassmorphism, ikon emoji. Gunakan whitespace dan tipografi untuk hierarki.

## 2. Design token

### 2.1 Warna

Palet dasar teal kebiruan (asosiasi klinik, bersih) dengan aksen amber khusus untuk tindakan.

| Token | Hex | Pemakaian |
|---|---|---|
| `--bg` | `#F6F8F8` | Latar halaman |
| `--surface` | `#FFFFFF` | Kartu, tabel, sidebar |
| `--surface-muted` | `#EEF3F2` | Header tabel, area input nonaktif |
| `--border` | `#D9E2E0` | Garis kartu, divider (dekoratif) |
| `--border-strong` | `#869592` | Border input, kontrol form (kontras ≥ 3:1) |
| `--ink` | `#13201E` | Teks utama |
| `--ink-muted` | `#5A6B68` | Teks sekunder, label |
| `--ink-subtle` | `#647471` | Placeholder, metadata |
| `--primary` | `#0E7C74` | Tombol utama, link, tahap aktif |
| `--primary-strong` | `#0A635D` | Hover tombol utama, teks di atas `--primary-soft` |
| `--primary-soft` | `#E3F2F0` | Latar chip P, baris terpilih |
| `--action` | `#B45F06` | Latar chip T, border kartu rekomendasi |
| `--action-strong` | `#8F4A04` | Teks amber di atas `--action-soft` |
| `--action-soft` | `#FDF1E2` | Latar kartu rekomendasi |
| `--success` | `#1F7A3F` | PSA berhasil, tahap selesai |
| `--success-soft` | `#E4F4E9` | Latar badge berhasil |
| `--danger` | `#B42318` | PSA gagal, error form, tombol hapus |
| `--danger-soft` | `#FDECEA` | Latar badge gagal, latar error |
| `--info` | `#2563A8` | Badge "menunggu kontrol" |
| `--info-soft` | `#E7EFF9` | Latar badge info |

Aturan:

- Warna tidak boleh jadi satu-satunya pembawa makna. Setiap status selalu disertai teks dan/atau ikon.
- Kontras teks terhadap latar minimal 4.5:1. Semua pasangan teks/latar di dokumen ini sudah dicek (lihat `UI-UX-DESIGN-SYSTEM.md` §B2.4). Teks di atas latar `-soft` memakai varian `-strong`, bukan warna dasarnya.
- Amber (`--action`) **hanya** untuk tindakan T01–T06. Jangan dipakai untuk warning umum, supaya dokter langsung mengenali "ini saran tindakan".

### 2.2 Tipografi

| Peran | Font | Ukuran / line-height | Berat |
|---|---|---|---|
| Display (judul halaman) | Plus Jakarta Sans | 24 / 32 | 700 |
| H2 (judul kartu besar) | Plus Jakarta Sans | 20 / 28 | 600 |
| H3 (judul seksi) | Plus Jakarta Sans | 16 / 24 | 600 |
| Body | Plus Jakarta Sans | 15 / 24 | 400 |
| Small / label | Plus Jakarta Sans | 13 / 20 | 500 |
| Kode (P01, T03, R08, RM-2026-0001) | JetBrains Mono | 13 / 20 | 600 |

Muat dari Google Fonts. Fallback: `system-ui, sans-serif` dan `ui-monospace, monospace`.

### 2.3 Spasi, radius, bayangan

- Skala spasi 4 px: 4, 8, 12, 16, 24, 32, 48.
- Padding kartu 24 px; jarak antar kartu 16 px.
- Radius: 6 px (input, tombol, chip), 10 px (kartu), 999 px (badge pill).
- Bayangan hanya satu tingkat untuk kartu: `0 1px 2px rgba(19,32,30,.06), 0 1px 1px rgba(19,32,30,.04)`. Dialog: `0 12px 32px rgba(19,32,30,.18)`.

### 2.4 Ikon

Lucide (`lucide-react`), stroke 1.75, ukuran 18 px di tombol dan 20 px di navigasi.

## 3. Komponen

### 3.1 Chip kode

Dipakai di mana pun kode muncul.

| Varian | Tampilan |
|---|---|
| Pemeriksaan `P01` | Teks `--primary-strong`, latar `--primary-soft`, sudut 6 px, font mono |
| Tindakan `T03` | Teks putih, latar `--action`, sudut 6 px, font mono |
| Aturan `R08` | Teks `--ink-muted`, border `--border`, latar transparan, font mono |

### 3.2 Badge status pasien

| Status | Label | Warna | Ikon |
|---|---|---|---|
| `baru` | Baru | `--primary` / `--primary-soft` | `sparkle` |
| `dalam_perawatan` | Dalam perawatan | `--ink` / `--surface-muted` | `activity` |
| `menunggu_kontrol` | Menunggu kontrol | `--info` / `--info-soft` | `calendar-clock` |
| `berhasil` | PSA berhasil | `--success` / `--success-soft` | `circle-check` |
| `gagal` | PSA gagal | `--danger` / `--danger-soft` | `circle-x` |

### 3.3 Stepper perawatan (vertikal)

Kolom kiri halaman perawatan. Tujuh baris P01–P07.

- **Selesai:** lingkaran `--success` dengan centang, label `--ink`.
- **Aktif:** lingkaran `--primary` terisi, label tebal, garis kiri 3 px `--primary` sepanjang baris.
- **Belum:** lingkaran outline `--border`, label `--ink-subtle`.
- **Loop:** jika tahap ini pernah memicu tindakan, tampilkan angka kecil "×2" di kanan (jumlah percobaan).
- Di bawah stepper: info jalur (Sekali kunjungan / Multikunjungan) dan "Siklus 1 · Kunjungan 2".

Stepper tidak bisa diklik untuk loncat tahap. Klik tahap selesai hanya membuka detail entri riwayatnya di panel samping.

### 3.4 Kartu pemeriksaan

```
┌──────────────────────────────────────────────────────┐
│ [P03]  Cek saraf dengan cairan CE         Perawatan 3 │
│                                                      │
│ Petunjuk                                             │
│ Semprotkan chlor ethyl pada kapas, tempelkan ke      │
│ permukaan gigi. Tanyakan apakah pasien merasa sakit. │
│                                                      │
│ Hasil pemeriksaan                                    │
│ ┌──────────────────┐ ┌──────────────────────────┐    │
│ │ ○ Negatif         │ │ ○ Positif (terasa sakit) │    │
│ │   tidak terasa    │ │                          │    │
│ └──────────────────┘ └──────────────────────────┘    │
│                                                      │
│ Catatan (opsional)                                   │
│ [__________________________________________]         │
│                                                      │
│                              [ Simpan hasil  → ]     │
└──────────────────────────────────────────────────────┘
```

- Pilihan hasil berupa **kartu radio besar** (min. tinggi 56 px), bukan radio kecil. Mudah diklik dengan sarung tangan / dari jauh.
- P04 punya tiga baris (Perkusi, Palpasi, Mobilitas), masing-masing segmented control Negatif | Positif.
- P05 punya dua bagian: (1) jalur dari hasil rontgen: Sekali kunjungan | Multikunjungan, (2) status saluran akar: Selesai diisi | Belum selesai.
- Tombol "Simpan hasil" baru aktif setelah semua input wajib terisi (pengecualian dari aturan form umum karena ini bukan form isian bebas).

### 3.5 Kartu rekomendasi

Muncul menggantikan kartu pemeriksaan setelah evaluasi yang memicu tindakan.

```
┌─ (border kiri 4px amber) ────────────────────────────┐
│ Rekomendasi sistem                                   │
│ [T03]  Matikan saraf                                 │
│                                                      │
│ Alasan                                               │
│ [R06]  JIKA P03 = Positif  MAKA T03                  │
│ Saraf masih vital. Lakukan devitalisasi, lalu cek    │
│ ulang dengan cairan CE.                              │
│                                                      │
│ Keputusan tetap di tangan dokter.                    │
│                                                      │
│      [ Tindakan sudah dilakukan — cek ulang P03 → ]  │
└──────────────────────────────────────────────────────┘
```

- Latar `--action-soft`, border kiri 4 px `--action`.
- Baris "JIKA … MAKA …" memakai font mono untuk kodenya.
- Kalimat "Keputusan tetap di tangan dokter." selalu ada (menegaskan solicited advice, bukan autonomous).
- Varian **multikunjungan** (T04): dua tombol, "Simpan & akhiri kunjungan" (sekunder) dan "Lanjut di sesi ini" (utama).
- Varian **tanpa tindakan**: toast hijau kecil "P03 normal → lanjut ke P04" selama 2 detik, lalu kartu pemeriksaan berikutnya muncul dengan transisi geser 150 ms.

### 3.6 Header pasien

Bar tetap di atas halaman perawatan dan rekam medis:

`Nama pasien · RM-2026-0004 · Gigi 36 · 34 th · L` — di kanan badge status dan tombol sekunder "Rekam medis".

### 3.7 Timeline rekam medis

- Dikelompokkan: **Siklus** (heading) → **Kunjungan** (subheading dengan tanggal) → entri.
- Setiap entri satu baris padat: jam · `Perawatan 3` · chip `P03` · hasil · chip `R06` · chip `T03` (jika ada) · nama dokter. Catatan tampil di baris kedua, abu-abu.
- Garis vertikal tipis di kiri menghubungkan entri dalam satu kunjungan.
- Entri dengan tindakan diberi titik amber di garis; entri tanpa tindakan titik teal.

### 3.8 Tabel data (user, pasien)

- Header `--surface-muted`, teks 13 px uppercase tracking 0.02em.
- Baris 52 px, hover `--bg`.
- Aksi per baris di kolom paling kanan sebagai tombol ikon dengan tooltip (Pindahkan dokter, Hapus).
- Empty state: ikon besar 40 px `--ink-subtle`, satu kalimat, dan tombol aksi utama (misal "Daftarkan pasien pertama").

### 3.9 Form

- Label di atas input, 13 px 500.
- Tinggi input 40 px, border `--border-strong`, fokus ring 2 px `--primary` offset 1 px.
- Error: border `--danger`, pesan 13 px `--danger` di bawah field dengan ikon `alert-circle`.
- Field wajib ditandai `*` warna `--danger` setelah label.

### 3.10 Dialog konfirmasi

Dipakai untuk hapus user, pindah dokter, dan mulai siklus baru. Judul berupa pertanyaan, isi menjelaskan akibatnya, tombol kanan bawah: Batal (sekunder) dan aksi (danger untuk hapus, primary untuk lainnya).

### 3.11 Tombol

| Varian | Tampilan |
|---|---|
| Utama | Latar `--primary`, teks putih |
| Sekunder | Latar putih, border `--border`, teks `--ink` |
| Danger | Latar `--danger`, teks putih |
| Ghost | Tanpa latar, teks `--primary` |

Tinggi 40 px (36 px untuk tombol di tabel). Ikon di kiri teks, kecuali panah "lanjut" di kanan.

## 4. Layout aplikasi

```
┌───────────┬──────────────────────────────────────────────┐
│ SPK PSA   │  Judul halaman                 [drg. Andi ▾] │
│           ├──────────────────────────────────────────────┤
│ ▸ Menu 1  │                                              │
│ ▸ Menu 2  │   Konten (max-width 1200 px, padding 32 px)  │
│ ▸ Pohon   │                                              │
│   keputusan                                              │
│ ▸ Tentang │                                              │
│           │                                              │
│ [Peran:   │                                              │
│  Dokter]  │                                              │
└───────────┴──────────────────────────────────────────────┘
```

- Sidebar 240 px, latar `--surface`, border kanan. Item aktif: latar `--primary-soft`, teks `--primary`.
- Di bawah sidebar: badge peran user yang login dan tombol Keluar.
- Di bawah 1024 px sidebar runtuh jadi ikon saja (72 px).
- Footer konten: disclaimer akademik, teks 12 px `--ink-subtle`.

Menu per peran:

| Admin | Resepsionis | Dokter |
|---|---|---|
| Manajemen user | Data pasien | Dashboard pasien |
| Tentang | Daftar pasien baru | Pohon keputusan |
| Grup "DATA DEMO": Reset data demo | Tentang | Tentang |

Pohon keputusan hanya untuk dokter (admin dan resepsionis → 403).

## 5. Layar per layar

### 5.1 Login

- Dua kolom di desktop. Kiri (40%): latar `--primary`, nama aplikasi, satu kalimat tujuan, keterangan "Berbasis TA Zulfahmi (2014), Teknik Informatika UII". Kanan: kartu form login.
- Di bawah form: kotak kecil "Akun demo" berisi daftar username/password yang bisa diklik untuk mengisi form otomatis.
- Error login tampil sebagai banner merah di atas field, bukan alert browser.

### 5.2 Admin — Manajemen user

- Judul + tombol utama "Tambah user" di kanan.
- Tabel: Nama, Username, Peran (badge), Dibuat, Aksi (hapus).
- Tambah user dibuka di dialog samping (sheet kanan 420 px).

### 5.3 Resepsionis — Data pasien

- Baris filter: kotak cari (nama / no. RM), dropdown dokter, dropdown status.
- Tabel: No. RM (mono), Nama, Gigi, Dokter, Status (badge), Terdaftar, Aksi (Pindahkan dokter).
- Pindah dokter: dialog berisi dokter sekarang, dropdown dokter tujuan, dan catatan bahwa riwayat ikut pindah.
- Form daftar pasien: satu halaman dua kolom (Identitas | Perawatan). Kolom Perawatan berisi keluhan, nomor gigi (input dengan helper "Notasi FDI, contoh 36"), dan dokter tujuan (kartu pilihan berisi nama dokter dan jumlah pasien aktifnya).

### 5.4 Dokter — Dashboard

- Baris atas: empat kartu ringkasan angka (Pasien baru, Dalam perawatan, Menunggu kontrol, Selesai). Kartu Pasien baru diberi titik notifikasi jika > 0.
- Di bawahnya tab dengan isi yang sama dengan kartu. Default tab: Pasien baru jika ada, jika tidak Dalam perawatan.
- Baris pasien lama menampilkan "Terakhir: chip P05 · chip T04 Tambal sementara · 3 hari lalu" dan tombol "Lanjutkan dari P05".
- Baris menunggu kontrol menampilkan tanggal kontrol; jika sudah lewat, teks tanggal berwarna `--danger` dengan label "Lewat jadwal". Ini informasi jadwal, bukan saran klinis.

### 5.5 Dokter — Petunjuk perawatan (layar utama)

```
┌──────────────────────────────────────────────────────────────┐
│ Header pasien                                                │
├──────────────┬───────────────────────────────────────────────┤
│ Stepper      │  Kartu pemeriksaan  /  Kartu rekomendasi      │
│ P01 ✓        │                                               │
│ P02 ✓        │                                               │
│ P03 ● ×2     │                                               │
│ P04 ○        │                                               │
│ P05 ○        │                                               │
│ P06 ○        │                                               │
│ P07 ○        │                                               │
│              ├───────────────────────────────────────────────┤
│ Jalur: —     │  Langkah terakhir (3 entri riwayat terbaru,   │
│ Siklus 1     │  ringkas, link "Lihat rekam medis lengkap")   │
│ Kunjungan 1  │                                               │
└──────────────┴───────────────────────────────────────────────┘
```

- Kolom stepper 260 px, konten max 720 px supaya baris teks tidak terlalu panjang.
- Saat P05 disimpan "Selesai" atau P06 "Tidak sakit", tampil kartu "Jadwal kontrol" dengan tanggal yang disarankan (+7 hari / +6 bulan), bisa diubah dokter, dan tombol "Simpan & akhiri kunjungan".
- Untuk demo, kartu menunggu kontrol punya tombol ghost kecil "Isi hasil kontrol sekarang (demo)" supaya presenter tidak perlu menunggu tanggal.

### 5.6 Dokter — Hasil akhir

- Berhasil: ikon besar `circle-check` `--success`, judul "PSA Berhasil", chip `T06`, ringkasan (kunjungan, siklus, durasi, tindakan yang pernah diberikan).
- Gagal: ikon `circle-x` `--danger`, judul "PSA Gagal pada siklus 1", chip `T05`, ringkasan, tombol utama "Mulai siklus baru dari P01" (dengan dialog konfirmasi).
- Tombol sekunder: "Lihat rekam medis", "Kembali ke dashboard".

### 5.7 Pohon keputusan

- Diagram top-down. Node pemeriksaan = kotak bersudut 8 px dengan chip P; daun tindakan = kotak amber dengan chip T; node akhir "PSA berhasil" hijau.
- Panah diberi label hasil (Bersih, Kotor, Positif, …). Panah loop balik (T → P yang sama) digambar melengkung di sisi kanan.
- Jika dibuka dengan `?pasien=:id`, node dan panah yang pernah dilalui pasien diberi warna penuh; yang tidak dilalui diturunkan opacity 35%.
- Di samping diagram: tabel aturan R01–R14 (bisa di-collapse).
- Implementasi: React Flow (`@xyflow/react`) dengan posisi node ditentukan manual di file konfigurasi, atau SVG statis. Jangan pakai auto-layout yang membuat posisi berubah tiap render.

### 5.8 Tentang

- Info TA acuan, kategori CDSS (tabel solicited / unsolicited / autonomous dengan alasan), batasan sistem, disclaimer, dan tiga kartu "Fitur pengembangan" berlabel "Belum tersedia".

## 6. Copywriting

- Bahasa Indonesia baku tapi ringkas. Sapaan "Anda" tidak perlu; pakai kalimat perintah langsung ("Pilih hasil pemeriksaan").
- Istilah konsisten: **pemeriksaan** (P), **tindakan** (T), **aturan** (R), **perawatan ke-n**, **kunjungan**, **siklus**, **rekam medis**.
- Tombol memakai kata kerja: "Simpan hasil", "Lanjutkan dari P05", "Pindahkan dokter", bukan "OK" atau "Submit".
- Pesan error menyebut field dan cara memperbaikinya: "Nomor gigi wajib diisi, contoh 36."

## 7. Aksesibilitas

- Semua elemen interaktif bisa dijangkau keyboard dengan urutan logis; fokus terlihat jelas (ring `--primary`).
- Kartu radio memakai `role="radiogroup"` dan `aria-checked`; navigasi panah kiri/kanan.
- Kartu rekomendasi diumumkan dengan `aria-live="polite"` saat muncul.
- Badge status selalu punya teks, tidak hanya warna.
- Ukuran target klik minimal 40 × 40 px.

## 8. State yang wajib didesain

| Layar | Empty | Error | Lainnya |
|---|---|---|---|
| Daftar user | "Belum ada user selain admin" | — | Konfirmasi hapus |
| Daftar pasien | "Belum ada pasien terdaftar" + tombol daftar | — | Hasil cari kosong |
| Dashboard dokter | Per tab: "Tidak ada pasien di kategori ini" | — | Badge pasien baru |
| Perawatan | — | Input belum lengkap | Loop (×n), multikunjungan, jadwal kontrol |
| Rekam medis | "Belum ada langkah perawatan" | — | Multi-siklus |
| Login | — | Username/password salah | — |
| Route terlarang | — | Halaman 403 dengan tombol kembali ke dashboard | — |
