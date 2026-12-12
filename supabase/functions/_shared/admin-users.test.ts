import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeEach, describe, expect, it } from 'vitest';
import { DURASI_BLOKIR, layaniAdminUsers } from './admin-users.ts';
import { usernameToEmail } from './auth-email.ts';
import { ORIGIN_BAWAAN } from './http.ts';

type Row = Record<string, unknown>;
type ErrorDb = { message: string; code?: string } | null;

const ID = {
  admin: '00000000-0000-4000-8000-0000000000a1',
  resepsionis: '00000000-0000-4000-8000-0000000000b1',
  andi: '00000000-0000-4000-8000-0000000000c1',
  sinta: '00000000-0000-4000-8000-0000000000c2',
};

/** Client service role palsu: tabel di memori, unique username, dan auth.admin. */
class DbFake {
  tables: Record<string, Row[]> = {};
  authUsers = new Map<string, { email: string; ban?: string }>();
  /** token → id user. */
  tokens = new Map<string, string>();
  gagalInsertProfil = false;
  gagalBan = false;
  private urut = 0;

  constructor() {
    const profil = (id: string, username: string, nama: string, role: string) => {
      this.authUsers.set(id, { email: usernameToEmail(username) });
      return { id, username, nama, role, created_at: '2026-12-01T00:00:00Z', deleted_at: null };
    };
    this.tables.profiles = [
      profil(ID.admin, 'admin', 'Admin Klinik', 'admin'),
      profil(ID.resepsionis, 'resepsionis', 'Rina Wulandari', 'resepsionis'),
      profil(ID.andi, 'drg.andi', 'drg. Andi Wijaya', 'dokter'),
      profil(ID.sinta, 'drg.sinta', 'drg. Sinta Maharani', 'dokter'),
    ];
    this.tables.pasien = [
      { id: 'p1', dokter_id: ID.andi },
      { id: 'p2', dokter_id: ID.andi },
      { id: 'p3', dokter_id: ID.andi },
    ];
    this.tokens.set('token-admin', ID.admin);
    this.tokens.set('token-resepsionis', ID.resepsionis);
  }

  profil(id: string): Row | undefined {
    return this.tables.profiles?.find((p) => p.id === id);
  }

  private query(table: string, op: 'select' | 'insert' | 'update', payload?: Row) {
    const filters: ((r: Row) => boolean)[] = [];
    const jalankan = (): { data: Row[]; error: ErrorDb } => {
      const rows = (this.tables[table] ??= []);
      if (op === 'insert' && payload) {
        if (table === 'profiles' && this.gagalInsertProfil) {
          return { data: [], error: { message: 'insert gagal', code: 'XX000' } };
        }
        if (table === 'profiles' && rows.some((r) => r.username === payload.username)) {
          return { data: [], error: { message: 'duplicate key', code: '23505' } };
        }
        const row = { created_at: '2026-12-12T00:00:00Z', deleted_at: null, ...payload };
        rows.push(row);
        return { data: [row], error: null };
      }
      const cocok = rows.filter((r) => filters.every((f) => f(r)));
      if (op === 'update' && payload) for (const r of cocok) Object.assign(r, payload);
      return { data: cocok, error: null };
    };
    const builder = {
      select: () => builder,
      eq: (k: string, v: unknown) => {
        filters.push((r) => r[k] === v);
        return builder;
      },
      is: (k: string, v: null) => {
        filters.push((r) => (r[k] ?? null) === v);
        return builder;
      },
      maybeSingle: () => {
        const { data, error } = jalankan();
        return Promise.resolve({ data: data[0] ?? null, error });
      },
      single: () => {
        const { data, error } = jalankan();
        return Promise.resolve({ data: data[0] ?? null, error });
      },
      then: <A>(ok: (v: { data: Row[]; error: ErrorDb }) => A) =>
        Promise.resolve(jalankan()).then(ok),
    };
    return builder;
  }

