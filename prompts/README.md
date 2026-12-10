# Prompt pembangunan SPK PSA (per fitur)

Kumpulan prompt untuk coding agent (Claude Code, Cursor, Codex, dll.) supaya web SPK PSA dibangun **satu fitur per prompt**. Kalau ada masalah, kamu tahu persis fitur mana yang rusak dan bisa rollback ke commit sebelumnya.

## Sumber yang dipakai agent

| Sumber | Untuk apa |
|---|---|
| Figma `SPK PSA — Desain Antarmuka (Web & Mobile)` | Tampilan layar (layout, warna, komponen). Sumber utama visual. |
| `docs/PRD.md` | Tujuan, kriteria penerimaan |
| `docs/SRS.md` | Kebutuhan ber-ID (FR/NFR), basis pengetahuan |
| `docs/FSD.md` | Perilaku detail, validasi, aturan bisnis, pesan |
| `docs/USER-WORKFLOW.md` | Alur per peran, diagram |
| `docs/UI-UX-DESIGN-SYSTEM.md` + `docs/DESIGN.md` | Token, komponen, aksesibilitas |
| `AGENT.md` | Aturan kerja agent |

Link Figma:
https://www.figma.com/design/TeQRaFNm3G2NjqFpUJBojx/SPK-PSA-%E2%80%94-Desain-Antarmuka--Web---Mobile-?node-id=5-51

## Persiapan (sekali saja)

1. **Buat folder proyek di luar OneDrive**, misalnya `C:\dev\spk-psa`. `node_modules` di folder OneDrive bikin sinkronisasi lambat dan sering error.
2. Buat folder `docs/` di dalamnya, lalu salin 6 file ini ke sana: `PRD.md`, `SRS.md`, `FSD.md`, `USER-WORKFLOW.md`, `UI-UX-DESIGN-SYSTEM.md`, `DESIGN.md`. Salin `AGENT.md` ke root proyek.
3. **Hubungkan Figma MCP** di coding agent kamu, supaya agent bisa membaca frame langsung.
   - Claude Code: `claude mcp add --transport http figma https://mcp.figma.com/mcp`, lalu login saat diminta. Alternatifnya, nyalakan Dev Mode MCP server di aplikasi Figma desktop.
   - Kalau Figma MCP tidak bisa dipakai, export setiap frame Web sebagai PNG ke `docs/figma/` dengan nama yang jelas, misalnya `login.png` atau `dokter-perawatan.png`. Prompt sudah menangani kondisi ini.
4. Buat proyek di https://supabase.com (gratis). Siapkan **Project URL**, **anon key**, dan **service_role key** dari Settings → API.
5. Install Supabase CLI: `npm i -g supabase` (atau `scoop install supabase` di Windows).
6. `git init` di folder proyek.

## Cara pakai

1. Jalankan prompt **berurutan**, satu prompt per sesi atau per chat baru.
2. Setelah agent selesai, cek bagian **"Selesai jika"** di prompt itu. Coba manual di browser.
3. Kalau sudah oke, commit dengan pesan yang tertulis di akhir prompt. Commit ini titik aman untuk rollback.
4. Kalau ada masalah, pakai **template perbaikan** di bawah. Jangan lanjut ke prompt berikutnya sebelum fitur sekarang beres.

| No | File | Fitur | Bergantung pada |
|---|---|---|---|
| 00 | `00-setup-proyek.md` | Scaffold, aturan kerja, peta Figma | — |
| 01 | `01-design-system.md` | Token, komponen UI dasar, layout | 00 |
| 02 | `02-database-supabase.md` | Skema, RLS, RPC, tipe | 00 |
| 03 | `03-mesin-inferensi.md` | Basis pengetahuan + forward chaining + test | 00 |
| 04 | `04-seed-data-demo.md` | Akun demo + 5 pasien contoh | 02, 03 |
| 05 | `05-auth-login.md` | Login username, guard peran, 403 | 01, 02, 04 |
| 06 | `06-admin-manajemen-user.md` | Tambah/hapus user, reset demo | 05 |
| 07 | `07-resepsionis-pasien.md` | Data pasien, daftar, pindah dokter | 05 |
| 08 | `08-dokter-dashboard.md` | Dashboard 4 tab | 05, 07 |
| 09 | `09-perawatan-inti.md` | Pemeriksaan + rekomendasi (inti SPK) | 03, 08 |
| 10 | `10-perawatan-kunjungan-kontrol.md` | Multikunjungan, jadwal kontrol, akhiri kunjungan | 09 |
| 11 | `11-rekam-medis.md` | Timeline riwayat, cetak | 09 |
| 12 | `12-hasil-akhir.md` | Berhasil/gagal, siklus baru | 10 |
| 13 | `13-pohon-keputusan.md` | Diagram pohon + jalur pasien | 03 |
| 14 | `14-tentang-dan-qa.md` | Halaman Tentang, polish, uji penerimaan | semua |
| 15 | `15-responsive-mobile.md` | (Opsional) Tampilan mobile dari frame Mobile Figma | 14 |
| 16 | `16-deploy.md` | (Opsional) Deploy ke Vercel | 14 |

Alternatif: `MASTER-bangun-web.md` menjalankan prompt 01–14 sekaligus dalam satu sesi, dengan commit per fitur dan titik berhenti wajib.

## Template perbaikan

Salin, isi bagian dalam kurung siku, lalu kirim ke agent:

```
Ada masalah di fitur [nomor & nama fitur, contoh: 09 Perawatan inti].

Yang saya lakukan:
[langkah, contoh: login drg.andi → pasien Budi → P03 pilih Positif → Simpan hasil]

Yang terjadi:
[contoh: kartu rekomendasi tidak muncul, console error "..."]

Yang seharusnya:
[contoh: muncul T03 dengan aturan R06, lihat FSD §7.5]

Aturan perbaikan:
- Cari akar masalah dulu, jelaskan penyebabnya sebelum mengubah kode.
- Ubah seminimal mungkin dan hanya di file yang terkait fitur ini.
- Jangan ubah skema database kecuali penyebabnya memang di sana. Kalau perlu, buat migration baru, jangan edit migration lama.
- Tambahkan test yang gagal sebelum perbaikan dan lulus sesudahnya, kalau bagian itu bisa dites.
- Jalankan npm run build, npm run lint, dan npm run test, lalu laporkan hasilnya.
```

## Template ubah tampilan sesuai Figma

```
Layar [nama layar] belum sesuai Figma frame [nama frame / node-id].
Bandingkan screenshot Figma dengan halaman yang sekarang, lalu daftar perbedaannya dulu.
Setelah itu perbaiki hanya tampilan (JSX/kelas Tailwind), tanpa mengubah logika atau query.
```
