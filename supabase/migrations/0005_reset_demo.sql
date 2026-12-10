-- 0005_reset_demo.sql — Pengosongan data untuk seed dan reset data demo (FSD §4.4).
--
-- riwayat_guard menolak DELETE baris riwayat_entry. TRUNCATE tidak memicu trigger baris
-- (BEFORE DELETE), jadi trigger tidak perlu dinonaktifkan dan tetap aktif untuk semua akses lain.
-- Hanya service role yang boleh memanggil fungsi ini (skrip seed dan Edge Function reset-demo).

create function public.reset_demo_data()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  truncate table
    public.riwayat_entry,
    public.log_pindah_dokter,
    public.kasus_psa,
    public.pasien;
end;
$$;

comment on function public.reset_demo_data() is
  'Kosongkan pasien, kasus, riwayat, dan log pindah dokter. Hanya untuk service role (seed/reset demo).';

revoke execute on function public.reset_demo_data() from public, anon, authenticated;
grant execute on function public.reset_demo_data() to service_role;
