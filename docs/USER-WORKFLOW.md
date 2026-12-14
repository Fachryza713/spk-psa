# User Workflow

## SPK PSA — Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 7 Desember 2026 |
| Dokumen terkait | `SRS.md` (kebutuhan), `FSD.md` (perilaku detail), `UI-UX-DESIGN-SYSTEM.md` (layar) |

Dokumen ini menggambarkan cara setiap pengguna bekerja dengan sistem: use case, alur lintas peran, alur per peran, alur perawatan PSA, perubahan status, dan skenario demo. Diagram ditulis dalam Mermaid; bisa dirender langsung di GitHub, GitLab, VS Code (ekstensi Markdown Preview Mermaid), atau https://mermaid.live.

---

## 1. Aktor

| Aktor | Peran di sistem | Halaman awal |
|---|---|---|
| Admin | Mengelola akun dokter dan resepsionis | `/admin/users` |
| Resepsionis | Mendaftarkan pasien, mengarahkan ke dokter, memindahkan pasien | `/resepsionis/pasien` |
| Dokter gigi PSA | Menjalankan perawatan per tahap, melihat rekam medis dan hasil akhir | `/dokter` |
| Sistem (mesin inferensi) | Mengevaluasi hasil pemeriksaan dengan aturan R01–R14 | — |

## 2. Daftar use case

| ID | Use case | Aktor | Kebutuhan SRS |
|---|---|---|---|
| UC-01 | Login | Semua | FR-AUTH-01..03, 07, 08 |
| UC-02 | Logout | Semua | FR-AUTH-06 |
| UC-03 | Melihat daftar user | Admin | FR-USR-01 |
| UC-04 | Menambah user | Admin | FR-USR-02, 03 |
| UC-05 | Menghapus user | Admin | FR-USR-04..06 |
| UC-06 | Reset data demo | Admin | FR-USR-07 |
| UC-07 | Melihat dan mencari pasien | Resepsionis | FR-PSN-01..03 |
| UC-08 | Mendaftarkan pasien baru | Resepsionis | FR-PSN-04, 05 |
| UC-09 | Memindahkan pasien ke dokter lain | Resepsionis | FR-PSN-06, 07 |
| UC-10 | Melihat dashboard pasien | Dokter | FR-DSB-01..05 |
| UC-11 | Menjalankan pemeriksaan tahap | Dokter, Sistem | FR-PRW-01..03, 06, 07, FR-KB-02..05 |
| UC-12 | Mengonfirmasi tindakan yang disarankan | Dokter | FR-PRW-04, 05 |
| UC-13 | Memilih jalur kunjungan dan menyimpan kunjungan | Dokter | FR-PRW-08, 09, 11 |
| UC-14 | Menjadwalkan dan mengisi kontrol | Dokter | FR-PRW-10, 12 |
| UC-15 | Melihat rekam medis | Dokter | FR-RM-01..06 |
| UC-16 | Melihat hasil akhir dan memulai siklus baru | Dokter | FR-HSL-01..03, FR-PRW-13 |
| UC-17 | Melihat pohon keputusan | Dokter | FR-PHN-01..03 |
| UC-18 | Melihat informasi sistem | Semua | FR-SYS-03 |

## 3. Diagram use case

