// Mesin inferensi forward chaining (FSD §8.2). Fungsi murni: tanpa React, tanpa Supabase,
// tanpa state. Semua pengetahuan dibaca dari src/knowledge/psa-tree.ts.
//
// Alur di halaman perawatan (FSD §7.6):
//   errors = validateInput(node, input)        → tampilkan jika tidak kosong
//   result = evaluate(node, input)
//   p_entry = buildEntry(kasus, node, input, result, catatan)
//   p_patch = applyEffects(kasus, result, new Date())
//   simpanLangkah(kasus.id, p_entry, p_patch) → RPC simpan_langkah (satu transaksi)
import { addDays, addMonths, format } from 'date-fns';
import {
  NODES,
  RULES,
  TINDAKAN,
  type Condition,
  type Rule,
  type TindakanDef,
} from '@/knowledge/psa-tree';
import { perawatanKe } from '@/knowledge/perawatan-map';
import type {
  CurrentNode,
  InputPemeriksaan,
  KasusPSA,
  LangkahBaru,
  NodeId,
  PatchKasus,
} from '@/types';

// ---------------------------------------------------------------------------
// Tipe dan error
// ---------------------------------------------------------------------------

/** Hasil evaluasi satu pemeriksaan (FSD §8.2). */
export interface EvalResult {
  rule: Rule;
  tindakan?: TindakanDef;
  next: CurrentNode;
  jadwalKontrol?: '7d' | '6m';
  siklusBaru?: true;
  status?: 'berhasil' | 'gagal';
  /** Input yang dievaluasi, apa adanya (BR-08 diterapkan di applyEffects dan buildEntry). */
  input: InputPemeriksaan;
}

/** Input belum lengkap atau berisi nilai di luar opsi. `fields` = key field yang salah. */
export class InvalidInputError extends Error {
  readonly node: NodeId;
  readonly fields: string[];

  constructor(node: NodeId, fields: string[]) {
    super(`Input ${node} tidak valid: ${fields.join(', ')}`);
    this.name = 'InvalidInputError';
    this.node = node;
    this.fields = fields;
  }
}

/** Basis pengetahuan tidak konsisten: nol atau lebih dari satu aturan cocok (bug, bukan salah input). */
export class KnowledgeBaseError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'KnowledgeBaseError';
  }
}

// ---------------------------------------------------------------------------
// Inferensi
// ---------------------------------------------------------------------------

export function startNode(): 'P01' {
  return 'P01';
}

/** Key field yang kosong atau nilainya tidak ada di opsi, urut sesuai definisi node. */
export function validateInput(node: NodeId, input: InputPemeriksaan): string[] {
  return NODES[node].fields
    .filter((field) => {
      const value = input[field.key];
      return !value || !field.options.some((o) => o.value === value);
    })
    .map((field) => field.key);
}

function match(when: Condition, input: InputPemeriksaan): boolean {
  if ('eq' in when) return Object.entries(when.eq).every(([k, v]) => input[k] === v);
  return Object.entries(when.any).some(([k, v]) => input[k] === v);
}

/**
 * Cari tepat satu aturan yang cocok untuk input node ini.
 * @param rules hanya untuk test; produksi selalu memakai RULES.
 * @throws InvalidInputError jika input tidak valid
 * @throws KnowledgeBaseError jika tidak ada, atau ada lebih dari satu, aturan yang cocok
 */
export function evaluate(
  node: NodeId,
  input: InputPemeriksaan,
  rules: readonly Rule[] = RULES,
): EvalResult {
  const errors = validateInput(node, input);
  if (errors.length > 0) throw new InvalidInputError(node, errors);

  const cocok = rules.filter((r) => r.node === node && match(r.when, input));
  if (cocok.length === 0) throw new KnowledgeBaseError(`Tidak ada aturan untuk ${node}`);
  if (cocok.length > 1) {
    throw new KnowledgeBaseError(`Aturan ganda: ${cocok.map((r) => r.id).join(', ')}`);
  }

  const rule = cocok[0] as Rule;
  return {
    rule,
    ...(rule.tindakan ? { tindakan: TINDAKAN[rule.tindakan] } : {}),
    next: rule.next,
    ...rule.effect,
    input,
  };
}

// ---------------------------------------------------------------------------
// Efek ke kasus dan entri riwayat
// ---------------------------------------------------------------------------

/** BR-08: jika jalur `sekali` tetapi saluran akar belum selesai, jalur menjadi `multi`. */
export function jalurDipaksaMulti(node: NodeId, input: InputPemeriksaan): boolean {
  return node === 'P05' && input.jalur === 'sekali' && input.status === 'belum_selesai';
}

/** Input yang disimpan di riwayat: salinan input dengan BR-08 diterapkan (MSG-32). */
function inputTersimpan(node: NodeId, input: InputPemeriksaan): InputPemeriksaan {
  return jalurDipaksaMulti(node, input) ? { ...input, jalur: 'multi' } : { ...input };
}

function tanggal(d: Date): string {
  return format(d, 'yyyy-MM-dd');
}

/**
 * Perubahan kasus akibat hasil evaluasi (FSD §7.6 langkah 5), dikirim ke RPC sebagai p_patch.
 * Tanggal jadwal kontrol dihitung dari `now` di zona waktu perangkat.
 */
export function applyEffects(
  kasus: Pick<KasusPSA, 'siklus'>,
  result: EvalResult,
  now: Date,
): PatchKasus {
  const node = result.rule.node;
  const patch: PatchKasus = { current_node: result.next };

  if (node === 'P05') {
    const jalur = inputTersimpan(node, result.input).jalur;
    patch.jalur = jalur === 'multi' ? 'multi' : 'sekali';
  }
  if (result.jadwalKontrol === '7d') patch.jadwal_kontrol = tanggal(addDays(now, 7));
  if (result.jadwalKontrol === '6m') patch.jadwal_kontrol = tanggal(addMonths(now, 6));
  if (result.siklusBaru) {
    patch.siklus = kasus.siklus + 1;
    patch.jalur = null;
    patch.jadwal_kontrol = null;
  }
  if (result.status) {
    patch.status = result.status;
    patch.selesai = now.toISOString();
    patch.kunjungan_terbuka = false;
  }
  return patch;
}

/**
 * Entri riwayat untuk RPC simpan_langkah (p_entry, FSD §7.6 langkah 4).
 * siklus, kunjungan_ke, dokter_id, dan tindakan_dikonfirmasi diisi server.
 * @throws Error jika node bukan current_node kasus, atau result berasal dari node lain
 */
export function buildEntry(
  kasus: Pick<KasusPSA, 'current_node'>,
  node: NodeId,
  input: InputPemeriksaan,
  result: EvalResult,
  catatan?: string | null,
): LangkahBaru {
  if (kasus.current_node !== node) {
    throw new Error(`buildEntry: node ${node} bukan tahap kasus saat ini (${kasus.current_node})`);
  }
  if (result.rule.node !== node) {
    throw new Error(`buildEntry: hasil evaluasi ${result.rule.node} dipakai untuk ${node}`);
  }

  const catatanBersih = catatan?.trim() ?? '';
  return {
    node_id: node,
    perawatan_ke: perawatanKe(node, input),
    input: inputTersimpan(node, input),
    rule_id: result.rule.id,
    tindakan_id: result.rule.tindakan ?? null,
    next_node: result.next,
    catatan: catatanBersih === '' ? null : catatanBersih,
  };
}
