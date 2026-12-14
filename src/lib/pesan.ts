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

// Modul Manajemen pasien (FSD §5).
export const MSG_22 = 'Tanggal lahir wajib diisi dan tidak boleh di masa depan.';
export const MSG_23 = 'Pilih jenis kelamin.';
export const MSG_24 = 'Nomor telepon tidak valid. Contoh: 081234567890.';
export const msg25 = (max: number) => `Teks terlalu panjang (maksimal ${max} karakter).`;
export const MSG_26 = 'Nomor gigi wajib diisi dengan notasi FDI, contoh 36.';
export const MSG_27 = 'Pilih dokter tujuan.';
export const msg28 = (nama: string, noRM: string) =>
  `Pasien ${nama} terdaftar dengan nomor ${noRM}.`;
/** Dialog batal pendaftaran: judul dan isi (MSG-29). */
export const MSG_29_JUDUL = 'Batalkan pendaftaran?';
export const MSG_29_ISI = 'Data yang sudah diisi tidak disimpan.';
export const MSG_30 = 'Seluruh riwayat perawatan ikut dipindahkan ke dokter tujuan.';
export const msg31 = (nama: string, dokter: string) => `${nama} dipindahkan ke ${dokter}.`;
/** BR-06: pasien berhasil/gagal tidak bisa dipindahkan (dikirim RPC `pindah_dokter`). */
export const MSG_52 = 'Pasien yang sudah selesai (berhasil atau gagal) tidak dapat dipindahkan.';

// Modul Petunjuk perawatan (FSD §7).
export const MSG_32 = 'Jalur diubah ke multikunjungan karena saluran akar belum selesai.';
export const msg33 = (jenis: string, tanggal: string, relatif: string) =>
  `Kontrol paska ${jenis} dijadwalkan ${tanggal} (${relatif}).`;
export const MSG_34 = 'Keputusan tetap di tangan dokter.';
export const msg35 = (node: string, next: string) => `${node} normal → lanjut ke ${next}.`;
export const MSG_36 = 'Tanggal kontrol tidak boleh sebelum hari ini.';
export const msg37 = (tanggal: string) => `Kontrol dijadwalkan ${tanggal}. Kunjungan selesai.`;
/** MSG-38 dialog: judul dan isi. */
export const MSG_38_JUDUL = 'Akhiri kunjungan ini?';
export const msg38 = (node: string) => `Perawatan berikutnya dilanjutkan dari ${node}.`;
export const MSG_39 = 'Kunjungan disimpan. Pasien ada di daftar "Dalam perawatan".';
export const MSG_41 = 'Belum ada langkah perawatan untuk pasien ini.';

// Modul Hasil akhir (FSD §9.2).
/** MSG-42 dialog: judul (dengan nomor siklus baru) dan isi. */
export const msg42Judul = (siklusBaru: number) => `Mulai siklus ${siklusBaru} dari P01?`;
export const MSG_42_ISI = 'Riwayat siklus sebelumnya tetap tersimpan.';

// MSG-10..21 (modul Manajemen user) dipakai juga oleh Edge Function, jadi sumbernya di
// supabase/functions/_shared/pesan.ts.
export * from '@shared/pesan';