```mermaid
flowchart LR
    admin(["👤 Admin"])
    resep(["👤 Resepsionis"])
    dokter(["👤 Dokter gigi PSA"])
    engine(["⚙️ Mesin inferensi"])

    subgraph SPK["SPK PSA"]
        UC01["UC-01 Login"]
        UC02["UC-02 Logout"]
        UC03["UC-03 Lihat daftar user"]
        UC04["UC-04 Tambah user"]
        UC05["UC-05 Hapus user"]
        UC06["UC-06 Reset data demo"]
        UC07["UC-07 Lihat & cari pasien"]
        UC08["UC-08 Daftarkan pasien"]
        UC09["UC-09 Pindahkan pasien"]
        UC10["UC-10 Dashboard pasien"]
        UC11["UC-11 Jalankan pemeriksaan tahap"]
        UC12["UC-12 Konfirmasi tindakan"]
        UC13["UC-13 Pilih jalur & simpan kunjungan"]
        UC14["UC-14 Jadwalkan & isi kontrol"]
        UC15["UC-15 Lihat rekam medis"]
        UC16["UC-16 Hasil akhir & siklus baru"]
        UC17["UC-17 Lihat pohon keputusan"]
        UC18["UC-18 Lihat informasi sistem"]
    end

    admin --- UC01 & UC02 & UC03 & UC04 & UC05 & UC06 & UC18
    resep --- UC01 & UC02 & UC07 & UC08 & UC09 & UC18
    dokter --- UC01 & UC02 & UC10 & UC11 & UC12 & UC13 & UC14 & UC15 & UC16 & UC17 & UC18
    UC11 --- engine
```

## 4. Alur lintas peran

Gambaran besar dari akun dibuat sampai PSA selesai.

```mermaid
flowchart TB
    subgraph A["Admin"]
        a1["Login"] --> a2["Tambah akun dokter & resepsionis"]
    end

    subgraph R["Resepsionis"]
        r1["Login"] --> r2["Daftarkan pasien baru"]
        r2 --> r3["Pilih dokter tujuan"]
        r3 --> r4{"Perlu pindah dokter?"}
        r4 -->|Ya| r5["Pindahkan pasien"]
        r4 -->|Tidak| r6(["Selesai"])
        r5 --> r6
    end

    subgraph D["Dokter gigi PSA"]
        d1["Login"] --> d2["Buka dashboard"]
        d2 --> d3{"Pasien baru atau lama?"}
        d3 -->|Baru| d4["Mulai perawatan dari P01"]
        d3 -->|Lama| d5["Lanjutkan dari tahap terakhir"]
        d4 --> d6["Jalankan pemeriksaan per tahap"]
        d5 --> d6
        d6 --> d7{"Status akhir diketahui?"}
        d7 -->|Belum| d8["Akhiri kunjungan / jadwalkan kontrol"]
        d8 -.->|kunjungan berikutnya| d2
        d7 -->|Berhasil / Gagal| d9["Lihat hasil akhir & rekam medis"]
    end

    a2 -.->|akun siap dipakai| r1
    a2 -.->|akun siap dipakai| d1
    r3 -.->|pasien muncul di 'Pasien baru'| d2
    r5 -.->|pasien pindah dashboard| d2
```

## 5. Alur per peran

### 5.1 Admin

```mermaid
flowchart TD
    s(["Buka aplikasi"]) --> l["Login sebagai admin"]
    l --> u["Halaman Manajemen user"]
    u --> c{"Mau apa?"}
    c -->|Tambah| t1["Klik 'Tambah user'"]
    t1 --> t2["Isi nama, username, password, peran"]
    t2 --> t3{"Valid & username unik?"}
    t3 -->|Tidak| t4["Perbaiki field sesuai pesan"] --> t2
    t3 -->|Ya| t5["Akun dibuat, muncul di tabel"] --> u
    c -->|Hapus| h1["Klik ikon hapus"]
    h1 --> h2{"Dokter masih punya pasien?"}
    h2 -->|Ya| h3["Info: minta resepsionis pindahkan pasien"] --> u
    h2 -->|Tidak| h4["Konfirmasi hapus"] --> h5["Akun dihapus"] --> u
    c -->|Reset demo| r1["Konfirmasi reset"] --> r2["Seed dimuat ulang, logout"] --> l
    c -->|Selesai| o["Logout"]
```

### 5.2 Resepsionis

