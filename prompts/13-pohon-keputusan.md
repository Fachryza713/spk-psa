# Prompt 13 — Visualisasi pohon keputusan

```
Fitur: halaman pohon keputusan dengan sorotan jalur pasien.
Prasyarat: prompt 03 selesai (dan 09 untuk sorotan jalur pasien).

## Baca dulu
- docs/DESIGN.md §5.7, docs/UI-UX-DESIGN-SYSTEM.md §A6.9
- docs/SRS.md FR-PHN-01..03
- docs/USER-WORKFLOW.md §6 (diagram Mermaid pohon keputusan = acuan susunan dan warna)
- docs/figma-map.md → frame Pohon keputusan (Web), jika ada

## Kerjakan

1. src/knowledge/tree-layout.ts: posisi x/y manual setiap node P01–P07, setiap daun tindakan
   (T03 muncul dua kali: dari P03 dan P04, T05 dua kali: dari P06 dan P07), node jadwal kontrol,
   dan node akhir. Susunan top-down seperti diagram di USER-WORKFLOW §6.
2. src/features/pohon/buildGraph.ts: membangun nodes dan edges React Flow DARI RULES dan NODES
   (bukan daftar manual), memakai tree-layout hanya untuk posisi. Label edge = label hasil + ID aturan.
   Edge loop (T → P yang sama) memakai tipe smoothstep/kurva di sisi kanan. Test: jumlah edge sesuai
   jumlah aturan + edge kembali.
3. Route /pohon-keputusan (semua peran)
   - Canvas @xyflow/react: zoom, geser, fit view, tanpa drag node, tanpa edit.
   - Gaya node: P = teal (primary-soft/primary-strong), T = amber, berhasil = hijau, gagal = merah,
     jadwal kontrol = biru. Pakai token, bukan hex.
   - Panel kanan yang bisa dilipat: tabel R01–R14 (ID, describeRule, lanjut ke).
   - Klik node P → tampilkan nama dan petunjuk di panel.
4. Sorotan jalur pasien: /pohon-keputusan?pasien=:id (link dari HeaderPasien dan rekam medis,
   hanya untuk dokter pemilik). Ambil riwayat pasien, sorot node dan edge yang pernah dilalui
   (siklus aktif, bisa diganti lewat select siklus), lainnya opacity 35%. Tombol "Tutup sorotan".
5. Alternatif teks untuk aksesibilitas: tombol "Tampilkan sebagai daftar" yang menampilkan aturan
   dalam bentuk daftar bertingkat.

## Selesai jika
- [ ] Diagram cocok dengan pohon di USER-WORKFLOW §6.
- [ ] Mengubah satu aturan di psa-tree.ts otomatis mengubah diagram (cek lalu kembalikan).
- [ ] Sorotan jalur pasien Siti menunjukkan loop P02 dan P03.
- [ ] Build, lint, typecheck, test lulus.

Pesan commit: "feat(pohon): visualisasi pohon keputusan"
```
