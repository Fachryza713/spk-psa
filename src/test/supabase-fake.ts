// Pengganti client Supabase untuk test komponen. Dipasang dengan:
//
//   vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));
//
// Meniru bagian supabase-js yang dipakai aplikasi: Auth (sesi, login, logout, event perubahan
// sesi), query sederhana (select, eq, is, order, maybeSingle, single), dan Edge Function
// (functions.invoke, isinya diatur test lewat `fungsi`). RLS v_pasien ditiru: dokter hanya
// melihat pasiennya sendiri.
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import type { Role } from '@/types/role';

type Row = Record<string, unknown>;
type Listener = (event: AuthChangeEvent, session: Session | null) => void;

/** Respons Edge Function palsu: status HTTP dan body JSON. */
export interface ResponsFungsi {
  status: number;
  body: unknown;
}

export type FungsiFake = (
  nama: string,
  method: string,
  body: unknown,
) => ResponsFungsi | Promise<ResponsFungsi>;

const FUNGSI_BAWAAN: FungsiFake = () => ({ status: 200, body: {} });

interface AkunFake {
  id: string;
  email: string;
  password: string;
}

interface Hasil<T> {
  data: T;
  error: { message: string; code?: string; status?: number; name?: string } | null;
}

const ERROR_KREDENSIAL = {
  name: 'AuthApiError',
  message: 'Invalid login credentials',
  code: 'invalid_credentials',
  status: 400,
};

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

class QueryFake implements PromiseLike<Hasil<Row[]>> {
  private error: Hasil<null>['error'] = null;

  constructor(private rows: Row[]) {}

  select(): this {
    return this;
  }

  eq(kolom: string, nilai: unknown): this {
    // Seperti Postgres: kolom uuid menolak teks yang bukan UUID (SQLSTATE 22P02).
    if ((kolom === 'id' || kolom.endsWith('_id')) && !UUID.test(String(nilai))) {
      this.error = {
        message: `invalid input syntax for type uuid: "${String(nilai)}"`,
        code: '22P02',
      };
    }
    this.rows = this.rows.filter((r) => r[kolom] === nilai);
    return this;
  }

  is(kolom: string, nilai: null): this {
    this.rows = this.rows.filter((r) => (r[kolom] ?? null) === nilai);
    return this;
  }

  order(): this {
    return this;
  }

  maybeSingle(): Promise<Hasil<Row | null>> {
    if (this.error) return Promise.resolve({ data: null, error: this.error });
    return Promise.resolve({ data: this.rows[0] ?? null, error: null });
  }

  single(): Promise<Hasil<Row | null>> {
    if (this.error) return Promise.resolve({ data: null, error: this.error });
    const row = this.rows[0];
    return Promise.resolve(
      row
        ? { data: row, error: null }
        : { data: null, error: { message: 'JSON object requested', code: 'PGRST116' } },
    );
  }

  then<A = Hasil<Row[]>, B = never>(
    onfulfilled?: ((value: Hasil<Row[]>) => A | PromiseLike<A>) | null,
    onrejected?: ((reason: unknown) => B | PromiseLike<B>) | null,
  ): PromiseLike<A | B> {
    const hasil: Hasil<Row[]> = this.error
      ? { data: [], error: this.error }
      : { data: this.rows, error: null };
    return Promise.resolve(hasil).then(onfulfilled, onrejected);
  }
}

class SupabaseFake {
  private akun: AkunFake[] = [];
  private tables: Record<string, Row[]> = {};
  private session: Session | null = null;
  private readonly listeners = new Set<Listener>();
  /** Argumen setiap panggilan signOut, untuk diperiksa test. */
  readonly signOutCalls: unknown[] = [];
  /** Jumlah panggilan signInWithPassword. */
  signInCalls = 0;
  /** Simulasi jaringan putus saat login. */
  jaringanPutus = false;
  /** Isi respons Edge Function. Default: 200 dengan body kosong. */
  fungsi: FungsiFake = FUNGSI_BAWAAN;
  /** Setiap panggilan functions.invoke, untuk diperiksa test. */
  readonly invokeCalls: { nama: string; method: string; body: unknown }[] = [];

  reset(): void {
    this.akun = [];
    this.tables = {};
    this.session = null;
    this.listeners.clear();
    this.signOutCalls.length = 0;
    this.signInCalls = 0;
    this.jaringanPutus = false;
    this.fungsi = FUNGSI_BAWAAN;
    this.invokeCalls.length = 0;
  }

  /** Baris tabel di fake, untuk diubah test (misal profil yang dihapus). */
  baris(table: string): Row[] {
    return (this.tables[table] ??= []);
  }

