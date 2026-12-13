// Logika tampilan dashboard dokter (FSD §6): pengelompokan pasien per tab, urutan, tab default,
// dan sapaan. Fungsi murni; status pasien sudah dihitung view v_pasien (FSD §9.3).
import type { PasienDashboard } from '@/lib/db/pasien';

export type TabDashboard = 'baru' | 'dalam_perawatan' | 'menunggu_kontrol' | 'selesai';

/** Urutan tab dan kartu ringkasan (FSD §6.1–6.2). */
export const TAB_DASHBOARD: readonly TabDashboard[] = [
  'baru',
  'dalam_perawatan',
  'menunggu_kontrol',
  'selesai',
];

export const LABEL_TAB: Record<TabDashboard, string> = {
  baru: 'Pasien baru',
  dalam_perawatan: 'Dalam perawatan',
  menunggu_kontrol: 'Menunggu kontrol',
  selesai: 'Selesai',
};

export type KelompokPasien = Record<TabDashboard, PasienDashboard[]>;

function waktu(iso: string | null | undefined): number {
  return iso ? Date.parse(iso) : Number.NaN;
}

/** Urut naik; nilai kosong di akhir. */
function naik(a: number, b: number): number {
  if (Number.isNaN(a)) return Number.isNaN(b) ? 0 : 1;
  if (Number.isNaN(b)) return -1;
  return a - b;
}

/** Urut turun; nilai kosong di akhir. */
function turun(a: number, b: number): number {
  return naik(-a, -b);
}

/**
 * Kelompokkan pasien per tab dan urutkan sesuai FSD §6.2:
 * Pasien baru terlama dulu, Dalam perawatan terakhir diperbarui terbaru dulu,
 * Menunggu kontrol jadwal terdekat dulu, Selesai (berhasil/gagal) selesai terbaru dulu.
 */
export function kelompokkanPasien(rows: readonly PasienDashboard[]): KelompokPasien {
  const k: KelompokPasien = { baru: [], dalam_perawatan: [], menunggu_kontrol: [], selesai: [] };
  for (const p of rows) {
    if (p.status === 'berhasil' || p.status === 'gagal') k.selesai.push(p);
    else k[p.status].push(p);
  }
  k.baru.sort((a, b) => naik(waktu(a.created_at), waktu(b.created_at)));
  k.dalam_perawatan.sort((a, b) =>
    turun(
      waktu(a.langkah_terakhir_at ?? a.kasus_updated_at),
      waktu(b.langkah_terakhir_at ?? b.kasus_updated_at),
    ),
  );
  k.menunggu_kontrol.sort((a, b) => naik(waktu(a.jadwal_kontrol), waktu(b.jadwal_kontrol)));
  k.selesai.sort((a, b) => turun(waktu(a.kasus_selesai), waktu(b.kasus_selesai)));
  return k;
}

/** Tab default: Pasien baru jika ada, jika tidak Dalam perawatan (FSD §6.2). */
export function tabDefault(k: KelompokPasien): TabDashboard {
  return k.baru.length > 0 ? 'baru' : 'dalam_perawatan';
}

/** Nilai `?tab=` yang dikenal, atau null. */
export function bacaTab(nilai: string | null): TabDashboard | null {
  return nilai && (TAB_DASHBOARD as readonly string[]).includes(nilai)
    ? (nilai as TabDashboard)
    : null;
}

/** Bagian hari dari jam lokal (0–23): pagi 04–10, siang 11–14, sore 15–17, malam 18–03. */
export function waktuSapaan(jam: number): 'pagi' | 'siang' | 'sore' | 'malam' {
  if (jam >= 4 && jam < 11) return 'pagi';
  if (jam >= 11 && jam < 15) return 'siang';
  if (jam >= 15 && jam < 18) return 'sore';
  return 'malam';
}

/**
 * Nama di sapaan: gelar "drg." + nama depan ("drg. Andi Wijaya" → "drg. Andi"), atau nama depan
 * saja jika tanpa gelar (Figma 9:1150 "Selamat pagi, drg. Andi").
 */
export function namaSapaan(nama: string): string {
  const kata = nama.trim().split(/\s+/);
  if (kata[0]?.toLowerCase() === 'drg.' && kata[1]) return `${kata[0]} ${kata[1]}`;
  return kata[0] ?? '';
}

/** Inisial avatar: huruf pertama dua kata pertama ("Siti Rahmawati" → "SR"). */
export function inisial(nama: string): string {
  return nama
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((k) => k.charAt(0).toUpperCase())
    .join('');
}

/** Jumlah pasien yang masih perlu ditangani (semua selain Selesai), untuk subjudul sapaan. */
export function jumlahPerluDitangani(k: KelompokPasien): number {
  return k.baru.length + k.dalam_perawatan.length + k.menunggu_kontrol.length;
}
