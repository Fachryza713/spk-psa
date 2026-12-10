-- 0004_rpc.sql — Fungsi RPC untuk semua penulisan selain pendaftaran pasien.
--
-- Mesin inferensi berjalan di frontend. RPC tidak menghitung aturan; RPC menyimpan hasil
-- evaluasi secara atomik dan menjaga integritas: tahap yang benar, kepemilikan pasien,
-- dan riwayat append-only.
--
-- Semua RPC: SECURITY DEFINER (menulis tabel yang tertutup untuk klien), search_path kosong,
-- cek peran dan kepemilikan di awal.
-- Kode error (dipetakan di src/lib/errors.ts; semua error buatan sendiri memakai hint 'spk_psa'):
--   42501  peran atau kepemilikan tidak sesuai
--   P0002  data tidak ditemukan
--   P0001  aturan bisnis dilanggar (tahap salah, kasus sudah selesai, dst.)
--   22023  isi parameter tidak lengkap atau tidak valid

-- ---------------------------------------------------------------------------
-- Helper internal (schema private tidak diekspos ke Data API)
-- ---------------------------------------------------------------------------

create schema if not exists private;
revoke all on schema private from public, anon, authenticated;

-- Tolak jika user belum login, profilnya dihapus, atau perannya bukan p_peran.
create function private.pastikan_peran(p_peran public.role_user)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_role public.role_user := public.auth_role();
begin
  if v_role is null then
    raise exception using
      message = 'Sesi tidak valid. Silakan login kembali.',
      errcode = '42501',
      hint = 'spk_psa';
  end if;

  if v_role <> p_peran then
    raise exception using
      message = format('Aksi ini hanya bisa dilakukan oleh %s.', p_peran),
      errcode = '42501',
      hint = 'spk_psa';
  end if;
end;
$$;

-- Tolak jika user bukan dokter, atau pasien bukan pasien dokter itu (NFR-SEC-02).
create function private.pastikan_dokter_pemilik(p_pasien_id uuid)
returns void
language plpgsql
stable
set search_path = ''
as $$
declare
  v_dokter_id uuid;
begin
  perform private.pastikan_peran('dokter');

  select p.dokter_id into v_dokter_id
  from public.pasien p
  where p.id = p_pasien_id;

  if not found then
    raise exception using
      message = 'Pasien tidak ditemukan.',
      errcode = 'P0002',
      hint = 'spk_psa';
  end if;

  if v_dokter_id <> (select auth.uid()) then
    raise exception using
      message = 'Pasien ini bukan pasien Anda.',
      errcode = '42501',
      hint = 'spk_psa';
  end if;
end;
$$;

-- Kunci baris kasus (SELECT ... FOR UPDATE) setelah memastikan dokter pemilik pasiennya.
-- Penguncian membuat dua permintaan bersamaan pada kasus yang sama berjalan bergiliran.
create function private.kunci_kasus(p_kasus_id uuid)
returns public.kasus_psa
language plpgsql
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
begin
  perform private.pastikan_peran('dokter');

  select * into v_kasus
  from public.kasus_psa k
  where k.id = p_kasus_id
  for update;

  if not found then
    raise exception using
      message = 'Data perawatan tidak ditemukan.',
      errcode = 'P0002',
      hint = 'spk_psa';
  end if;

  perform private.pastikan_dokter_pemilik(v_kasus.pasien_id);
  return v_kasus;
end;
$$;

revoke all on all functions in schema private from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 1. mulai_perawatan — FSD §7.6 A1
-- ---------------------------------------------------------------------------

-- Dokter pemilik. Buat kasus jika belum ada; jika sudah ada, kembalikan yang ada.
create function public.mulai_perawatan(p_pasien_id uuid)
returns public.kasus_psa
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
begin
  perform private.pastikan_dokter_pemilik(p_pasien_id);

  insert into public.kasus_psa (pasien_id)
  values (p_pasien_id)
  on conflict (pasien_id) do nothing
  returning * into v_kasus;

  if not found then
    select * into v_kasus
    from public.kasus_psa k
    where k.pasien_id = p_pasien_id;
  end if;

  return v_kasus;
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. buka_kunjungan — FSD §7.6 A2
-- ---------------------------------------------------------------------------

