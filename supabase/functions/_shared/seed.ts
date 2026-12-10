// Pengisian data demo, dipakai bersama oleh skrip Node (scripts/seed.ts, `npm run seed`) dan
// Edge Function reset-demo (prompt 06).
//
// File ini TIDAK BOLEH meng-import paket apa pun: Node dan Deno memakai cara import berbeda.
// Client Supabase (service role) dan isi seed-data.json diterima lewat parameter.
//
// seed-data.json dibuat oleh scripts/generate-seed.ts dengan menjalankan mesin inferensi.
// Semua waktu disimpan sebagai offset relatif terhadap saat seed dimuat, supaya data demo
// selalu terlihat baru (FSD §10.7).

// ---------------------------------------------------------------------------
// Bentuk seed-data.json
// ---------------------------------------------------------------------------

/** Waktu = saat seed dimuat + dayOffset hari + minuteOffset menit. */
export interface SeedWaktu {
  dayOffset: number;
  minuteOffset: number;
}

/** Tanggal (tanpa jam) = tanggal saat seed dimuat (WIB) + dayOffset hari. */
export interface SeedTanggal {
  dayOffset: number;
}

export interface SeedUser {
  username: string;
  email: string;
  password: string;
  nama: string;
  role: 'admin' | 'resepsionis' | 'dokter';
}

export interface SeedRiwayat {
  siklus: number;
  kunjungan_ke: number;
  perawatan_ke: number;
  node_id: string;
  input: Record<string, string>;
  rule_id: string;
  tindakan_id: string | null;
  tindakan_dikonfirmasi: boolean | null;
  next_node: string;
  catatan: string | null;
  waktu: SeedWaktu;
}

export interface SeedKasus {
  siklus: number;
  jalur: 'sekali' | 'multi' | null;
  current_node: string;
  kunjungan_ke: number;
  kunjungan_terbuka: boolean;
  jadwal_kontrol: SeedTanggal | null;
  status: 'aktif' | 'berhasil' | 'gagal';
  jumlah_langkah: number;
  mulai: SeedWaktu;
  selesai: SeedWaktu | null;
  riwayat: SeedRiwayat[];
}

export interface SeedPasien {
  nama: string;
  tgl_lahir: string;
  jenis_kelamin: 'L' | 'P';
  telepon: string | null;
  alamat: string | null;
  keluhan: string | null;
  gigi: string;
  /** Username dokter penanggung jawab. */
  dokter: string;
  terdaftar: SeedWaktu;
  kasus: SeedKasus | null;
}

export interface SeedData {
  version: 1;
  /** Username resepsionis yang tercatat sebagai pendaftar (pasien.created_by). */
  pendaftar: string;
  users: SeedUser[];
  /** Urut tanggal daftar, terlama dulu, supaya no. RM ikut urutan daftar. */
  pasien: SeedPasien[];
}

// ---------------------------------------------------------------------------
// Client minimal (bagian supabase-js yang dipakai, versi Node maupun Deno)
// ---------------------------------------------------------------------------

type ErrorDb = { message: string } | null;
type HasilDb<T> = { data: T | null; error: ErrorDb };

export interface SeedClient {
  rpc(fn: 'reset_demo_data'): PromiseLike<HasilDb<unknown>>;
  from(table: string): {
    insert(values: Record<string, unknown> | Record<string, unknown>[]): {
      select(columns: string): PromiseLike<HasilDb<Record<string, unknown>[]>>;
    };
  };
  auth: {
    admin: {
      listUsers(params: {
        page: number;
        perPage: number;
      }): PromiseLike<{ data: { users: { id: string }[] }; error: ErrorDb }>;
      deleteUser(id: string): PromiseLike<{ error: ErrorDb }>;
      createUser(attributes: {
        email: string;
        password: string;
        email_confirm: boolean;
      }): PromiseLike<{ data: { user: { id: string } | null }; error: ErrorDb }>;
    };
  };
}

export interface SeedRingkasan {
  users: { username: string; password: string; nama: string; role: string }[];
  pasien: { nama: string; no_rm: string; dokter: string; gigi: string }[];
}

// ---------------------------------------------------------------------------
// Pengisian
// ---------------------------------------------------------------------------

const MENIT = 60_000;
const HARI = 24 * 60 * MENIT;

function waktu(now: Date, w: SeedWaktu): string {
  return new Date(now.getTime() + w.dayOffset * HARI + w.minuteOffset * MENIT).toISOString();
}

/** yyyy-MM-dd di zona klinik (WIB), sama dengan "hari ini" di database. */
function tanggal(now: Date, t: SeedTanggal): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Jakarta',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(now.getTime() + t.dayOffset * HARI));
}

function gagal(langkah: string, error: ErrorDb): never {
  throw new Error(`Seed gagal saat ${langkah}: ${error?.message ?? 'tanpa pesan'}`);
}

