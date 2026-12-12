import type { StatusPasien } from './StatusBadge';

// Label mengikuti Figma Badge Status 3:83 ("Berhasil", "Gagal"; DESIGN.md §3.2 menulis
// "PSA berhasil"/"PSA gagal"). Urutannya juga urutan pilihan filter Status (FSD §5.1).
export const LABEL_STATUS: Record<StatusPasien, string> = {
  baru: 'Baru',
  dalam_perawatan: 'Dalam perawatan',
  menunggu_kontrol: 'Menunggu kontrol',
  berhasil: 'Berhasil',
  gagal: 'Gagal',
};
