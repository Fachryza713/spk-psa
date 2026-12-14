// Tautan sorotan jalur pasien di pohon keputusan (FR-PHN-02), dari header pasien dan rekam medis.
// File terpisah dari halaman supaya pemanggilnya tidak ikut memuat React Flow.
export const rutePohonPasien = (pasienId: string) => `/pohon-keputusan?pasien=${pasienId}`;
