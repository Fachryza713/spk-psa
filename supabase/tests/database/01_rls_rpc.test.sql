-- Test skema, RLS, trigger, dan RPC SPK PSA (prompt 02).
-- Jalankan: npx supabase test db            (database lokal, butuh Docker)
--           npx supabase test db --remote   (project yang di-link)
-- Semua berjalan dalam satu transaksi lalu di-ROLLBACK, jadi tidak ada data yang tertinggal.

begin;

-- Supabase CLI (--remote) login dengan role sementara yang tidak punya akses ke schema extensions.
-- Jalankan test sebagai postgres (pemilik tabel); kembali ke role ini setelah tiap blok peran.
set local role postgres;

create extension if not exists pgtap with schema extensions;

-- CLI bisa memasang pgTAP sendiri di schema yang tidak ada di search_path role login-nya.
-- Tambahkan schema tempat pgTAP terpasang supaya plan(), ok(), dst. bisa dipanggil.
select set_config(
  'search_path',
  'public, ' || quote_ident((
    select n.nspname
    from pg_extension e
    join pg_namespace n on n.oid = e.extnamespace
    where e.extname = 'pgtap'
  )),
  true
);

select plan(32);

-- ---------------------------------------------------------------------------
-- Data uji (sebagai pemilik tabel, melewati RLS)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-4000-a000-0000000000a1', 'admin@test.spkpsa', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000b1', 'resepsionis@test.spkpsa', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000c1', 'dokter.a@test.spkpsa', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-a000-0000000000c2', 'dokter.b@test.spkpsa', 'authenticated', 'authenticated');

insert into public.profiles (id, nama, username, role)
values
  ('00000000-0000-4000-a000-0000000000a1', 'Admin Uji', 'test.admin', 'admin'),
  ('00000000-0000-4000-a000-0000000000b1', 'Resepsionis Uji', 'test.resepsionis', 'resepsionis'),
  ('00000000-0000-4000-a000-0000000000c1', 'Dokter Uji A', 'test.dokter.a', 'dokter'),
  ('00000000-0000-4000-a000-0000000000c2', 'Dokter Uji B', 'test.dokter.b', 'dokter');

-- Nomor RM terbesar tahun ini sebelum test (0 di database kosong).
create temporary table uji_rm_awal as
select coalesce(max(split_part(no_rm, '-', 3)::int), 0) as n
from public.pasien
where no_rm like 'RM-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-%';

-- ---------------------------------------------------------------------------
-- Struktur
-- ---------------------------------------------------------------------------

select ok(
  (select bool_and(c.relrowsecurity)
   from pg_class c
   where c.oid in (
     'public.profiles'::regclass, 'public.pasien'::regclass, 'public.kasus_psa'::regclass,
     'public.riwayat_entry'::regclass, 'public.log_pindah_dokter'::regclass)),
  'RLS aktif di semua tabel'
);

-- ---------------------------------------------------------------------------
-- Resepsionis mendaftarkan pasien (INSERT langsung, no_rm dari trigger)
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000b1","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.pasien (nama, tgl_lahir, jenis_kelamin, gigi, dokter_id)
     values ('Pasien Uji Satu', '1990-01-01', 'L', '36', '00000000-0000-4000-a000-0000000000c1') $$,
  'resepsionis bisa mendaftarkan pasien'
);

select lives_ok(
  $$ insert into public.pasien (nama, tgl_lahir, jenis_kelamin, gigi, dokter_id)
     values ('Pasien Uji Dua', '1985-05-05', 'P', '46', '00000000-0000-4000-a000-0000000000c2') $$,
  'resepsionis bisa mendaftarkan pasien kedua'
);

select throws_ok(
  $$ insert into public.pasien (nama, tgl_lahir, jenis_kelamin, gigi, dokter_id)
     values ('Pasien Uji Tiga', '1985-05-05', 'P', '46', '00000000-0000-4000-a000-0000000000b1') $$,
  '42501', null,
  'pasien tidak bisa ditugaskan ke user yang bukan dokter'
);

select throws_ok(
  $$ insert into public.pasien (nama, tgl_lahir, jenis_kelamin, gigi, dokter_id, no_rm)
     values ('Pasien Uji Tiga', '1985-05-05', 'P', '46', '00000000-0000-4000-a000-0000000000c1', 'RM-1999-0001') $$,
  '42501', null,
  'klien tidak bisa mengisi no_rm sendiri'
);