```mermaid
flowchart TD
    s(["Pasien datang"]) --> l["Login sebagai resepsionis"]
    l --> p["Halaman Data pasien"]
    p --> c{"Pasien sudah terdaftar?"}
    c -->|Belum| n1["Klik 'Daftarkan pasien'"]
    n1 --> n2["Isi identitas, keluhan, nomor gigi"]
    n2 --> n3["Pilih dokter tujuan"]
    n3 --> n4{"Form valid?"}
    n4 -->|Tidak| n5["Perbaiki field"] --> n2
    n4 -->|Ya| n6["Pasien tersimpan, no. RM dibuat"]
    n6 --> f(["Arahkan pasien ke ruang dokter"])
    c -->|Sudah| s1["Cari nama / no. RM"]
    s1 --> s2{"Dokter berhalangan?"}
    s2 -->|Ya| s3{"Status berhasil / gagal?"}
    s3 -->|Ya| s4["Tidak dapat dipindah (BR-06)"] --> f
    s3 -->|Tidak| m1["Klik 'Pindahkan dokter'"] --> m2["Pilih dokter tujuan, konfirmasi"] --> f
    s2 -->|Tidak| f
```

### 5.3 Dokter gigi PSA

```mermaid
flowchart TD
    s(["Mulai praktik"]) --> l["Login sebagai dokter"]
    l --> d["Dashboard pasien"]
    d --> t{"Tab"}
    t -->|Pasien baru| b1["Klik 'Mulai perawatan'"]
    t -->|Dalam perawatan| b2["Klik 'Lanjutkan dari Pxx'"]
    t -->|Menunggu kontrol| b3["Klik 'Buka kontrol'"]
    t -->|Selesai| b4["Klik 'Lihat hasil'"]
    b1 --> pr["Halaman Petunjuk perawatan"]
    b2 --> pr
    b3 --> pr
    pr --> loop["Siklus pemeriksaan → evaluasi → rekomendasi (lihat §6)"]
    loop --> e{"Hasil"}
    e -->|Akhiri kunjungan / jadwal kontrol| d
    e -->|PSA berhasil / gagal| h["Halaman Hasil akhir"]
    b4 --> h
    h --> g{"Gagal?"}
    g -->|Ya, ulangi| ns["Mulai siklus baru dari P01"] --> pr
    g -->|Tidak| rm["Lihat rekam medis / kembali ke dashboard"]
```

## 6. Alur perawatan PSA (pohon keputusan)

Inti sistem. Setiap kotak P adalah pemeriksaan yang diisi dokter; setiap kotak T adalah rekomendasi tindakan. Label panah adalah hasil pemeriksaan dan ID aturan.

```mermaid
flowchart TD
    START(["Mulai perawatan"]) --> P01

    P01["P01 Cek kebersihan mulut dan gigi"]
    P01 -->|"Kotor · R02"| T01["T01 Rujuk ke bagian perio"]
    T01 -->|cek ulang| P01
    P01 -->|"Bersih · R01"| P02

    P02["P02 Cek sakit gigi"]
    P02 -->|"Sakit · R04"| T02["T02 Beri obat penghilang rasa sakit"]
    T02 -->|cek ulang| P02
    P02 -->|"Tidak sakit · R03"| P03

    P03["P03 Cek saraf dengan cairan CE"]
    P03 -->|"Positif · R06"| T03a["T03 Matikan saraf"]
    T03a -->|cek ulang| P03
    P03 -->|"Negatif · R05"| P04

    P04["P04 Cek perkusi, palpasi, mobilitas"]
    P04 -->|"Salah satu positif · R08"| T03b["T03 Matikan saraf"]
    T03b -->|cek saraf ulang| P03
    P04 -->|"Semua negatif · R07"| P05

    P05["P05 Rontgen, ambil & isi saluran akar"]
    P05 -->|"Belum selesai · R10"| T04["T04 Tambal sementara"]
    T04 -->|kunjungan berikutnya| P05
    P05 -->|"Selesai · R09"| K1[/"Jadwal kontrol +7 hari"/]
    K1 --> P06

    P06["P06 Kontrol paska 1 minggu"]
    P06 -->|"Sakit · R12"| T05a["T05 Ulangi dari P01 (siklus +1)"]
    T05a --> P01
    P06 -->|"Tidak sakit · R11"| K2[/"Jadwal kontrol +6 bulan"/]
    K2 --> P07

    P07["P07 Kontrol paska 6 bulan"]
    P07 -->|"Tidak sakit · R13"| T06(["T06 PSA berhasil"])
    P07 -->|"Sakit · R14"| T05b(["T05 PSA gagal"])
    T05b -.->|dokter memilih siklus baru| P01

    classDef p fill:#E3F2F0,stroke:#0E7C74,color:#0A635D
    classDef t fill:#FDF1E2,stroke:#B45F06,color:#8F4A04
    classDef ok fill:#E4F4E9,stroke:#1F7A3F,color:#1F7A3F
    classDef bad fill:#FDECEA,stroke:#B42318,color:#B42318
    classDef k fill:#E7EFF9,stroke:#2563A8,color:#2563A8
    class P01,P02,P03,P04,P05,P06,P07 p
    class T01,T02,T03a,T03b,T04,T05a t
    class T06 ok
    class T05b bad
    class K1,K2 k
```

