# AGENT.md — Panduan untuk coding agent

Kamu membangun **SPK PSA**, prototype web Sistem Pendukung Keputusan Perawatan Saluran Akar Gigi berbasis pohon keputusan (forward chaining). Ini tugas kuliah SPKK, bukan produk klinis.

Baca dulu sebelum menulis kode:

1. `docs/PRD.md` — gambaran produk, tujuan, kriteria penerimaan.
2. `docs/SRS.md` — daftar kebutuhan ber-ID (FR-xx, NFR-xx) dan basis pengetahuan (Lampiran A).
3. `docs/FSD.md` — perilaku detail tiap layar: field, validasi, aturan bisnis (BR-xx), algoritma, kamus data, data seed, katalog pesan (MSG-xx).
4. `docs/USER-WORKFLOW.md` — alur tiap peran, use case, diagram status.
5. `docs/UI-UX-DESIGN-SYSTEM.md` — token, komponen, pola, wireframe. `docs/DESIGN.md` adalah ringkasannya.
6. `docs/figma-map.md` — peta frame Figma ke layar, dan perbandingan variabel Figma dengan token.

Urutan otoritas jika ada konflik: **FSD** untuk perilaku dan model data (FSD §10 menggantikan PRD §9), **Figma lalu UI-UX-DESIGN-SYSTEM** untuk tampilan (aturan lengkap di §8), **SRS** untuk cakupan. Kalau semuanya tidak menjawab, pilih opsi paling sederhana dan catat di bagian **Keputusan** di bawah. Teks pesan ke pengguna diambil persis dari katalog FSD §11.

---

## 1. Stack

| Bagian | Pilihan |
|---|---|
| Build | Vite |
| UI | React 18 + TypeScript (strict) |
| Styling | Tailwind CSS v3, token dari DESIGN.md dipetakan ke `tailwind.config.ts` sebagai CSS variables |
| Routing | React Router v6 |
| Backend | Supabase: Auth (login), Postgres dengan Row Level Security (data), Edge Functions (logika admin) |
| Data server | Supabase JS v2 (`@supabase/supabase-js`) + TanStack Query v5 (`@tanstack/react-query`) |
| State UI | Zustand, hanya untuk state UI kecil. Data server tidak disimpan di Zustand |
| Form | React Hook Form + Zod |
| Ikon | `lucide-react` |
| Diagram pohon | `@xyflow/react` (React Flow) dengan posisi node manual |
| Tanggal | `date-fns` dengan locale `id` |
| Test | Vitest + React Testing Library |
| Lint/format | ESLint + Prettier |

Mesin inferensi tetap fungsi TypeScript murni di frontend (`src/engine`, lihat §4–5). Semua perilaku, validasi, aturan bisnis, dan pesan di FSD tetap berlaku; yang berubah hanya tempat data disimpan.

## 2. Perintah

```bash
npm install
npm run dev        # http://localhost:5173
npm run build
npm run test       # vitest run
npm run lint
```

## 3. Struktur folder

```
src/
  main.tsx
  App.tsx                     # router + layout
  routes/                     # satu file per halaman (lihat PRD §10)
    Login.tsx
    admin/Users.tsx
    resepsionis/Pasien.tsx
    resepsionis/PasienBaru.tsx
    dokter/Dashboard.tsx
    dokter/Perawatan.tsx
    dokter/RekamMedis.tsx
    dokter/Hasil.tsx
    PohonKeputusan.tsx
    Tentang.tsx               # info TA, CDSS, batasan, keamanan prototype (FR-SYS-03, NFR-SEC-04)
    Forbidden.tsx
  features/
    auth/                     # AuthProvider + useAuth, akses.ts (route → peran, ?redirect), akun-demo.ts
    admin/                    # TambahUserSheet, ResetDemoDialog, kunci query daftar user
    resepsionis/              # skema-pasien (zod V-01..V-09), PetaGigi, PindahDokterDialog, pindah.ts (BR-06), kunci query
    dokter/                   # dashboard.ts (kelompok per tab, urutan, sapaan), kunci query
    perawatan/                # stepper.ts (status P01–P07), panel.ts (panel aktif, BR-08/09), simpan.ts (evaluate → entri + patch), kontrol.ts (label kontrol, V-10), kunci query
    rekam-medis/              # group.ts (siklus → kunjungan → baris, log pindah, badge siklus), kunci query
    hasil/                    # summary.ts (ringkasan hasil akhir FSD §9.2, status akhir dari basis pengetahuan)
    pohon/                    # buildGraph.ts (node/edge React Flow dari RULES+NODES), jalur.ts (sorotan jalur pasien), daftar.ts (alternatif teks), rute.ts
  knowledge/
    psa-tree.ts               # basis pengetahuan: node P, tindakan T, aturan R (SATU-SATUNYA sumber)
    perawatan-map.ts          # mapping node → perawatan ke-1..8 (asumsi A2)
    tree-layout.ts            # posisi x/y manual node diagram dan jalur panah kembali (hanya posisi, bukan struktur)
  engine/
    inference.ts              # mesin forward chaining, fungsi murni
    inference.test.ts
  store/
    auth.ts
    users.ts
    pasien.ts
    kasus.ts                  # KasusPSA + RiwayatEntry
    seed.ts
  components/
    ui/                       # Button, Badge, Chip, Card, Dialog, Sheet, Input, Select, RadioCard, Segmented, Toast, Table, EmptyState, Skeleton
    layout/                   # AppShell, AppLayout (route layout + dialog Keluar), Sidebar, Topbar, RequireRole
    perawatan/                # Stepper, KartuPemeriksaan, KartuRekomendasi, KartuJadwalKontrol, HeaderPasien
    rekam-medis/              # IdentitasPasien, TimelineRekamMedis (BarisEntri, BarisPindah)
    pohon/                    # DiagramPohon (React Flow, node & edge lajur kustom), PanelAturan (detail node + tabel R01–R14), DaftarAturan
  lib/
    supabase.ts               # client browser (kunci publik saja)
    db/                       # fungsi bertipe per domain: pasien.ts, kasus.ts, rekam-medis.ts, users.ts, admin.ts (Edge Function)
    errors.ts                 # error Supabase/Postgres → pesan Bahasa Indonesia
    pesan.ts                  # teks katalog pesan FSD §11 (MSG-xx), ditambah @shared/pesan
    auth-email.ts             # re-export @shared/auth-email
    format.ts                 # format tanggal, umur
  types.ts                    # tipe domain FSD §10, dipetakan dari types/database.ts
  types/database.ts           # hasil `npm run db:types`, jangan diedit manual
  index.css                   # CSS variables token
supabase/
  migrations/                 # skema, view, RLS, RPC (satu-satunya cara mengubah skema)
  tests/database/             # test pgTAP (`npx supabase test db`)
  functions/
    _shared/                  # dipakai Edge Function dan frontend (alias @shared): validation.ts, pesan.ts,
                              # auth-email.ts, http.ts, admin-users.ts, reset-demo.ts, seed.ts; diuji Vitest
    admin-users/              # index.ts + deno.json (import map)
    reset-demo/
scripts/                      # seed, seed:generate, cek-pesan (katalog FSD §11 vs kode)
e2e/                          # Playwright: psa (kriteria 5, 8), penerimaan (1–4, 6, 7, 9–11), demo (USER-WORKFLOW §10)
```

