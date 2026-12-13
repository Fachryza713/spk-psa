// Kunci TanStack Query halaman rekam medis. Diawali ['pasien', id] seperti kunci perawatan,
// jadi invalidasi KUNCI_PASIEN setelah simpan atau pindah dokter ikut memuat ulang rekam medis.
export const kunciRekamMedis = (pasienId: string) => ['pasien', pasienId, 'rekam-medis'] as const;
export const kunciLogPindah = (pasienId: string) => ['pasien', pasienId, 'log-pindah'] as const;
