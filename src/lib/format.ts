// Format tampilan tanggal (date-fns, locale id).
import { format } from 'date-fns';
import { id } from 'date-fns/locale';

/** Tanggal singkat, misal "1 Des 2026" (kolom Dibuat, Figma 7:254). */
export function formatTanggalSingkat(iso: string): string {
  return format(new Date(iso), 'd MMM yyyy', { locale: id });
}
