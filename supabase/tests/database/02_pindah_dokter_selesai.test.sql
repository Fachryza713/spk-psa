-- Test BR-06 baru (prompt 17, migration 0006_pindah_dokter_selesai.sql): pasien berstatus
-- berhasil atau gagal tidak dapat dipindahkan; pasien gagal yang memulai siklus baru boleh
-- dipindahkan lagi.
-- Jalankan: npx supabase test db            (database lokal, butuh Docker)
--           npx supabase test db --remote   (project yang di-link, setelah migration di-push)
-- Semua berjalan dalam satu transaksi lalu di-ROLLBACK, jadi tidak ada data yang tertinggal.

begin;

-- Sama dengan 01_rls_rpc.test.sql: jalankan sebagai postgres dan cari schema pgTAP.
set local role postgres;

create extension if not exists pgtap with schema extensions;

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

select plan(12);

-- ---------------------------------------------------------------------------
-- Data uji (sebagai pemilik tabel, melewati RLS)
-- ---------------------------------------------------------------------------

insert into auth.users (id, email, aud, role)
values
  ('00000000-0000-4000-b000-0000000000b1', 'resepsionis@br06.spkpsa', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-b000-0000000000c1', 'dokter.a@br06.spkpsa', 'authenticated', 'authenticated'),
  ('00000000-0000-4000-b000-0000000000c2', 'dokter.b@br06.spkpsa', 'authenticated', 'authenticated');

insert into public.profiles (id, nama, username, role)
values
  ('00000000-0000-4000-b000-0000000000b1', 'Resepsionis BR06', 'br06.resepsionis', 'resepsionis'),
  ('00000000-0000-4000-b000-0000000000c1', 'Dokter BR06 A', 'br06.dokter.a', 'dokter'),
  ('00000000-0000-4000-b000-0000000000c2', 'Dokter BR06 B', 'br06.dokter.b', 'dokter');

-- Empat pasien dokter A: berhasil, gagal, dalam perawatan, dan baru (tanpa kasus).
insert into public.pasien (nama, tgl_lahir, jenis_kelamin, gigi, dokter_id, created_by)
select nama, date '1990-01-01', 'L'::public.jenis_kelamin, '36',
       '00000000-0000-4000-b000-0000000000c1'::uuid, '00000000-0000-4000-b000-0000000000b1'::uuid
from (values ('BR06 Berhasil'), ('BR06 Gagal'), ('BR06 Dirawat'), ('BR06 Baru')) v (nama);

insert into public.kasus_psa (pasien_id, current_node, status, selesai, jumlah_langkah,
                              kunjungan_terbuka)
select p.id, k.node, k.status::public.status_kasus, k.selesai, k.langkah, k.terbuka
from public.pasien p
join (values
  ('BR06 Berhasil', 'SELESAI', 'berhasil', now(), 7, false),
  ('BR06 Gagal', 'SELESAI', 'gagal', now(), 7, false),
  ('BR06 Dirawat', 'P03', 'aktif', null::timestamptz, 3, true)
) k (nama, node, status, selesai, langkah, terbuka) on k.nama = p.nama;

-- ---------------------------------------------------------------------------
-- Resepsionis: pasien selesai ditolak (BR-06, MSG-52)
-- ---------------------------------------------------------------------------

set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-b000-0000000000b1","role":"authenticated"}', true);

select throws_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'BR06 Berhasil'),
       '00000000-0000-4000-b000-0000000000c2') $$,
  'P0001', 'Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan.',
  'pasien berhasil tidak bisa dipindahkan (BR-06, MSG-52)'
);

select throws_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'BR06 Gagal'),
       '00000000-0000-4000-b000-0000000000c2') $$,
  'P0001', 'Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan.',
  'pasien gagal tidak bisa dipindahkan (BR-06, MSG-52)'
);

set local role postgres;

-- Frontend mengenali penolakan dari hint dan detail (src/lib/errors.ts), bukan dari teks.
-- Klaim JWT masih resepsionis, jadi pastikan_peran tetap lolos walau role database postgres.
create function pg_temp.hint_detail_pindah(p_nama text)
returns text
language plpgsql
as $$
declare
  v_hint text;
  v_detail text;
begin
  perform public.pindah_dokter(
    (select id from public.pasien where nama = p_nama),
    '00000000-0000-4000-b000-0000000000c2');
  return null;
exception when others then
  get stacked diagnostics v_hint = pg_exception_hint, v_detail = pg_exception_detail;
  return v_hint || ' / ' || v_detail;
end;
$$;

select is(
  pg_temp.hint_detail_pindah('BR06 Berhasil'),
  'spk_psa / MSG-52',
  'penolakan membawa hint spk_psa dan detail MSG-52'
);

select is(
  (select count(*) from public.pasien
   where nama in ('BR06 Berhasil', 'BR06 Gagal')
     and dokter_id = '00000000-0000-4000-b000-0000000000c1'),
  2::bigint,
  'pasien selesai tetap di dokter asal'
);

select is(
  (select count(*) from public.log_pindah_dokter l
   join public.pasien p on p.id = l.pasien_id
   where p.nama in ('BR06 Berhasil', 'BR06 Gagal')),
  0::bigint,
  'penolakan tidak mencatat log_pindah_dokter'
);

select ok(
  not has_function_privilege('anon', 'public.pindah_dokter(uuid, uuid)', 'execute')
    and has_function_privilege('authenticated', 'public.pindah_dokter(uuid, uuid)', 'execute'),
  'hak eksekusi pindah_dokter tetap: authenticated ya, anon tidak'
);

-- ---------------------------------------------------------------------------
-- Resepsionis: pasien dalam perawatan dan pasien baru tetap bisa dipindahkan
-- ---------------------------------------------------------------------------

set local role authenticated;

select lives_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'BR06 Dirawat'),
       '00000000-0000-4000-b000-0000000000c2') $$,
  'pasien dalam perawatan tetap bisa dipindahkan'
);

select lives_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'BR06 Baru'),
       '00000000-0000-4000-b000-0000000000c2') $$,
  'pasien baru (belum punya kasus) tetap bisa dipindahkan'
);

-- ---------------------------------------------------------------------------
-- Pasien gagal memulai siklus baru (dokter A) → boleh dipindahkan lagi
-- ---------------------------------------------------------------------------

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-b000-0000000000c1","role":"authenticated"}', true);

select lives_ok(
  $$ select public.mulai_siklus_baru(
       (select k.id from public.kasus_psa k
        join public.pasien p on p.id = k.pasien_id
        where p.nama = 'BR06 Gagal')) $$,
  'dokter memulai siklus baru untuk pasien gagal'
);

select is(
  (select status from public.v_pasien where nama = 'BR06 Gagal'),
  'dalam_perawatan',
  'setelah siklus baru, status pasien kembali dalam perawatan'
);

select set_config('request.jwt.claims',
  '{"sub":"00000000-0000-4000-b000-0000000000b1","role":"authenticated"}', true);

select lives_ok(
  $$ select public.pindah_dokter(
       (select id from public.pasien where nama = 'BR06 Gagal'),
       '00000000-0000-4000-b000-0000000000c2') $$,
  'pasien gagal yang sudah memulai siklus baru bisa dipindahkan'
);

set local role postgres;

select is(
  (select dokter_id from public.pasien where nama = 'BR06 Gagal'),
  '00000000-0000-4000-b000-0000000000c2'::uuid,
  'pasien siklus baru pindah ke dokter tujuan'
);

select * from finish();

rollback;
