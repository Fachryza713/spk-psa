import { cn } from '@/lib/cn';

// Gigi tetap dari sudut pandang dokter: kanan pasien di kiri layar (Figma 8:1072).
const RAHANG_ATAS = [
  ['18', '17', '16', '15', '14', '13', '12', '11'],
  ['21', '22', '23', '24', '25', '26', '27', '28'],
] as const;
const RAHANG_BAWAH = [
  ['48', '47', '46', '45', '44', '43', '42', '41'],
  ['31', '32', '33', '34', '35', '36', '37', '38'],
] as const;

export interface PetaGigiProps {
  value: string;
  onPilih: (gigi: string) => void;
}

/**
 * Peta gigi FDI untuk mengisi kolom "Gigi yang dirawat" dengan sekali klik (Figma 8:907).
 * Hanya jalan pintas mouse: tombolnya di luar urutan Tab, karena kolom teks di atasnya sudah
 * menerima semua nomor FDI (termasuk gigi susu 51–85 yang tidak ada di peta).
 */
export function PetaGigi({ value, onPilih }: PetaGigiProps) {
  const tombol = (gigi: string) => {
    const terpilih = gigi === value;
    return (
      <button
        key={gigi}
        type="button"
        tabIndex={-1}
        aria-pressed={terpilih}
        onClick={() => onPilih(gigi)}
        className={cn(
          'flex size-[26px] items-center justify-center rounded-[4px] border text-caption',
          'transition-colors duration-fast ease-standard',
          terpilih
            ? 'border-primary bg-primary text-on-primary'
            : 'border-border bg-surface text-ink-muted hover:border-primary hover:text-primary-strong',
        )}
      >
        {gigi}
      </button>
    );
  };

  const baris = (kiri: readonly string[], kanan: readonly string[]) => (
    <div className="flex gap-[3px]">
      {kiri.map((g) => tombol(g))}
      <span aria-hidden="true" className="h-[26px] w-px bg-border-strong" />
      {kanan.map((g) => tombol(g))}
    </div>
  );

  return (
    <div
      role="group"
      aria-label="Peta gigi"
      className="flex flex-col gap-1.5 rounded-sm bg-surface-muted p-3"
    >
      <p className="text-caption text-ink-muted">
        Atau pilih dari peta gigi (sudut pandang dokter: kanan pasien di kiri layar)
      </p>
      {baris(RAHANG_ATAS[0], RAHANG_ATAS[1])}
      {baris(RAHANG_BAWAH[0], RAHANG_BAWAH[1])}
    </div>
  );
}
