// Id pasien yang bukan UUID langsung dianggap tidak ditemukan (MSG-40), tanpa query:
// Postgres menolak teks non-UUID dengan error 22P02 (AGENT.md, keputusan 2026-12-10).
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(teks: string): boolean {
  return UUID.test(teks);
}
