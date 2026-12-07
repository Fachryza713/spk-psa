# Prompt 16 (opsional) — Deploy ke Vercel

```
Fitur: deploy aplikasi supaya bisa dibuka dosen dan teman kelompok.
Prasyarat: prompt 14 selesai.

## Kerjakan
1. Tambah vercel.json dengan rewrite semua path ke /index.html (SPA dengan React Router).
2. Pastikan hanya VITE_SUPABASE_URL dan VITE_SUPABASE_ANON_KEY yang dipakai di frontend.
   Periksa bundle hasil build: tidak boleh ada service role key.
3. Di Supabase Auth → URL Configuration: set Site URL ke domain Vercel.
4. Atur CORS Edge Functions admin-users dan reset-demo untuk domain Vercel.
5. Tulis langkah deploy di README: hubungkan repo GitHub ke Vercel, isi environment variables,
   deploy, jalankan npm run seed sekali dari lokal.
6. Setelah deploy, jalankan ulang skenario demo USER-WORKFLOW §10 di URL produksi dan catat hasilnya
   di docs/QA-REPORT.md bagian "Produksi".

## Jangan
- Jangan meng-commit file .env apa pun.

## Selesai jika
- [ ] Aplikasi bisa dibuka di URL Vercel, login dengan akun demo berhasil.
- [ ] Refresh di route dalam (misal /dokter/pasien/xxx/perawatan) tidak 404.
- [ ] Reset data demo bekerja di produksi.

Pesan commit: "chore: konfigurasi deploy vercel"
```
