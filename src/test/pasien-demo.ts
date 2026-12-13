// Data uji: 5 pasien demo (FSD §10.7) di v_pasien fake, beserta ringkasan kasus dan langkah
// terakhir seperti seed (dipakai dashboard dokter). Waktu dihitung relatif dari sekarang.
import { addDays, addMonths, format } from 'date-fns';
import { idDemo } from './render-app';
import { supabaseFake } from './supabase-fake';

export const ID_PASIEN = {
  budi: '10000000-0000-4000-8000-000000000001',
  siti: '10000000-0000-4000-8000-000000000002',
  ahmad: '10000000-0000-4000-8000-000000000003',
  dewi: '10000000-0000-4000-8000-000000000004',
  rizky: '10000000-0000-4000-8000-000000000005',
} as const;

/** Waktu ISO `hari` hari dari sekarang (negatif = lampau). */
export function hariIni(hari: number): string {
  return addDays(new Date(), hari).toISOString();
}

/** Tanggal yyyy-MM-dd (zona perangkat) `hari` hari dari sekarang. */
export function tanggalDari(hari: number): string {
  return format(addDays(new Date(), hari), 'yyyy-MM-dd');
}

export function isiPasienDemo(): void {
  const andi = { dokter_id: idDemo('drg.andi'), dokter_nama: 'drg. Andi Wijaya' };
  const sinta = { dokter_id: idDemo('drg.sinta'), dokter_nama: 'drg. Sinta Maharani' };
  supabaseFake.isi('v_pasien', [
    {
      id: ID_PASIEN.budi,
      no_rm: 'RM-2026-0001',
      nama: 'Budi Santoso',
      tgl_lahir: '1990-03-14',
      umur: 36,
      jenis_kelamin: 'L',
      gigi: '36',
      ...andi,
      status: 'baru',
      created_at: new Date().toISOString(),
      keluhan: 'Gigi berlubang, ngilu saat minum dingin',
    },
    {
      id: ID_PASIEN.siti,
      no_rm: 'RM-2026-0002',
      nama: 'Siti Rahmawati',
      tgl_lahir: '1985-08-21',
      umur: 41,
      telepon: '081234567802',
      alamat: 'Jl. Kaliurang Km 5, Sleman',
      jenis_kelamin: 'P',
      gigi: '46',
      ...andi,
      status: 'dalam_perawatan',
      created_at: '2026-11-27T03:00:00Z',
      keluhan: 'Gigi geraham kanan bawah sakit saat mengunyah',
      kasus_status: 'aktif',
      kasus_mulai: '2026-11-27T02:00:00Z',
      current_node: 'P05',
      siklus: 1,
      jalur: 'multi',
      kunjungan_ke: 2,
      kunjungan_terbuka: false,
      jadwal_kontrol: null,
      langkah_terakhir_node_id: 'P05',
      langkah_terakhir_tindakan_id: 'T04',
      langkah_terakhir_at: hariIni(-3),
      kasus_updated_at: hariIni(-3),
      kasus_selesai: null,
    },
    {
      id: ID_PASIEN.ahmad,
      no_rm: 'RM-2026-0003',
      nama: 'Ahmad Fauzi',
      tgl_lahir: '1978-04-02',
      umur: 48,
      jenis_kelamin: 'L',
      gigi: '21',
      ...andi,
      status: 'menunggu_kontrol',
      created_at: '2026-10-05T03:00:00Z',
      kasus_status: 'aktif',
      current_node: 'P07',
      siklus: 1,
      jalur: 'sekali',
      kunjungan_ke: 2,
      kunjungan_terbuka: false,
      jadwal_kontrol: format(addMonths(new Date(), 5), 'yyyy-MM-dd'),
      langkah_terakhir_node_id: 'P06',
      langkah_terakhir_tindakan_id: null,
      langkah_terakhir_at: hariIni(-30),
      kasus_updated_at: hariIni(-30),
      kasus_selesai: null,
    },
    {
      id: ID_PASIEN.dewi,
      no_rm: 'RM-2026-0004',
      nama: 'Dewi Lestari',
      tgl_lahir: '1995-02-17',
      umur: 31,
      jenis_kelamin: 'P',
      gigi: '16',
      ...sinta,
      status: 'berhasil',
      created_at: '2026-06-02T03:00:00Z',
      kasus_status: 'berhasil',
      current_node: 'SELESAI',
      siklus: 1,
      jalur: 'sekali',
      kunjungan_ke: 4,
      kunjungan_terbuka: false,
      langkah_terakhir_node_id: 'P07',
      langkah_terakhir_tindakan_id: 'T06',
      langkah_terakhir_at: '2026-12-07T03:00:00Z',
      kasus_selesai: '2026-12-07T03:00:00Z',
    },
    {
      id: ID_PASIEN.rizky,
      no_rm: 'RM-2026-0005',
      nama: 'Rizky Pratama',
      tgl_lahir: '1988-06-30',
      umur: 38,
      jenis_kelamin: 'L',
      gigi: '37',
      ...sinta,
      status: 'gagal',
      created_at: '2026-05-12T03:00:00Z',
      kasus_status: 'gagal',
      current_node: 'SELESAI',
      siklus: 1,
      jalur: 'multi',
      kunjungan_ke: 5,
      kunjungan_terbuka: false,
      langkah_terakhir_node_id: 'P07',
      langkah_terakhir_tindakan_id: 'T05',
      langkah_terakhir_at: '2026-11-20T03:00:00Z',
      kasus_selesai: '2026-11-20T03:00:00Z',
    },
  ]);
}
