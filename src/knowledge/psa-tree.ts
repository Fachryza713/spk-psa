// Basis pengetahuan SPK PSA: SATU-SATUNYA sumber pemeriksaan (P), tindakan (T), dan aturan (R).
// Isi mengikuti SRS Lampiran A, struktur mengikuti FSD §8.1. Mesin di src/engine/inference.ts
// membaca file ini; komponen UI hanya merender hasilnya (AGENT.md §4).
// File ini murni data dan fungsi; tidak boleh mengimpor React atau Supabase.
import type { CurrentNode, NodeId, RuleId, TindakanId } from '@/types';

// ---------------------------------------------------------------------------
// Tipe (FSD §8.1)
// ---------------------------------------------------------------------------

export interface OptionDef {
  value: string;
  label: string;
  hint?: string;
  /** Tanda singkat di ringkasan input node beberapa field, misal "+" (FSD §9.1: "Perkusi +"). */
  simbol?: string;
}

export interface FieldDef {
  key: string;
  label: string;
  options: OptionDef[];
}

export interface NodeDef {
  id: NodeId;
  nama: string;
  petunjuk: string;
  fields: FieldDef[];
}

export interface TindakanDef {
  id: TindakanId;
  nama: string;
  penjelasan: string;
}

export type Condition =
  | { eq: Record<string, string> } // semua pasangan harus sama
  | { any: Record<string, string> }; // minimal satu pasangan sama

export interface RuleEffect {
  jadwalKontrol?: '7d' | '6m';
  siklusBaru?: true;
  status?: 'berhasil' | 'gagal';
}

export interface Rule {
  id: RuleId;
  node: NodeId;
  when: Condition;
  tindakan?: TindakanId;
  next: CurrentNode;
  effect?: RuleEffect;
}

// ---------------------------------------------------------------------------
// Pemeriksaan (SRS A.1)
// ---------------------------------------------------------------------------

export const NODE_IDS: readonly NodeId[] = ['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07'];

const TIDAK_SAKIT_SAKIT: OptionDef[] = [
  { value: 'tidak_sakit', label: 'Tidak sakit', hint: 'Pasien tidak merasakan sakit' },
  { value: 'sakit', label: 'Sakit', hint: 'Pasien merasakan sakit' },
];

const NEG_POS: OptionDef[] = [
  { value: 'negatif', label: 'Negatif', hint: 'Tidak terasa sakit', simbol: '−' },
  { value: 'positif', label: 'Positif', hint: 'Terasa sakit', simbol: '+' },
];

export const NODES: Record<NodeId, NodeDef> = {
  P01: {
    id: 'P01',
    nama: 'Cek kebersihan mulut dan gigi',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Periksa kebersihan rongga mulut dan gigi: plak, karang gigi, dan sisa makanan di sekitar gigi yang akan dirawat.',
    fields: [
      {
        key: 'hasil',
        label: 'Kebersihan mulut dan gigi',
        options: [
          {
            value: 'bersih',
            label: 'Bersih',
            hint: 'Tidak ada plak atau karang gigi yang mengganggu',
          },
          { value: 'kotor', label: 'Kotor', hint: 'Ada plak atau karang gigi' },
        ],
      },
    ],
  },
  P02: {
    id: 'P02',
    nama: 'Cek sakit gigi',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk: 'Tanyakan apakah gigi masih terasa sakit, baik spontan maupun saat mengunyah.',
    fields: [{ key: 'hasil', label: 'Keluhan sakit gigi', options: TIDAK_SAKIT_SAKIT }],
  },
  P03: {
    id: 'P03',
    nama: 'Cek saraf dengan cairan CE',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Semprotkan cairan CE (chlor ethyl) pada kapas, tempelkan ke gigi, tanyakan apakah terasa sakit.',
    fields: [{ key: 'hasil', label: 'Hasil tes CE', options: NEG_POS }],
  },
  P04: {
    id: 'P04',
    nama: 'Cek saraf dengan perkusi, palpasi, mobilitas',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Lakukan perkusi (ketuk gigi), palpasi (tekan gusi di sekitar akar), dan uji mobilitas (goyangkan gigi). Catat hasil masing-masing.',
    fields: [
      { key: 'perkusi', label: 'Perkusi', options: NEG_POS },
      { key: 'palpasi', label: 'Palpasi', options: NEG_POS },
      { key: 'mobilitas', label: 'Mobilitas', options: NEG_POS },
    ],
  },
  P05: {
    id: 'P05',
    nama: 'Cek saluran akar dengan rontgen, ambil dan isi saluran akar',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Rontgen gigi untuk melihat saluran akar, lalu ambil dan isi saluran akar. Pilih jalur perawatan dan catat apakah saluran akar sudah selesai diisi.',
    fields: [
      {
        key: 'jalur',
        label: 'Jalur perawatan',
        options: [
          {
            value: 'sekali',
            label: 'Sekali kunjungan',
            hint: 'Saluran akar diambil dan diisi di kunjungan ini',
          },
          {
            value: 'multi',
            label: 'Multikunjungan',
            hint: 'Perawatan saluran akar dilanjutkan di kunjungan berikutnya',
          },
        ],
      },
      {
        key: 'status',
        label: 'Status saluran akar',
        options: [
          { value: 'selesai', label: 'Selesai', hint: 'Saluran akar sudah diisi' },
          { value: 'belum_selesai', label: 'Belum selesai', hint: 'Saluran akar belum diisi' },
        ],
      },
    ],
  },
  P06: {
    id: 'P06',
    nama: 'Kontrol paska 1 minggu',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Kontrol satu minggu setelah pengisian saluran akar. Tanyakan apakah gigi terasa sakit.',
    fields: [{ key: 'hasil', label: 'Keluhan saat kontrol', options: TIDAK_SAKIT_SAKIT }],
  },
  P07: {
    id: 'P07',
    nama: 'Kontrol paska 6 bulan',
    // TODO: cek dengan TA Zulfahmi (2014)
    petunjuk:
      'Kontrol enam bulan setelah pengisian saluran akar. Tanyakan apakah gigi terasa sakit.',
    fields: [{ key: 'hasil', label: 'Keluhan saat kontrol', options: TIDAK_SAKIT_SAKIT }],
  },
};

