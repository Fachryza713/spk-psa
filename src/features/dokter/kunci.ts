// Kunci TanStack Query modul dokter. Diawali 'pasien' supaya invalidasi KUNCI_PASIEN
// (setelah mulai perawatan, simpan langkah, akhiri kunjungan) ikut memuat ulang dashboard.
export const KUNCI_DASHBOARD = ['pasien', 'dashboard'] as const;
