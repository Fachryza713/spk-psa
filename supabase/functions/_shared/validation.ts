// Skema validasi user baru (FSD §4.2), dipakai bersama oleh Edge Function admin-users dan form
// "Tambah user" di frontend, supaya aturan dan pesannya hanya ditulis sekali.
//
// `zod` dipetakan di deno.json tiap function (Deno) dan diambil dari node_modules (Vite/Node).
import { z } from 'zod';
import { MSG_10, MSG_11, MSG_13, MSG_14, MSG_15 } from './pesan.ts';

/** V-03: format username, sama dengan check constraint profiles.username. */
export const POLA_USERNAME = /^[a-z0-9._]{3,20}$/;

/** Peran yang boleh dibuat admin. Admin tidak bisa membuat akun admin (BR-02). */
export const PERAN_BARU = ['dokter', 'resepsionis'] as const;
export type PeranBaru = (typeof PERAN_BARU)[number];

/** Data yang dikirim ke Edge Function (POST admin-users). */
export const skemaUserBaru = z.object({
  // V-02. Spasi di ujung dibuang, seperti username saat login (FSD §3.1).
  nama: z.string(MSG_10).trim().min(3, MSG_10).max(60, MSG_10),
  // V-03. Keunikan (V-04, MSG-12) dicek di Edge Function.
  username: z.string(MSG_11).trim().regex(POLA_USERNAME, MSG_11),
  // V-05. Password tidak dipangkas.
  password: z.string(MSG_13).min(6, MSG_13),
  role: z.enum(PERAN_BARU, MSG_15),
});

export type UserBaru = z.output<typeof skemaUserBaru>;

/** Form "Tambah user": data di atas ditambah konfirmasi password (V-06). */
export const skemaFormUserBaru = skemaUserBaru
  .extend({ konfirmasi: z.string() })
  // `when` selalu benar: MSG-14 tetap muncul bersama error field lain (Figma 25:20366).
  .refine((d) => d.konfirmasi === d.password, {
    message: MSG_14,
    path: ['konfirmasi'],
    when: () => true,
  });

/** Data yang dikirim ke Edge Function (DELETE admin-users). */
export const skemaHapusUser = z.object({ userId: z.uuid() });