  /** Tambah user Auth beserta profilnya. */
  tambahUser(user: {
    id: string;
    email: string;
    password: string;
    username: string;
    nama: string;
    role: Role;
    deleted_at?: string | null;
  }): void {
    this.akun.push({ id: user.id, email: user.email, password: user.password });
    this.isi('profiles', [
      {
        id: user.id,
        username: user.username,
        nama: user.nama,
        role: user.role,
        deleted_at: user.deleted_at ?? null,
        created_at: '2026-12-01T00:00:00Z',
      },
    ]);
  }

  isi(table: string, rows: Row[]): void {
    this.tables[table] = [...(this.tables[table] ?? []), ...rows];
  }

  /** Mulai dengan sesi tersimpan, seperti setelah halaman di-refresh. */
  sesiAktif(userId: string): void {
    this.session = this.buatSesi(userId);
  }

  get sesi(): Session | null {
    return this.session;
  }

  private buatSesi(userId: string): Session {
    const akun = this.akun.find((a) => a.id === userId);
    if (!akun) throw new Error(`fake: user ${userId} tidak ada`);
    return {
      access_token: `token-${userId}`,
      refresh_token: `refresh-${userId}`,
      expires_in: 3600,
      token_type: 'bearer',
      user: {
        id: akun.id,
        email: akun.email,
        aud: 'authenticated',
        app_metadata: {},
        user_metadata: {},
        created_at: '2026-12-01T00:00:00Z',
      },
    };
  }

  private emit(event: AuthChangeEvent): void {
    for (const listener of this.listeners) listener(event, this.session);
  }

  private peranSaatIni(): Role | undefined {
    const id = this.session?.user.id;
    return this.tables.profiles?.find((p) => p.id === id)?.role as Role | undefined;
  }

  readonly client = {
    auth: {
      getSession: () => Promise.resolve({ data: { session: this.session }, error: null }),
      onAuthStateChange: (callback: Listener) => {
        this.listeners.add(callback);
        // supabase-js mengirim INITIAL_SESSION secara asinkron setelah subscribe.
        queueMicrotask(() => {
          if (this.listeners.has(callback)) callback('INITIAL_SESSION', this.session);
        });
        return {
          data: { subscription: { unsubscribe: () => this.listeners.delete(callback) } },
        };
      },
      signInWithPassword: ({ email, password }: { email: string; password: string }) => {
        this.signInCalls += 1;
        if (this.jaringanPutus) {
          return Promise.resolve({
            data: { user: null, session: null },
            error: { name: 'AuthRetryableFetchError', message: 'Failed to fetch', status: 0 },
          });
        }
        // Supabase Auth menyimpan email dalam huruf kecil.
        const akun = this.akun.find(
          (a) => a.email === email.toLowerCase() && a.password === password,
        );
        if (!akun) {
          return Promise.resolve({ data: { user: null, session: null }, error: ERROR_KREDENSIAL });
        }
        this.session = this.buatSesi(akun.id);
        this.emit('SIGNED_IN');
        return Promise.resolve({
          data: { user: this.session.user, session: this.session },
          error: null,
        });
      },
      signOut: (options?: unknown) => {
        this.signOutCalls.push(options);
        this.session = null;
        this.emit('SIGNED_OUT');
        return Promise.resolve({ error: null });
      },
    },
    functions: {
      invoke: async (nama: string, options: { method?: string; body?: unknown } = {}) => {
        const method = options.method ?? 'POST';
        this.invokeCalls.push({ nama, method, body: options.body });
        const hasil = await this.fungsi(nama, method, options.body);
        if (hasil.status >= 200 && hasil.status < 300) return { data: hasil.body, error: null };
        // Seperti FunctionsHttpError: respons asli ada di `context`.
        return {
          data: null,
          error: {
            name: 'FunctionsHttpError',
            message: 'Edge Function returned a non-2xx status code',
            context: new Response(JSON.stringify(hasil.body), {
              status: hasil.status,
              headers: { 'Content-Type': 'application/json' },
            }),
          },
        };
      },
    },
    from: (table: string) => {
      let rows = [...(this.tables[table] ?? [])];
      if (!this.session) rows = [];
      if (table === 'v_pasien' && this.peranSaatIni() === 'dokter') {
        rows = rows.filter((r) => r.dokter_id === this.session?.user.id);
      }
      return new QueryFake(rows);
    },
  };
}

export const supabaseFake = new SupabaseFake();

/** Diekspor dengan nama yang sama dengan `@/lib/supabase`. */
export const supabase = supabaseFake.client;
