// Kunci TanStack Query modul pasien resepsionis. Setelah daftar atau pindah dokter,
// invalidasi KUNCI_PASIEN (daftar + jumlah) dan KUNCI_DOKTER (jumlah pasien aktif per dokter).
import type { FilterPasien } from '@/lib/db/pasien';

export const KUNCI_PASIEN = ['pasien'] as const;
export const KUNCI_JUMLAH_PASIEN = ['pasien', 'jumlah'] as const;
export const kunciDataPasien = (filter: FilterPasien) => ['pasien', 'daftar', filter] as const;
export const KUNCI_DOKTER = ['dokter', 'pasien-aktif'] as const;
