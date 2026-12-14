# Functional Specification Document (FSD)

## SPK PSA — Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi

| | |
|---|---|
| Versi | 1.0 |
| Tanggal | 7 Desember 2026 |
| Dokumen induk | `SRS.md` v1.0 |
| Dokumen terkait | `PRD.md`, `USER-WORKFLOW.md`, `UI-UX-DESIGN-SYSTEM.md`, `AGENT.md` |

SRS menyebut **apa** yang dibutuhkan. FSD ini menjelaskan **bagaimana** setiap fungsi bekerja: layar, field, validasi, aturan bisnis, pemrosesan, pesan, dan perubahan data. Setiap bagian merujuk ID kebutuhan SRS dalam tanda kurung siku, misal [FR-PSN-05].

---

## 1. Konvensi

| Simbol | Arti |
|---|---|
| `BR-xx` | Aturan bisnis (business rule) |
| `MSG-xx` | Pesan ke pengguna, teks lengkap di §11 |
| `V-xx` | Aturan validasi field |
| **Wajib** | Field harus diisi |
| `now` | Waktu saat aksi dijalankan, ISO 8601 zona lokal |
| → | Navigasi ke halaman |

Format tampilan:

- Tanggal: `7 Des 2026` (date-fns `d MMM yyyy`, locale `id`).
- Tanggal + jam: `7 Des 2026, 14.30`.
- Relatif: `3 hari lalu`, `dalam 5 bulan`.
- Umur: tahun penuh dari tanggal lahir, contoh `34 th`.

---

## 2. Perilaku global

### 2.1 Struktur route dan guard [FR-AUTH-03..05, NFR-SEC-01..02]

| Route | Peran | Halaman awal peran |
|---|---|---|
| `/login` | Publik | — |
| `/admin/users` | admin | ✓ admin |
| `/resepsionis/pasien` | resepsionis | ✓ resepsionis |
| `/resepsionis/pasien/baru` | resepsionis | |
| `/dokter` | dokter | ✓ dokter |
| `/dokter/pasien/:id/perawatan` | dokter (pemilik pasien) | |
| `/dokter/pasien/:id/rekam-medis` | dokter (pemilik pasien) | |
| `/dokter/pasien/:id/hasil` | dokter (pemilik pasien) | |
| `/pohon-keputusan` | dokter | |
| `/tentang` | semua peran | |
| `/403` | — | |
| `*` | — | → halaman awal peran, atau `/login` |

Logika guard (`RequireRole`):

```
JIKA belum login → /login?redirect=<path>
JIKA peran tidak termasuk daftar peran route → /403
JIKA route berisi :id pasien:
    JIKA pasien tidak ada → /dokter + toast MSG-40
    JIKA pasien.dokterId ≠ user.id → /403
LAINNYA tampilkan halaman
```

Membuka `/login` saat sudah login → halaman awal peran.

### 2.2 Layout

- Semua halaman selain `/login` dan `/403` memakai `AppShell`: sidebar, topbar, konten, footer disclaimer [UI-01, UI-03].
- Menu sidebar per peran: lihat `UI-UX-DESIGN-SYSTEM.md` §A4.

### 2.3 Umpan balik

- Aksi simpan berhasil → toast sukses 3 detik di kanan bawah.
- Aksi gagal karena aturan bisnis → toast error 5 detik, atau pesan inline jika terkait field.
- Aksi berisiko (hapus, pindah, reset, mulai siklus baru) → dialog konfirmasi [UI-04].

### 2.4 Persistensi [SI-01, NFR-REL-01..02]

- Semua store ditulis ke satu key `localStorage` `spk-psa:v1` setiap ada perubahan.
- Saat aplikasi dimuat:

```
raw ← localStorage.getItem('spk-psa:v1')
JIKA raw kosong → muat seed
JIKA JSON.parse(raw) gagal → muat seed, toast MSG-50
JIKA data.schemaVersion ≠ SCHEMA_VERSION → muat seed, toast MSG-51
LAINNYA pakai data
```

---

## 3. Modul M1 — Autentikasi

### 3.1 Layar Login (`/login`) [FR-AUTH-01, 02, 08]

**Field**

| Field | Tipe | Wajib | Validasi | Pesan |
|---|---|---|---|---|
| Username | text, `autocomplete=username` | Ya | V-01 tidak kosong | MSG-01 |
| Password | password, tombol tampil/sembunyi | Ya | V-01 tidak kosong | MSG-02 |

**Kotak akun demo:** daftar 4 akun (PRD §5). Klik satu baris → mengisi username dan password, fokus ke tombol Masuk.

**Pemrosesan "Masuk"**

1. Jalankan validasi field. Jika gagal, tampilkan pesan inline, berhenti.
2. Cari user dengan `username` sama persis (case-sensitive, tanpa spasi di ujung; nilai input di-`trim`).
3. Jika tidak ada **atau** password berbeda → banner error MSG-03 di atas form, kosongkan field password, fokus ke password. [BR-01]
4. Jika cocok → simpan sesi `{ userId, role, loginAt: now }` → halaman awal peran, atau ke `redirect` jika ada dan diizinkan untuk peran itu.

