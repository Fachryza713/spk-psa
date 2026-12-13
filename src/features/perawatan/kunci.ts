// Kunci TanStack Query halaman perawatan. Diawali ['pasien', id] (kunci guard PastikanPasien),
// jadi invalidasi KUNCI_PASIEN atau kunciPasien(id) ikut memuat ulang kasus dan riwayat.
export const kunciPasien = (pasienId: string) => ['pasien', pasienId] as const;
export const kunciKasus = (pasienId: string) => ['pasien', pasienId, 'kasus'] as const;
export const kunciRiwayat = (pasienId: string) => ['pasien', pasienId, 'riwayat'] as const;
