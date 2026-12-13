// Akses data pasien. Baris yang terlihat dibatasi RLS sesuai peran (supabase/migrations/0003_rls.sql).
import { MSG_10, MSG_22, MSG_24, msg25, MSG_26, MSG_27 } from '@/lib/pesan';
import { AppError, toAppError } from '@/lib/errors';
import { supabase } from '@/lib/supabase';
import type { Pasien, PasienBaru, PasienView, StatusPasien } from '@/types';
import type { TablesInsert } from '@/types/database';
import { ambilData } from './respons';

/** Teks opsional dipangkas; string kosong disimpan sebagai null. */
function opsional(value: string | null | undefined): string | null {
  const v = value?.trim() ?? '';
  return v === '' ? null : v;
}

/**
 * Daftar pasien beserta status turunan (FSD §9.3), terdaftar terbaru di atas (FSD §5.1).
 * Admin dan resepsionis menerima semua pasien; dokter hanya pasiennya sendiri.
 */
export async function listPasien(): Promise<PasienView[]> {
  const rows = ambilData(
    await supabase.from('v_pasien').select('*').order('created_at', { ascending: false }),
  );
  return rows as PasienView[];
}

/** Satu pasien, atau null jika tidak ada atau tidak boleh dibaca user ini. */
export async function getPasien(id: string): Promise<PasienView | null> {
  const row = ambilData(await supabase.from('v_pasien').select('*').eq('id', id).maybeSingle());
  return row as PasienView | null;
}

// ---------------------------------------------------------------------------
// Dashboard dokter (FSD §6)
// ---------------------------------------------------------------------------

/** Kolom baris dashboard dokter: identitas singkat, status, ringkasan kasus, langkah terakhir. */
// Satu literal (bukan gabungan string) supaya supabase-js bisa menurunkan tipe barisnya.
const KOLOM_DASHBOARD =
  'id, no_rm, nama, gigi, keluhan, created_at, status, current_node, siklus, jalur, kunjungan_ke, jadwal_kontrol, kasus_updated_at, kasus_selesai, langkah_terakhir_node_id, langkah_terakhir_tindakan_id, langkah_terakhir_at';

export type PasienDashboard = Pick<
  PasienView,
  | 'id'
  | 'no_rm'
  | 'nama'
  | 'gigi'
  | 'keluhan'
  | 'created_at'
  | 'status'
  | 'current_node'
  | 'siklus'
  | 'jalur'
  | 'kunjungan_ke'
  | 'jadwal_kontrol'
  | 'kasus_updated_at'
  | 'kasus_selesai'
  | 'langkah_terakhir_node_id'
  | 'langkah_terakhir_tindakan_id'
  | 'langkah_terakhir_at'
>;

/**
 * Semua pasien dokter yang login dalam satu query (FR-DSB-01). RLS v_pasien hanya
 * mengembalikan pasien dokter ini; pengelompokan per tab dilakukan di klien.
 */
export async function listPasienDokter(): Promise<PasienDashboard[]> {
  const rows = ambilData(await supabase.from('v_pasien').select(KOLOM_DASHBOARD));
  return rows as PasienDashboard[];
}

// ---------------------------------------------------------------------------
// Data pasien resepsionis (FSD §5.1)
// ---------------------------------------------------------------------------

/** Kolom tabel Data pasien. Kolom kasus dan riwayat tidak diambil: bukan urusan resepsionis. */
const KOLOM_DAFTAR =
  'id, no_rm, nama, umur, jenis_kelamin, gigi, dokter_id, dokter_nama, status, created_at';

export type PasienRingkas = Pick<
  PasienView,
  | 'id'
  | 'no_rm'
  | 'nama'
  | 'umur'
  | 'jenis_kelamin'
  | 'gigi'
  | 'dokter_id'
  | 'dokter_nama'
  | 'status'
  | 'created_at'
>;

/** Filter Data pasien, digabung dengan AND (FSD §5.1). Nilai kosong berarti "Semua". */
export interface FilterPasien {
  q?: string;
  dokter?: string;
  status?: StatusPasien;
}

/**
 * Nilai pola `ilike` untuk filter `or` PostgREST: `%teks%`, dengan `%`, `_`, dan `\` di teks
 * di-escape (cocok apa adanya), lalu dibungkus tanda kutip supaya koma dan kurung aman.
 * `*` dibuang karena PostgREST membacanya sebagai `%`.
 */
