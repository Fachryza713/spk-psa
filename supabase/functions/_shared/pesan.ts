// Teks pesan modul Manajemen user (FSD §11 MSG-10..21), disalin persis dari katalog.
// Dipakai bersama oleh Edge Function (admin-users, reset-demo) dan frontend (src/lib/pesan.ts
// mengekspor ulang semuanya), jadi teks hanya ditulis sekali.
//
// File ini TIDAK BOLEH meng-import apa pun: dibaca Deno dan Vite.

export const MSG_10 = 'Nama wajib diisi, 3–60 karakter.';
export const MSG_11 = 'Username 3–20 karakter, hanya huruf kecil, angka, titik, dan garis bawah.';
export const msg12 = (username: string) =>
  `Username "${username}" sudah dipakai. Pilih username lain.`;
export const MSG_13 = 'Password minimal 6 karakter.';
export const MSG_14 = 'Konfirmasi password tidak sama.';
export const MSG_15 = 'Pilih peran user.';
export const msg16 = (nama: string) => `Akun ${nama} berhasil dibuat.`;

/** Dialog MSG-17: judul dan isi. */
export const msg17Judul = (nama: string, n: number) => `${nama} masih menangani ${n} pasien`;
export const MSG_17_ISI =
  'Minta resepsionis memindahkan pasiennya ke dokter lain sebelum akun ini dihapus.';
/** MSG-17 utuh, untuk respons error Edge Function. */
export const msg17 = (nama: string, n: number) => `${msg17Judul(nama, n)}. ${MSG_17_ISI}`;

/** Dialog MSG-18: judul dan isi. */
export const msg18Judul = (nama: string, peran: string) => `Hapus akun ${nama} (${peran})?`;
export const MSG_18_ISI = 'Akun ini tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan.';
export const msg19 = (nama: string) => `Akun ${nama} dihapus.`;

/** Dialog MSG-20: judul dan isi. */
export const MSG_20_JUDUL = 'Reset semua data ke data demo awal?';
export const MSG_20_ISI = 'Semua user, pasien, dan riwayat perawatan yang Anda buat akan hilang.';
export const MSG_21 = 'Data demo sudah dipulihkan. Silakan login kembali.';