**BR-01.** Pesan gagal login tidak membedakan username salah dan password salah.

### 3.2 Logout [FR-AUTH-06]

Tombol "Keluar" di sidebar → dialog konfirmasi MSG-04 → hapus sesi → `/login` + toast MSG-05.

### 3.3 Halaman 403

Judul "Akses ditolak", teks MSG-06, tombol "Kembali ke halaman awal" → halaman awal peran.

---

## 4. Modul M2 — Manajemen user (Admin)

### 4.1 Layar Daftar user (`/admin/users`) [FR-USR-01]

**Kolom tabel**

| Kolom | Sumber | Catatan |
|---|---|---|
| Nama | `user.nama` | |
| Username | `user.username` | font mono |
| Peran | `user.role` | badge: Admin / Resepsionis / Dokter gigi PSA |
| Pasien aktif | jumlah pasien dengan `dokterId = user.id` dan status ≠ berhasil | hanya untuk dokter, lainnya `—` |
| Dibuat | `user.createdAt` | format tanggal |
| Aksi | tombol hapus | disembunyikan untuk admin |

Urutan: admin, lalu dokter, lalu resepsionis; masing-masing urut nama A–Z.

Password tidak pernah ditampilkan [NFR-SEC-03].

### 4.2 Sheet Tambah user [FR-USR-02, 03]

| Field | Tipe | Wajib | Validasi | Pesan |
|---|---|---|---|---|
| Nama lengkap | text | Ya | V-02: 3–60 karakter | MSG-10 |
| Username | text | Ya | V-03: `^[a-z0-9._]{3,20}$`; V-04: unik | MSG-11, MSG-12 |
| Password | password | Ya | V-05: minimal 6 karakter | MSG-13 |
| Konfirmasi password | password | Ya | V-06: sama dengan password | MSG-14 |
| Peran | radio: Dokter gigi PSA / Resepsionis | Ya | V-01 | MSG-15 |

Pemrosesan "Simpan":

1. Validasi semua field (saat blur dan saat submit). Fokus ke field error pertama.
2. Buat `User { id: uuid, nama, username, password, role, createdAt: now }`.
3. Tutup sheet, toast MSG-16, baris baru diberi highlight 2 detik.

**BR-02.** Admin tidak bisa membuat akun dengan peran admin.

### 4.3 Hapus user [FR-USR-04..06]

```
JIKA target.role = admin → tombol hapus tidak ditampilkan (BR-03)
JIKA target.role = dokter DAN ada pasien dengan dokterId = target.id
    → dialog info MSG-17 (n pasien), tanpa tombol hapus (BR-04)
LAINNYA dialog konfirmasi MSG-18 → hapus user → toast MSG-19
```

Jika user yang dihapus sedang login di tab lain, sesi tab itu tidak valid; guard akan mengarahkan ke `/login` pada navigasi berikutnya.

### 4.4 Reset data demo [FR-USR-07]

Menu sidebar admin "Reset data demo" → dialog MSG-20 (tombol danger "Reset data") → hapus key `spk-psa:v1` → muat seed → logout → `/login` + toast MSG-21.

---

## 5. Modul M3 — Manajemen pasien (Resepsionis)

### 5.1 Layar Data pasien (`/resepsionis/pasien`) [FR-PSN-01..03]

**Filter**

| Kontrol | Perilaku |
|---|---|
| Cari | Cocokkan `nama` (case-insensitive, mengandung) **atau** `noRM` (mengandung). Debounce 200 ms. |
| Dokter | Semua / daftar dokter |
| Status | Semua / Baru / Dalam perawatan / Menunggu kontrol / Berhasil / Gagal |

Filter digabung dengan AND. Nilai filter disimpan di query string (`?q=&dokter=&status=`).

**Kolom tabel**

| Kolom | Sumber |
|---|---|
| No. RM | `pasien.noRM` (mono) |
| Nama | `pasien.nama` + umur dan jenis kelamin kecil di bawahnya |
| Gigi | `pasien.gigi` |
| Dokter | nama dokter dari `pasien.dokterId` |
| Status | badge dari `deriveStatusPasien()` (§9.3) |
| Terdaftar | `pasien.createdAt` |
| Aksi | Tombol "Pindahkan dokter". Untuk status berhasil atau gagal: teks "Tidak dapat dipindah" (12 px, `--ink-subtle`), tanpa tombol (BR-06). |

Urutan default: terdaftar terbaru di atas.

### 5.2 Layar Daftar pasien baru (`/resepsionis/pasien/baru`) [FR-PSN-04, 05]

