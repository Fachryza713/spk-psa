// Login memakai username, sedangkan Supabase Auth butuh email. Setiap user diberi email sintetis
// `${username}@${USERNAME_EMAIL_DOMAIN}` yang tidak pernah dipakai untuk mengirim email.
// Dipakai seed (prompt 04), login (prompt 05), dan Edge Function admin-users (prompt 06).
// Frontend meng-import lewat src/lib/auth-email.ts. File ini TIDAK BOLEH meng-import apa pun:
// dibaca Deno dan Vite.
//
// Catatan: Supabase Auth menyimpan email dalam huruf kecil. Username sudah dibatasi huruf kecil
// (`^[a-z0-9._]{3,20}$`), jadi pencocokan username yang case-sensitive (FSD §3.1) dicek terhadap
// profiles.username, bukan terhadap email.

/** Domain email sintetis. Ganti di sini saja jika Supabase Auth menolak domain ini. */
export const USERNAME_EMAIL_DOMAIN = 'spk-psa.local';

/** Email Supabase Auth untuk username ini (spasi di ujung dibuang, FSD §3.1). */
export function usernameToEmail(username: string): string {
  return `${username.trim()}@${USERNAME_EMAIL_DOMAIN}`;
}