set local role postgres;

-- ---------------------------------------------------------------------------
-- No. RM berurutan (BR-05)
-- ---------------------------------------------------------------------------

select is(
  (select no_rm from public.pasien where nama = 'Pasien Uji Satu'),
  'RM-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-'
    || lpad(((select n from uji_rm_awal) + 1)::text, 4, '0'),
  'no_rm pasien pertama = RM-<tahun>-0001 (di database kosong)'
);

select is(
  (select no_rm from public.pasien where nama = 'Pasien Uji Dua'),
  'RM-' || to_char(now() at time zone 'Asia/Jakarta', 'YYYY') || '-'
    || lpad(((select n from uji_rm_awal) + 2)::text, 4, '0'),
  'no_rm pasien kedua = RM-<tahun>-0002 (di database kosong)'
);

-- ---------------------------------------------------------------------------
-- Dokter A: hanya melihat pasiennya sendiri
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000c1","role":"authenticated"}', true);

select is(
  (select count(*) from public.pasien where dokter_id = '00000000-0000-4000-a000-0000000000c2'),
  0::bigint,
  'dokter A tidak bisa SELECT pasien dokter B'
);

select is(
  (select count(*) from public.v_pasien where nama like 'Pasien Uji%'),
  1::bigint,
  'v_pasien untuk dokter A hanya berisi pasiennya sendiri'
);

select throws_ok(
  $$ select public.mulai_perawatan((select id from public.v_pasien where nama = 'Pasien Uji Dua')) $$,
  'P0002', null,
  'dokter A tidak bisa memulai perawatan pasien dokter B'
);

select lives_ok(
  $$ select public.mulai_perawatan((select id from public.pasien where nama = 'Pasien Uji Satu')) $$,
  'dokter A bisa memulai perawatan pasiennya'
);

select is(
  (select status from public.v_pasien where nama = 'Pasien Uji Satu'),
  'baru',
  'status pasien tetap baru selama riwayat kosong'
);

select throws_ok(
  $$ insert into public.kasus_psa (pasien_id)
     select id from public.pasien where nama = 'Pasien Uji Satu' $$,
  '42501', null,
  'dokter tidak bisa INSERT langsung ke kasus_psa'
);

-- ---------------------------------------------------------------------------
-- simpan_langkah
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ select public.simpan_langkah(
       (select id from public.kasus_psa),
       '{"node_id":"P02","perawatan_ke":2,"input":{"hasil":"tidak_sakit"},"rule_id":"R03","next_node":"P03"}',
       '{"current_node":"P03"}') $$,
  'P0001', null,
  'simpan_langkah dengan node_id berbeda dari current_node ditolak'
);

select lives_ok(
  $$ select public.simpan_langkah(
       (select id from public.kasus_psa),
       '{"node_id":"P01","perawatan_ke":1,"input":{"hasil":"kotor"},"rule_id":"R02","tindakan_id":"T01","next_node":"P01"}',
       '{"current_node":"P01"}') $$,
  'simpan_langkah P01 kotor (R02, T01) berhasil'
);

select is(
  (select row(status, current_node, jumlah_langkah, langkah_terakhir_tindakan_id::text)::text
   from public.v_pasien where nama = 'Pasien Uji Satu'),
  row('dalam_perawatan', 'P01', 1, 'T01')::text,
  'setelah langkah pertama: dalam_perawatan, tetap di P01, 1 langkah, tindakan T01'
);

select is(
  (select tindakan_dikonfirmasi from public.riwayat_entry),
  false,
  'entri dengan tindakan dibuat dengan tindakan_dikonfirmasi = false'
);

-- ---------------------------------------------------------------------------
-- Riwayat append-only
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ update public.riwayat_entry set tindakan_dikonfirmasi = true $$,
  '42501', null,
  'klien tidak bisa UPDATE riwayat_entry langsung'
);

select throws_ok(
  $$ delete from public.riwayat_entry $$,
  '42501', null,
  'klien tidak bisa DELETE riwayat_entry'
);

set local role postgres;

-- Trigger riwayat_guard berlaku juga untuk pemilik tabel (yang melewati RLS dan grant).
select throws_ok(
  $$ update public.riwayat_entry set rule_id = 'R01'
     where pasien_id = (select id from public.pasien where nama = 'Pasien Uji Satu') $$,
  '42501', null,
  'riwayat_guard menolak perubahan kolom selain tindakan_dikonfirmasi'
);