  readonly client = {
    from: (table: string) => ({
      select: () => this.query(table, 'select'),
      insert: (row: Row) => this.query(table, 'insert', row),
      update: (values: Row) => this.query(table, 'update', values),
    }),
    auth: {
      getUser: (token: string) => {
        const id = this.tokens.get(token);
        return Promise.resolve(
          id
            ? { data: { user: { id } }, error: null }
            : { data: { user: null }, error: { message: 'invalid JWT' } },
        );
      },
      admin: {
        createUser: ({ email }: { email: string }) => {
          if ([...this.authUsers.values()].some((u) => u.email === email)) {
            return Promise.resolve({
              data: { user: null },
              error: { message: 'already registered', code: 'email_exists' },
            });
          }
          const id = `00000000-0000-4000-8000-${String(++this.urut).padStart(12, '0')}`;
          this.authUsers.set(id, { email });
          return Promise.resolve({ data: { user: { id } }, error: null });
        },
        deleteUser: (id: string) => {
          this.authUsers.delete(id);
          return Promise.resolve({ data: {}, error: null });
        },
        updateUserById: (id: string, attrs: { ban_duration: string }) => {
          if (this.gagalBan) return Promise.resolve({ data: {}, error: { message: 'ban gagal' } });
          const user = this.authUsers.get(id);
          if (user) user.ban = attrs.ban_duration;
          return Promise.resolve({ data: {}, error: null });
        },
      },
    },
  };
}

let db: DbFake;