-- Dipanggil saat halaman perawatan dibuka. Jika kunjungan sebelumnya sudah diakhiri,
-- mulai kunjungan berikutnya. Kasus yang sudah selesai tidak diubah.
create function public.buka_kunjungan(p_kasus_id uuid)
returns public.kasus_psa
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
begin
  v_kasus := private.kunci_kasus(p_kasus_id);

  if v_kasus.status = 'aktif' and not v_kasus.kunjungan_terbuka then
    update public.kasus_psa k
       set kunjungan_ke = k.kunjungan_ke + 1,
           kunjungan_terbuka = true
     where k.id = p_kasus_id
    returning * into v_kasus;
  end if;

  return v_kasus;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. simpan_langkah — FSD §7.6 B4–B5
-- ---------------------------------------------------------------------------

-- Satu transaksi: kunci kasus, tambah entri riwayat, terapkan efek ke kasus.
--
-- p_entry: { node_id, perawatan_ke, input, rule_id, tindakan_id?, next_node, catatan? }
--   siklus, kunjungan_ke, pasien_id, dan dokter_id diambil server, bukan dari klien.
--   tindakan_dikonfirmasi diturunkan: false jika ada tindakan, null jika tidak (FSD §7.6 B4).
-- p_patch: kunci yang diizinkan current_node, jalur, jadwal_kontrol, siklus, status, selesai,
--   kunjungan_terbuka. Kunci lain diabaikan. Kunci yang ada dengan nilai null mengosongkan kolom.
--   current_node selalu menjadi next_node entri; jika dikirim, nilainya harus sama.
--   Status berhasil/gagal otomatis mengisi selesai (jika kosong) dan menutup kunjungan.
create function public.simpan_langkah(p_kasus_id uuid, p_entry jsonb, p_patch jsonb default '{}'::jsonb)
returns public.riwayat_entry
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
  v_entry public.riwayat_entry;
  v_patch jsonb := coalesce(p_patch, '{}'::jsonb);
  v_node text := p_entry ->> 'node_id';
  v_next text := p_entry ->> 'next_node';
  v_siklus int;
  v_status public.status_kasus;
