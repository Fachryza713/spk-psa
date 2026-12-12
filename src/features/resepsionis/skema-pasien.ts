// Validasi form Daftarkan pasien (FSD §5.2, V-01..V-09). Aturan yang sama dijaga check
// constraint tabel pasien (supabase/migrations/0001_schema.sql).
import { format, subYears } from 'date-fns';
import { z } from 'zod';
import { MSG_10, MSG_22, MSG_23, MSG_24, msg25, MSG_26, MSG_27 } from '@/lib/pesan';

/** V-08: nomor HP Indonesia. Sama dengan check `pasien_telepon_check`. */
export const POLA_TELEPON = /^(\+62|0)8[0-9]{8,11}$/;
/** V-09: notasi FDI gigi tetap (11–48) dan gigi susu (51–85). Sama dengan `pasien_gigi_check`. */
export const POLA_GIGI = /^([1-4][1-8]|[5-8][1-5])$/;
export const MAKS_ALAMAT = 200;
export const MAKS_KELUHAN = 300;
/** V-07: umur maksimal. */
export const UMUR_MAKS = 120;

/** Tanggal hari ini di perangkat, format `yyyy-MM-dd` seperti nilai `<input type="date">`. */
export function hariIni(now: Date = new Date()): string {
  return format(now, 'yyyy-MM-dd');
}

/** Umur dalam tahun penuh pada `now`, atau null jika tanggal tidak valid. */
export function hitungUmur(tglLahir: string, now: Date = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(tglLahir);
  if (!m) return null;
  const [tahun, bulan, tanggal] = [Number(m[1]), Number(m[2]), Number(m[3])];
  let umur = now.getFullYear() - tahun;
  const belumUlangTahun =
    now.getMonth() + 1 < bulan || (now.getMonth() + 1 === bulan && now.getDate() < tanggal);
  if (belumUlangTahun) umur -= 1;
  return umur;
}

/** V-07: wajib, bukan masa depan, umur ≤ 120 tahun. */
export function tanggalLahirValid(tglLahir: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(tglLahir)) return false;
  // Lebih tua dari ini berarti umur ≥ 121.
  const batasTertua = format(subYears(now, UMUR_MAKS + 1), 'yyyy-MM-dd');
  return tglLahir <= hariIni(now) && tglLahir > batasTertua;
}

const teksOpsional = (maks: number) =>
  z
    .string()
    .trim()
    .max(maks, msg25(maks))
    .transform((v) => (v === '' ? null : v));

export const skemaPasienBaru = z.object({
  nama: z.string(MSG_10).trim().min(3, MSG_10).max(60, MSG_10),
  tgl_lahir: z.string(MSG_22).refine((v) => tanggalLahirValid(v), MSG_22),
  jenis_kelamin: z.enum(['L', 'P'], MSG_23),
  telepon: z
    .string()
    .trim()
    .refine((v) => v === '' || POLA_TELEPON.test(v), MSG_24)
    .transform((v) => (v === '' ? null : v)),
  alamat: teksOpsional(MAKS_ALAMAT),
  keluhan: teksOpsional(MAKS_KELUHAN),
  gigi: z.string(MSG_26).trim().regex(POLA_GIGI, MSG_26),
  dokter_id: z.string(MSG_27).min(1, MSG_27),
});

export type FormPasien = z.input<typeof skemaPasienBaru>;
export type DataPasien = z.output<typeof skemaPasienBaru>;
