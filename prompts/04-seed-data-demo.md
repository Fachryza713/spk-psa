# Prompt 04 — Seed data demo (akun dan pasien contoh)

```
Fitur: data demo di Supabase.
Prasyarat: prompt 02 dan 03 selesai.

## Baca dulu
- docs/PRD.md §5 (akun demo)
- docs/FSD.md §10.7 (data seed 5 pasien) dan §7.6
- src/engine/inference.ts (pakai evaluate, applyEffects, buildEntry)

## Konsep
Login memakai username, tetapi Supabase Auth butuh email. Pakai email sintetis:
`${username}@spk-psa.local`. Simpan domain ini di satu konstanta USERNAME_EMAIL_DOMAIN di
src/lib/auth-email.ts (dipakai juga di prompt 05 dan 06). Jika Supabase menolak domain .local,
ganti konstanta itu ke domain lain (misal spkpsa.test) dan catat di AGENT.md Keputusan.

Riwayat pasien contoh HARUS dibentuk dengan menjalankan mesin inferensi, bukan ditulis manual,
supaya selalu konsisten dengan aturan R01–R14.

## Kerjakan

1. scripts/generate-seed.ts
   - Menjalankan skenario FSD §10.7 lewat evaluate()/applyEffects()/buildEntry().
   - Menyimpan hasil ke supabase/functions/_shared/seed-data.json. Tanggal disimpan sebagai
     offset relatif (contoh: "dayOffset": -10, "minuteOffset": 5), bukan tanggal absolut,
     supaya data selalu terlihat baru saat dimuat.
   - Isi: 4 akun (admin, resepsionis, drg.andi, drg.sinta — nama, password, role), 5 pasien,
     kasus, dan riwayat beserta nomor kunjungan.

2. supabase/functions/_shared/seed.ts
   - Fungsi seedDemo(adminClient, seedData) yang dipakai bersama oleh skrip Node dan Edge Function reset-demo.
     File ini tidak boleh meng-import paket apa pun (Node dan Deno memakai cara import berbeda);
     client Supabase dan isi seed-data.json diterima lewat parameter.
   - Urutan: hapus data (riwayat_entry, log_pindah_dokter, kasus_psa, pasien), hapus semua
     auth user, buat 4 auth user dengan auth.admin.createUser({ email, password, email_confirm: true }),
     insert profiles, insert pasien (created_by = resepsionis), insert kasus dan riwayat dengan
     tanggal = now + offset.
   - Karena trigger riwayat_guard menolak DELETE, buat fungsi SQL reset_demo_data() SECURITY DEFINER
     yang hanya bisa dipanggil service_role (REVOKE dari anon dan authenticated), yang menonaktifkan
     trigger sementara lalu TRUNCATE tabel data. Buat lewat migration baru 0005_reset_demo.sql.

3. scripts/seed.ts (npm run seed)
   - Membaca SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY dari .env.local (bukan variabel VITE_).
   - Memanggil seedDemo. Mencetak daftar akun dan pasien yang dibuat.

## Jangan
- Jangan menaruh service role key di folder src/ atau di variabel berawalan VITE_.
- Jangan membuat UI reset di prompt ini (itu prompt 06).

## Selesai jika
- [ ] npm run seed sukses dan bisa dijalankan berulang kali (idempoten).
- [ ] Di Supabase: 4 user, 5 pasien; status di v_pasien = baru, dalam_perawatan, menunggu_kontrol,
      berhasil, gagal sesuai FSD §10.7.
- [ ] Riwayat Siti Rahmawati berisi 2 kunjungan dengan T02, T03, dan T04.
- [ ] Ada test kecil yang memastikan seed-data.json bisa dibangun ulang dan cocok dengan aturan.

Di akhir, tampilkan tabel akun demo dan tabel pasien + status.
Pesan commit: "feat(seed): data demo dari mesin inferensi"
```
