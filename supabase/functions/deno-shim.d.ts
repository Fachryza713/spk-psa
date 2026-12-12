// Hanya untuk `tsc -b` di Node (tsconfig.functions.json): deklarasi minimal API Deno yang dipakai
// Edge Function. Deno tidak membaca file ini karena tidak di-import.
declare const Deno: {
  env: { get(key: string): string | undefined };
  serve(handler: (req: Request) => Response | Promise<Response>): unknown;
};