| Field | Tipe | Wajib | Validasi | Pesan |
|---|---|---|---|---|
| Nama lengkap | text | Ya | V-02: 3–60 karakter | MSG-10 |
| Tanggal lahir | date | Ya | V-07: tidak di masa depan, umur ≤ 120 | MSG-22 |
| Jenis kelamin | radio L / P | Ya | V-01 | MSG-23 |
| No. telepon | tel | Tidak | V-08: `^(\+62\|0)8[0-9]{8,11}$` jika diisi | MSG-24 |
| Alamat | textarea | Tidak | maks 200 karakter | MSG-25 |
| Keluhan utama | textarea | Tidak | maks 300 karakter | MSG-25 |
| Gigi yang dirawat | text (2 digit) | Ya | V-09: notasi FDI `^([1-4][1-8]\|[5-8][1-5])$` | MSG-26 |
| Dokter tujuan | kartu pilihan dokter | Ya | V-01 | MSG-27 |

Kartu dokter menampilkan nama dan jumlah pasien aktif.

Pemrosesan "Daftarkan pasien":

1. Validasi.
2. Buat no. RM (BR-05).
3. Simpan `Pasien { id, noRM, ..., dokterId, createdAt: now }`. Belum ada `KasusPSA`.
4. → `/resepsionis/pasien` + toast MSG-28 (berisi no. RM).

**BR-05 — No. RM.**

```
tahun ← tahun(now)
n ← jumlah pasien dengan noRM berawalan "RM-<tahun>-" + 1
noRM ← "RM-" + tahun + "-" + pad(n, 4, '0')
JIKA noRM sudah ada → n ← n + 1, ulangi
```

Tombol "Batal" → jika form sudah diubah, dialog MSG-29; jika belum, langsung kembali.

### 5.3 Dialog Pindahkan dokter [FR-PSN-06, 07]

| Elemen | Isi |
|---|---|
| Info | Nama pasien, no. RM, dokter sekarang |
| Field | Dokter tujuan (select, wajib, tidak termasuk dokter sekarang) — MSG-27 |
| Catatan | MSG-30 (riwayat ikut pindah) |
| Tombol | Batal / Pindahkan |

Pemrosesan:

1. JIKA status pasien berhasil atau gagal → tolak dengan MSG-52 (BR-06), tutup dialog, muat ulang daftar pasien.
2. `pasien.dokterId ← dokterTujuan`.
3. Tambah `LogPindahDokter { id, pasienId, dariDokterId, keDokterId, olehUserId, createdAt: now }`.
4. `KasusPSA` dan `RiwayatEntry` tidak diubah (riwayat menyimpan `dokterId` pembuat entri, jadi nama dokter lama tetap tercatat).
5. Toast MSG-31.

**BR-06.** Pasien berstatus berhasil atau gagal tidak dapat dipindahkan. Pasien gagal yang sudah memulai siklus baru kembali berstatus dalam perawatan, sehingga boleh dipindahkan.

---

## 6. Modul M4 — Dashboard dokter (`/dokter`)

[FR-DSB-01..05]

### 6.1 Kartu ringkasan

Empat kartu angka. Klik kartu = pindah ke tab terkait.

| Kartu | Isi |
|---|---|
| Pasien baru | status = baru. Titik notifikasi jika > 0 |
| Dalam perawatan | status = dalam_perawatan |
| Menunggu kontrol | status = menunggu_kontrol |
| Selesai | status ∈ {berhasil, gagal} |

Semua hanya untuk `pasien.dokterId = user.id`.

### 6.2 Tab dan baris

| Tab | Isi baris | Aksi utama | Urutan |
|---|---|---|---|
| Pasien baru | Nama, no. RM, gigi, keluhan (1 baris, terpotong), didaftarkan | "Mulai perawatan" | terlama dulu |
| Dalam perawatan | Nama, no. RM, gigi, "Terakhir: chip node · chip tindakan (jika ada) · waktu relatif", siklus & kunjungan | "Lanjutkan dari Pxx" | terakhir diperbarui terbaru dulu |
| Menunggu kontrol | Nama, no. RM, gigi, jenis kontrol (1 minggu / 6 bulan), tanggal jadwal | "Buka kontrol" | jadwal terdekat dulu |
| Selesai | Nama, no. RM, gigi, badge berhasil/gagal, tanggal selesai | "Lihat hasil" | selesai terbaru dulu |

Tab default: Pasien baru jika > 0, jika tidak Dalam perawatan.

**BR-07.** Jadwal kontrol yang sudah lewat (`jadwalKontrol < hari ini`) ditampilkan dengan teks `--danger` dan label "Lewat jadwal". Ini informasi administratif, bukan saran klinis (C-03).

### 6.3 Aksi

- **Mulai perawatan** → buat `KasusPSA` (§7.6 langkah A1) → `/dokter/pasien/:id/perawatan`.
- **Lanjutkan / Buka kontrol** → `/dokter/pasien/:id/perawatan`.
- **Lihat hasil** → `/dokter/pasien/:id/hasil`.

---

## 7. Modul M5 — Petunjuk perawatan (`/dokter/pasien/:id/perawatan`)

Modul inti SPK. [FR-PRW-01..13, FR-KB-01..05]

### 7.1 Struktur layar

