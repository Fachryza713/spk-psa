-- 0002_views.sql — View baca untuk daftar pasien.
--
-- security_invoker = on: view memakai RLS tabel dasar sesuai user yang membaca,
-- jadi dokter tetap hanya melihat pasiennya sendiri.

-- Pasien + nama dokter + status turunan (FSD §9.3) + ringkasan kasus + langkah terakhir.
-- Kolom kasus dan langkah terakhir bernilai null jika kasus belum ada atau tidak boleh dibaca
-- peran itu (resepsionis tidak membaca riwayat_entry, jadi langkah terakhirnya selalu null).
create view public.v_pasien
with (security_invoker = on)
as
select
  p.id,
  p.no_rm,
  p.nama,
  p.tgl_lahir,
  date_part('year', age((now() at time zone 'Asia/Jakarta')::date, p.tgl_lahir))::int as umur,
  p.jenis_kelamin,
  p.telepon,
  p.alamat,
  p.keluhan,
  p.gigi,
  p.dokter_id,
  d.nama as dokter_nama,
  p.created_by,
  p.created_at,
  case
    when k.id is null or k.jumlah_langkah = 0 then 'baru'
    when k.status in ('berhasil', 'gagal') then k.status::text
    when k.current_node in ('P06', 'P07') then 'menunggu_kontrol'
    else 'dalam_perawatan'
  end as status,
  k.id as kasus_id,
  k.status as kasus_status,
  k.current_node,
  k.siklus,
  k.jalur,
  k.kunjungan_ke,
  k.kunjungan_terbuka,
  k.jadwal_kontrol,
  k.jumlah_langkah,
  k.mulai as kasus_mulai,
  k.updated_at as kasus_updated_at,
  k.selesai as kasus_selesai,
  l.node_id as langkah_terakhir_node_id,
  l.tindakan_id as langkah_terakhir_tindakan_id,
  l.created_at as langkah_terakhir_at
from public.pasien p
left join public.profiles d on d.id = p.dokter_id
left join public.kasus_psa k on k.pasien_id = p.id
left join lateral (
  select r.node_id, r.tindakan_id, r.created_at
  from public.riwayat_entry r
  where r.kasus_id = k.id
  order by r.created_at desc, r.id desc
  limit 1
) l on true;

comment on view public.v_pasien is
  'Pasien + nama dokter + status turunan (FSD §9.3): baru | dalam_perawatan | menunggu_kontrol | berhasil | gagal.';
