# Prompt 15 (opsional) — Tampilan mobile dari frame Mobile Figma

```
Fitur: membuat web responsif mengikuti frame Mobile di Figma.
Prasyarat: prompt 14 selesai.

## Baca dulu
- docs/figma-map.md → semua frame Mobile
- docs/UI-UX-DESIGN-SYSTEM.md §B4 (layout dan breakpoint)

## Figma
Ambil setiap frame Mobile dengan get_design_context + get_screenshot. Pasangkan dengan layar Web
yang sama (lihat figma-map.md).

## Kerjakan
1. Tambah breakpoint di bawah 1024 px sesuai frame Mobile. Jika Figma memakai bottom navigation atau
   drawer untuk menu, ikuti itu; jika tidak, pakai drawer dari tombol menu di topbar.
2. Sesuaikan per layar: tabel menjadi daftar kartu, halaman perawatan menjadi satu kolom (stepper
   jadi bar progres horizontal yang bisa dibuka), sheet menjadi layar penuh, dialog lebar penuh
   dengan margin 16 px.
3. Hapus pesan "Gunakan layar minimal 1024 px" (UI-UX-DESIGN-SYSTEM §B4.3) dan perbarui bagian itu
   di dokumen, juga SRS UI-05 dan §2.4.
4. Target klik minimal 44 × 44 px di layar sentuh.
5. Jangan mengubah logika, query, atau RPC.

## Selesai jika
- [ ] Semua layar bisa dipakai di lebar 375 px tanpa scroll horizontal.
- [ ] Tampilan cocok dengan frame Mobile Figma.
- [ ] Tampilan desktop tidak berubah (bandingkan screenshot sebelum/sesudah).
- [ ] Build, lint, typecheck, test lulus.

Pesan commit: "feat(ui): tampilan mobile responsif"
```