select lives_ok(
  $$ update public.riwayat_entry set tindakan_dikonfirmasi = true
     where pasien_id = (select id from public.pasien where nama = 'Pasien Uji Satu') $$,
  'riwayat_guard mengizinkan tindakan_dikonfirmasi false -> true'
);

select throws_ok(
  $$ update public.riwayat_entry set tindakan_dikonfirmasi = false
     where pasien_id = (select id from public.pasien where nama = 'Pasien Uji Satu') $$,
  '42501', null,
  'riwayat_guard menolak membatalkan konfirmasi'
);

select throws_ok(
  $$ delete from public.riwayat_entry
     where pasien_id = (select id from public.pasien where nama = 'Pasien Uji Satu') $$,
  '42501', null,
  'riwayat_guard menolak DELETE'
);

-- ---------------------------------------------------------------------------
-- Resepsionis tidak bisa memanggil RPC dokter
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000b1","role":"authenticated"}', true);

select throws_ok(
  $$ select public.simpan_langkah(
       (select k.id from public.kasus_psa k
        join public.pasien p on p.id = k.pasien_id
        where p.nama = 'Pasien Uji Satu'),
       '{"node_id":"P01","perawatan_ke":1,"input":{"hasil":"bersih"},"rule_id":"R01","next_node":"P02"}',
       '{"current_node":"P02"}') $$,
  '42501', null,
  'resepsionis tidak bisa memanggil simpan_langkah'
);

-- ---------------------------------------------------------------------------
-- Pindah dokter (FSD §5.3, BR-06, PRD §12 kriteria 4). Masih sebagai resepsionis.
-- Pasien Uji Satu sudah punya kasus dan satu entri riwayat dari dokter A.
-- ---------------------------------------------------------------------------

select throws_ok(
  $$ update public.pasien set dokter_id = '00000000-0000-4000-a000-0000000000c2'
     where nama = 'Pasien Uji Satu' $$,
  '42501', null,
  'resepsionis tidak bisa mengubah pasien.dokter_id langsung'
);

select lives_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'Pasien Uji Satu'),
       '00000000-0000-4000-a000-0000000000c2') $$,
  'resepsionis bisa memindahkan pasien yang sedang dirawat (BR-06)'
);

select throws_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'Pasien Uji Satu'),
       '00000000-0000-4000-a000-0000000000c2') $$,
  'P0001', 'Pasien sudah ditangani dokter ini. Pilih dokter lain.',
  'pindah ke dokter yang sama ditolak'
);

select is(
  (select dokter_id from public.pasien where nama = 'Pasien Uji Satu'),
  '00000000-0000-4000-a000-0000000000c2'::uuid,
  'pindah_dokter mengganti dokter pasien'
);

select is(
  (select count(*) from public.log_pindah_dokter l
   join public.pasien p on p.id = l.pasien_id
   where p.nama = 'Pasien Uji Satu'
     and l.dari_dokter_id = '00000000-0000-4000-a000-0000000000c1'
     and l.ke_dokter_id = '00000000-0000-4000-a000-0000000000c2'
     and l.oleh_user_id = '00000000-0000-4000-a000-0000000000b1'),
  1::bigint,
  'pindah_dokter mencatat log_pindah_dokter (dari, ke, oleh)'
);

-- Dokter B sekarang memegang kedua pasien uji, termasuk riwayatnya.
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000c2","role":"authenticated"}', true);

select is(
  (select count(*) from public.v_pasien where nama like 'Pasien Uji%'),
  2::bigint,
  'setelah pindah, pasien muncul di data dokter tujuan'
);

select ok(
  (select count(*) > 0
          and bool_and(r.dokter_id = '00000000-0000-4000-a000-0000000000c1')
   from public.riwayat_entry r
   join public.pasien p on p.id = r.pasien_id
   where p.nama = 'Pasien Uji Satu'),
  'riwayat ikut pindah: dokter tujuan membacanya, pembuat entri tetap dokter A'
);

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-a000-0000000000c1","role":"authenticated"}', true);

select is(
  (select count(*) from public.v_pasien where nama like 'Pasien Uji%'),
  0::bigint,
  'setelah pindah, pasien tidak lagi muncul di data dokter asal'
);

set local role postgres;

select * from finish();

rollback;
