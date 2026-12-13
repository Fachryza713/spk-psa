import { cn } from '@/lib/cn';

/** Berkas logo di public/brand (jangan digambar ulang). Ukuran asli untuk rasio width/height. */
const SUMBER = {
  mark: { src: '/brand/logo-mark.png', lebar: 336, tinggi: 340, ukuran: 32 },
  full: { src: '/brand/logo-full.png', lebar: 551, tinggi: 543, ukuran: 120 },
} as const;

export interface LogoProps {
  /** `mark`: ikon gigi saja. `full`: ikon + teks "SPK PSA / Sistem Pendukung Keputusan". */
  variant?: keyof typeof SUMBER;
  /** Tinggi gambar dalam px. Default 32 (mark) atau 120 (full). Lebar mengikuti rasio asli. */
  size?: number;
  /**
   * Teks alternatif. Default "SPK PSA" untuk full; kosong (dekoratif, `aria-hidden`) untuk mark,
   * karena mark selalu berdampingan dengan teks "SPK PSA".
   */
  alt?: string;
  className?: string;
}

/**
 * Logo resmi SPK PSA (gambar PNG transparan, dibuat untuk latar terang). Di latar gelap atau
 * primary, bungkus dengan kotak putih. `width`/`height` eksplisit supaya ruang gambar sudah
 * tersedia sebelum dimuat (tanpa pergeseran layout).
 */
export function Logo({ variant = 'mark', size, alt, className }: LogoProps) {
  const sumber = SUMBER[variant];
  const tinggi = size ?? sumber.ukuran;
  const lebar = Math.round((tinggi * sumber.lebar) / sumber.tinggi);
  const teks = alt ?? (variant === 'full' ? 'SPK PSA' : '');
  return (
    <img
      src={sumber.src}
      width={lebar}
      height={tinggi}
      alt={teks}
      aria-hidden={teks === '' ? true : undefined}
      decoding="async"
      draggable={false}
      className={cn('shrink-0 select-none', className)}
    />
  );
}
