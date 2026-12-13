// Tipe domain SPK PSA (FSD §10), dipetakan dari tipe hasil `npm run db:types` (src/types/database.ts).
//
// Nama atribut mengikuti kolom database (snake_case), tidak dikonversi ke camelCase seperti di FSD,
// supaya bentuk data sama dari database sampai UI. Tipe di sini hanya mempersempit kolom yang di
// database bertipe umum (text, jsonb) menjadi union yang dijamin oleh check constraint.

import type { Enums, Tables } from './types/database';
import type { Role } from './types/role';

export type { Role };

// ---------------------------------------------------------------------------
// Nilai enum
// ---------------------------------------------------------------------------

export type NodeId = Enums<'node_id'>;
export type TindakanId = Enums<'tindakan_id'>;
export type Jalur = Enums<'jalur_psa'>;
export type JenisKelamin = Enums<'jenis_kelamin'>;
export type StatusKasus = Enums<'status_kasus'>;

/** Posisi kasus di pohon keputusan: node pemeriksaan, atau SELESAI setelah R13/R14. */
export type CurrentNode = NodeId | 'SELESAI';

type Angka01_09 = '01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09';
/** ID aturan R01–R14 (SRS Lampiran A.3). */
export type RuleId = `R${Angka01_09 | '10' | '11' | '12' | '13' | '14'}`;

/** Status pasien turunan (FSD §9.3), dihitung di view `v_pasien`. */
export type StatusPasien = 'baru' | 'dalam_perawatan' | 'menunggu_kontrol' | 'berhasil' | 'gagal';

/** Jawaban kartu pemeriksaan: key field → value opsi (FSD §8.1). */
export type InputPemeriksaan = Record<string, string>;

// ---------------------------------------------------------------------------
// Entitas (FSD §10.2–10.6)
// ---------------------------------------------------------------------------

/** User aplikasi (FSD §10.2). Password dikelola Supabase Auth, tidak ada di tabel. */
export type User = Tables<'profiles'>;

/** Pasien (FSD §10.3). Status tidak disimpan; lihat `PasienView`. */
export type Pasien = Tables<'pasien'>;

/** Kasus PSA (FSD §10.4). Satu per pasien. */
export type KasusPSA = Omit<Tables<'kasus_psa'>, 'current_node'> & {
  current_node: CurrentNode;
};

/** Entri riwayat (FSD §10.5), append-only. */
export type RiwayatEntry = Omit<Tables<'riwayat_entry'>, 'input' | 'rule_id' | 'next_node'> & {
  input: InputPemeriksaan;
  rule_id: RuleId;
  next_node: CurrentNode;
};

/** Log pindah dokter (FSD §10.6). */
export type LogPindahDokter = Tables<'log_pindah_dokter'>;

/** Nama user dari tabel profiles. `deleted_at` terisi jika akun sudah dihapus admin (soft delete). */
export type NamaAkun = Pick<User, 'nama' | 'deleted_at'>;

/** Entri riwayat untuk rekam medis, beserta nama dokter yang mengisinya (FSD §9.1). */
export type EntriRekamMedis = RiwayatEntry & { dokter: NamaAkun | null };

/** Log pindah dokter untuk rekam medis, beserta nama dokter asal, tujuan, dan user pemindah. */
export type LogPindahRekamMedis = Pick<LogPindahDokter, 'id' | 'created_at'> & {
  dari: NamaAkun | null;
  ke: NamaAkun | null;
  oleh: NamaAkun | null;
};

// ---------------------------------------------------------------------------
// View v_pasien
// ---------------------------------------------------------------------------

type VPasienRow = Tables<'v_pasien'>;

/** Kolom v_pasien yang selalu terisi (berasal dari tabel pasien dan profil dokter). */
type KolomPasienWajib =
  | 'id'
  | 'no_rm'
  | 'nama'
  | 'tgl_lahir'
  | 'umur'
  | 'jenis_kelamin'
  | 'gigi'
  | 'dokter_id'
  | 'dokter_nama'
  | 'created_by'
  | 'created_at';

/**
 * Baris `v_pasien`: pasien + nama dokter + status turunan + ringkasan kasus + langkah terakhir.
 * Kolom kasus bernilai null jika kasus belum dibuat. Kolom `langkah_terakhir_*` hanya terisi
 * untuk dokter (peran lain tidak membaca riwayat).
 */
export type PasienView = Omit<VPasienRow, KolomPasienWajib | 'status' | 'current_node'> & {
  [K in KolomPasienWajib]-?: NonNullable<VPasienRow[K]>;
} & {
  status: StatusPasien;
  current_node: CurrentNode | null;
};

// ---------------------------------------------------------------------------
// Data masukan
// ---------------------------------------------------------------------------

/** Form daftar pasien baru (FSD §5.2). no_rm dibuat server (BR-05). */
export type PasienBaru = {
  nama: string;
  tgl_lahir: string;
  jenis_kelamin: JenisKelamin;
  telepon?: string | null;
  alamat?: string | null;
  keluhan?: string | null;
  gigi: string;
  dokter_id: string;
};

/**
 * Hasil evaluasi satu langkah yang disimpan lewat RPC `simpan_langkah` (FSD §7.6 B4).
 * siklus, kunjungan_ke, dokter_id, dan tindakan_dikonfirmasi diisi server.
 */
export type LangkahBaru = {
  node_id: NodeId;
  perawatan_ke: number;
  input: InputPemeriksaan;
  rule_id: RuleId;
  tindakan_id?: TindakanId | null;
  next_node: CurrentNode;
  catatan?: string | null;
};

/**
 * Efek evaluasi ke kasus (FSD §7.6 B5). Kunci yang tidak dikirim tidak diubah;
 * kunci yang dikirim dengan null mengosongkan kolom. current_node selalu = next_node langkah.
 */
export type PatchKasus = {
  current_node?: CurrentNode;
  jalur?: Jalur | null;
  jadwal_kontrol?: string | null;
  siklus?: number;
  status?: StatusKasus;
  selesai?: string | null;
  kunjungan_terbuka?: boolean;
};