// ---------------------------------------------------------------------------
// Tindakan (SRS A.2)
// ---------------------------------------------------------------------------
// `nama` dipakai di chip dan tombol, jadi diambil bagian tindakannya saja (PRD §7.2).
// Langkah lanjutan ("lalu cek ... lagi") ada di `penjelasan`.

export const TINDAKAN: Record<TindakanId, TindakanDef> = {
  T01: {
    id: 'T01',
    nama: 'Rujuk ke bagian perio',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Kebersihan mulut belum memadai. Rujuk pasien ke bagian periodonsia untuk dibersihkan, lalu cek kebersihan lagi (P01).',
  },
  T02: {
    id: 'T02',
    nama: 'Beri obat penghilang rasa sakit',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Gigi masih terasa sakit. Beri obat penghilang rasa sakit, lalu cek sakit lagi (P02).',
  },
  T03: {
    id: 'T03',
    nama: 'Matikan saraf',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Saraf masih vital. Lakukan devitalisasi (matikan saraf), lalu cek saraf lagi dengan cairan CE (P03).',
  },
  T04: {
    id: 'T04',
    nama: 'Tambal sementara',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Saluran akar belum selesai diisi. Tutup gigi dengan tambalan sementara, lalu lanjutkan P05 di sesi ini atau di kunjungan berikutnya.',
  },
  T05: {
    id: 'T05',
    nama: 'Ulangi perawatan dari P01',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Gigi masih terasa sakit setelah perawatan. Ulangi perawatan saluran akar dari P01 dalam siklus baru.',
  },
  T06: {
    id: 'T06',
    nama: 'PSA berhasil',
    // TODO: cek dengan TA Zulfahmi (2014)
    penjelasan:
      'Gigi tidak terasa sakit enam bulan setelah perawatan. Perawatan saluran akar dinyatakan berhasil.',
  },
};

// ---------------------------------------------------------------------------
// Aturan (SRS A.3)
// ---------------------------------------------------------------------------
// R08 → P03 mengikuti asumsi AS-01 ("lalu cek saraf lagi"). Jika TA kembali ke P04, ubah `next`.
// R10 "jalur dipaksa multi" (BR-08) diterapkan mesin, karena bergantung pada input jalur.