id dan no. RM dibuat database (no. RM lewat trigger `set_no_rm`, BR-05).

## 4. Aturan paling penting: basis pengetahuan terpisah dari UI

Alur klinis **tidak boleh** di-hardcode di komponen. Tidak boleh ada `if (node === 'P03' && hasil === 'positif')` di file `.tsx`.

Semua pengetahuan ada di `src/knowledge/psa-tree.ts`. Mesin di `src/engine/inference.ts` membaca file itu. Komponen hanya merender node yang dikembalikan mesin.

Bentuk yang diharapkan:

```ts
// src/knowledge/psa-tree.ts
export const NODES: Record<NodeId, NodeDef> = {
  P03: {
    id: 'P03',
    nama: 'Cek saraf dengan cairan CE',
    petunjuk: 'Semprotkan cairan CE (chlor ethyl) pada kapas, tempelkan ke gigi, tanyakan apakah terasa sakit.',
    fields: [
      { key: 'hasil', label: 'Hasil tes CE', options: [
        { value: 'negatif', label: 'Negatif', hint: 'Tidak terasa sakit' },
        { value: 'positif', label: 'Positif', hint: 'Terasa sakit' },
      ]},
    ],
  },
  P04: {
    id: 'P04',
    nama: 'Cek saraf dengan perkusi, palpasi, mobilitas',
    petunjuk: '…',
    fields: [
      { key: 'perkusi',   label: 'Perkusi',   options: NEG_POS },
      { key: 'palpasi',   label: 'Palpasi',   options: NEG_POS },
      { key: 'mobilitas', label: 'Mobilitas', options: NEG_POS },
    ],
  },
  // …
};

export const TINDAKAN: Record<TindakanId, TindakanDef> = {
  T03: { id: 'T03', nama: 'Matikan saraf', penjelasan: 'Saraf masih vital. Lakukan devitalisasi, lalu cek ulang saraf.' },
  // …
};

export const RULES: Rule[] = [
  { id: 'R05', node: 'P03', when: { eq: { hasil: 'negatif' } }, next: 'P04' },
  { id: 'R06', node: 'P03', when: { eq: { hasil: 'positif' } }, tindakan: 'T03', next: 'P03' },
  { id: 'R07', node: 'P04', when: { eq: { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' } }, next: 'P05' },
  { id: 'R08', node: 'P04', when: { any: { perkusi: 'positif', palpasi: 'positif', mobilitas: 'positif' } }, tindakan: 'T03', next: 'P03' },
  { id: 'R09', node: 'P05', when: { eq: { status: 'selesai' } }, next: 'P06', effect: { jadwalKontrol: '7d' } },
  // … R01–R14 persis seperti SRS Lampiran A.3, tipe sesuai FSD §8.1
];
```

Teks `petunjuk` dan `penjelasan` adalah ringkasan umum. Tandai dengan komentar `// TODO: cek dengan TA` supaya kelompok bisa menyesuaikan dengan isi TA asli.

## 5. Mesin inferensi

`src/engine/inference.ts` berisi fungsi murni, tanpa akses store, tanpa React:

```ts
export function evaluate(node: NodeId, input: Record<string, string>): EvalResult
// EvalResult = { rule: Rule; tindakan?: TindakanDef; next: NodeId | 'SELESAI';
//                status?: 'berhasil' | 'gagal'; jadwalKontrol?: '7d' | '6m'; siklusBaru?: true }
// Algoritma lengkap: FSD §8.2. Efek ke store: FSD §7.6.

export function validateInput(node: NodeId, input: Record<string, string>): string[] // daftar field yang belum diisi
export function startNode(): NodeId // 'P01'
```

Aturan:

- Tepat satu aturan harus cocok untuk setiap input lengkap. Jika nol atau lebih dari satu, lempar error (bug di basis pengetahuan).
- Engine hanya menghitung: `applyEffects()` menghasilkan patch kasus dan `buildEntry()` menghasilkan entri riwayat. Penyimpanan (riwayat, status, siklus, kunjungan) dilakukan lewat `src/lib/db/kasus.ts` (RPC `simpan_langkah`), bukan di engine.
- ESLint menolak import React, Supabase, UI, dan store di `src/knowledge` dan `src/engine`.
- `inference.test.ts` wajib menguji R01–R14 satu per satu, ditambah:
  - setiap node punya minimal satu aturan per kombinasi input yang valid,
  - tidak ada kombinasi input yang memicu dua aturan,
  - semua `next` dan `tindakan` merujuk ke ID yang ada.

## 6. Store dan persistence

Data di Supabase, lihat `supabase/migrations`.

- Komponen tidak memanggil `supabase` langsung. Baca dan tulis lewat `src/lib/db/`, dibungkus TanStack Query.
- Klien hanya boleh INSERT ke `pasien` (resepsionis). Semua penulisan lain lewat RPC: `mulai_perawatan`, `buka_kunjungan`, `simpan_langkah`, `konfirmasi_tindakan`, `akhiri_kunjungan`, `mulai_siklus_baru`, `pindah_dokter`.
- Mesin inferensi tetap di frontend. Frontend menghitung `evaluate()`, lalu mengirim entri dan efeknya (`PatchKasus`) ke `simpan_langkah`; RPC menyimpannya dalam satu transaksi dan menolak tahap yang salah.
- Status pasien dibaca dari view `v_pasien` (FSD §9.3), tidak dihitung ulang di frontend.
- Error ditampilkan dengan `pesanError()` dari `src/lib/errors.ts`.