### 6.1 Langkah dokter di satu tahap

```mermaid
flowchart TD
    a["Baca petunjuk pemeriksaan"] --> b["Lakukan pemeriksaan pada pasien"]
    b --> c["Pilih hasil di layar (+ catatan opsional)"]
    c --> d["Klik 'Simpan hasil'"]
    d --> e["Sistem mengevaluasi aturan & menyimpan riwayat"]
    e --> f{"Ada tindakan?"}
    f -->|Tidak| g["Toast 'Pxx normal → lanjut ke Pyy'"] --> h["Kartu pemeriksaan berikutnya"]
    f -->|Ya| i["Kartu rekomendasi: tindakan + aturan + alasan"]
    i --> j{"Dokter memutuskan"}
    j -->|Lakukan tindakan sekarang| k["Klik 'Tindakan sudah dilakukan'"] --> l["Kembali ke pemeriksaan tujuan"]
    j -->|Pasien pulang dulu| m["Klik 'Akhiri kunjungan'"] --> n["Kembali ke dashboard"]
```

### 6.2 Jalur sekali kunjungan vs multikunjungan

```mermaid
flowchart LR
    p5["P05: baca rontgen"] --> j{"Jalur"}
    j -->|Sekali kunjungan| s1["Ambil & isi saluran akar"] --> s2{"Selesai?"}
    s2 -->|Ya · R09| k["Jadwalkan kontrol 1 minggu"]
    s2 -->|Tidak| auto["Jalur otomatis jadi multi (MSG-32)"] --> t4
    j -->|Multikunjungan| m1["Kerjakan tahap yang bisa"] --> m2{"Selesai?"}
    m2 -->|Ya · R09| k
    m2 -->|Tidak · R10| t4["T04 Tambal sementara"]
    t4 --> c{"Pilihan dokter"}
    c -->|Lanjut di sesi ini| p5
    c -->|Simpan & akhiri kunjungan| pulang["Pasien pulang; muncul di 'Dalam perawatan' dengan 'Lanjutkan dari P05'"]
    pulang -.->|kunjungan berikutnya| p5
```

## 7. Perubahan status

### 7.1 Status pasien (dihitung oleh `deriveStatusPasien`)

```mermaid
stateDiagram-v2
    [*] --> Baru : resepsionis mendaftarkan
    Baru --> DalamPerawatan : dokter menyimpan hasil pertama
    DalamPerawatan --> DalamPerawatan : P01–P05 (termasuk loop & multikunjungan)
    DalamPerawatan --> MenungguKontrol : R09 (P05 selesai)
    MenungguKontrol --> MenungguKontrol : R11 (P06 tidak sakit)
    MenungguKontrol --> DalamPerawatan : R12 (P06 sakit, siklus +1)
    MenungguKontrol --> Berhasil : R13 (P07 tidak sakit)
    MenungguKontrol --> Gagal : R14 (P07 sakit)
    Gagal --> DalamPerawatan : dokter memulai siklus baru
    Berhasil --> [*]

    DalamPerawatan : Dalam perawatan
    MenungguKontrol : Menunggu kontrol
```

### 7.2 Kunjungan