export const RULES: Rule[] = [
  { id: 'R01', node: 'P01', when: { eq: { hasil: 'bersih' } }, next: 'P02' },
  { id: 'R02', node: 'P01', when: { eq: { hasil: 'kotor' } }, tindakan: 'T01', next: 'P01' },
  { id: 'R03', node: 'P02', when: { eq: { hasil: 'tidak_sakit' } }, next: 'P03' },
  { id: 'R04', node: 'P02', when: { eq: { hasil: 'sakit' } }, tindakan: 'T02', next: 'P02' },
  { id: 'R05', node: 'P03', when: { eq: { hasil: 'negatif' } }, next: 'P04' },
  { id: 'R06', node: 'P03', when: { eq: { hasil: 'positif' } }, tindakan: 'T03', next: 'P03' },
  {
    id: 'R07',
    node: 'P04',
    when: { eq: { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' } },
    next: 'P05',
  },
  {
    id: 'R08',
    node: 'P04',
    when: { any: { perkusi: 'positif', palpasi: 'positif', mobilitas: 'positif' } },
    tindakan: 'T03',
    next: 'P03',
  },
  {
    id: 'R09',
    node: 'P05',
    when: { eq: { status: 'selesai' } },
    next: 'P06',
    effect: { jadwalKontrol: '7d' },
  },
  {
    id: 'R10',
    node: 'P05',
    when: { eq: { status: 'belum_selesai' } },
    tindakan: 'T04',
    next: 'P05',
  },
  {
    id: 'R11',
    node: 'P06',
    when: { eq: { hasil: 'tidak_sakit' } },
    next: 'P07',
    effect: { jadwalKontrol: '6m' },
  },
  {
    id: 'R12',
    node: 'P06',
    when: { eq: { hasil: 'sakit' } },
    tindakan: 'T05',
    next: 'P01',
    effect: { siklusBaru: true },
  },
  {
    id: 'R13',
    node: 'P07',
    when: { eq: { hasil: 'tidak_sakit' } },
    tindakan: 'T06',
    next: 'SELESAI',
    effect: { status: 'berhasil' },
  },
  {
    id: 'R14',
    node: 'P07',
    when: { eq: { hasil: 'sakit' } },
    tindakan: 'T05',
    next: 'SELESAI',
    effect: { status: 'gagal' },
  },
];

// ---------------------------------------------------------------------------
// Kalimat aturan untuk UI ("aturan yang terpicu", FSD §7.5)
// ---------------------------------------------------------------------------

/** Label opsi dari value; kembali ke value jika tidak ditemukan. */
export function labelOpsi(node: NodeId, key: string, value: string): string {
  const field = NODES[node].fields.find((f) => f.key === key);
  return field?.options.find((o) => o.value === value)?.label ?? value;
}

/** ['a', 'b', 'c'] + 'dan' → "a, b, dan c"; ['a', 'b'] → "a dan b". */
function gabungDaftar(items: string[], penghubung: 'dan' | 'atau'): string {
  if (items.length <= 1) return items.join('');
  if (items.length === 2) return `${items[0]} ${penghubung} ${items[1]}`;
  return `${items.slice(0, -1).join(', ')}, ${penghubung} ${items[items.length - 1]}`;
}

function kalimatKondisi(rule: Rule): string {
  const semua = 'eq' in rule.when;
  const pasangan = Object.entries('eq' in rule.when ? rule.when.eq : rule.when.any);
  const label = pasangan.map(([key, value]) => labelOpsi(rule.node, key, value));

  // Node satu field: "P03 = Positif"
  if (NODES[rule.node].fields.length === 1 && pasangan.length === 1) {
    return `${rule.node} = ${label[0]}`;
  }

  // Beberapa field dengan nilai sama: "perkusi, palpasi, dan mobilitas Negatif"
  if (pasangan.length > 1 && label.every((l) => l === label[0])) {
    return `${gabungDaftar(
      pasangan.map(([key]) => key),
      semua ? 'dan' : 'atau',
    )} ${label[0]}`;
  }

  // Lainnya: "P05 status = Selesai"
  return pasangan
    .map(([key], i) => `${rule.node} ${key} = ${label[i]}`)
    .join(semua ? ' DAN ' : ' ATAU ');
}

/** Kalimat JIKA–MAKA untuk ditampilkan, contoh "JIKA P03 = Positif MAKA T03". */
export function describeRule(rule: Rule): string {
  const maka = rule.tindakan ?? `lanjut ke ${rule.next}`;
  return `JIKA ${kalimatKondisi(rule)} MAKA ${maka}`;
}

/**
 * True jika memilih opsi ini bisa memicu tindakan (ada aturan bertindakan di node itu yang
 * kondisinya memuat pasangan field = opsi), misal Positif di P04 (R08). Dipakai penanda
 * titik `danger` di segmented P04 (§B10.4), tanpa menulis aturan klinis di komponen.
 */
export function opsiPemicuTindakan(node: NodeId, key: string, value: string): boolean {
  return RULES.some((r) => {
    if (r.node !== node || !r.tindakan) return false;
    const pasangan = 'eq' in r.when ? r.when.eq : r.when.any;
    return pasangan[key] === value;
  });
}

/**
 * Ringkasan input satu entri (FSD §9.1): label opsi yang dipilih, dipisah koma, misal
 * "Positif" atau "Multikunjungan, Belum selesai". Di node beberapa field, opsi bersimbol ditulis
 * dengan label field-nya: "Perkusi −, Palpasi +, Mobilitas −".
 */
export function ringkasanInput(node: NodeId, input: Record<string, string>): string {
  const fields = NODES[node].fields;
  return fields
    .filter((f) => input[f.key] !== undefined)
    .map((f) => {
      const opsi = f.options.find((o) => o.value === input[f.key]);
      if (opsi?.simbol && fields.length > 1) return `${f.label} ${opsi.simbol}`;
      return opsi?.label ?? input[f.key] ?? '';
    })
    .join(', ');
}

/**
 * Hasil pemeriksaan yang menjadwalkan kontrol di `node`, misal "P05 selesai" (R09 → P06) atau
 * "P06 tidak sakit" (R11 → P07). Undefined jika tidak ada aturan berjadwal kontrol ke node itu.
 * Dipakai baris "Menunggu kontrol" di dashboard dokter.
 */
export function hasilPemicuKontrol(node: NodeId): string | undefined {
  const rule = RULES.find((r) => r.next === node && r.effect?.jadwalKontrol);
  if (!rule || !('eq' in rule.when)) return undefined;
  const hasil = Object.entries(rule.when.eq).map(([key, value]) =>
    labelOpsi(rule.node, key, value).toLowerCase(),
  );
  return `${rule.node} ${hasil.join(', ')}`;
}