| Area | Isi |
|---|---|
| Header pasien | Nama · no. RM · gigi · umur · JK · badge status · tombol "Rekam medis" · tombol "Akhiri kunjungan" (jika kunjungan terbuka) |
| Kolom kiri | Stepper P01–P07, info jalur, siklus, kunjungan |
| Panel utama | Salah satu: Kartu pemeriksaan, Kartu rekomendasi, Kartu jadwal kontrol, Kartu kontrol belum waktunya |
| Bawah panel | 3 entri riwayat terakhir + tautan "Lihat rekam medis lengkap" |

Jika `kasus.status ≠ aktif` → arahkan ke `/dokter/pasien/:id/hasil`.

### 7.2 Status stepper

Untuk setiap node P01–P07 dalam **siklus aktif**:

| Status | Kondisi |
|---|---|
| Selesai | Ada entri di siklus ini untuk node tersebut yang aturannya mengarah ke node lain yang lebih jauh (R01, R03, R05, R07, R09, R11) |
| Aktif | `kasus.currentNode` = node |
| Belum | lainnya |

Penanda percobaan `×n`: n = jumlah entri node tersebut di siklus aktif, ditampilkan jika n ≥ 2.

### 7.3 Kartu pemeriksaan [FR-PRW-01]

Isi dibangun dari `NODES[currentNode]` di basis pengetahuan:

- Chip kode, nama pemeriksaan, label "Perawatan ke-n" (§9.4).
- Petunjuk.
- Satu kontrol per `field` (kartu radio atau segmented).
- Catatan (textarea opsional, maks 500 karakter).
- Tombol "Simpan hasil" aktif hanya jika `validateInput()` mengembalikan daftar kosong.

Input khusus per node:

| Node | Field | Kontrol |
|---|---|---|
| P01 | hasil: bersih / kotor | Kartu radio |
| P02 | hasil: tidak_sakit / sakit | Kartu radio |
| P03 | hasil: negatif / positif | Kartu radio |
| P04 | perkusi, palpasi, mobilitas: negatif / positif | Tiga segmented control |
| P05 | jalur: sekali / multi; status: selesai / belum_selesai | Segmented (jalur) + kartu radio (status) |
| P06 | hasil: tidak_sakit / sakit | Kartu radio |
| P07 | hasil: tidak_sakit / sakit | Kartu radio |

**BR-08 — Jalur P05.** Jika `kasus.jalur` sudah terisi di siklus ini, kontrol jalur diisi otomatis dan masih bisa diubah. Jika dokter memilih jalur `sekali` lalu status `belum_selesai`, sistem mengubah jalur menjadi `multi` saat evaluasi dan menampilkan info MSG-32.

### 7.4 Kartu kontrol belum waktunya

Ditampilkan menggantikan kartu pemeriksaan jika `currentNode ∈ {P06, P07}` dan `hari ini < kasus.jadwalKontrol`:

- Teks MSG-33 (jenis kontrol dan tanggalnya).
- Tombol ghost "Isi hasil kontrol sekarang (demo)" → tampilkan kartu pemeriksaan biasa [FR-PRW-12].

### 7.5 Kartu rekomendasi [FR-PRW-04, 05, 09]

Ditampilkan jika hasil evaluasi punya `tindakan` dan `next ≠ SELESAI`.

| Elemen | Isi |
|---|---|
| Label | "Rekomendasi sistem" |
| Tindakan | chip T + `TINDAKAN[t].nama` |
| Alasan | chip R + kalimat aturan, contoh `JIKA P03 = Positif MAKA T03` |
| Penjelasan | `TINDAKAN[t].penjelasan` |
| Pernyataan | MSG-34 |
| Tombol | lihat tabel |

| Tindakan | Tombol utama | Tombol sekunder |
|---|---|---|
| T01, T02, T03 | "Tindakan sudah dilakukan — cek ulang {next}" | "Akhiri kunjungan" |
| T04 | "Lanjut di sesi ini" | "Simpan & akhiri kunjungan" |
| T05 (R12) | "Mulai ulang dari P01" | "Akhiri kunjungan" |

Menekan tombol utama → `kasus.currentNode` sudah bernilai `next` (diset saat evaluasi), panel berganti ke kartu pemeriksaan node itu. Tidak ada entri riwayat baru untuk konfirmasi ini; konfirmasi dicatat sebagai `entry.tindakanDikonfirmasi = true` pada entri terakhir.

**BR-09.** Selama kartu rekomendasi tampil, dokter tidak bisa membuka kartu pemeriksaan node berikutnya. Refresh halaman menampilkan kembali kartu rekomendasi jika entri terakhir punya tindakan dan `tindakanDikonfirmasi = false`.

### 7.6 Pemrosesan "Simpan hasil"

