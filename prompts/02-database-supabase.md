# Prompt 02 — Database Supabase: skema, RLS, RPC, tipe

```
Fitur: database Supabase untuk SPK PSA.
Prasyarat: prompt 00 selesai, project Supabase sudah di-link (`supabase link --project-ref <ref>`).

## Baca dulu
- docs/FSD.md §10 (kamus data), §5.2 BR-05 (no. RM), §7.6 (pemrosesan simpan hasil),
  §7.8, §9.2 (siklus baru), §9.3 (status pasien), §5.3 (pindah dokter)
- docs/SRS.md §3.3.2 dan §3.3.3 (keamanan, integritas)

## Prinsip
- Semua perubahan skema lewat file migration di supabase/migrations/. Jangan ubah skema dari dashboard.
- RLS aktif di SEMUA tabel. Default tolak; buka hanya yang perlu.
- Penulisan yang menyentuh lebih dari satu tabel, atau yang punya aturan bisnis, dilakukan lewat
  fungsi RPC Postgres (satu transaksi). Klien tidak boleh INSERT/UPDATE langsung ke kasus_psa,
  riwayat_entry, dan log_pindah_dokter.
- Nama tabel dan kolom snake_case. Di frontend, pakai tipe hasil `supabase gen types`.

## Skema (migration 0001_schema.sql)

Enum:
- role_user: admin, resepsionis, dokter
- jenis_kelamin: L, P
- node_id: P01..P07
- tindakan_id: T01..T06
- jalur_psa: sekali, multi
- status_kasus: aktif, berhasil, gagal

Tabel:
profiles
  id uuid PK references auth.users on delete cascade
  nama text not null check (char_length(nama) between 3 and 60)
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$')
  role role_user not null
  created_at timestamptz not null default now()
  deleted_at timestamptz null        -- hapus user = soft delete, supaya nama dokter di rekam medis tetap ada

pasien
  id uuid PK default gen_random_uuid()
  no_rm text not null unique                       -- diisi trigger, format RM-YYYY-NNNN
  nama text not null check 3..60
  tgl_lahir date not null check (tgl_lahir <= current_date)
  jenis_kelamin jenis_kelamin not null
  telepon text null, alamat text null check <= 200, keluhan text null check <= 300
  gigi text not null check (gigi ~ '^([1-4][1-8]|[5-8][1-5])$')
  dokter_id uuid not null references profiles(id) on delete restrict
  created_by uuid not null references profiles(id) default auth.uid()
  created_at timestamptz not null default now()

kasus_psa
  id uuid PK, pasien_id uuid not null unique references pasien(id)   -- satu kasus per pasien (AS-04)
  siklus int not null default 1 check (siklus >= 1)
  jalur jalur_psa null
  current_node text not null default 'P01' check (current_node in ('P01'..'P07','SELESAI'))
  kunjungan_ke int not null default 1
  kunjungan_terbuka boolean not null default true
  jadwal_kontrol date null
  status status_kasus not null default 'aktif'
  jumlah_langkah int not null default 0            -- dipakai view status (pengganti cek "riwayat kosong")
  mulai timestamptz not null default now(), selesai timestamptz null
  updated_at timestamptz not null default now()

riwayat_entry   (append-only)
  id uuid PK, kasus_id uuid not null references kasus_psa(id), pasien_id uuid not null references pasien(id)
  siklus int not null, kunjungan_ke int not null, perawatan_ke int not null check (1..8)
  node_id node_id not null, input jsonb not null
  rule_id text not null check (rule_id ~ '^R(0[1-9]|1[0-4])$')
  tindakan_id tindakan_id null, tindakan_dikonfirmasi boolean null
  next_node text not null, catatan text null check <= 500
  dokter_id uuid not null references profiles(id) on delete restrict, created_at timestamptz not null default now()
  index (kasus_id, created_at)

log_pindah_dokter
  id uuid PK, pasien_id uuid not null references pasien(id)
  dari_dokter_id uuid not null references profiles(id), ke_dokter_id uuid not null references profiles(id)
  oleh_user_id uuid not null references profiles(id), created_at timestamptz not null default now()

Trigger dan fungsi:
- set_no_rm(): BEFORE INSERT on pasien, membuat no_rm sesuai BR-05. Pakai pg_advisory_xact_lock
  per tahun supaya tidak bentrok saat dua pendaftaran bersamaan.
- touch_updated_at() untuk kasus_psa.
- riwayat_guard(): BEFORE UPDATE on riwayat_entry, tolak perubahan kolom apa pun selain
  tindakan_dikonfirmasi, dan hanya dari null/false ke true. BEFORE DELETE: selalu tolak.

## View (migration 0002_views.sql)

v_pasien (security_invoker = on) — pasien + nama dokter + status turunan sesuai FSD §9.3:
  status = 'baru' jika kasus tidak ada atau jumlah_langkah = 0;
           kasus.status jika berhasil/gagal;
           'menunggu_kontrol' jika current_node in (P06,P07);
           selain itu 'dalam_perawatan'.
Sertakan juga: umur (tahun), kasus_id, current_node, siklus, kunjungan_ke, kunjungan_terbuka,
jadwal_kontrol, kasus_updated_at, kasus_selesai, dan data langkah terakhir
(node_id, tindakan_id, created_at) lewat LATERAL ke riwayat_entry.

## Helper dan RLS (migration 0003_rls.sql)

- auth_role() returns role_user, SECURITY DEFINER, STABLE, set search_path = public:
  ambil role dari profiles untuk auth.uid().

Matriks akses (selain yang tertulis = ditolak):
| Tabel | SELECT | INSERT | UPDATE | DELETE |
|---|---|---|---|---|
| profiles | semua user login | — (Edge Function) | — | — (Edge Function) |
| pasien | admin, resepsionis: semua; dokter: dokter_id = auth.uid() | resepsionis | — (lewat RPC) | — |
| kasus_psa | resepsionis: semua; dokter: pasien miliknya | — (RPC) | — (RPC) | — |
| riwayat_entry | dokter: pasien miliknya | — (RPC) | — (RPC) | — |
| log_pindah_dokter | resepsionis: semua; dokter: pasien miliknya | — (RPC) | — | — |

## RPC (migration 0004_rpc.sql)

Semua SECURITY DEFINER, set search_path = public, cek peran dengan auth_role() dan
kepemilikan pasien (pasien.dokter_id = auth.uid()) di awal; jika gagal RAISE EXCEPTION
dengan pesan berbahasa Indonesia dan ERRCODE '42501'.

1. mulai_perawatan(p_pasien_id uuid) returns kasus_psa
   Dokter pemilik. Buat kasus (FSD §7.6 A1) jika belum ada; jika sudah ada, kembalikan yang ada.
2. buka_kunjungan(p_kasus_id uuid) returns kasus_psa
   Jika kunjungan_terbuka = false: kunjungan_ke + 1, kunjungan_terbuka = true (FSD §7.6 A2).
3. simpan_langkah(p_kasus_id uuid, p_entry jsonb, p_patch jsonb) returns riwayat_entry
   Satu transaksi:
   - kunci baris kasus (SELECT ... FOR UPDATE); tolak jika status <> 'aktif' atau
     p_entry->>'node_id' <> current_node (mencegah lompat tahap dan klik ganda).
   - INSERT riwayat_entry dari p_entry (siklus dan kunjungan_ke diambil dari kasus, dokter_id = auth.uid()).
   - UPDATE kasus hanya untuk kunci yang diizinkan di p_patch: current_node, jalur, jadwal_kontrol,
     siklus, status, selesai, kunjungan_terbuka. Abaikan kunci lain.
   - jumlah_langkah + 1.
4. konfirmasi_tindakan(p_entry_id uuid) returns void
   Set tindakan_dikonfirmasi = true jika entri punya tindakan dan milik pasien dokter itu.
5. akhiri_kunjungan(p_kasus_id uuid, p_jadwal_kontrol date default null) returns kasus_psa
   kunjungan_terbuka = false; jika p_jadwal_kontrol diisi, simpan (tolak jika < current_date);
   konfirmasi tindakan entri terakhir yang belum dikonfirmasi (FSD §7.8).
6. mulai_siklus_baru(p_kasus_id uuid) returns kasus_psa
   Hanya jika status = 'gagal'. Lakukan perubahan FSD §9.2.
7. pindah_dokter(p_pasien_id uuid, p_dokter_baru uuid) returns void
   Resepsionis. Tolak jika dokter baru bukan role dokter atau sama dengan dokter lama.
   UPDATE pasien.dokter_id + INSERT log_pindah_dokter.

Catatan: mesin inferensi berjalan di frontend. RPC tidak menghitung aturan; RPC menyimpan hasil
evaluasi secara atomik dan menjaga integritas (tahap yang benar, kepemilikan, append-only).

## Frontend
- Jalankan `supabase db push`, lalu `npm run db:types`.
- src/types.ts: tipe domain (FSD §10) yang memetakan dari src/types/database.ts.
- src/lib/db/: fungsi pembungkus bertipe untuk setiap RPC dan query view, satu file per domain
  (pasien.ts, kasus.ts, users.ts). Belum ada UI.
- src/lib/errors.ts: ubah error Supabase/Postgres menjadi pesan Indonesia yang bisa ditampilkan.

## Test
- supabase/tests/ (pgTAP) atau skrip SQL yang bisa dijalankan dengan `supabase test db`:
  - dokter A tidak bisa SELECT pasien dokter B
  - resepsionis tidak bisa memanggil simpan_langkah
  - UPDATE langsung ke riwayat_entry selain tindakan_dikonfirmasi ditolak; DELETE ditolak
  - simpan_langkah dengan node_id ≠ current_node ditolak
  - no_rm berurutan RM-<tahun>-0001, -0002

## Jangan
- Jangan menulis data seed di migration (itu prompt 04).
- Jangan memakai service_role di frontend.

## Selesai jika
- [ ] `supabase db push` sukses, semua tabel punya RLS aktif.
- [ ] `supabase test db` lulus.
- [ ] npm run db:types menghasilkan tipe, npm run typecheck lulus.

Di akhir, tampilkan ringkasan tabel, view, RPC, dan kebijakan RLS.
Pesan commit: "feat(db): skema supabase, rls, rpc"
```
