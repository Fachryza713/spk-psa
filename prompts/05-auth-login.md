# Prompt 05 — Login multi-level dan guard peran

```
Fitur: autentikasi dan otorisasi.
Prasyarat: prompt 01, 02, 04 selesai (komponen UI, database, akun demo ada).

## Baca dulu
- docs/FSD.md §2.1 (route dan guard), §2.2, §3 (login, logout, 403), §11 MSG-01..06
- docs/SRS.md FR-AUTH-01..08
- docs/UI-UX-DESIGN-SYSTEM.md §A6.1 (wireframe login)
- docs/figma-map.md → frame login dan 403 (Web)

## Figma
Ambil frame Login dan (jika ada) 403 dengan get_design_context + get_screenshot. Bangun persis
sesuai frame, memakai komponen dari src/components/ui.

## Kerjakan

1. src/lib/auth-email.ts: usernameToEmail(username) memakai USERNAME_EMAIL_DOMAIN (prompt 04).
2. src/features/auth/AuthProvider.tsx
   - Menyimpan session Supabase (onAuthStateChange) dan profile (profiles: id, nama, username, role).
   - Ekspos useAuth(): { user, profile, role, loading, login(username, password), logout() }.
   - Sesi bertahan setelah refresh (FR-AUTH-07, bawaan Supabase).
3. Halaman /login
   - Field username dan password (tombol tampil/sembunyi), validasi MSG-01/MSG-02.
   - Gagal login (username tidak ada ATAU password salah) → banner MSG-03, kosongkan password,
     fokus ke password. Jangan bocorkan mana yang salah (BR-01).
   - Kotak "Akun demo" (4 akun, hanya saat VITE_SHOW_DEMO_ACCOUNTS=true, default true): klik baris
     mengisi field dan fokus ke tombol Masuk.
   - Berhasil → halaman awal peran atau ?redirect jika diizinkan untuk peran itu.
   - Sudah login lalu membuka /login → halaman awal peran.
4. src/components/layout/RequireRole.tsx sesuai pseudocode FSD §2.1. Untuk route dengan :id pasien,
   cek pasien lewat query v_pasien (RLS sudah membatasi dokter; jika tidak ditemukan → /dokter +
   toast MSG-40).
5. Router lengkap sesuai FSD §2.1. Halaman fitur yang belum dibuat diisi placeholder
   "Segera dibangun (prompt NN)" di dalam AppShell, supaya navigasi bisa dites.
6. Logout di Sidebar: dialog MSG-04 → signOut → /login + toast MSG-05.
7. Halaman /403 (MSG-06) dan route * (redirect).
8. Topbar menampilkan nama dan badge peran dari profile.

## Test
- Login dengan keempat akun demo membuka halaman awal yang benar.
- Login salah menampilkan MSG-03.
- Resepsionis membuka /admin/users → /403.
- Belum login membuka /dokter → /login?redirect=/dokter.
(Gunakan mock Supabase client di test.)

## Jangan
- Jangan mengizinkan pendaftaran mandiri (sign up). Matikan "Enable email signups" di
  Supabase Auth settings dan tulis langkahnya di README.

## Selesai jika
- [ ] Kriteria penerimaan PRD §12 nomor 1 terpenuhi.
- [ ] Refresh halaman tidak mengeluarkan user.
- [ ] Tampilan login cocok dengan Figma.
- [ ] npm run build, lint, typecheck, test lulus.

Pesan commit: "feat(auth): login username, guard peran, 403"
```
