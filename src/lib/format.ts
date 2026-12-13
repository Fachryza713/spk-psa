// Format tampilan tanggal (date-fns, locale id). Format mengikuti FSD §1.
import {
  differenceInCalendarDays,
  format,
  formatDistanceStrict,
  isSameDay,
  parseISO,
  startOfDay,
} from 'date-fns';
import { id } from 'date-fns/locale';

/**
 * Teks ISO → Date. Tanggal tanpa jam (`yyyy-MM-dd`, misal jadwal kontrol) dibaca sebagai
 * tengah malam waktu perangkat, bukan UTC, supaya harinya tidak bergeser.
 */
function baca(iso: string): Date {
  return parseISO(iso);
}

/** Tanggal singkat, misal "1 Des 2026" (kolom Dibuat, Figma 7:254). */
export function formatTanggalSingkat(iso: string): string {
  return format(baca(iso), 'd MMM yyyy', { locale: id });
}

/** Jam entri rekam medis, misal "09.10" (A6.7). */
export function formatJam(iso: string): string {
  return format(baca(iso), 'HH.mm');
}

/** Hari dan tanggal lengkap, misal "Senin, 7 Desember 2026" (sapaan dashboard, Figma 9:1150). */
export function formatTanggalPanjang(d: Date): string {
  return format(d, 'EEEE, d MMMM yyyy', { locale: id });
}

/** Nama hari dari tanggal `yyyy-MM-dd`, misal "Senin" (kartu jadwal kontrol, A6.6). */
export function formatHari(tanggal: string): string {
  return format(baca(tanggal), 'EEEE', { locale: id });
}

/** Tanggal `yyyy-MM-dd` di zona perangkat, untuk input date dan perbandingan V-10. */
export function tanggalIso(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/** Kolom Terdaftar (Figma 8:645): "Hari ini" atau tanggal singkat. */
export function formatTerdaftar(iso: string, now: Date = new Date()): string {
  return isSameDay(baca(iso), now) ? 'Hari ini' : formatTanggalSingkat(iso);
}

/**
 * Waktu lampau relatif (FSD §1), misal "baru saja", "2 jam lalu", "3 hari lalu", "2 bulan lalu".
 * Hari dihitung per tanggal kalender: kemarin pukul 23.00 tetap "1 hari lalu".
 */
export function formatRelatif(iso: string, now: Date = new Date()): string {
  const waktu = baca(iso);
  const hari = differenceInCalendarDays(now, waktu);
  if (hari <= 0) {
    if (now.getTime() - waktu.getTime() < 60_000) return 'baru saja';
    return `${formatDistanceStrict(waktu, now, { locale: id })} lalu`;
  }
  if (hari < 30) return `${hari} hari lalu`;
  return `${formatDistanceStrict(startOfDay(waktu), startOfDay(now), { locale: id })} lalu`;
}

/** Selisih hari kalender `tanggal` (yyyy-MM-dd) dari hari ini: positif = masa depan. */
export function selisihHari(tanggal: string, now: Date = new Date()): number {
  return differenceInCalendarDays(baca(tanggal), now);
}

/**
 * Jarak tanggal (yyyy-MM-dd) dari hari ini (FSD §1), misal "hari ini", "dalam 7 hari",
 * "dalam 5 bulan", "3 hari lalu".
 */
export function formatJarakTanggal(tanggal: string, now: Date = new Date()): string {
  const hari = selisihHari(tanggal, now);
  if (hari === 0) return 'hari ini';
  if (Math.abs(hari) < 30) return hari > 0 ? `dalam ${hari} hari` : `${-hari} hari lalu`;
  const jarak = formatDistanceStrict(baca(tanggal), startOfDay(now), { locale: id });
  return hari > 0 ? `dalam ${jarak}` : `${jarak} lalu`;
}

export const LABEL_JENIS_KELAMIN = { L: 'Laki-laki', P: 'Perempuan' } as const;

/** Baris kedua kolom Nama, misal "36 th · Laki-laki" (FSD §5.1, Figma 8:645). */
export function formatUmurJenisKelamin(umur: number, jenisKelamin: 'L' | 'P'): string {
  return `${umur} th · ${LABEL_JENIS_KELAMIN[jenisKelamin]}`;
}
