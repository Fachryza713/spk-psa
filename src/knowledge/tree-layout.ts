// Posisi node diagram pohon keputusan (@xyflow/react, posisi manual; DESIGN.md §5.7).
// Hanya tata letak: node dan panah dibangun dari NODES dan RULES di src/features/pohon/buildGraph.ts.
// Susunan top-down mengikuti diagram USER-WORKFLOW §6: pemeriksaan P01–P07 di tulang tengah,
// daun tindakan di kolom kanan (di antara dua baris P), jadwal kontrol di tulang tengah,
// dan dua node akhir di bawah P07.
//
// Kunci = id node graf:
//   'mulai'                   node awal "Mulai perawatan"
//   'P01'…'P07'               pemeriksaan
//   '{tindakan}-{aturan}'     daun tindakan per aturan, misal 'T03-R06' dan 'T03-R08'
//   'kontrol-{aturan}'        jadwal kontrol dari aturan berefek jadwalKontrol (R09, R11)

export interface Posisi {
  x: number;
  y: number;
}

/** Lebar node (px). Tinggi mengikuti isi, minimal `TINGGI_NODE`. */
export const LEBAR_NODE = {
  mulai: 180,
  pemeriksaan: 280,
  tindakan: 220,
  kontrol: 200,
  akhir: 200,
} as const;

export const TINGGI_NODE = 56;

const KOLOM_TINDAKAN = 330;

export const TREE_LAYOUT: Record<string, Posisi> = {
  mulai: { x: 50, y: 0 },
  P01: { x: 0, y: 80 },
  'T01-R02': { x: KOLOM_TINDAKAN, y: 155 },
  P02: { x: 0, y: 230 },
  'T02-R04': { x: KOLOM_TINDAKAN, y: 305 },
  P03: { x: 0, y: 380 },
  'T03-R06': { x: KOLOM_TINDAKAN, y: 455 },
  P04: { x: 0, y: 530 },
  'T03-R08': { x: KOLOM_TINDAKAN, y: 605 },
  P05: { x: 0, y: 680 },
  'T04-R10': { x: KOLOM_TINDAKAN, y: 755 },
  'kontrol-R09': { x: 40, y: 820 },
  P06: { x: 0, y: 920 },
  'T05-R12': { x: KOLOM_TINDAKAN, y: 995 },
  'kontrol-R11': { x: 40, y: 1060 },
  P07: { x: 0, y: 1160 },
  'T06-R13': { x: -80, y: 1310 },
  'T05-R14': { x: 160, y: 1310 },
};

/**
 * Jalur vertikal (koordinat x) panah kembali di sisi kanan, per id panah. Panah kembali yang
 * melompati beberapa baris diberi jalur lebih ke kanan supaya tidak menumpuk atau menabrak daun.
 * Panah yang tidak tercantum memakai `LAJUR_DEFAULT`.
 */
export const LAJUR_KEMBALI: Record<string, number> = {
  'kembali-R08': 630, // T03 dari P04 → P03 (dua baris ke atas)
  'kembali-R12': 670, // T05 dari P06 → P01 (siklus baru)
  'siklus-baru-R14': 710, // PSA gagal → P01 (dokter memilih siklus baru)
};

export const LAJUR_DEFAULT = 590;