async function panggil(method: string, body: unknown, token = 'token-admin') {
  const req = new Request('http://localhost/admin-users', {
    method,
    headers: { Authorization: `Bearer ${token}`, Origin: 'http://localhost:5173' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const res = await layaniAdminUsers(req, db.client as unknown as SupabaseClient, ORIGIN_BAWAAN);
  return { status: res.status, body: (await res.json()) as Record<string, unknown>, res };
}

const BARU = {
  nama: 'Dewi Anggraini',
  username: 'dewi',
  password: 'rahasia1',
  role: 'resepsionis',
};

beforeEach(() => {
  db = new DbFake();
});

describe('admin-users: akses', () => {
  it('tanpa token → 401', async () => {
    const req = new Request('http://localhost/admin-users', { method: 'POST', body: '{}' });
    const res = await layaniAdminUsers(req, db.client as unknown as SupabaseClient, ORIGIN_BAWAAN);
    expect(res.status).toBe(401);
  });

  it('bukan admin → 403', async () => {
    const { status, body } = await panggil('POST', BARU, 'token-resepsionis');
    expect(status).toBe(403);
    expect(body.code).toBe('bukan_admin');
  });

  it('admin yang sudah dihapus → 403', async () => {
    db.profil(ID.admin)!.deleted_at = '2026-12-12T00:00:00Z';
    expect((await panggil('POST', BARU)).status).toBe(403);
  });

  it('preflight CORS hanya mengizinkan origin aplikasi', async () => {
    const res = await layaniAdminUsers(
      new Request('http://localhost/admin-users', {
        method: 'OPTIONS',
        headers: { Origin: 'http://localhost:5173' },
      }),
      db.client as unknown as SupabaseClient,
      ORIGIN_BAWAAN,
    );
    expect(res.headers.get('Access-Control-Allow-Origin')).toBe('http://localhost:5173');
    expect(res.headers.get('Access-Control-Allow-Headers')).toContain('authorization');

    const asing = await layaniAdminUsers(
      new Request('http://localhost/admin-users', {
        method: 'OPTIONS',
        headers: { Origin: 'https://situs-lain.example' },
      }),
      db.client as unknown as SupabaseClient,
      ORIGIN_BAWAAN,
    );
    expect(asing.headers.get('Access-Control-Allow-Origin')).toBeNull();
  });
});

describe('admin-users: tambah user (FSD §4.2)', () => {
  it('membuat user Auth berpassword dengan email sintetis lalu profilnya', async () => {
    const { status, body } = await panggil('POST', BARU);
    expect(status).toBe(201);
    const user = body.user as Row;
    expect(user).toMatchObject({ nama: 'Dewi Anggraini', username: 'dewi', role: 'resepsionis' });
    expect(db.authUsers.get(String(user.id))?.email).toBe(usernameToEmail('dewi'));
    expect(user).not.toHaveProperty('password');
  });

  it('username duplikat → 409 MSG-12', async () => {
    const { status, body } = await panggil('POST', { ...BARU, username: 'drg.andi' });
    expect(status).toBe(409);
    expect(body).toMatchObject({
      code: 'username_dipakai',
      field: 'username',
      message: 'Username "drg.andi" sudah dipakai. Pilih username lain.',
    });
  });

  it('username akun yang sudah dihapus tetap dianggap dipakai', async () => {
    db.profil(ID.sinta)!.deleted_at = '2026-12-12T00:00:00Z';
    expect((await panggil('POST', { ...BARU, username: 'drg.sinta' })).status).toBe(409);
  });

  it('BR-02: peran admin ditolak dengan MSG-15', async () => {
    const { status, body } = await panggil('POST', { ...BARU, role: 'admin' });
    expect(status).toBe(400);
    expect(body).toMatchObject({ code: 'validasi', field: 'role', message: 'Pilih peran user.' });
  });

  it('validasi sama dengan form: username tidak valid → MSG-11', async () => {
    const { body } = await panggil('POST', { ...BARU, username: 'Dewi A' });
    expect(body).toMatchObject({ field: 'username', code: 'validasi' });
    expect(body.message).toMatch(/^Username 3–20 karakter/);
  });

  it('insert profil gagal → user Auth yang baru dibuat dihapus lagi', async () => {
    db.gagalInsertProfil = true;
    const sebelum = db.authUsers.size;
    const { status } = await panggil('POST', BARU);
    expect(status).toBe(500);
    expect(db.authUsers.size).toBe(sebelum);
  });
});

describe('admin-users: hapus user (FSD §4.3)', () => {
  it('BR-03: admin tidak bisa dihapus', async () => {
    const { status, body } = await panggil('DELETE', { userId: ID.admin });
    expect(status).toBe(403);
    expect(body.code).toBe('admin_tidak_bisa_dihapus');
  });

  it('BR-04: dokter yang punya pasien ditolak dengan MSG-17 dan jumlah pasien', async () => {
    const { status, body } = await panggil('DELETE', { userId: ID.andi });
    expect(status).toBe(409);
    expect(body).toMatchObject({
      code: 'dokter_punya_pasien',
      jumlah: 3,
      message:
        'drg. Andi Wijaya masih menangani 3 pasien. Minta resepsionis memindahkan pasiennya ke dokter lain sebelum akun ini dihapus.',
    });
    expect(db.profil(ID.andi)?.deleted_at).toBeNull();
  });

  it('soft delete: deleted_at diisi, login diblokir, user Auth tidak dihapus', async () => {
    const { status, body } = await panggil('DELETE', { userId: ID.sinta });
    expect(status).toBe(200);
    expect(body).toEqual({ id: ID.sinta, nama: 'drg. Sinta Maharani' });
    expect(db.profil(ID.sinta)?.deleted_at).toEqual(expect.any(String));
    expect(db.authUsers.get(ID.sinta)?.ban).toBe(DURASI_BLOKIR);
  });

  it('ban gagal → soft delete dibatalkan', async () => {
    db.gagalBan = true;
    expect((await panggil('DELETE', { userId: ID.resepsionis })).status).toBe(500);
    expect(db.profil(ID.resepsionis)?.deleted_at).toBeNull();
  });

  it('user yang sudah dihapus → 404', async () => {
    await panggil('DELETE', { userId: ID.sinta });
    expect((await panggil('DELETE', { userId: ID.sinta })).status).toBe(404);
  });
});
