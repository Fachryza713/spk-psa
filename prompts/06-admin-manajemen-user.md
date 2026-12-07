# Prompt 06 — Admin: manajemen user dan reset data demo

```
Fitur: halaman Manajemen user untuk admin, plus Reset data demo.
Prasyarat: prompt 05 selesai.

## Baca dulu
- docs/FSD.md §4 (4.1–4.4), BR-02, BR-03, BR-04, §11 MSG-10..21
- docs/SRS.md FR-USR-01..07
- docs/UI-UX-DESIGN-SYSTEM.md §A6.2, §B10.10 (tabel), §B10.11 (dialog), §B10.12 (sheet), §B11.3
- docs/figma-map.md → frame Manajemen user, Tambah user, dialog hapus (Web)

## Figma
Ambil frame terkait dengan get_design_context + get_screenshot dan ikuti layout-nya.

## Backend: Edge Functions
Membuat dan menghapus akun Supabase Auth butuh service role, jadi lewat Edge Function.

1. supabase/functions/admin-users/index.ts
   - Verifikasi JWT pemanggil, ambil profile-nya; tolak (403) jika role ≠ admin.
   - POST { nama, username, password, role }:
     validasi sama dengan FSD §4.2 (pakai zod di _shared/validation.ts), role hanya dokter/resepsionis
     (BR-02), username unik (MSG-12). Buat auth user (email sintetis, email_confirm: true) lalu insert
     profiles. Jika insert profiles gagal, hapus auth user yang baru dibuat (rollback manual).
   - DELETE { userId }: tolak jika target admin (BR-03) atau dokter yang masih punya pasien
     (BR-04, kembalikan jumlah pasien untuk MSG-17). Lakukan SOFT DELETE: set profiles.deleted_at = now()
     dan blokir login dengan auth.admin.updateUserById(userId, { ban_duration: '876000h' }).
     Auth user tidak dihapus supaya riwayat_entry dan log_pindah_dokter tetap merujuk ke nama dokter.
     Akibatnya username lama tetap terpakai; MSG-12 berlaku juga untuk username akun yang dihapus.
     Catat keputusan ini di AGENT.md Keputusan.
   - Respons error berbentuk { code, message } dengan pesan dari katalog FSD §11.
   - CORS untuk origin aplikasi.
2. supabase/functions/reset-demo/index.ts
   - Hanya admin. Memanggil seedDemo dari _shared/seed.ts dengan seed-data.json.
3. Deploy: `supabase functions deploy admin-users` dan `reset-demo`. Tulis langkahnya di README.

## Frontend
1. Route /admin/users:
   - PageHeader "Manajemen user", subjudul "{n} user terdaftar", tombol "Tambah user".
   - Tabel sesuai FSD §4.1 (kolom Pasien aktif dihitung dari v_pasien untuk dokter; status ≠ berhasil).
     Sembunyikan user dengan deleted_at terisi. Daftar dokter di halaman lain (form pasien, pindah
     dokter) juga harus menyaring deleted_at is null.
     Urutan: admin, dokter, resepsionis, lalu nama A–Z. Password tidak pernah tampil.
   - Tombol hapus disembunyikan untuk admin.
2. Sheet Tambah user: form react-hook-form + zod (skema dibagikan dengan Edge Function jika bisa),
   validasi saat blur dan submit, fokus ke error pertama. Sukses → tutup sheet, toast MSG-16,
   highlight baris baru 2 detik.
3. Hapus: dokter dengan pasien → dialog info MSG-17 tanpa tombol hapus; lainnya dialog MSG-18
   (fokus awal di Batal) → toast MSG-19.
4. Menu sidebar "Reset data demo" → dialog MSG-20 (tombol danger "Reset data") → panggil
   reset-demo → signOut → /login + toast MSG-21.
5. Data lewat TanStack Query; invalidasi query setelah tambah/hapus.

## Jangan
- Jangan memanggil auth.admin dari browser.
- Jangan menambah fitur edit user (tidak ada di FSD).

## Selesai jika
- [ ] PRD §12 kriteria 2: admin menambah resepsionis baru dan akun itu bisa login.
- [ ] Menghapus drg.andi (punya pasien) ditolak dengan MSG-17.
- [ ] Username duplikat menampilkan MSG-12.
- [ ] Reset data demo mengembalikan 4 akun dan 5 pasien.
- [ ] Tampilan cocok dengan Figma. Build, lint, typecheck, test lulus.

Pesan commit: "feat(admin): manajemen user dan reset data demo"
```