```
A1. (Saat "Mulai perawatan" di dashboard)
    kasus ← { id, pasienId, siklus: 1, jalur: null, currentNode: 'P01',
              kunjunganKe: 1, kunjunganTerbuka: true, jadwalKontrol: null,
              status: 'aktif', mulai: now, selesai: null }

A2. (Saat halaman perawatan dibuka)
    JIKA kasus.kunjunganTerbuka = false:
        kasus.kunjunganKe += 1
        kasus.kunjunganTerbuka ← true

B.  (Saat "Simpan hasil")
    1. errors ← validateInput(currentNode, input)
       JIKA errors tidak kosong → tampilkan, berhenti
    2. JIKA node = P05 DAN input.jalur = 'sekali' DAN input.status = 'belum_selesai':
           input.jalur ← 'multi'; info MSG-32
    3. r ← evaluate(currentNode, input)          // fungsi murni, §8
    4. entry ← { id, kasusId, pasienId, siklus: kasus.siklus,
                 kunjunganKe: kasus.kunjunganKe,
                 perawatanKe: perawatanKe(currentNode, input),   // §9.4
                 nodeId: currentNode, input, ruleId: r.rule.id,
                 tindakanId: r.tindakan?.id, nextNode: r.next,
                 tindakanDikonfirmasi: r.tindakan ? false : null,
                 catatan, dokterId: user.id, createdAt: now }
       riwayat.append(entry)
    5. Terapkan efek r:
       - JIKA node = P05: kasus.jalur ← input.jalur
       - JIKA r.jadwalKontrol = '7d': kasus.jadwalKontrol ← tanggal(now + 7 hari)
       - JIKA r.jadwalKontrol = '6m': kasus.jadwalKontrol ← tanggal(now + 6 bulan)
       - JIKA r.siklusBaru: kasus.siklus += 1; kasus.jalur ← null; kasus.jadwalKontrol ← null
       - JIKA r.status = 'berhasil' | 'gagal': kasus.status ← r.status; kasus.selesai ← now;
                                               kasus.kunjunganTerbuka ← false
       - kasus.currentNode ← r.next
    6. Tampilan berikutnya:
       - r.status ada                → /dokter/pasien/:id/hasil
       - r.jadwalKontrol ada         → Kartu jadwal kontrol (§7.7)
       - r.tindakan ada              → Kartu rekomendasi (§7.5)
       - lainnya                     → toast MSG-35 "{node} normal → lanjut ke {next}",
                                       kartu pemeriksaan next
```

### 7.7 Kartu jadwal kontrol [FR-PRW-10]

| Elemen | Isi |
|---|---|
| Judul | "Jadwalkan kontrol paska 1 minggu" (R09) atau "Jadwalkan kontrol paska 6 bulan" (R11) |
| Field | Tanggal kontrol (date), default `kasus.jadwalKontrol` |
| Validasi | V-10: ≥ hari ini — MSG-36 |
| Tombol | "Simpan & akhiri kunjungan" |

Pemrosesan: `kasus.jadwalKontrol ← tanggal`; `kasus.kunjunganTerbuka ← false` → `/dokter` + toast MSG-37.

### 7.8 Akhiri kunjungan [FR-PRW-11]

Tombol di header atau kartu rekomendasi → dialog MSG-38 → `kasus.kunjunganTerbuka ← false`; jika entri terakhir punya tindakan belum dikonfirmasi, set `tindakanDikonfirmasi ← true` (dokter dianggap melakukan tindakan sebelum pasien pulang) → `/dokter` + toast MSG-39.

Kunjungan berikutnya mulai dari `kasus.currentNode` (langkah A2).

---

## 8. Mesin inferensi

[FR-KB-01..05, NFR-MNT-01..02, NFR-REL-04]

### 8.1 Struktur basis pengetahuan

```ts
interface FieldDef { key: string; label: string; options: { value: string; label: string; hint?: string }[] }
interface NodeDef  { id: NodeId; nama: string; petunjuk: string; fields: FieldDef[] }
interface TindakanDef { id: TindakanId; nama: string; penjelasan: string }

type Condition =
  | { eq: Record<string, string> }        // semua pasangan harus sama
  | { any: Record<string, string> };      // minimal satu pasangan sama

interface Rule {
  id: string;            // R01–R14
  node: NodeId;
  when: Condition;
  tindakan?: TindakanId;
  next: NodeId | 'SELESAI';
  effect?: { jadwalKontrol?: '7d' | '6m'; siklusBaru?: true; status?: 'berhasil' | 'gagal' };
}
```

Isi aturan sesuai `SRS.md` Lampiran A.3.

### 8.2 Algoritma `evaluate`

```
fungsi evaluate(node, input):
    errors ← validateInput(node, input)
    JIKA errors tidak kosong → lempar InvalidInputError(errors)

    kandidat ← RULES.filter(r → r.node = node)
    cocok ← kandidat.filter(r → match(r.when, input))

    JIKA |cocok| = 0 → lempar KnowledgeBaseError('Tidak ada aturan untuk ' + node)
    JIKA |cocok| > 1 → lempar KnowledgeBaseError('Aturan ganda: ' + ids(cocok))

    r ← cocok[0]
    kembalikan { rule: r, tindakan: TINDAKAN[r.tindakan], next: r.next, ...r.effect }

fungsi match(cond, input):
    JIKA cond.eq  → untuk semua (k, v) di cond.eq:  input[k] = v
    JIKA cond.any → ada (k, v) di cond.any: input[k] = v

fungsi validateInput(node, input):
    untuk setiap field f di NODES[node].fields:
        JIKA input[f.key] kosong → tambahkan f.key ke errors
        JIKA input[f.key] tidak ada di f.options.value → tambahkan f.key ke errors
    kembalikan errors
```