```mermaid
stateDiagram-v2
    [*] --> Terbuka : Mulai perawatan / buka pasien lama
    Terbuka --> Terbuka : simpan hasil pemeriksaan
    Terbuka --> Tertutup : Akhiri kunjungan
    Terbuka --> Tertutup : Simpan & akhiri (T04)
    Terbuka --> Tertutup : Jadwal kontrol disimpan (R09 / R11)
    Terbuka --> Tertutup : Status akhir (R13 / R14)
    Tertutup --> Terbuka : dokter membuka pasien lagi (kunjunganKe +1)
```

## 8. Interaksi sistem saat "Simpan hasil"

```mermaid
sequenceDiagram
    actor Dokter
    participant UI as Halaman Perawatan
    participant Store as Store kasus
    participant Engine as Mesin inferensi
    participant KB as Basis pengetahuan
    participant LS as localStorage

    Dokter->>UI: Pilih hasil P03 = Positif, klik "Simpan hasil"
    UI->>Engine: validateInput(P03, input)
    Engine->>KB: ambil NODES[P03].fields
    Engine-->>UI: [] (valid)
    UI->>Store: simpanHasil(kasusId, P03, input, catatan)
    Store->>Engine: evaluate(P03, input)
    Engine->>KB: RULES.filter(node = P03)
    Engine-->>Store: { rule: R06, tindakan: T03, next: P03 }
    Store->>Store: append RiwayatEntry, currentNode = P03
    Store->>LS: tulis spk-psa:v1
    Store-->>UI: hasil evaluasi
    UI-->>Dokter: Kartu rekomendasi T03 + "JIKA P03 = Positif MAKA T03"
    Dokter->>UI: "Tindakan sudah dilakukan — cek ulang P03"
    UI->>Store: konfirmasiTindakan(entryId)
    Store->>LS: tulis spk-psa:v1
    UI-->>Dokter: Kartu pemeriksaan P03
```

## 9. Spesifikasi use case utama

### UC-08 Mendaftarkan pasien baru

| | |
|---|---|
| Aktor | Resepsionis |
| Prakondisi | Resepsionis sudah login; minimal satu akun dokter ada |
| Pascakondisi | Pasien tersimpan dengan no. RM unik dan muncul di "Pasien baru" dokter tujuan |

**Alur utama**

1. Resepsionis membuka Data pasien dan klik "Daftarkan pasien".
2. Sistem menampilkan form pendaftaran.
3. Resepsionis mengisi identitas, keluhan, nomor gigi, dan memilih dokter.
4. Resepsionis klik "Daftarkan pasien".
5. Sistem memvalidasi, membuat no. RM, menyimpan pasien.
6. Sistem kembali ke daftar pasien dan menampilkan toast berisi no. RM.

**Alur alternatif**

- 5a. Field wajib kosong atau format salah: sistem menampilkan pesan per field dan memfokuskan field pertama yang salah. Kembali ke langkah 3.
- 4a. Resepsionis klik "Batal" setelah mengisi sebagian: sistem meminta konfirmasi (MSG-29).

### UC-11 Menjalankan pemeriksaan tahap

| | |
|---|---|
| Aktor | Dokter gigi PSA, Mesin inferensi |
| Prakondisi | Dokter login; pasien ditugaskan ke dokter; kasus aktif |
| Pascakondisi | Satu entri riwayat baru tersimpan; `currentNode` diperbarui |

**Alur utama**

1. Dokter membuka halaman perawatan pasien.
2. Sistem menampilkan stepper dan kartu pemeriksaan untuk `currentNode`.
3. Dokter melakukan pemeriksaan pada pasien dan memilih hasilnya.
4. Dokter klik "Simpan hasil".
5. Sistem mengevaluasi aturan, menyimpan entri riwayat, memperbarui kasus.
6. Hasil tanpa tindakan: sistem menampilkan toast dan kartu pemeriksaan berikutnya. Kembali ke langkah 3.

**Alur alternatif**