export function polaCari(q: string): string {
  const like = q.replace(/\*/g, '').replace(/[\\%_]/g, (c) => `\\${c}`);
  const kutip = `%${like}%`.replace(/[\\"]/g, (c) => `\\${c}`);
  return `"${kutip}"`;
}

/** Data pasien untuk resepsionis, terdaftar terbaru di atas. Filter dijalankan di database. */
export async function listDataPasien(filter: FilterPasien = {}): Promise<PasienRingkas[]> {
  let query = supabase.from('v_pasien').select(KOLOM_DAFTAR);
  const q = filter.q?.trim();
  if (q) {
    const pola = polaCari(q);
    query = query.or(`nama.ilike.${pola},no_rm.ilike.${pola}`);
  }
  if (filter.dokter) query = query.eq('dokter_id', filter.dokter);
  if (filter.status) query = query.eq('status', filter.status);
  const rows = ambilData(await query.order('created_at', { ascending: false }));
  return rows as PasienRingkas[];
}

/** Jumlah semua pasien tanpa filter (subjudul "{n} dari {total} pasien"). */
export async function hitungPasien(): Promise<number> {
  const { count, error } = await supabase
    .from('v_pasien')
    .select('id', { count: 'exact', head: true });
  if (error) throw toAppError(error);
  return count ?? 0;
}

// ---------------------------------------------------------------------------
// Pendaftaran (FSD §5.2) dan pindah dokter (FSD §5.3)
// ---------------------------------------------------------------------------

export type FieldPasien =
  'nama' | 'tgl_lahir' | 'telepon' | 'alamat' | 'keluhan' | 'gigi' | 'dokter_id';

/** Penolakan database yang bisa ditunjukkan di satu field form, dengan pesan FSD field itu. */
export class PasienError extends AppError {
  readonly field: FieldPasien;

  constructor(field: FieldPasien, message: string, code?: string, cause?: unknown) {
    super(message, code, { cause });
    this.name = 'PasienError';
    this.field = field;
  }
}

/** Check constraint tabel pasien → field dan pesan yang sama dengan validasi form. */
const PESAN_CONSTRAINT: Record<string, { field: FieldPasien; pesan: string }> = {
  pasien_nama_check: { field: 'nama', pesan: MSG_10 },
  pasien_tgl_lahir_check: { field: 'tgl_lahir', pesan: MSG_22 },
  pasien_telepon_check: { field: 'telepon', pesan: MSG_24 },
  pasien_alamat_check: { field: 'alamat', pesan: msg25(200) },
  pasien_keluhan_check: { field: 'keluhan', pesan: msg25(300) },
  pasien_gigi_check: { field: 'gigi', pesan: MSG_26 },
};

/** Ubah error insert pasien menjadi `PasienError` jika penyebabnya satu field. */
export function errorDaftarPasien(error: { code?: string; message?: string }): AppError {
  if (error.code === '23514') {
    const constraint = /constraint "([^"]+)"/.exec(error.message ?? '')?.[1];
    const target = constraint ? PESAN_CONSTRAINT[constraint] : undefined;
    if (target) return new PasienError(target.field, target.pesan, error.code, error);
  }
  // RLS pasien_insert menolak dokter yang tidak ada, sudah dihapus, atau bukan dokter;
  // foreign key menolak id yang tidak ada.
  if (error.code === '42501' || error.code === '23503') {
    return new PasienError('dokter_id', MSG_27, error.code, error);
  }
  return toAppError(error);
}

/**
 * Daftarkan pasien baru (resepsionis, FSD §5.2). Mengembalikan pasien dengan no_rm dari server.
 * id, no_rm, created_by, dan created_at diisi server; klien hanya boleh mengirim kolom di bawah.
 */
export async function daftarPasien(input: PasienBaru): Promise<Pasien> {
  const row = {
    nama: input.nama.trim(),
    tgl_lahir: input.tgl_lahir,
    jenis_kelamin: input.jenis_kelamin,
    telepon: opsional(input.telepon),
    alamat: opsional(input.alamat),
    keluhan: opsional(input.keluhan),
    gigi: input.gigi.trim(),
    dokter_id: input.dokter_id,
  };
  // no_rm wajib di tipe Insert hasil generate, tetapi selalu diisi trigger set_no_rm.
  const respons = await supabase
    .from('pasien')
    .insert(row as TablesInsert<'pasien'>)
    .select()
    .single();
  if (respons.error) throw errorDaftarPasien(respons.error);
  return respons.data;
}

/** Pindahkan pasien ke dokter lain (resepsionis, FSD §5.3). Riwayat tidak berubah. */
export async function pindahDokter(pasienId: string, dokterBaruId: string): Promise<void> {
  ambilData(
    await supabase.rpc('pindah_dokter', { p_pasien_id: pasienId, p_dokter_baru: dokterBaruId }),
  );
}