Catatan P05: aturan R09/R10 hanya memeriksa `status`. Field `jalur` divalidasi tetapi tidak memengaruhi pemilihan aturan.

### 8.3 Contoh penelusuran (forward chaining)

| Langkah | Fakta | Aturan | Kesimpulan |
|---|---|---|---|
| 1 | P03.hasil = negatif | R05 | lanjut P04 |
| 2 | P04 = {perkusi: negatif, palpasi: positif, mobilitas: negatif} | R08 | T03 Matikan saraf, kembali P03 |
| 3 | P03.hasil = negatif | R05 | lanjut P04 |
| 4 | P04 = semua negatif | R07 | lanjut P05 |

### 8.4 Uji konsistensi basis pengetahuan

Unit test wajib menjalankan:

1. Untuk setiap node, enumerasi semua kombinasi nilai field. Setiap kombinasi harus cocok dengan **tepat satu** aturan.
2. Setiap `rule.next` adalah NodeId valid atau `SELESAI`.
3. Setiap `rule.tindakan` ada di `TINDAKAN`.
4. Uji R01–R14 masing-masing dengan input contoh dan hasil yang diharapkan.

---

## 9. Modul M6 & M7 — Rekam medis dan hasil akhir

### 9.1 Layar Rekam medis (`/dokter/pasien/:id/rekam-medis`) [FR-RM-01..06]

**Bagian identitas:** semua field pasien, dokter saat ini, status, tanggal mulai kasus.

**Timeline:**

```
Siklus {n}                        (heading; badge "Gagal" jika ada entri R14 di siklus ini,
                                    "Diulang" jika ada R12, "Berhasil" jika R13)
  Kunjungan {k} · {tanggal entri pertama kunjungan}
    {jam} · Perawatan {p} · [Pxx] {ringkasan input} · [Rxx] · [Txx] · {dokter}
           {catatan}
```

- Urutan: siklus naik, kunjungan naik, entri berdasarkan `createdAt` naik.
- Ringkasan input: label opsi yang dipilih, dipisah koma. P04: `Perkusi −, Palpasi +, Mobilitas −`.
- Log pindah dokter disisipkan sesuai waktunya sebagai baris abu-abu "Dipindahkan dari drg. A ke drg. B oleh {resepsionis}".
- Tidak ada tombol edit atau hapus [FR-RM-04].
- Tombol "Cetak" → `window.print()`, stylesheet print menyembunyikan sidebar dan tombol [FR-RM-06].

Empty state (kasus belum ada atau belum ada entri): MSG-41 + tombol "Mulai perawatan".

### 9.2 Layar Hasil akhir (`/dokter/pasien/:id/hasil`) [FR-HSL-01..03]

Hanya tampil jika `kasus.status ∈ {berhasil, gagal}`; jika tidak → `/dokter/pasien/:id/perawatan`.

**Ringkasan**

| Item | Perhitungan |
|---|---|
| Jumlah kunjungan | `max(entry.kunjunganKe)` |
| Jumlah siklus | `kasus.siklus` |
| Mulai | `kasus.mulai` |
| Selesai | `kasus.selesai` |
| Durasi | selisih hari mulai–selesai |
| Tindakan yang diberikan | daftar unik `entry.tindakanId` beserta jumlahnya, urut kode |

**Mulai siklus baru** (hanya jika gagal) → dialog MSG-42 →

```
kasus.siklus += 1; kasus.status ← 'aktif'; kasus.selesai ← null
kasus.currentNode ← 'P01'; kasus.jalur ← null; kasus.jadwalKontrol ← null
kasus.kunjunganTerbuka ← true
→ /dokter/pasien/:id/perawatan
```

### 9.3 Fungsi `deriveStatusPasien(pasien)`

```
kasus ← kasus milik pasien
JIKA kasus tidak ada ATAU riwayat kasus kosong → 'baru'
JIKA kasus.status = 'berhasil' → 'berhasil'
JIKA kasus.status = 'gagal'    → 'gagal'
JIKA kasus.currentNode ∈ {P06, P07} → 'menunggu_kontrol'
LAINNYA → 'dalam_perawatan'
```

Status tidak disimpan di objek `Pasien`; selalu dihitung dari fungsi ini (menghindari data tidak sinkron).

### 9.4 Fungsi `perawatanKe(node, input)` [AS-02]

| Node | Kondisi | Perawatan ke |
|---|---|---|
| P01 | — | 1 |
| P02 | — | 2 |
| P03 | — | 3 |
| P04 | — | 4 |
| P05 | status = belum_selesai | 5 |
| P05 | status = selesai | 6 |
| P06 | — | 7 |
| P07 | — | 8 |