## 7. Auth dan route guard

- Login lewat Supabase Auth dengan email sintetis `username@spk-psa.local`. `AuthProvider` (`src/features/auth`) menyimpan sesi dan profil; komponen memakai `useAuth()`. Sesi disimpan supabase-js di localStorage, jadi bertahan setelah refresh.
- Daftar route dan peran ada di satu tempat: `RUTE` di `src/features/auth/akses.ts`. Router di `App.tsx` dan validasi `?redirect` memakai daftar itu.
- `RequireRole` membungkus route per peran. Belum login → `/login?redirect=<path>`. Peran salah → `/403`. Setelah tombol Keluar → `/login` tanpa redirect.
- Route dengan `:id` pasien: guard membaca `v_pasien`. RLS sudah menyembunyikan pasien dokter lain, jadi pasien itu terbaca "tidak ada" → `/dokter` + toast MSG-40.
- Breadcrumb topbar diisi halaman dengan `useBreadcrumbs([...])`.
- Test komponen yang butuh Supabase memakai `vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'))` dan `renderApp()` dari `src/test/render-app.tsx`.

## 8. UI

- Ikuti token dan komponen di DESIGN.md. Definisikan token di `index.css` sebagai CSS variables, lalu petakan di `tailwind.config.ts` (`colors.primary = 'var(--primary)'`, dst).
- Buat komponen dasar di `components/ui` sendiri (boleh terinspirasi shadcn/ui). Jangan install library komponen besar (MUI, Ant, Chakra).
- Semua teks UI dalam Bahasa Indonesia. Istilah ikut DESIGN.md §6.
- Jangan pakai `alert()`, `confirm()`, atau `prompt()` browser. Pakai Dialog dan Toast.
- Disclaimer akademik tampil di footer semua halaman setelah login.

### Prioritas desain: Figma dan dokumen

File Figma: `SPK PSA — Desain Antarmuka (Web & Mobile)`, salinan yang bisa dibaca Figma MCP (fileKey `s2zTfXzqQLVN59hVgVj1KG`). Peta frame ke layar ada di `docs/figma-map.md`.

- **Layout, susunan, dan gaya visual layar:** ikuti Figma.
- **Perilaku, validasi, dan teks pesan:** ikuti FSD. Teks pesan diambil persis dari FSD §11.
- **Token:** pakai nilai variabel Figma, KECUALI jika pasangan teks/latar menjadi di bawah kontras 4.5:1 (atau border kontrol di bawah 3:1). Untuk kasus itu, pakai varian `-strong` (UI-UX-DESIGN-SYSTEM §B2.4) dan catat di `docs/figma-map.md`.
- **Elemen yang ada di FSD tapi tidak ada di Figma:** buat mengikuti komponen Figma yang paling mirip, lalu catat di `docs/figma-map.md`.

## 9. Urutan pengerjaan

Kerjakan berurutan. Jangan lanjut ke milestone berikutnya sebelum milestone sekarang jalan dan test-nya hijau.

1. **Fondasi** — scaffold Vite, Tailwind + token, font, komponen `ui` dasar, AppShell + Sidebar, routing kosong semua halaman.
2. **Basis pengetahuan + engine** — `psa-tree.ts`, `inference.ts`, test R01–R14 lulus.
3. **Store + seed** — types, store, seed via engine, reset data demo.
4. **Login + guard** — halaman login dengan akun demo yang bisa diklik, `RequireRole`, halaman 403.
5. **Admin** — manajemen user (tambah, hapus, validasi).
6. **Resepsionis** — daftar pasien, form pasien baru, pindah dokter.
7. **Dokter dashboard** — empat tab, ringkasan angka.
8. **Halaman perawatan** — stepper, kartu pemeriksaan, kartu rekomendasi, multikunjungan, jadwal kontrol, tombol demo isi kontrol.
9. **Rekam medis + hasil akhir.**
10. **Pohon keputusan** — diagram + highlight jalur pasien + tabel aturan.
11. **Tentang + polishing** — empty states, fokus keyboard, cek semua kriteria penerimaan PRD §12.

## 10. Definition of done

Sebuah fitur dianggap selesai jika:

- Sesuai kriteria penerimaan terkait di PRD §12.
- `npm run build`, `npm run lint`, dan `npm run test` lulus tanpa error.
- Tidak ada `any` baru tanpa komentar alasan.
- Tidak ada logika alur klinis di file `.tsx`.
- Layar diperiksa di lebar 1280 px dan 1024 px.

## 11. Yang tidak boleh dilakukan

- Menambah fitur di luar PRD (misal notifikasi otomatis, AI, analisis rontgen). Sistem ini sengaja **solicited advice**.
- Membuat rekomendasi tanpa menampilkan aturan yang terpicu.
- Mengizinkan dokter melompati tahap atau mengedit riwayat.
- Menyebut aplikasi ini aman untuk pemakaian klinis di teks mana pun.
- Meng-commit atau mem-push rahasia: `.env`, `.env.local`, file `.env.*` selain `.env.example`, API key, service role key, token, password asli, atau kredensial lain. Sebelum commit, periksa `git status` dan `git diff --cached`; kalau ada rahasia yang ikut, keluarkan dari staging dan tambahkan polanya ke `.gitignore`. Kunci hanya ditulis di `.env.local`, contoh nilainya kosong di `.env.example`.

## 12. Keputusan

Catat di sini keputusan yang diambil saat implementasi, satu baris per keputusan, format `YYYY-MM-DD — keputusan — alasan`.

