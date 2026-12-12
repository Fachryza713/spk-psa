// Data uji modul pasien resepsionis: 5 pasien demo (FSD §10.7) di v_pasien fake.
import { idDemo } from './render-app';
import { supabaseFake } from './supabase-fake';

export const ID_PASIEN = {
  budi: '10000000-0000-4000-8000-000000000001',
  siti: '10000000-0000-4000-8000-000000000002',
  ahmad: '10000000-0000-4000-8000-000000000003',
  dewi: '10000000-0000-4000-8000-000000000004',
  rizky: '10000000-0000-4000-8000-000000000005',
} as const;

export function isiPasienDemo(): void {
  const andi = { dokter_id: idDemo('drg.andi'), dokter_nama: 'drg. Andi Wijaya' };
  const sinta = { dokter_id: idDemo('drg.sinta'), dokter_nama: 'drg. Sinta Maharani' };
  supabaseFake.isi('v_pasien', [
    {
      id: ID_PASIEN.budi,
      no_rm: 'RM-2026-0001',
      nama: 'Budi Santoso',
      umur: 36,
      jenis_kelamin: 'L',
      gigi: '36',
      ...andi,
      status: 'baru',
      created_at: new Date().toISOString(),
    },
    {
      id: ID_PASIEN.siti,
      no_rm: 'RM-2026-0002',
      nama: 'Siti Rahmawati',
      umur: 41,
      jenis_kelamin: 'P',
      gigi: '46',
      ...andi,
      status: 'dalam_perawatan',
      created_at: '2026-11-27T03:00:00Z',
    },
    {
      id: ID_PASIEN.ahmad,
      no_rm: 'RM-2026-0003',
      nama: 'Ahmad Fauzi',
      umur: 48,
      jenis_kelamin: 'L',
      gigi: '21',
      ...andi,
      status: 'menunggu_kontrol',
      created_at: '2026-10-05T03:00:00Z',
    },
    {
      id: ID_PASIEN.dewi,
      no_rm: 'RM-2026-0004',
      nama: 'Dewi Lestari',
      umur: 31,
      jenis_kelamin: 'P',
      gigi: '16',
      ...sinta,
      status: 'berhasil',
      created_at: '2026-06-02T03:00:00Z',
    },
    {
      id: ID_PASIEN.rizky,
      no_rm: 'RM-2026-0005',
      nama: 'Rizky Pratama',
      umur: 38,
      jenis_kelamin: 'L',
      gigi: '37',
      ...sinta,
      status: 'gagal',
      created_at: '2026-05-12T03:00:00Z',
    },
  ]);
}
