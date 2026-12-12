// Logika Edge Function admin-users (FSD §4.2, §4.3). Dipisah dari index.ts supaya bisa diuji
// dengan Vitest memakai client palsu; index.ts hanya membaca env lalu memanggil `layaniAdminUsers`.
//
// Membuat dan menghapus akun butuh service role (auth.admin), jadi tidak boleh dari browser.
import type { SupabaseClient } from '@supabase/supabase-js';
import { usernameToEmail } from './auth-email.ts';
import {
  bacaJson,
  balas,
  balasPreflight,
  cekAdmin,
  gagal,
  gagalServer,
  PESAN_ADMIN_TIDAK_BISA_DIHAPUS,
  PESAN_DATA_TIDAK_VALID,
  PESAN_USER_TIDAK_DITEMUKAN,
  type Hasil,
} from './http.ts';
import { msg12, msg17, MSG_13 } from './pesan.ts';
import { skemaHapusUser, skemaUserBaru } from './validation.ts';

/** Baris profiles (FSD §10.2). */
export interface ProfilRow {
  id: string;
  nama: string;
  username: string;
  role: 'admin' | 'resepsionis' | 'dokter';
  created_at: string;
  deleted_at: string | null;
}

/**
 * Durasi blokir login untuk akun yang dihapus: 100 tahun. Auth user tidak dihapus supaya
 * riwayat_entry dan log_pindah_dokter tetap merujuk ke profil (dan nama) dokternya.
 */
export const DURASI_BLOKIR = '876000h';

function usernameDipakai(username: string): Hasil {
  return gagal(409, 'username_dipakai', msg12(username), { field: 'username' });
}

/** POST: buat user Auth (email sintetis) lalu profilnya. */
export async function tambahUser(admin: SupabaseClient, body: unknown): Promise<Hasil> {
  const parsed = skemaUserBaru.safeParse(body);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return gagal(400, 'validasi', issue?.message ?? PESAN_DATA_TIDAK_VALID, {
      field: String(issue?.path[0] ?? ''),
    });
  }
  const { nama, username, password, role } = parsed.data;

  // V-04: username unik, termasuk username akun yang sudah dihapus (soft delete).
  const ada = await admin.from('profiles').select('id').eq('username', username).maybeSingle();
  if (ada.error) return gagalServer('cek username', ada.error);
  if (ada.data) return usernameDipakai(username);

  const dibuat = await admin.auth.admin.createUser({
    email: usernameToEmail(username),
    password,
    email_confirm: true,
  });
  if (dibuat.error || !dibuat.data.user) {
    const kode = dibuat.error?.code;
    // User Auth dengan email ini sudah ada (tanpa profil): username tetap dianggap dipakai.
    if (kode === 'email_exists' || kode === 'user_already_exists') return usernameDipakai(username);
    if (kode === 'weak_password') return gagal(400, 'validasi', MSG_13, { field: 'password' });
    return gagalServer('createUser', dibuat.error);
  }
  const id = dibuat.data.user.id;

  const profil = await admin
    .from('profiles')
    .insert({ id, nama, username, role })
    .select('*')
    .single();
  if (profil.error || !profil.data) {
    // Rollback manual: user Auth tanpa profil tidak boleh tertinggal.
    const hapus = await admin.auth.admin.deleteUser(id);
    if (hapus.error) console.error(`rollback deleteUser ${id} gagal: ${hapus.error.message}`);
    if (profil.error?.code === '23505') return usernameDipakai(username);
    return gagalServer('insert profiles', profil.error);
  }
  return { status: 201, body: { user: profil.data as ProfilRow } };
}

/**
 * DELETE: soft delete. Profil diberi deleted_at dan login diblokir (ban). Ditolak untuk admin
 * (BR-03) dan untuk dokter yang masih punya pasien (BR-04).
 */
export async function hapusUser(admin: SupabaseClient, body: unknown): Promise<Hasil> {
  const parsed = skemaHapusUser.safeParse(body);
  if (!parsed.success) return gagal(400, 'validasi', PESAN_DATA_TIDAK_VALID, { field: 'userId' });
  const { userId } = parsed.data;

  const baca = await admin
    .from('profiles')
    .select('id, nama, role, deleted_at')
    .eq('id', userId)
    .maybeSingle();
  if (baca.error) return gagalServer('baca profil target', baca.error);
  const target = baca.data as Pick<ProfilRow, 'id' | 'nama' | 'role' | 'deleted_at'> | null;
  if (!target || target.deleted_at !== null) {
    return gagal(404, 'user_tidak_ditemukan', PESAN_USER_TIDAK_DITEMUKAN);
  }
  if (target.role === 'admin') {
    return gagal(403, 'admin_tidak_bisa_dihapus', PESAN_ADMIN_TIDAK_BISA_DIHAPUS);
  }

  if (target.role === 'dokter') {
    // BR-04: semua pasien dengan dokter_id = target, apa pun statusnya.
    const pasien = await admin.from('pasien').select('id').eq('dokter_id', userId);
    if (pasien.error) return gagalServer('hitung pasien', pasien.error);
    const jumlah = pasien.data?.length ?? 0;
    if (jumlah > 0) {
      return gagal(409, 'dokter_punya_pasien', msg17(target.nama, jumlah), { jumlah });
    }
  }

  const tandai = await admin
    .from('profiles')
    .update({ deleted_at: new Date().toISOString() })
    .eq('id', userId)
    .is('deleted_at', null)
    .select('id');
  if (tandai.error) return gagalServer('soft delete profil', tandai.error);
  if (!tandai.data || tandai.data.length === 0) {
    // Dihapus admin lain di antara pembacaan dan update.
    return gagal(404, 'user_tidak_ditemukan', PESAN_USER_TIDAK_DITEMUKAN);
  }

  const blokir = await admin.auth.admin.updateUserById(userId, { ban_duration: DURASI_BLOKIR });
  if (blokir.error) {
    // Login tidak terblokir: batalkan soft delete supaya admin bisa mencoba lagi.
    const batal = await admin.from('profiles').update({ deleted_at: null }).eq('id', userId);
    if (batal.error) console.error(`batal soft delete ${userId} gagal: ${batal.error.message}`);
    return gagalServer('ban user', blokir.error);
  }
  return { status: 200, body: { id: userId, nama: target.nama } };
}

/** Handler HTTP: OPTIONS (CORS), POST tambah, DELETE hapus. Hanya admin. */
export async function layaniAdminUsers(
  req: Request,
  admin: SupabaseClient,
  origins: string[],
): Promise<Response> {
  if (req.method === 'OPTIONS') return balasPreflight(req, origins);
  if (req.method !== 'POST' && req.method !== 'DELETE') {
    return balas(req, origins, gagal(405, 'metode_tidak_didukung', PESAN_DATA_TIDAK_VALID));
  }

  const cek = await cekAdmin(admin, req.headers.get('Authorization'));
  if ('status' in cek) return balas(req, origins, cek);

  const body = await bacaJson(req);
  const hasil =
    req.method === 'POST' ? await tambahUser(admin, body) : await hapusUser(admin, body);
  return balas(req, origins, hasil);
}
