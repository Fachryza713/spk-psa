/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string | undefined;
  readonly VITE_SUPABASE_ANON_KEY: string | undefined;
  /** `false` menyembunyikan kotak akun demo di halaman login. Default tampil. */
  readonly VITE_SHOW_DEMO_ACCOUNTS: string | undefined;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