Tabel ini disimpan di `src/knowledge/perawatan-map.ts`.

---

## 10. Kamus data

### 10.1 Skema penyimpanan

```ts
interface Persisted {
  schemaVersion: 1;
  session: { userId: string; role: Role; loginAt: string } | null;
  users: User[];
  pasien: Pasien[];
  kasus: KasusPSA[];
  riwayat: RiwayatEntry[];
  logPindah: LogPindahDokter[];
}
```

### 10.2 User

| Atribut | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | string (uuid) | Ya | PK |
| nama | string 3–60 | Ya | |
| username | string, `^[a-z0-9._]{3,20}$` | Ya | unik |
| password | string ≥ 6 | Ya | plain text (prototype) |
| role | `admin` \| `resepsionis` \| `dokter` | Ya | |
| createdAt | ISO datetime | Ya | |

### 10.3 Pasien

| Atribut | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | uuid | Ya | PK |
| noRM | string `RM-YYYY-NNNN` | Ya | unik, BR-05 |
| nama | string 3–60 | Ya | |
| tglLahir | ISO date | Ya | |
| jenisKelamin | `L` \| `P` | Ya | |
| telepon | string | Tidak | V-08 |
| alamat | string ≤ 200 | Tidak | |
| keluhan | string ≤ 300 | Tidak | |
| gigi | string FDI | Ya | V-09 |
| dokterId | uuid → User | Ya | role = dokter |
| createdAt | ISO datetime | Ya | |

### 10.4 KasusPSA

| Atribut | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | uuid | Ya | PK |
| pasienId | uuid → Pasien | Ya | satu kasus per pasien (AS-04) |
| siklus | integer ≥ 1 | Ya | |
| jalur | `sekali` \| `multi` \| null | Tidak | diisi di P05 |
| currentNode | NodeId \| `SELESAI` | Ya | |
| kunjunganKe | integer ≥ 1 | Ya | |
| kunjunganTerbuka | boolean | Ya | |
| jadwalKontrol | ISO date \| null | Tidak | |
| status | `aktif` \| `berhasil` \| `gagal` | Ya | |
| mulai | ISO datetime | Ya | |
| selesai | ISO datetime \| null | Tidak | |

### 10.5 RiwayatEntry (append-only)

| Atribut | Tipe | Wajib | Keterangan |
|---|---|---|---|
| id | uuid | Ya | PK |
| kasusId | uuid → KasusPSA | Ya | |
| pasienId | uuid → Pasien | Ya | denormalisasi untuk query cepat |
| siklus | integer | Ya | |
| kunjunganKe | integer | Ya | |
| perawatanKe | integer 1–8 | Ya | §9.4 |
| nodeId | NodeId | Ya | |
| input | `Record<string,string>` | Ya | |
| ruleId | `R01`–`R14` | Ya | |
| tindakanId | TindakanId \| undefined | Tidak | |
| tindakanDikonfirmasi | boolean \| null | Tidak | null jika tidak ada tindakan |
| nextNode | NodeId \| `SELESAI` | Ya | |
| catatan | string ≤ 500 | Tidak | |
| dokterId | uuid → User | Ya | pembuat entri |
| createdAt | ISO datetime | Ya | |

Satu-satunya field yang boleh berubah setelah entri dibuat adalah `tindakanDikonfirmasi` (null/false → true).

### 10.6 LogPindahDokter

| Atribut | Tipe | Wajib |
|---|---|---|
| id | uuid | Ya |
| pasienId | uuid | Ya |
| dariDokterId | uuid | Ya |
| keDokterId | uuid | Ya |
| olehUserId | uuid | Ya |
| createdAt | ISO datetime | Ya |

### 10.7 Data seed [FR-SYS-01, 02]

Tanggal seed dihitung relatif terhadap `now` saat seed dimuat, supaya demo selalu terlihat baru. Riwayat dibentuk dengan memanggil `evaluate()` berurutan.

| Pasien | Gigi | Dokter | Skenario | Status akhir seed |
|---|---|---|---|---|
| Budi Santoso, L, 1990 | 36 | drg.andi | Baru didaftarkan hari ini | baru |
| Siti Rahmawati, P, 1985 | 46 | drg.andi | Siklus 1: P01 bersih → P02 sakit (T02) → P02 tidak sakit → P03 positif (T03) → P03 negatif → P04 semua negatif → P05 multi, belum selesai (T04), kunjungan diakhiri. Kunjungan 1 = 10 hari lalu, kunjungan 2 = 3 hari lalu (P05 belum selesai lagi) | dalam_perawatan, currentNode P05 |
| Ahmad Fauzi, L, 1978 | 21 | drg.andi | Jalur bahagia sampai P06 tidak sakit; jadwal kontrol 6 bulan = now + 5 bulan | menunggu_kontrol, currentNode P07 |
| Dewi Lestari, P, 1995 | 16 | drg.sinta | Jalur bahagia sampai P07 tidak sakit (T06) | berhasil |
| Rizky Pratama, L, 1988 | 37 | drg.sinta | Sampai P07 sakit (T05) | gagal |