- 5a. Aturan memicu tindakan: lanjut ke UC-12.
- 5b. Aturan R09 atau R11: lanjut ke UC-14 (jadwal kontrol).
- 5c. Aturan R13 atau R14: sistem membuka halaman hasil akhir (UC-16).
- 2a. `currentNode` adalah P06/P07 dan jadwal belum tiba: sistem menampilkan info jadwal dan tombol demo (UC-14).
- 3a. Dokter klik "Akhiri kunjungan": sistem menutup kunjungan dan kembali ke dashboard.

**Pengecualian**

- E1. Basis pengetahuan tidak konsisten (nol atau dua aturan cocok): sistem menampilkan toast error teknis dan tidak menyimpan entri. Ini hanya terjadi jika ada bug; dicegah oleh unit test.

### UC-12 Mengonfirmasi tindakan yang disarankan

| | |
|---|---|
| Aktor | Dokter gigi PSA |
| Prakondisi | Kartu rekomendasi tampil |
| Pascakondisi | Entri terakhir `tindakanDikonfirmasi = true`; kartu pemeriksaan tujuan tampil |

**Alur utama**

1. Sistem menampilkan tindakan, aturan, penjelasan, dan MSG-34.
2. Dokter melakukan tindakan pada pasien.
3. Dokter klik tombol utama ("Tindakan sudah dilakukan — cek ulang Pxx").
4. Sistem menandai konfirmasi dan menampilkan kartu pemeriksaan tujuan.

**Alur alternatif**

- 3a. Tindakan T04: tombol "Lanjut di sesi ini" atau "Simpan & akhiri kunjungan" (UC-13).
- 3b. Dokter klik "Akhiri kunjungan": sistem menandai konfirmasi, menutup kunjungan, kembali ke dashboard.
- 3c. Dokter me-refresh halaman: sistem menampilkan kartu rekomendasi yang sama (BR-09).

### UC-13 Memilih jalur kunjungan dan menyimpan kunjungan

| | |
|---|---|
| Aktor | Dokter gigi PSA |
| Prakondisi | `currentNode = P05` |
| Pascakondisi | `kasus.jalur` terisi; jika belum selesai, kunjungan ditutup atau dilanjutkan |

**Alur utama (multikunjungan)**

1. Dokter membaca hasil rontgen dan memilih jalur "Multikunjungan".
2. Dokter memilih status "Belum selesai" dan klik "Simpan hasil".
3. Sistem menjalankan R10 dan menampilkan T04 Tambal sementara.
4. Dokter klik "Simpan & akhiri kunjungan".
5. Sistem menutup kunjungan. Pasien muncul di tab "Dalam perawatan" dengan tombol "Lanjutkan dari P05".
6. Pada kunjungan berikutnya, dokter klik "Lanjutkan dari P05"; sistem menaikkan nomor kunjungan dan menampilkan P05 dengan jalur terisi.

**Alur alternatif**

- 1a. Dokter memilih "Sekali kunjungan" dan status "Selesai": sistem menjalankan R09 (UC-14).
- 2a. Dokter memilih "Sekali kunjungan" tetapi status "Belum selesai": sistem mengubah jalur ke multi (MSG-32), lanjut langkah 3.
- 4a. Dokter klik "Lanjut di sesi ini": sistem menampilkan P05 lagi di kunjungan yang sama.

### UC-16 Melihat hasil akhir dan memulai siklus baru

| | |
|---|---|
| Aktor | Dokter gigi PSA |
| Prakondisi | P07 sudah diisi |
| Pascakondisi | Berhasil: tidak ada perubahan. Gagal + siklus baru: kasus aktif, siklus +1, `currentNode = P01` |

**Alur utama**

1. Sistem menampilkan status, kode tindakan (T06 atau T05), dan ringkasan.
2. Dokter membaca ringkasan dan dapat membuka rekam medis.

**Alur alternatif**

- 2a. Status gagal dan dokter klik "Mulai siklus baru dari P01": sistem meminta konfirmasi (MSG-42), lalu membuka halaman perawatan di P01 siklus berikutnya.

### Use case lainnya (ringkas)

