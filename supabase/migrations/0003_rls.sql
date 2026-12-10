-- 0003_rls.sql — Hak akses tabel dan kebijakan RLS.
--
-- Dua lapis:
-- 1. GRANT: peran anon tidak mendapat apa pun; authenticated hanya SELECT, ditambah INSERT
--    kolom tertentu di pasien. Semua penulisan lain lewat fungsi RPC (0004_rpc.sql).
-- 2. RLS: menentukan baris mana yang boleh dibaca atau ditulis tiap peran.
-- Default privileges Supabase memberi anon dan authenticated semua hak pada tabel baru,
-- jadi hak itu dicabut dulu secara eksplisit.

-- ---------------------------------------------------------------------------
-- Helper
-- ---------------------------------------------------------------------------

-- Peran user yang sedang login, atau null jika belum login, tidak punya profil,
-- atau profilnya sudah dihapus (soft delete).
-- SECURITY DEFINER supaya bisa membaca profiles tanpa memicu RLS profiles (mencegah rekursi).
create function public.auth_role()
returns public.role_user
language sql
stable
security definer
set search_path = ''
as $$
  select p.role
  from public.profiles p
  where p.id = (select auth.uid())
    and p.deleted_at is null
$$;

revoke execute on function public.auth_role() from public, anon;
grant execute on function public.auth_role() to authenticated, service_role;

-- ---------------------------------------------------------------------------
-- Grant
-- ---------------------------------------------------------------------------

revoke all on table
  public.profiles,
  public.pasien,
  public.kasus_psa,
  public.riwayat_entry,
  public.log_pindah_dokter,
  public.v_pasien
from anon, authenticated;

grant select on table
  public.profiles,
  public.pasien,
  public.kasus_psa,
  public.riwayat_entry,
  public.log_pindah_dokter,
  public.v_pasien
to authenticated;

-- Pendaftaran pasien (FSD §5.2). id, no_rm, created_by, dan created_at diisi server.
grant insert (nama, tgl_lahir, jenis_kelamin, telepon, alamat, keluhan, gigi, dokter_id)
  on table public.pasien
  to authenticated;

-- Edge Function admin dan skrip seed memakai service role.
grant all on table
  public.profiles,
  public.pasien,
  public.kasus_psa,
  public.riwayat_entry,
  public.log_pindah_dokter
to service_role;
grant select on table public.v_pasien to service_role;

-- ---------------------------------------------------------------------------
-- Kebijakan RLS
-- ---------------------------------------------------------------------------
-- Matriks akses (selain yang tertulis = ditolak):
-- | Tabel             | SELECT                                         | INSERT      |
-- |-------------------|------------------------------------------------|-------------|
-- | profiles          | semua user login                               | —           |
-- | pasien            | admin, resepsionis: semua; dokter: miliknya    | resepsionis |
-- | kasus_psa         | admin, resepsionis: semua; dokter: miliknya    | —           |
-- | riwayat_entry     | dokter: pasien miliknya                        | —           |
-- | log_pindah_dokter | resepsionis: semua; dokter: pasien miliknya    | —           |
-- UPDATE dan DELETE tidak dibuka untuk klien di tabel mana pun.
-- Admin boleh membaca kasus_psa untuk kolom "Pasien aktif" di daftar user (FSD §4.1).

create policy profiles_select on public.profiles
  for select
  to authenticated
  using ((select public.auth_role()) is not null);

create policy pasien_select on public.pasien
  for select
  to authenticated
  using (
    (select public.auth_role()) in ('admin', 'resepsionis')
    or ((select public.auth_role()) = 'dokter' and dokter_id = (select auth.uid()))
  );

create policy pasien_insert on public.pasien
  for insert
  to authenticated
  with check (
    (select public.auth_role()) = 'resepsionis'
    and created_by = (select auth.uid())
    and exists (
      select 1
      from public.profiles d
      where d.id = dokter_id
        and d.role = 'dokter'
        and d.deleted_at is null
    )
  );

create policy kasus_psa_select on public.kasus_psa
  for select
  to authenticated
  using (
    (select public.auth_role()) in ('admin', 'resepsionis')
    or (
      (select public.auth_role()) = 'dokter'
      and exists (
        select 1
        from public.pasien p
        where p.id = pasien_id
          and p.dokter_id = (select auth.uid())
      )
    )
  );

create policy riwayat_entry_select on public.riwayat_entry
  for select
  to authenticated
  using (
    (select public.auth_role()) = 'dokter'
    and exists (
      select 1
      from public.pasien p
      where p.id = pasien_id
        and p.dokter_id = (select auth.uid())
    )
  );

create policy log_pindah_dokter_select on public.log_pindah_dokter
  for select
  to authenticated
  using (
    (select public.auth_role()) = 'resepsionis'
    or (
      (select public.auth_role()) = 'dokter'
      and exists (
        select 1
        from public.pasien p
        where p.id = pasien_id
          and p.dokter_id = (select auth.uid())
      )
    )
  );