begin
  v_kasus := private.kunci_kasus(p_kasus_id);

  if p_entry is null
     or jsonb_typeof(p_entry) <> 'object'
     or not (p_entry ?& array['node_id', 'perawatan_ke', 'input', 'rule_id', 'next_node'])
     or jsonb_typeof(v_patch) <> 'object' then
    raise exception using
      message = 'Data langkah tidak lengkap. Muat ulang halaman lalu coba lagi.',
      errcode = '22023',
      hint = 'spk_psa';
  end if;

  if v_kasus.status <> 'aktif' then
    raise exception using
      message = 'Perawatan pasien ini sudah selesai. Langkah baru tidak bisa disimpan.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  if not v_kasus.kunjungan_terbuka then
    raise exception using
      message = 'Kunjungan ini sudah diakhiri. Muat ulang halaman untuk memulai kunjungan berikutnya.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  -- Mencegah lompat tahap dan klik ganda: entri kedua untuk tahap yang sama ditolak
  -- karena current_node sudah berpindah setelah entri pertama.
  if v_node is distinct from v_kasus.current_node then
    raise exception using
      message = format(
        'Tahap %s tidak sesuai. Pasien sedang di tahap %s. Muat ulang halaman.',
        coalesce(v_node, '-'), v_kasus.current_node),
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  if v_patch ? 'current_node' and (v_patch ->> 'current_node') is distinct from v_next then
    raise exception using
      message = 'Tahap berikutnya tidak sesuai dengan hasil evaluasi.',
      errcode = '22023',
      hint = 'spk_psa';
  end if;

  v_siklus := case when v_patch ? 'siklus' then (v_patch ->> 'siklus')::int else v_kasus.siklus end;
  if v_siklus is null or v_siklus not in (v_kasus.siklus, v_kasus.siklus + 1) then
    raise exception using
      message = 'Siklus hanya boleh bertambah satu.',
      errcode = '22023',
      hint = 'spk_psa';
  end if;

  v_status := case when v_patch ? 'status' then (v_patch ->> 'status')::public.status_kasus else v_kasus.status end;

  insert into public.riwayat_entry (
    kasus_id, pasien_id, siklus, kunjungan_ke, perawatan_ke, node_id, input,
    rule_id, tindakan_id, tindakan_dikonfirmasi, next_node, catatan, dokter_id
  )
  values (
    v_kasus.id,
    v_kasus.pasien_id,
    v_kasus.siklus,
    v_kasus.kunjungan_ke,
    (p_entry ->> 'perawatan_ke')::int,
    v_node::public.node_id,
    p_entry -> 'input',
    p_entry ->> 'rule_id',
    (p_entry ->> 'tindakan_id')::public.tindakan_id,
    case when p_entry ->> 'tindakan_id' is null then null else false end,
    v_next,
    nullif(btrim(p_entry ->> 'catatan'), ''),
    (select auth.uid())
  )
  returning * into v_entry;

  update public.kasus_psa k
     set current_node = v_next,
         jalur = case when v_patch ? 'jalur'
                      then (v_patch ->> 'jalur')::public.jalur_psa
                      else k.jalur end,
         jadwal_kontrol = case when v_patch ? 'jadwal_kontrol'
                               then (v_patch ->> 'jadwal_kontrol')::date
                               else k.jadwal_kontrol end,
         siklus = v_siklus,
         status = v_status,
         selesai = case when v_status = 'aktif' then null
                        else coalesce((v_patch ->> 'selesai')::timestamptz, k.selesai, now()) end,
         kunjungan_terbuka = case when v_status <> 'aktif' then false
                                  when v_patch ? 'kunjungan_terbuka'
                                  then (v_patch ->> 'kunjungan_terbuka')::boolean
                                  else k.kunjungan_terbuka end,
         jumlah_langkah = k.jumlah_langkah + 1
   where k.id = v_kasus.id;

  return v_entry;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. konfirmasi_tindakan — FSD §7.5
-- ---------------------------------------------------------------------------

