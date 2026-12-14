-- 0006_pindah_dokter_selesai.sql — BR-06 baru (review desain 2026-12-14, prompt 17).
--
-- Pasien berstatus berhasil atau gagal tidak dapat dipindahkan. Pasien gagal yang sudah memulai
-- siklus baru kembali berstatus dalam perawatan (kasus aktif), sehingga boleh dipindahkan lagi.
-- Status pasien diturunkan dari kasus_psa.status (view v_pasien, FSD §9.3), jadi yang dicek adalah
-- kasus pasien itu. Pasien tanpa kasus (baru) tetap boleh dipindahkan.
--
-- Penolakan mengikuti pola 0004_rpc.sql (errcode P0001, hint 'spk_psa') dengan teks MSG-52.
-- detail = 'MSG-52' adalah id pesan katalog FSD §11; src/lib/errors.ts memetakannya ke
-- konstanta MSG_52 supaya UI bisa menutup dialog tanpa membandingkan teks.
--
-- Hanya badan fungsi yang berubah. CREATE OR REPLACE mempertahankan pemilik dan hak eksekusi
-- dari 0004_rpc.sql (authenticated dan service_role; tidak untuk public dan anon).

create or replace function public.pindah_dokter(p_pasien_id uuid, p_dokter_baru uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_pasien public.pasien;
  v_status_kasus public.status_kasus;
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

  -- BR-06. FOR SHARE menunggu simpan_langkah / mulai_siklus_baru yang sedang mengubah kasus ini
  -- (keduanya mengunci kasus FOR UPDATE), jadi status yang dicek adalah status terbaru.
  -- Tanpa kasus (pasien baru), v_status_kasus null dan pemindahan diizinkan.
  select k.status into v_status_kasus
  from public.kasus_psa k
  where k.pasien_id = p_pasien_id
  for share;

  if v_status_kasus in ('berhasil', 'gagal') then
    raise exception using
      message = 'Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan.',
      detail = 'MSG-52',
      errcode = 'P0001',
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

comment on function public.pindah_dokter(uuid, uuid) is
  'Resepsionis memindahkan pasien ke dokter lain (FSD §5.3). Pasien berhasil/gagal ditolak (BR-06, MSG-52).';
