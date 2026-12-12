// Format tampilan tanggal (date-fns, locale id).
import { format, isSameDay } from 'date-fns';
import { id } from 'date-fns/locale';

/** Tanggal singkat, misal "1 Des 2026" (kolom Dibuat, Figma 7:254). */
export function formatTanggalSingkat(iso: string): string {
  return format(new Date(iso), 'd MMM yyyy', { locale: id });
}

/** Kolom Terdaftar (Figma 8:645): "Hari ini" atau tanggal singkat. */
export function formatTerdaftar(iso: string, now: Date = new Date()): string {
  return isSameDay(new Date(iso), now) ? 'Hari ini' : formatTanggalSingkat(iso);
}

export const LABEL_JENIS_KELAMIN = { L: 'Laki-laki', P: 'Perempuan' } as const;

/** Baris kedua kolom Nama, misal "36 th · Laki-laki" (FSD §5.1, Figma 8:645). */
export function formatUmurJenisKelamin(umur: number, jenisKelamin: 'L' | 'P'): string {
  return `${umur} th · ${LABEL_JENIS_KELAMIN[jenisKelamin]}`;
}
