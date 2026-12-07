# Prompt 01 — Design system, komponen UI dasar, dan layout

```
Fitur: design system dan komponen UI dasar SPK PSA.
Prasyarat: prompt 00 selesai.

## Baca dulu
- AGENT.md (terutama aturan prioritas desain)
- docs/figma-map.md
- docs/UI-UX-DESIGN-SYSTEM.md Bagian B (B1–B13) dan §A4 (navigasi)
- docs/DESIGN.md §3 dan §4

## Figma
- Ambil variabel lewat get_variable_defs, dan frame komponen/style guide jika ada di figma-map.md.
- Ambil satu frame layar yang memakai sidebar (misal dashboard dokter) dengan get_design_context
  dan get_screenshot sebagai acuan AppShell.
- Ikuti aturan prioritas desain di AGENT.md jika Figma dan dokumen berbeda.

## Kerjakan

1. Token
   - src/index.css: CSS variables primitive dan semantic (UI-UX-DESIGN-SYSTEM §B9.1), disesuaikan
     dengan variabel Figma. Termasuk @media prefers-reduced-motion dan @media print.
   - tailwind.config.ts sesuai §B9.2.
   - Font Plus Jakarta Sans dan JetBrains Mono (atau font di Figma, jika berbeda).
   - <html lang="id">.

2. Komponen dasar di src/components/ui/ (satu file per komponen, ekspor bernama, prop bertipe):
   Button (primary/secondary/danger/ghost; md/sm/icon), Input, Textarea, Select, Field (label,
   helper, error, aria-describedby), RadioCard + RadioCardGroup (navigasi panah), Segmented,
   CodeChip (P/T/R), StatusBadge (baru/dalam_perawatan/menunggu_kontrol/berhasil/gagal),
   Card, StatCard, Tabs, Table (header sticky, empty row), Dialog (focus trap, Esc, fokus awal
   di Batal untuk varian danger), Sheet (kanan 420 px), Toast + ToastProvider + useToast
   (maks 3, role status/alert), Banner, EmptyState, Tooltip, Spinner kecil (untuk loading data
   dari Supabase).
   Spesifikasi tiap komponen: UI-UX-DESIGN-SYSTEM §B10.1–B10.15 dan §B10.20.
   Gunakan Radix UI primitives (@radix-ui/react-dialog, react-tabs, react-tooltip,
   react-radio-group) untuk aksesibilitas, dengan styling sendiri. Jangan install library
   komponen besar (MUI, Ant, Chakra).

3. Layout di src/components/layout/:
   - AppShell: Sidebar + Topbar (breadcrumb, nama user) + area konten (max 1200 px) + footer disclaimer
     "Prototype untuk keperluan akademik. Bukan alat bantu klinis yang tervalidasi."
   - Sidebar: menu per peran sesuai §A4 (terima prop role dan daftar menu), mode ikon saja di
     1024–1279 px, badge peran dan tombol Keluar di bawah (handler logout diisi di prompt 05).
   - PageHeader: judul, subjudul, slot aksi (§B11.4).

4. Halaman /_ui (hanya saat import.meta.env.DEV) yang menampilkan semua komponen dan
   varian/state-nya, termasuk AppShell contoh dengan menu dokter. Halaman ini dipakai untuk
   membandingkan dengan Figma.

5. Test ringan (Testing Library): RadioCardGroup bisa dipilih dengan panah, Dialog menutup
   dengan Esc, Field menampilkan pesan error dan aria-invalid.

## Jangan
- Jangan membuat halaman fitur atau memanggil Supabase.
- Jangan memakai hex langsung di komponen. Pakai kelas Tailwind dari token.

## Selesai jika
- [ ] /_ui menampilkan semua komponen. Visualnya cocok dengan Figma (sebutkan perbedaan yang sengaja dipertahankan).
- [ ] Semua elemen interaktif bisa dijangkau Tab dan fokus terlihat.
- [ ] Pasangan warna teks/latar memenuhi tabel UI-UX-DESIGN-SYSTEM §B2.4.
- [ ] npm run build, lint, typecheck, test lulus.

Di akhir, tampilkan daftar komponen dan perbedaan dengan Figma (jika ada).
Pesan commit: "feat(ui): design system, komponen dasar, layout"
```
