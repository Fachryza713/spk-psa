-- 0001_schema.sql — Skema inti SPK PSA (FSD §10).
--
-- Semua perubahan skema lewat file migration di folder ini, tidak dari dashboard.
-- RLS diaktifkan langsung saat tabel dibuat (default tolak). Grant dan kebijakan ada di 0003_rls.sql.
--
-- Tanggal "hari ini" dihitung di zona klinik (Asia/Jakarta, WIB), bukan UTC server, supaya
-- pergantian hari dan tahun (no. RM) sama dengan jam yang dilihat pengguna.

-- ---------------------------------------------------------------------------
-- Enum
-- ---------------------------------------------------------------------------

create type public.role_user as enum ('admin', 'resepsionis', 'dokter');
create type public.jenis_kelamin as enum ('L', 'P');
create type public.node_id as enum ('P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07');
create type public.tindakan_id as enum ('T01', 'T02', 'T03', 'T04', 'T05', 'T06');
create type public.jalur_psa as enum ('sekali', 'multi');
create type public.status_kasus as enum ('aktif', 'berhasil', 'gagal');

-- ---------------------------------------------------------------------------
-- Tabel
-- ---------------------------------------------------------------------------

-- Profil user aplikasi. Baris dibuat dan dihapus oleh Edge Function admin (service role).
-- Hapus user = soft delete (deleted_at), supaya nama dokter di rekam medis tetap ada.
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nama text not null check (char_length(nama) between 3 and 60),
  username text not null unique check (username ~ '^[a-z0-9._]{3,20}$'),
  role public.role_user not null,
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

comment on table public.profiles is 'User aplikasi (FSD §10.2). Password dikelola Supabase Auth.';
comment on column public.profiles.deleted_at is 'Soft delete: user tidak bisa login lagi, nama tetap tampil di riwayat.';

create table public.pasien (
  id uuid primary key default gen_random_uuid(),
  -- Diisi trigger set_no_rm (BR-05). Nilai dari klien selalu ditimpa.
  no_rm text not null unique check (no_rm ~ '^RM-[0-9]{4}-[0-9]{4,}$'),
  nama text not null check (char_length(nama) between 3 and 60),
  tgl_lahir date not null check (tgl_lahir <= (now() at time zone 'Asia/Jakarta')::date),
  jenis_kelamin public.jenis_kelamin not null,
  telepon text check (telepon ~ '^(\+62|0)8[0-9]{8,11}$'),
  alamat text check (char_length(alamat) <= 200),
  keluhan text check (char_length(keluhan) <= 300),
  gigi text not null check (gigi ~ '^([1-4][1-8]|[5-8][1-5])$'),
  dokter_id uuid not null references public.profiles (id) on delete restrict,
  created_by uuid not null default auth.uid() references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now()
);

comment on table public.pasien is 'Pasien (FSD §10.3). Status tidak disimpan; dihitung di view v_pasien (FSD §9.3).';

create index pasien_dokter_id_idx on public.pasien (dokter_id);
create index pasien_created_by_idx on public.pasien (created_by);