async function insertSatu(
  client: SeedClient,
  table: string,
  row: Record<string, unknown>,
  columns: string,
): Promise<Record<string, unknown>> {
  const { data, error } = await client.from(table).insert(row).select(columns);
  const baris = data?.[0];
  if (error || !baris) gagal(`insert ${table}`, error);
  return baris;
}

/**
 * Hapus semua data dan semua user Auth, lalu isi ulang data demo. Aman dijalankan berulang.
 * PERINGATAN: menghapus SEMUA user di project, bukan hanya user demo.
 */
export async function seedDemo(
  client: SeedClient,
  data: SeedData,
  now: Date = new Date(),
): Promise<SeedRingkasan> {
  // 1. Kosongkan tabel data (TRUNCATE lewat fungsi khusus service role; riwayat_guard menolak DELETE).
  const reset = await client.rpc('reset_demo_data');
  if (reset.error) gagal('reset_demo_data', reset.error);

  // 2. Hapus semua user Auth. Profil ikut terhapus (on delete cascade).
  for (;;) {
    const { data: halaman, error } = await client.auth.admin.listUsers({ page: 1, perPage: 1000 });
    if (error) gagal('listUsers', error);
    if (halaman.users.length === 0) break;
    for (const user of halaman.users) {
      const hapus = await client.auth.admin.deleteUser(user.id);
      if (hapus.error) gagal(`deleteUser ${user.id}`, hapus.error);
    }
  }

  // 3. Buat user Auth dan profil.
  const userId = new Map<string, string>();
  for (const u of data.users) {
    const { data: dibuat, error } = await client.auth.admin.createUser({
      email: u.email,
      password: u.password,
      email_confirm: true,
    });
    if (error || !dibuat.user) gagal(`createUser ${u.username}`, error);
    userId.set(u.username, dibuat.user.id);
    await insertSatu(
      client,
      'profiles',
      { id: dibuat.user.id, nama: u.nama, username: u.username, role: u.role },
      'id',
    );
  }

  const idUser = (username: string): string => {
    const id = userId.get(username);
    if (!id) throw new Error(`Seed: user ${username} tidak ada di seed-data.json`);
    return id;
  };

  // 4. Pasien satu per satu (urut daftar), supaya no. RM dari trigger ikut urutan itu.
  const ringkasanPasien: SeedRingkasan['pasien'] = [];
  for (const p of data.pasien) {
    const dokterId = idUser(p.dokter);
    const pasien = await insertSatu(
      client,
      'pasien',
      {
        nama: p.nama,
        tgl_lahir: p.tgl_lahir,
        jenis_kelamin: p.jenis_kelamin,
        telepon: p.telepon,
        alamat: p.alamat,
        keluhan: p.keluhan,
        gigi: p.gigi,
        dokter_id: dokterId,
        created_by: idUser(data.pendaftar),
        created_at: waktu(now, p.terdaftar),
      },
      'id, no_rm',
    );
    ringkasanPasien.push({
      nama: p.nama,
      no_rm: String(pasien.no_rm),
      dokter: p.dokter,
      gigi: p.gigi,
    });

    if (!p.kasus) continue;
    const k = p.kasus;
    const kasus = await insertSatu(
      client,
      'kasus_psa',
      {
        pasien_id: pasien.id,
        siklus: k.siklus,
        jalur: k.jalur,
        current_node: k.current_node,
        kunjungan_ke: k.kunjungan_ke,
        kunjungan_terbuka: k.kunjungan_terbuka,
        jadwal_kontrol: k.jadwal_kontrol ? tanggal(now, k.jadwal_kontrol) : null,
        status: k.status,
        jumlah_langkah: k.jumlah_langkah,
        mulai: waktu(now, k.mulai),
        selesai: k.selesai ? waktu(now, k.selesai) : null,
      },
      'id',
    );

    // 5. Riwayat (append-only; insert tidak dibatasi trigger).
    if (k.riwayat.length > 0) {
      const { error } = await client
        .from('riwayat_entry')
        .insert(
          k.riwayat.map((r) => ({
            kasus_id: kasus.id,
            pasien_id: pasien.id,
            siklus: r.siklus,
            kunjungan_ke: r.kunjungan_ke,
            perawatan_ke: r.perawatan_ke,
            node_id: r.node_id,
            input: r.input,
            rule_id: r.rule_id,
            tindakan_id: r.tindakan_id,
            tindakan_dikonfirmasi: r.tindakan_dikonfirmasi,
            next_node: r.next_node,
            catatan: r.catatan,
            dokter_id: dokterId,
            created_at: waktu(now, r.waktu),
          })),
        )
        .select('id');
      if (error) gagal(`insert riwayat ${p.nama}`, error);
    }
  }

  return {
    users: data.users.map(({ username, password, nama, role }) => ({
      username,
      password,
      nama,
      role,
    })),
    pasien: ringkasanPasien,
  };
}