| UC | Alur utama singkat | Alternatif penting |
|---|---|---|
| UC-01 | Isi username & password → Masuk → halaman awal peran | Salah → MSG-03; klik akun demo → field terisi |
| UC-02 | Keluar → konfirmasi → `/login` | — |
| UC-03 | Buka Manajemen user → tabel | — |
| UC-04 | Tambah user → isi form → Simpan | Username dipakai → MSG-12 |
| UC-05 | Ikon hapus → konfirmasi → terhapus | Dokter masih punya pasien → MSG-17 |
| UC-06 | Reset data demo → konfirmasi → seed → logout | — |
| UC-07 | Buka Data pasien → cari / filter | Hasil kosong → empty state |
| UC-09 | Prasyarat: status pasien bukan berhasil atau gagal (BR-06). Pindahkan dokter → pilih tujuan → konfirmasi | Pasien berhasil/gagal → teks "Tidak dapat dipindah", tanpa tombol; status berubah sebelum konfirmasi → MSG-52 |
| UC-10 | Buka dashboard → pilih tab → aksi baris | Tidak ada pasien → empty state per tab |
| UC-14 | R09/R11 → kartu jadwal → ubah tanggal (opsional) → Simpan & akhiri | Tanggal < hari ini → MSG-36; buka kontrol sebelum jadwal → tombol demo |
| UC-15 | Tombol "Rekam medis" → timeline per siklus & kunjungan | Belum ada entri → MSG-41; Cetak |
| UC-17 | Menu Pohon keputusan → diagram + tabel aturan | Dibuka dari pasien → jalur pasien disorot |
| UC-18 | Menu Tentang | — |

## 10. Skenario demo presentasi (± 10 menit)

Semua langkah memakai data seed. Jalankan "Reset data demo" sebelum presentasi.

| # | Peran | Langkah | Yang ditunjukkan |
|---|---|---|---|
| 1 | — | Buka `/login`, tunjukkan kotak akun demo | Login multi-level |
| 2 | Admin | Login `admin` → tambah resepsionis `resep.dua` → coba username `admin` lagi | Manajemen user, validasi unik |
| 3 | Admin | Coba hapus `drg.andi` | BR-04: dokter masih punya pasien |
| 4 | Resepsionis | Login `resepsionis` → daftarkan pasien "Nur Aini", gigi 36, ke `drg.andi` → kosongkan nomor gigi dulu untuk menunjukkan validasi | Pendaftaran, no. RM otomatis, validasi |
| 5 | Resepsionis | Pindahkan "Budi Santoso" ke `drg.sinta`, lalu kembalikan | Pindah dokter, log |
| 6 | Dokter | Login `drg.andi` → dashboard: badge pasien baru | Daftar pasien baru & lama |
| 7 | Dokter | "Nur Aini" → Mulai perawatan → P01 Bersih → P02 Tidak sakit → P03 **Positif** | Rekomendasi T03 + aturan R06 (solicited advice, penjelasan) |
| 8 | Dokter | Konfirmasi T03 → P03 Negatif → P04: palpasi **Positif** | Forward chaining contoh dari TA (R08) |
| 9 | Dokter | P03 Negatif → P04 semua negatif → P05 Multikunjungan, Belum selesai → T04 → Simpan & akhiri | Jalur multikunjungan |
| 10 | Dokter | Dashboard → "Lanjutkan dari P05" → P05 Selesai → jadwal kontrol 1 minggu | Melanjutkan pasien lama, jadwal kontrol |
| 11 | Dokter | Tab Menunggu kontrol → "Ahmad Fauzi" → isi kontrol (demo) P07 Tidak sakit | Hasil akhir PSA berhasil (T06) |
| 12 | Dokter | Rekam medis "Siti Rahmawati" | Riwayat multi-kunjungan, loop T02 dan T03 |
| 13 | Dokter | Pohon keputusan dari halaman pasien "Nur Aini" | Visualisasi pohon, jalur pasien disorot |
| 14 | — | Halaman Tentang | Kategori CDSS, batasan, fitur pengembangan |