---

## 11. Katalog pesan

| ID | Jenis | Teks |
|---|---|---|
| MSG-01 | inline | Username wajib diisi. |
| MSG-02 | inline | Password wajib diisi. |
| MSG-03 | banner | Username atau password salah. Periksa kembali lalu coba lagi. |
| MSG-04 | dialog | Keluar dari SPK PSA? Anda perlu login lagi untuk melanjutkan. |
| MSG-05 | toast | Anda sudah keluar. |
| MSG-06 | halaman | Halaman ini tidak tersedia untuk peran Anda. |
| MSG-10 | inline | Nama wajib diisi, 3–60 karakter. |
| MSG-11 | inline | Username 3–20 karakter, hanya huruf kecil, angka, titik, dan garis bawah. |
| MSG-12 | inline | Username "{username}" sudah dipakai. Pilih username lain. |
| MSG-13 | inline | Password minimal 6 karakter. |
| MSG-14 | inline | Konfirmasi password tidak sama. |
| MSG-15 | inline | Pilih peran user. |
| MSG-16 | toast | Akun {nama} berhasil dibuat. |
| MSG-17 | dialog | {nama} masih menangani {n} pasien. Minta resepsionis memindahkan pasiennya ke dokter lain sebelum akun ini dihapus. |
| MSG-18 | dialog | Hapus akun {nama} ({peran})? Akun ini tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan. |
| MSG-19 | toast | Akun {nama} dihapus. |
| MSG-20 | dialog | Reset semua data ke data demo awal? Semua user, pasien, dan riwayat perawatan yang Anda buat akan hilang. |
| MSG-21 | toast | Data demo sudah dipulihkan. Silakan login kembali. |
| MSG-22 | inline | Tanggal lahir wajib diisi dan tidak boleh di masa depan. |
| MSG-23 | inline | Pilih jenis kelamin. |
| MSG-24 | inline | Nomor telepon tidak valid. Contoh: 081234567890. |
| MSG-25 | inline | Teks terlalu panjang (maksimal {max} karakter). |
| MSG-26 | inline | Nomor gigi wajib diisi dengan notasi FDI, contoh 36. |
| MSG-27 | inline | Pilih dokter tujuan. |
| MSG-28 | toast | Pasien {nama} terdaftar dengan nomor {noRM}. |
| MSG-29 | dialog | Batalkan pendaftaran? Data yang sudah diisi tidak disimpan. |
| MSG-30 | info | Seluruh riwayat perawatan ikut dipindahkan ke dokter tujuan. |
| MSG-31 | toast | {nama} dipindahkan ke {dokter}. |
| MSG-32 | info | Jalur diubah ke multikunjungan karena saluran akar belum selesai. |
| MSG-33 | info | Kontrol paska {1 minggu \| 6 bulan} dijadwalkan {tanggal} ({relatif}). |
| MSG-34 | statis | Keputusan tetap di tangan dokter. |
| MSG-35 | toast | {node} normal → lanjut ke {next}. |
| MSG-36 | inline | Tanggal kontrol tidak boleh sebelum hari ini. |
| MSG-37 | toast | Kontrol dijadwalkan {tanggal}. Kunjungan selesai. |
| MSG-38 | dialog | Akhiri kunjungan ini? Perawatan berikutnya dilanjutkan dari {node}. |
| MSG-39 | toast | Kunjungan disimpan. Pasien ada di daftar "Dalam perawatan". |
| MSG-40 | toast | Pasien tidak ditemukan. |
| MSG-41 | empty | Belum ada langkah perawatan untuk pasien ini. |
| MSG-42 | dialog | Mulai siklus {n+1} dari P01? Riwayat siklus sebelumnya tetap tersimpan. |
| MSG-50 | toast | Data tersimpan rusak dan sudah diganti dengan data demo. |
| MSG-51 | toast | Versi data berubah. Data demo dimuat ulang. |
| MSG-52 | error | Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan. |

---

## 12. Matriks fungsi ke kebutuhan

| Bagian FSD | Kebutuhan SRS |
|---|---|
| §2.1 | FR-AUTH-03..05, NFR-SEC-01, NFR-SEC-02 |
| §2.4 | SI-01, FR-SYS-01, NFR-REL-01, NFR-REL-02 |
| §3 | FR-AUTH-01..08 |
| §4 | FR-USR-01..07, NFR-SEC-03 |
| §5 | FR-PSN-01..07 |
| §6 | FR-DSB-01..05 |
| §7 | FR-PRW-01..13 |
| §8 | FR-KB-01..05, NFR-MNT-01, NFR-MNT-02, NFR-REL-04 |
| §9.1 | FR-RM-01..06 |
| §9.2 | FR-HSL-01..03 |
| §10.7 | FR-SYS-02 |