create function public.konfirmasi_tindakan(p_entry_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_entry public.riwayat_entry;
begin
  perform private.pastikan_peran('dokter');

  select * into v_entry
  from public.riwayat_entry r
  where r.id = p_entry_id;

  if not found then
    raise exception using
      message = 'Langkah perawatan tidak ditemukan.',
      errcode = 'P0002',
      hint = 'spk_psa';
  end if;

  perform private.pastikan_dokter_pemilik(v_entry.pasien_id);

  if v_entry.tindakan_id is null then
    raise exception using
      message = 'Langkah ini tidak punya tindakan untuk dikonfirmasi.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  if v_entry.tindakan_dikonfirmasi then
    return;
  end if;

  update public.riwayat_entry r
     set tindakan_dikonfirmasi = true
   where r.id = p_entry_id;
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. akhiri_kunjungan — FSD §7.7, §7.8
-- ---------------------------------------------------------------------------

create function public.akhiri_kunjungan(p_kasus_id uuid, p_jadwal_kontrol date default null)
returns public.kasus_psa
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
begin
  v_kasus := private.kunci_kasus(p_kasus_id);

  if v_kasus.status <> 'aktif' then
    raise exception using
      message = 'Perawatan pasien ini sudah selesai.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  -- V-10 / MSG-36
  if p_jadwal_kontrol is not null
     and p_jadwal_kontrol < (now() at time zone 'Asia/Jakarta')::date then
    raise exception using
      message = 'Tanggal kontrol tidak boleh sebelum hari ini.',
      errcode = '22023',
      hint = 'spk_psa';
  end if;

  update public.kasus_psa k
     set kunjungan_terbuka = false,
         jadwal_kontrol = coalesce(p_jadwal_kontrol, k.jadwal_kontrol)
   where k.id = p_kasus_id
  returning * into v_kasus;

  -- Dokter dianggap sudah melakukan tindakan sebelum pasien pulang (FSD §7.8).
  update public.riwayat_entry r
     set tindakan_dikonfirmasi = true
   where r.id = (
           select t.id
           from public.riwayat_entry t
           where t.kasus_id = p_kasus_id
           order by t.created_at desc, t.id desc
           limit 1
         )
     and r.tindakan_id is not null
     and r.tindakan_dikonfirmasi = false;

  return v_kasus;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. mulai_siklus_baru — FSD §9.2
-- ---------------------------------------------------------------------------

create function public.mulai_siklus_baru(p_kasus_id uuid)
returns public.kasus_psa
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_kasus public.kasus_psa;
begin
  v_kasus := private.kunci_kasus(p_kasus_id);

  if v_kasus.status <> 'gagal' then
    raise exception using
      message = 'Siklus baru hanya bisa dimulai jika perawatan gagal.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  update public.kasus_psa k
     set siklus = k.siklus + 1,
         status = 'aktif',
         selesai = null,
         current_node = 'P01',
         jalur = null,
         jadwal_kontrol = null,
         kunjungan_terbuka = true
   where k.id = p_kasus_id
  returning * into v_kasus;

  return v_kasus;
end;
$$;

-- ---------------------------------------------------------------------------
-- 7. pindah_dokter — FSD §5.3
-- ---------------------------------------------------------------------------

-- Resepsionis. Kasus dan riwayat tidak diubah; riwayat tetap menyimpan dokter pembuat entri.
create function public.pindah_dokter(p_pasien_id uuid, p_dokter_baru uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pasien public.pasien;
begin
  perform private.pastikan_peran('resepsionis');

  select * into v_pasien
  from public.pasien p
  where p.id = p_pasien_id
  for update;

  if not found then
    raise exception using
      message = 'Pasien tidak ditemukan.',
      errcode = 'P0002',
      hint = 'spk_psa';
  end if;

  if not exists (
    select 1
    from public.profiles d
    where d.id = p_dokter_baru
      and d.role = 'dokter'
      and d.deleted_at is null
  ) then
    raise exception using
      message = 'Dokter tujuan tidak ditemukan atau bukan dokter.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  if p_dokter_baru = v_pasien.dokter_id then
    raise exception using
      message = 'Pasien sudah ditangani dokter ini. Pilih dokter lain.',
      errcode = 'P0001',
      hint = 'spk_psa';
  end if;

  update public.pasien p
     set dokter_id = p_dokter_baru
   where p.id = p_pasien_id;

  insert into public.log_pindah_dokter (pasien_id, dari_dokter_id, ke_dokter_id, oleh_user_id)
  values (p_pasien_id, v_pasien.dokter_id, p_dokter_baru, (select auth.uid()));
end;
$$;

-- ---------------------------------------------------------------------------
-- Hak eksekusi: hanya user yang login. Default privileges Supabase memberi anon EXECUTE,
-- jadi dicabut eksplisit.
-- ---------------------------------------------------------------------------

revoke execute on function
  public.mulai_perawatan(uuid),
  public.buka_kunjungan(uuid),
  public.simpan_langkah(uuid, jsonb, jsonb),
  public.konfirmasi_tindakan(uuid),
  public.akhiri_kunjungan(uuid, date),
  public.mulai_siklus_baru(uuid),
  public.pindah_dokter(uuid, uuid)
from public, anon;

grant execute on function
  public.mulai_perawatan(uuid),
  public.buka_kunjungan(uuid),
  public.simpan_langkah(uuid, jsonb, jsonb),
  public.konfirmasi_tindakan(uuid),
  public.akhiri_kunjungan(uuid, date),
  public.mulai_siklus_baru(uuid),
  public.pindah_dokter(uuid, uuid)
to authenticated, service_role;