-- Satu kasus PSA per pasien (AS-04). Siklus baru memakai baris yang sama (FSD §9.2).
create table public.kasus_psa (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null unique references public.pasien (id) on delete restrict,
  siklus int not null default 1 check (siklus >= 1),
  jalur public.jalur_psa,
  current_node text not null default 'P01'
    check (current_node in ('P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'SELESAI')),
  kunjungan_ke int not null default 1 check (kunjungan_ke >= 1),
  kunjungan_terbuka boolean not null default true,
  jadwal_kontrol date,
  status public.status_kasus not null default 'aktif',
  -- Jumlah entri riwayat kasus ini. Dipakai view status sebagai pengganti cek "riwayat kosong".
  jumlah_langkah int not null default 0 check (jumlah_langkah >= 0),
  mulai timestamptz not null default now(),
  selesai timestamptz,
  updated_at timestamptz not null default now(),
  -- Kasus aktif belum punya tanggal selesai; kasus berhasil/gagal selalu punya.
  constraint kasus_psa_selesai_sesuai_status check ((status = 'aktif') = (selesai is null)),
  -- R13 dan R14 adalah satu-satunya aturan yang menuju SELESAI, dan keduanya mengakhiri kasus.
  constraint kasus_psa_node_sesuai_status check ((status = 'aktif') = (current_node <> 'SELESAI'))
);

comment on table public.kasus_psa is 'Kasus PSA (FSD §10.4). Ditulis hanya lewat fungsi RPC.';

-- Append-only: UPDATE dibatasi trigger riwayat_guard, DELETE selalu ditolak.
create table public.riwayat_entry (
  id uuid primary key default gen_random_uuid(),
  kasus_id uuid not null references public.kasus_psa (id) on delete restrict,
  pasien_id uuid not null references public.pasien (id) on delete restrict,
  siklus int not null check (siklus >= 1),
  kunjungan_ke int not null check (kunjungan_ke >= 1),
  perawatan_ke int not null check (perawatan_ke between 1 and 8),
  node_id public.node_id not null,
  input jsonb not null check (jsonb_typeof(input) = 'object'),
  rule_id text not null check (rule_id ~ '^R(0[1-9]|1[0-4])$'),
  tindakan_id public.tindakan_id,
  tindakan_dikonfirmasi boolean,
  next_node text not null
    check (next_node in ('P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07', 'SELESAI')),
  catatan text check (char_length(catatan) <= 500),
  dokter_id uuid not null references public.profiles (id) on delete restrict,
  created_at timestamptz not null default now(),
  -- tindakan_dikonfirmasi bernilai null jika dan hanya jika langkah ini tidak punya tindakan (FSD §10.5).
  constraint riwayat_entry_konfirmasi_sesuai_tindakan
    check ((tindakan_id is null) = (tindakan_dikonfirmasi is null))
);

comment on table public.riwayat_entry is 'Riwayat langkah perawatan (FSD §10.5), append-only.';

create index riwayat_entry_kasus_created_idx on public.riwayat_entry (kasus_id, created_at);
create index riwayat_entry_pasien_id_idx on public.riwayat_entry (pasien_id);
create index riwayat_entry_dokter_id_idx on public.riwayat_entry (dokter_id);

create table public.log_pindah_dokter (
  id uuid primary key default gen_random_uuid(),
  pasien_id uuid not null references public.pasien (id) on delete restrict,
  dari_dokter_id uuid not null references public.profiles (id),
  ke_dokter_id uuid not null references public.profiles (id),
  oleh_user_id uuid not null references public.profiles (id),
  created_at timestamptz not null default now(),
  constraint log_pindah_dokter_beda_dokter check (dari_dokter_id <> ke_dokter_id)
);

comment on table public.log_pindah_dokter is 'Log pindah dokter (FSD §5.3, §10.6). Ditulis hanya lewat RPC pindah_dokter.';

create index log_pindah_dokter_pasien_id_idx on public.log_pindah_dokter (pasien_id);
create index log_pindah_dokter_dari_dokter_id_idx on public.log_pindah_dokter (dari_dokter_id);
create index log_pindah_dokter_ke_dokter_id_idx on public.log_pindah_dokter (ke_dokter_id);
create index log_pindah_dokter_oleh_user_id_idx on public.log_pindah_dokter (oleh_user_id);

-- Default tolak: tanpa kebijakan, tidak ada baris yang terlihat atau bisa ditulis.
alter table public.profiles enable row level security;
alter table public.pasien enable row level security;
alter table public.kasus_psa enable row level security;
alter table public.riwayat_entry enable row level security;
alter table public.log_pindah_dokter enable row level security;

-- ---------------------------------------------------------------------------
-- Trigger
-- ---------------------------------------------------------------------------

-- BR-05: no. RM = RM-<tahun>-<urutan 4 digit>, urutan dihitung per tahun.
-- Kunci advisory per tahun membuat dua pendaftaran bersamaan menunggu bergiliran,
-- jadi keduanya tidak mendapat nomor yang sama. Kunci lepas saat transaksi selesai.
-- Urutan memakai nomor terbesar + 1 (bukan jumlah + 1) supaya tetap benar jika ada celah.
create function public.set_no_rm()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_tahun text := to_char(now() at time zone 'Asia/Jakarta', 'YYYY');
  v_urutan int;
begin
  perform pg_advisory_xact_lock(hashtext('spk_psa.no_rm'), v_tahun::int);

  select coalesce(max(split_part(p.no_rm, '-', 3)::int), 0) + 1
    into v_urutan
    from public.pasien p
   where p.no_rm like 'RM-' || v_tahun || '-%';

  new.no_rm := 'RM-' || v_tahun || '-'
    || lpad(v_urutan::text, greatest(4, length(v_urutan::text)), '0');
  return new;
end;
$$;

create trigger pasien_set_no_rm
  before insert on public.pasien
  for each row execute function public.set_no_rm();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger kasus_psa_touch_updated_at
  before update on public.kasus_psa
  for each row execute function public.touch_updated_at();

-- Riwayat append-only (NFR-REL-03, FSD §10.5). Berlaku untuk semua peran, termasuk service role:
-- - UPDATE hanya boleh mengubah tindakan_dikonfirmasi, dan hanya dari null/false ke true.
-- - DELETE selalu ditolak.
-- TRUNCATE tidak memicu trigger baris; reset data demo (FSD §4.4) memakai TRUNCATE lewat service role.
create function public.riwayat_guard()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'DELETE' then
    raise exception using
      message = 'Riwayat perawatan tidak boleh dihapus.',
      errcode = '42501',
      hint = 'spk_psa';
  end if;

  if (to_jsonb(new) - 'tindakan_dikonfirmasi') is distinct from (to_jsonb(old) - 'tindakan_dikonfirmasi') then
    raise exception using
      message = 'Riwayat perawatan tidak boleh diubah. Yang boleh diubah hanya konfirmasi tindakan.',
      errcode = '42501',
      hint = 'spk_psa';
  end if;

  if new.tindakan_dikonfirmasi is distinct from old.tindakan_dikonfirmasi
     and not (new.tindakan_dikonfirmasi is true and old.tindakan_dikonfirmasi is not true) then
    raise exception using
      message = 'Konfirmasi tindakan tidak bisa dibatalkan.',
      errcode = '42501',
      hint = 'spk_psa';
  end if;

  return new;
end;
$$;

create trigger riwayat_entry_guard_update
  before update on public.riwayat_entry
  for each row execute function public.riwayat_guard();

create trigger riwayat_entry_guard_delete
  before delete on public.riwayat_entry
  for each row execute function public.riwayat_guard();

-- Fungsi trigger tidak untuk dipanggil langsung.
revoke execute on function public.set_no_rm() from public, anon, authenticated;
revoke execute on function public.touch_updated_at() from public, anon, authenticated;
revoke execute on function public.riwayat_guard() from public, anon, authenticated;
