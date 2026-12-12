// Teks pesan dari katalog FSD §11, disalin persis. Tambahkan pesan lain di sini saat dipakai.

export const MSG_01 = 'Username wajib diisi.';
export const MSG_02 = 'Password wajib diisi.';
export const MSG_03 = 'Username atau password salah. Periksa kembali lalu coba lagi.';
/** Dialog keluar: judul dan isi (MSG-04). */
export const MSG_04_JUDUL = 'Keluar dari SPK PSA?';
export const MSG_04_ISI = 'Anda perlu login lagi untuk melanjutkan.';
export const MSG_05 = 'Anda sudah keluar.';
export const MSG_06 = 'Halaman ini tidak tersedia untuk peran Anda.';
export const MSG_40 = 'Pasien tidak ditemukan.';

// MSG-10..21 (modul Manajemen user) dipakai juga oleh Edge Function, jadi sumbernya di
// supabase/functions/_shared/pesan.ts.
export * from '@shared/pesan';