- 2026-12-06 — Setelah T03 dari P04, kembali ke P03 — mengikuti teks "lalu cek saraf lagi" (asumsi A1 di PRD).
- 2026-12-06 — Rekam medis perawatan 1–8 memecah P05 jadi dua sub-langkah — asumsi A2 di PRD, mapping di `perawatan-map.ts`.
- 2026-12-07 — Backend memakai Supabase (Auth, Postgres, Edge Functions) menggantikan localStorage — permintaan pemilik proyek
- 2026-12-07 — Dokumen spesifikasi dipindah ke `docs/`; peta Figma memakai salinan file `s2zTfXzqQLVN59hVgVj1KG` — file asli hanya bisa dibagikan *can view* (draft paket Starter), sehingga tidak bisa dibaca Figma MCP.
- 2026-12-07 — React Router tetap v6 sesuai stack, walau `npm audit` melaporkan advisory open redirect dan ReDoS yang baru diperbaiki di v7 — parameter `?redirect=` wajib divalidasi (hanya path internal yang diawali satu `/`) di prompt 05.
- 2026-12-10 — Komponen aksesibel memakai Radix primitives (`react-dialog`, `react-tabs`, `react-tooltip`, `react-radio-group`) dengan gaya sendiri; Select memakai `<select>` native — fokus, keyboard, dan ARIA tidak ditulis ulang; select native sudah aksesibel.
- 2026-12-10 — Font dimuat lewat `<link>` Google Fonts di `index.html` (Plus Jakarta Sans 400–700, JetBrains Mono 700), bukan `@import` di CSS — tidak berantai dengan CSS utama; berat 700 sesuai variabel Figma `Code`.
- 2026-12-10 — Toast dibuat sendiri (`ToastProvider` + `useToast`, maks. 3, sukses/info 3 detik, error 5 detik) — cukup kecil, tidak perlu Radix Toast.
- 2026-12-10 — Dialog dan Sheet mencatat elemen yang fokus saat dibuka lalu mengembalikan fokus ke sana — Radix hanya mengembalikan fokus ke `Dialog.Trigger`, sedangkan dialog aplikasi dibuka dari state.
- 2026-12-10 — Halaman `/_ui` dan `/_ui/app-shell` hanya ada saat `import.meta.env.DEV` — halaman pembanding Figma, tidak ikut build produksi. (`SetupOk` dari prompt 00 dihapus di prompt 05; `/` sekarang diarahkan seperti route `*`.)
- 2026-12-10 — Shadow berisi `var()` ditulis sebagai token bernama di `tailwind.config.ts` (`shadow-inset-primary`, dst.), bukan kelas arbitrer — Tailwind v3 membaca `shadow-[…var(…)]` sebagai warna bayangan sehingga rule-nya rusak.
- 2026-12-10 — Tipe domain di `src/types.ts` memakai nama kolom database (snake_case), tidak dikonversi ke camelCase FSD §10 — satu bentuk data dari database sampai UI, tanpa lapisan mapping.
- 2026-12-10 — "Hari ini" di database (tahun no. RM, cek tanggal lahir, cek jadwal kontrol, umur) memakai zona `Asia/Jakarta` — server Supabase memakai UTC; tanpa ini pasien yang didaftarkan 1 Januari pukul 00.00–06.59 WIB mendapat no. RM tahun lalu.
- 2026-12-10 — No. RM memakai nomor terbesar tahun itu + 1, bukan jumlah + 1 (BR-05), dengan `pg_advisory_xact_lock` per tahun — hasilnya sama selama tidak ada celah, dan tetap unik jika ada.
- 2026-12-10 — Admin boleh SELECT `kasus_psa` (di luar matriks prompt 02) — kolom "Pasien aktif" di daftar user (FSD §4.1) butuh status pasien dari kasus.
- 2026-12-10 — `simpan_langkah` juga menolak jika `kunjungan_terbuka = false`, selalu memakai `next_node` sebagai `current_node`, dan menurunkan `tindakan_dikonfirmasi` sendiri (false jika ada tindakan, null jika tidak) — mencegah entri tercatat di kunjungan yang sudah ditutup dan data yang tidak konsisten. Frontend wajib memanggil `buka_kunjungan` saat halaman perawatan dibuka (FSD §7.6 A2).
- 2026-12-10 — Check constraint tambahan: `telepon` mengikuti V-08, status aktif ⇔ `selesai` kosong ⇔ `current_node` ≠ SELESAI, `tindakan_dikonfirmasi` null ⇔ tidak ada tindakan — aturan FSD dijaga juga di database.
- 2026-12-10 — Error buatan sendiri di RPC dan trigger memakai `hint = 'spk_psa'`; `errors.ts` menampilkan pesannya apa adanya, error lain dipetakan per kode — pesan teknis berbahasa Inggris tidak sampai ke pengguna.
- 2026-12-10 — Peringatan advisor 0029 (fungsi SECURITY DEFINER bisa dipanggil user login) untuk RPC dan `auth_role()` disengaja — RPC adalah API tulis; masing-masing mengecek peran dan kepemilikan. Helper internal ada di schema `private` yang tidak diekspos.
- 2026-12-10 — `TINDAKAN[t].nama` memakai bagian tindakannya saja (kolom MAKA PRD §7.2, contoh "Matikan saraf"); langkah lanjutan SRS A.2 ("lalu cek saraf lagi") ada di `penjelasan` — nama dipakai di chip dan tombol, seperti contoh di §4.
- 2026-12-10 — `describeRule()` untuk aturan tanpa tindakan menulis "MAKA lanjut ke {next}", dan untuk P05 menyebut field-nya ("JIKA P05 status = Selesai") — format FSD hanya memberi contoh aturan bertindakan dan node satu field.
- 2026-12-10 — BR-08 tidak mengubah input dokter: `applyEffects()` mengisi `jalur = multi` di patch, `buildEntry()` menyimpan salinan input dengan `jalur = multi`, dan UI memakai `jalurDipaksaMulti()` untuk MSG-32. Karena itu `EvalResult` ikut membawa `input`.
- 2026-12-10 — `applyEffects()` mengembalikan `PatchKasus` dari `src/types.ts` (nama di prompt 03: `KasusPatch`) — tipe yang sama dipakai `simpanLangkah()`. Tanggal jadwal kontrol dihitung dengan zona waktu perangkat.
- 2026-12-10 — `evaluate()` menerima parameter ketiga `rules` (default `RULES`) — hanya untuk menguji `KnowledgeBaseError` dengan basis pengetahuan rusak.
- 2026-12-10 — Email sintetis login memakai domain `spk-psa.local` (`USERNAME_EMAIL_DOMAIN` di `supabase/functions/_shared/auth-email.ts`) — Supabase Auth menerimanya lewat `auth.admin.createUser` dan `signInWithPassword` (sudah dicoba untuk keempat akun demo).
- 2026-12-10 — `reset_demo_data()` hanya menjalankan TRUNCATE, tanpa menonaktifkan trigger — TRUNCATE tidak memicu trigger baris `riwayat_guard`, jadi guard tetap aktif untuk semua akses lain dan tidak perlu `ALTER TABLE` (yang mengunci tabel).
- 2026-12-10 — `seed-data.json` dibangun dari tanggal acuan tetap (15 Januari 2026) dan disimpan sebagai offset — hasil `npm run seed:generate` selalu sama, sehingga test bisa membandingkannya dengan file yang di-commit.
- 2026-12-10 — Skrip Node memakai `tsx --tsconfig tsconfig.node.json` dan `tsconfig.node.json` punya alias `@/*` — skrip seed memakai mesin inferensi dari `src/`.
- 2026-12-10 — Username case-sensitive (FSD §3.1) dicek setelah `signInWithPassword` dengan membandingkan input dengan `profiles.username`; jika beda, sesi langsung ditutup dan MSG-03 ditampilkan — Supabase Auth menyimpan email huruf kecil, jadi `Admin` dan `admin` memakai email yang sama.
- 2026-12-10 — Logout memakai `signOut({ scope: 'local' })` — akun demo dipakai bersama di banyak perangkat; scope default (`global`) akan mengeluarkan semua perangkat.
- 2026-12-10 — Semua penolakan login dari Supabase Auth (`invalid_credentials`, `user_banned`, `email_not_confirmed`, format email tidak valid) ditampilkan sebagai MSG-03; error jaringan dan batas percobaan memakai pesan sendiri tanpa mengosongkan password — BR-01 tetap terpenuhi, dan pengguna tahu kalau masalahnya koneksi.
- 2026-12-10 — Profil yang `deleted_at`-nya terisi tidak bisa login dan sesinya yang tersimpan ditutup saat aplikasi dimuat — akun yang dihapus admin tidak boleh dipakai lagi.
- 2026-12-10 — `?redirect` dipakai hanya jika berupa path internal (diawali satu `/`, tanpa `\`) yang cocok dengan `RUTE` untuk peran itu — mencegah open redirect (catatan React Router v6 di atas).
- 2026-12-10 — Id pasien yang bukan UUID langsung dianggap tidak ditemukan (MSG-40), tanpa query — Postgres menolak teks non-UUID dengan error 22P02.
- 2026-12-10 — Pendaftaran mandiri dimatikan di project dengan `supabase config push` dari config sementara yang hanya berisi `auth.enable_signup = false` — `config.jsonc` proyek berbeda di 14 pengaturan lain dari project (site URL, MFA, pooler) dan tidak boleh ikut terkirim.
- 2026-12-10 — Kotak akun demo dan seed memakai satu daftar `AKUN_DEMO` (`src/features/auth/akun-demo.ts`) — data akun PRD §5 tidak ditulis dua kali.
- 2026-12-10 — Topbar menampilkan peran sebagai `Badge` netral (prompt 05), bukan teks Caption dari prompt 01 — frame Topbar `5:252` belum terbaca; samakan saat kuota Figma tersedia.
- 2026-12-12 — Hapus user = soft delete: `profiles.deleted_at` diisi dan user Auth diblokir (`ban_duration: '876000h'`, ±100 tahun), user Auth tidak dihapus — riwayat yang merujuk user tetap utuh; username lama tetap terpakai (constraint unik mencakup akun terhapus), jadi membuat user dengan username itu mendapat MSG-12. Jika blokir gagal, `deleted_at` dikembalikan ke null.
- 2026-12-12 — BR-04 menghitung semua pasien dokter (status apa pun), sedangkan kolom "Pasien aktif" menghitung status ≠ berhasil — FSD §4.3 menulis "masih punya pasien" tanpa batas status; pasien berhasil juga harus dipindahkan dulu agar tidak menunjuk dokter yang dihapus.
- 2026-12-12 — Kode yang dipakai Edge Function dan frontend ada di `supabase/functions/_shared` dan dipakai frontend lewat alias `@shared` (skema zod tambah user, teks MSG-10..21, email sintetis) — skema validasi dan pesan tidak ditulis dua kali. File `_shared` memakai import bare (`zod`, `@supabase/supabase-js`) yang dipetakan `deno.json` tiap function.
- 2026-12-12 — Logika Edge Function ada di `_shared/admin-users.ts` dan `_shared/reset-demo.ts` (menerima client admin sebagai parameter), `index.ts` hanya membaca env — bisa diuji Vitest dengan client palsu tanpa Deno. `tsconfig.functions.json` + `deno-shim.d.ts` ikut `tsc -b`.
- 2026-12-12 — Edge Function memeriksa ulang pemanggil (`auth.getUser(token)` lalu `profiles.role = 'admin'` dan `deleted_at` kosong), selain `verify_jwt` bawaan — JWT valid milik resepsionis juga lolos `verify_jwt`.
- 2026-12-12 — CORS Edge Function memakai daftar origin dari secret `APP_ORIGINS` (default origin Vite dev), bukan `*` — hanya aplikasi sendiri yang memanggil function admin.
- 2026-12-12 — Deploy Edge Function memakai `npx supabase functions deploy … --use-api` — bundling di server, tidak perlu Docker atau Deno lokal.
- 2026-12-12 — `Dialog` diberi prop `icon` (lingkaran 40 px `danger-soft`/`info-soft`) dan `confirmIcon`, dan deskripsinya `ink-muted` dengan jarak 16 px — mengikuti Figma `7:588`, `7:694`, `20:7875`; dialog Keluar ikut berubah warna deskripsinya.
- 2026-12-12 — `RadioCardGroup` diberi prop `error` dan tanda `*` untuk `required` — Figma `25:20366` menampilkan error "Pilih peran user." di bawah kartu, dengan gaya sama dengan `Field`.
- 2026-12-12 — Reset data demo menghapus semua user Auth termasuk admin yang sedang login, lalu frontend menjalankan `signOut({ scope: 'local' })` dan mengosongkan cache query sebelum ke `/login` — sesi lama tidak berlaku lagi setelah user dibuat ulang.
- 2026-12-12 — Cari, filter dokter, dan filter status Data pasien dijalankan di query Supabase (`or(nama.ilike,no_rm.ilike)`, `eq`), bukan di klien. `%`, `_`, dan `\` di kata kunci di-escape dan `*` dibuang (PostgREST membacanya sebagai `%`); nilainya dibungkus tanda kutip supaya koma aman. Total untuk subjudul "dari N pasien" diambil dengan query `count` terpisah (`head: true`).
- 2026-12-12 — Data pasien resepsionis hanya memilih kolom pasien dari `v_pasien` (no. RM, nama, umur, JK, gigi, dokter, status, terdaftar), tanpa kolom kasus dan langkah terakhir — resepsionis tidak menampilkan data perawatan (prompt 07).
- 2026-12-12 — Kartu dokter di form pendaftaran menghitung "pasien aktif" sebagai status ≠ berhasil (pasien gagal ikut dihitung) — sama dengan kolom "Pasien aktif" Manajemen user (FSD §4.1), satu fungsi hitung di `src/lib/db/users.ts`.
- 2026-12-12 — Penolakan insert pasien dipetakan ke field: check constraint `pasien_<kolom>_check` (23514) → pesan validasi kolom itu; RLS atau foreign key dokter (42501, 23503) → MSG-27 di Dokter tujuan dan daftar dokter dimuat ulang — RLS `pasien_insert` menolak dokter yang sudah dihapus atau bukan dokter.
- 2026-12-12 — V-07 di form memakai tanggal perangkat; check database memakai `Asia/Jakarta`. Jika berbeda, penolakan database tampil dengan MSG-22 yang sama.
- 2026-12-12 — Peta gigi FDI dari Figma `8:907` dibuat (gigi tetap 11–48, sudut pandang dokter). Tombolnya `tabIndex=-1`: hanya jalan pintas mouse, kolom teks tetap menjadi jalur keyboard dan menerima gigi susu 51–85.
- 2026-12-12 — Kolom Terdaftar menampilkan "Hari ini" atau tanggal singkat ("27 Nov 2026") seperti Figma `8:645`, bukan "10 hr" seperti wireframe §A6.3 — Figma lebih tinggi otoritasnya untuk tampilan.
- 2026-12-12 — Subjudul Data pasien: "{n} pasien terdaftar"; hanya cari → "{n} hasil untuk “q” dari {total} pasien" (Figma `25:16989`); ada filter dokter/status → "{n} dari {total} pasien · filter {dokter, status, pencarian} aktif" (Figma `25:17197` hanya memberi contoh dokter). Tombol "Hapus filter" tampil jika filter dokter atau status aktif.
- 2026-12-12 — Keadaan kosong Data pasien ada tiga: belum ada pasien (tombol Daftarkan pasien), hanya cari (Figma `25:16989`: "Hapus pencarian" + "Daftarkan pasien"), dan filter lain (§B11.2: "Tidak ada pasien yang cocok dengan pencarian." + "Hapus filter").
- 2026-12-12 — Baris pasien baru disorot 2 detik setelah pendaftaran (Figma `20:8452`) lewat `location.state.sorotId`; state riwayat langsung dihapus supaya refresh tidak menyorot lagi.
- 2026-12-12 — `Banner` diberi `size="sm"` (Label 13 px, ikon 18 px) untuk catatan MSG-30 di dialog Pindahkan dokter (Figma `8:1321`); label status pindah ke `src/components/ui/status-label.ts` supaya filter Status dan `StatusBadge` memakai teks yang sama.
- 2026-12-12 — Uji pgTAP pindah dokter ditambahkan (`supabase/tests/database/01_rls_rpc.test.sql`, rencana 32): UPDATE `dokter_id` langsung ditolak, RPC memindahkan dan mencatat `log_pindah_dokter`, pasien dan riwayatnya pindah ke data dokter tujuan.
- 2026-12-13 — Kartu ringkasan dashboard adalah tombol biasa dengan `aria-pressed`, bukan `role="tab"` (§B10.8) — dua tablist Radix untuk panel yang sama menghasilkan id ARIA ganda; deretan tab bergaris bawah tetap menjadi tablist.
- 2026-12-13 — Tab dashboard disimpan di `?tab=baru|dalam_perawatan|menunggu_kontrol|selesai` (ganti tanpa menambah riwayat); tab default tidak ditulis ke URL. Data dashboard dimuat ulang setiap jendela kembali fokus (`refetchOnWindowFocus: 'always'`), tidak menunggu `staleTime` 30 detik.
- 2026-12-13 — Sapaan memakai gelar + nama depan ("drg. Andi", Figma 9:1150); pagi 04.00–10.59, siang 11.00–14.59, sore 15.00–17.59, malam 18.00–03.59 jam perangkat. "Perlu ditangani" = Pasien baru + Dalam perawatan + Menunggu kontrol.
- 2026-12-13 — Waktu relatif dihitung per hari kalender ("kemarin 23.00" = "1 hari lalu"); di hari yang sama memakai jam/menit, di atas 30 hari memakai bulan. Tanggal tanpa jam (`yyyy-MM-dd`) dibaca dengan `parseISO` sebagai tengah malam waktu perangkat.
- 2026-12-13 — Baris kedua Menunggu kontrol ("P05 selesai pada …") diambil dari aturan yang menjadwalkan kontrol ke node itu (`hasilPemicuKontrol()` di `psa-tree.ts`), bukan ditulis di komponen — teks klinis tetap dari basis pengetahuan.
- 2026-12-13 — Panel halaman perawatan diturunkan dari data, tidak disimpan di state (`tentukanPanel()`): entri terakhir bertindakan dan belum dikonfirmasi → kartu rekomendasi (BR-09); entri terakhir R09/R11 di kunjungan yang sama dan masih terbuka → kartu jadwal kontrol; lainnya → kartu pemeriksaan `current_node`. Hasilnya sama setelah refresh.
- 2026-12-13 — Halaman perawatan memuat seluruh riwayat pasien (satu query, data kecil). Stepper menyaring siklus aktif; "Langkah terakhir" menampilkan 3 entri terbaru lintas siklus (FSD §7.1), supaya konteks T05 tetap terlihat di awal siklus 2.
- 2026-12-13 — Setelah RPC `simpan_langkah`/`konfirmasi_tindakan` berhasil, cache kasus dan riwayat diperbarui dari respons (entri + patch) lalu `['pasien']` di-invalidate. Kartu berikutnya langsung tampil tanpa menunggu refetch; error RPC → toast + muat ulang data pasien.
- 2026-12-13 — `buka_kunjungan` dipanggil sekali per pemasangan halaman, dijaga `useRef` (StrictMode menjalankan efek dua kali). Selama kunjungan belum terbuka, panel menampilkan memuat; RPC menentukan apakah `kunjungan_ke` bertambah.
- 2026-12-13 — Pasien tanpa kasus yang dibuka lewat URL menampilkan kartu "Perawatan belum dimulai" dengan tombol "Mulai perawatan", bukan dialihkan.
- 2026-12-13 — Titik `danger` di segmented P04 dan simbol ringkasan input ("Perkusi +") diturunkan dari basis pengetahuan (`opsiPemicuTindakan()`, `OptionDef.simbol`), tidak ditulis per node di komponen. Simbol hanya dipakai di node beberapa field; P03 tetap "Positif".
- 2026-12-13 — Toast MSG-35 tampil 2 detik (DESIGN.md §3.5), lebih pendek dari toast sukses biasa.
- 2026-12-13 — Navigasi bergaya tombol memakai `ButtonLink` (`<Link>`), kelas dasar dibagi lewat `components/ui/button-styles.ts`. Fake Supabase test mendukung beberapa `.order()` berurutan; `src/test/perawatan-fake.ts` meniru RPC perawatan (0004_rpc.sql) untuk test alur.
- 2026-12-13 — Kartu kontrol belum waktunya muncul untuk node yang menjadi tujuan aturan berjadwal kontrol (`kontrolMenuju()`: P06 dari R09, P07 dari R11) selama hari ini < `jadwal_kontrol`, bukan daftar node yang ditulis manual. Tombol demo hanya state halaman: refresh menampilkan kartu info lagi.
- 2026-12-13 — "Simpan & akhiri kunjungan" di kartu T04 dan kartu jadwal kontrol langsung memanggil `akhiri_kunjungan` tanpa dialog (labelnya sudah menyebut akibatnya); "Akhiri kunjungan" di header dan kartu T01–T03/T05 lewat dialog MSG-38. MSG-38 dibagi: judul "Akhiri kunjungan ini?", isi "Perawatan berikutnya dilanjutkan dari {node}." dengan node = `current_node`.
- 2026-12-13 — Kartu jadwal kontrol: input date dengan `min` hari ini; MSG-36 langsung tampil saat tanggal diubah ke masa lalu dan tombol tidak memanggil RPC; tombol nonaktif jika tanggal dikosongkan (tidak ada pesan wajib di katalog). Server tetap memvalidasi V-10 dengan zona Asia/Jakarta. Tanggal di MSG-33/MSG-37 memakai format singkat `d MMM yyyy`.
- 2026-12-13 — Selama permintaan simpan, konfirmasi, atau akhiri kunjungan berjalan, semua tombol aksi halaman perawatan (termasuk "Akhiri kunjungan" di header) nonaktif.
- 2026-12-13 — Logo resmi dipakai lewat `components/ui/Logo.tsx` (PNG di `public/brand`, tidak digambar ulang). Sidebar dan login memakai `mark` (dekoratif, `alt=""`, karena berdampingan dengan teks "SPK PSA"); `full` tidak dipakai di sidebar/topbar karena terlalu tinggi. Logo dibuat untuk latar terang: di latar primary (panel login) tetap di dalam kotak putih. `width`/`height` eksplisit mencegah pergeseran layout.
- 2026-12-13 — Rekam medis membaca riwayat dengan join `profiles!riwayat_entry_dokter_id_fkey(nama, deleted_at)` dan log pindah dengan join tiga FK ke profiles, lewat `src/lib/db/rekam-medis.ts`. Akun yang dihapus admin tetap tampil dengan "(akun nonaktif)" (`namaAkun()`).
- 2026-12-13 — Log pindah dokter disisipkan ke kunjungan langkah terakhir sebelum waktunya (log yang lebih awal dari semua langkah masuk ke awal kunjungan pertama). Barisnya menulis tanggal lengkap karena log bisa terjadi di hari lain dari kunjungan tempatnya disisipkan. Pasien tanpa langkah menampilkan MSG-41 dan, jika ada, daftar log pindah di bawahnya.
- 2026-12-13 — Badge heading siklus memakai prioritas FSD §9.1: R14 Gagal (`danger`), R12 Diulang (`muted`, ikon `RotateCcw`), R13 Berhasil (`success`). Siklus yang berjalan tanpa badge. Satu kartu per siklus.
- 2026-12-13 — Layout rekam medis mengikuti A6.7 (tautan kembali "← Perawatan" atau "← Hasil akhir" untuk kasus selesai, judul "Rekam medis · {nama}", tombol "Cetak"), bukan header pasien sticky halaman perawatan.
- 2026-12-13 — Cetak (FR-RM-06): `@page` A4, AppShell memakai varian `print:` (tanpa min-width, padding, dan max-width), `print-color-adjust: exact` supaya warna chip dan badge ikut tercetak, kop dengan logo mark 32 px hanya saat cetak (bukan elemen `<header>`, karena `header` disembunyikan saat cetak). Footer disclaimer tetap ikut tercetak.
- 2026-12-13 — "Mulai perawatan" di rekam medis kosong memanggil RPC `mulai_perawatan` (mengembalikan kasus yang sudah ada jika ada), lalu membuka halaman perawatan, sama dengan tombol dashboard.
- 2026-12-14 — Halaman hasil akhir memakai kunci query perawatan (`kunciKasus`, `kunciRiwayat`); kasus belum ada atau `aktif` → `<Navigate>` ke perawatan. Tindakan status akhir (T05/T06) diambil dari aturan dengan `effect.status` (`tindakanStatusAkhir()`), kalimat alasan dari nama node + `hint` opsi entri penentu (`alasanHasil()`).
- 2026-12-14 — Durasi hasil akhir = selisih hari kalender zona perangkat (`differenceInCalendarDays`); daftar tindakan menghitung semua `tindakan_id` riwayat lintas siklus, termasuk T05/T06 entri penentu (FSD §9.2).
- 2026-12-14 — Entri yang mengakhiri kasus (R13/R14, `next_node = SELESAI`) tidak dianggap menunggu konfirmasi (`entriMenungguKonfirmasi()`), karena FSD §7.5 hanya menampilkan kartu rekomendasi jika `next ≠ SELESAI`. Tanpa ini, setelah siklus baru halaman perawatan menampilkan kartu T05 dari R14, bukan P01. `tindakan_dikonfirmasi` entri itu tetap `false` di database; RPC `mulai_siklus_baru` tidak diubah.
- 2026-12-14 — Setelah "Mulai siklus baru", cache kasus diisi dari respons RPC lalu `['pasien']` di-invalidate, tanpa toast (FSD §9.2 tidak menyebut pesan); kunjungan tetap `kunjungan_ke` yang sama karena RPC membuka kunjungan tanpa menambah nomor (FSD §9.2).
- 2026-12-14 — Diagram pohon keputusan dibangun `buildGraph()` dari `RULES`/`NODES`; `tree-layout.ts` hanya posisi. Id node: `P01`…, daun tindakan `{T}-{R}` (T03 dan T05 muncul dua kali), jadwal kontrol `kontrol-{R}`, `mulai`; id edge: `aturan-{R}` (satu per aturan), `kembali-{R}` (tindakan → node berikutnya), `lanjut-{R}` (kontrol → node berikutnya), `siklus-baru-R14`, `mulai`. Node tanpa posisi di layout diletakkan di kolom x = 900 supaya aturan baru tetap tampil.
- 2026-12-14 — Panah kembali (T → P) memakai edge kustom `lajur`: jalur siku melalui x tetap di kanan (`LAJUR_KEMBALI`, minimal 24 px di kanan node) supaya loop panjang (R08, R12, R14) tidak menabrak node. `smoothstep` bawaan menaruh belokan berbeda-beda untuk sambungan kanan → kanan.
- 2026-12-14 — Sorotan jalur (`hitungJalur`): entri siklus terpilih menandai node dan edge `aturan-{R}`; edge `kembali`/`lanjut` disorot jika entri berikutnya berada di node tujuan, atau tindakan terakhir sudah dikonfirmasi dan kasus berada di node tujuan; `siklus-baru-R14` disorot jika kasus sudah di siklus berikutnya. Node posisi kasus saat ini ikut disorot (siklus aktif). Sisanya `opacity-35`. Hanya peran dokter yang memakai `?pasien=`; pasien lain atau id tidak valid → toast MSG-40 dan parameter dihapus. Pengecekan UUID dipindah ke `lib/uuid.ts` (dipakai juga `RequireRole`).
- 2026-12-14 — Kanvas React Flow: tanpa drag, sambung, pilih, atau fokus elemen; node P berupa `<button>` (aria-pressed) dengan `pointer-events: all` karena React Flow mematikan pointer events node yang tidak bisa dipilih. Tampilan awal lebar-pas dan rata atas (pohon jauh lebih tinggi daripada lebar), gulir untuk menggeser; tombol fit view di kontrol. `color-scheme: light` dipaksa karena CSS React Flow memakai `light-dark()` dan aplikasi hanya punya tema terang. Atribusi "React Flow" tetap tampil (lisensi MIT, `proOptions` tidak dipakai). Halaman di-lazy-load agar React Flow (±265 kB) tidak masuk bundle utama.
- 2026-12-14 — Loading data Supabase memakai kerangka (`components/ui/Skeleton.tsx`): `SkeletonTabel` dengan judul kolom asli (daftar user, data pasien), kerangka dashboard dokter, `SkeletonHalaman` untuk halaman pasien dan guard pasien. Spinner `MemuatHalaman` tinggal untuk sesi login dan chunk lazy. Kerangka `aria-hidden`, diumumkan sekali lewat `role="status"`.
- 2026-12-14 — Teks pesan dicek otomatis: `scripts/pesan-katalog.ts` membaca tabel FSD §11 dan membandingkannya dengan konstanta pesan (placeholder katalog dimasukkan ke fungsi pembentuk pesan); dijalankan `npm run cek:pesan` dan Vitest. MSG-50/51 tidak dipakai karena data di Supabase, bukan localStorage.
- 2026-12-14 — `@axe-core/react` hanya di mode dev, lewat import dinamis di `main.tsx` supaya tidak masuk build produksi. Layar memuat sesi (`MemuatHalaman penuh`) diberi `<main>` dan `<h1>` tersembunyi karena berada di luar AppShell.
- 2026-12-14 — `Card` berjudul dengan `as="section"` otomatis `aria-labelledby` ke judulnya, jadi menjadi region bernama (kecuali nama diberi sendiri).
- 2026-12-14 — Target klik: tombol zoom React Flow (26 px) dan tutup toast (24 px) diperbesar ke 40 px; tombol ikon 36 px dari komponen Figma dan tombol peta gigi 26 px dibiarkan (dicatat di `docs/QA-REPORT.md`).
- 2026-12-14 — Uji e2e Playwright memakai Chrome terpasang (`channel: 'chrome'`), satu worker; setiap file menjalankan `npm run seed` di `beforeAll` dan `globalTeardown` mengisi ulang data demo, karena uji mengubah data project Supabase yang sama dengan demo.
- 2026-12-14 — Keterbatasan keamanan di halaman Tentang dan README ditulis sesuai backend Supabase (sesi di localStorage, password demo, RLS belum diaudit), karena rumusan NFR-SEC-04 ("password tanpa hash, data di browser") berasal dari rencana localStorage dan tidak berlaku lagi.
- 2026-12-14 — Pohon keputusan khusus dokter: menu admin dan resepsionis tanpa Pohon keputusan, `RUTE` `/pohon-keputusan` hanya `['dokter']` (peran lain → `/403`) — hasil review desain kelompok
- 2026-12-14 — BR-06 baru: pasien berstatus berhasil atau gagal tidak dapat dipindahkan (teks "Tidak dapat dipindah" di Data pasien, RPC `pindah_dokter` menolak dengan MSG-52 lewat migration `0006`); pasien gagal yang memulai siklus baru boleh dipindahkan lagi — hasil review desain kelompok
- 2026-12-14 — Error RPC yang teksnya ada di katalog FSD §11 membawa id pesan di `detail` (`raise … detail = 'MSG-52'`); `errors.ts` memetakan id itu ke konstanta `pesan.ts` dan menyimpannya di `AppError.pesanId`, supaya UI bisa bereaksi tanpa membandingkan teks. `pindah_dokter` mengunci baris kasus `for share` setelah baris pasien, supaya status yang dicek tidak berubah di tengah pemindahan.
