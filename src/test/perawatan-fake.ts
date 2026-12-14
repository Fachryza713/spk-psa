// Tiruan RPC perawatan (supabase/migrations/0004_rpc.sql) di atas tabel supabaseFake, supaya test
// halaman perawatan bisa menjalankan alur lengkap: simpan → kartu berikutnya → refresh.
// Hanya aturan yang memengaruhi UI yang ditiru; RLS dan peran tidak diperiksa di sini.
import { format } from 'date-fns';
import { ID_PASIEN } from './pasien-demo';
import { idDemo } from './render-app';
import { supabaseFake } from './supabase-fake';

type Row = Record<string, unknown>;
type HasilRpc = { data: unknown; error: { message: string; code: string; hint?: string } | null };

export const ID_KASUS = {
  budi: '20000000-0000-4000-8000-000000000001',
  siti: '20000000-0000-4000-8000-000000000002',
  ahmad: '20000000-0000-4000-8000-000000000003',
  dewi: '20000000-0000-4000-8000-000000000004',
  rizky: '20000000-0000-4000-8000-000000000005',
} as const;

/** Waktu entri dibuat berurutan (created_at unik dan naik), mulai sedikit sebelum sekarang. */
let detik = 0;
function waktuBerikut(): string {
  detik += 1;
  return new Date(Date.now() - 3_600_000 + detik * 1000).toISOString();
}

function gagal(message: string, code = 'P0001'): HasilRpc {
  return { data: null, error: { message, code, hint: 'spk_psa' } };
}

function kasusById(id: unknown): Row | undefined {
  return supabaseFake.baris('kasus_psa').find((k) => k.id === id);
}

function kasusBaru(pasienId: string, isi: Row = {}): Row {
  return {
    id: crypto.randomUUID(),
    pasien_id: pasienId,
    siklus: 1,
    jalur: null,
    current_node: 'P01',
    kunjungan_ke: 1,
    kunjungan_terbuka: true,
    jadwal_kontrol: null,
    status: 'aktif',
    jumlah_langkah: 0,
    mulai: new Date().toISOString(),
    selesai: null,
    ...isi,
  };
}

/** Entri riwayat lengkap seperti baris tabel. */
export function entriRiwayat(isi: Row): Row {
  return {
    id: crypto.randomUUID(),
    siklus: 1,
    kunjungan_ke: 1,
    catatan: null,
    tindakan_id: null,
    tindakan_dikonfirmasi: null,
    dokter_id: idDemo('drg.andi'),
    created_at: waktuBerikut(),
    ...isi,
  };
}

function simpanLangkah(args: Row): HasilRpc {
  const kasus = kasusById(args.p_kasus_id);
  if (!kasus) return gagal('Data perawatan tidak ditemukan.', 'P0002');
  const entry = args.p_entry as Row;
  const patch = (args.p_patch ?? {}) as Row;
  if (kasus.status !== 'aktif') {
    return gagal('Perawatan pasien ini sudah selesai. Langkah baru tidak bisa disimpan.');
  }
  if (!kasus.kunjungan_terbuka) {
    return gagal(
      'Kunjungan ini sudah diakhiri. Muat ulang halaman untuk memulai kunjungan berikutnya.',
    );
  }
  if (entry.node_id !== kasus.current_node) {
    return gagal(
      `Tahap ${String(entry.node_id)} tidak sesuai. Pasien sedang di tahap ${String(kasus.current_node)}. Muat ulang halaman.`,
    );
  }
  const baru = entriRiwayat({
    kasus_id: kasus.id,
    pasien_id: kasus.pasien_id,
    siklus: kasus.siklus,
    kunjungan_ke: kasus.kunjungan_ke,
    perawatan_ke: entry.perawatan_ke,
    node_id: entry.node_id,
    input: entry.input,
    rule_id: entry.rule_id,
    tindakan_id: entry.tindakan_id ?? null,
    tindakan_dikonfirmasi: entry.tindakan_id ? false : null,
    next_node: entry.next_node,
    catatan: entry.catatan ?? null,
  });
  supabaseFake.baris('riwayat_entry').push(baru);

  const status = (patch.status as string | undefined) ?? (kasus.status as string);
  Object.assign(kasus, {
    current_node: entry.next_node,
    ...('jalur' in patch ? { jalur: patch.jalur } : {}),
    ...('jadwal_kontrol' in patch ? { jadwal_kontrol: patch.jadwal_kontrol } : {}),
    ...('siklus' in patch ? { siklus: patch.siklus } : {}),
    status,
    selesai: status === 'aktif' ? null : (patch.selesai ?? new Date().toISOString()),
    kunjungan_terbuka:
      status !== 'aktif'
        ? false
        : 'kunjungan_terbuka' in patch
          ? patch.kunjungan_terbuka
          : kasus.kunjungan_terbuka,
    jumlah_langkah: Number(kasus.jumlah_langkah ?? 0) + 1,
  });
  return { data: { ...baru }, error: null };
}

function akhiriKunjungan(args: Row): HasilRpc {
  const kasus = kasusById(args.p_kasus_id);
  if (!kasus) return gagal('Data perawatan tidak ditemukan.', 'P0002');
  if (kasus.status !== 'aktif') return gagal('Perawatan pasien ini sudah selesai.');
  const tanggal = args.p_jadwal_kontrol as string | undefined;
  if (tanggal && tanggal < format(new Date(), 'yyyy-MM-dd')) {
    return gagal('Tanggal kontrol tidak boleh sebelum hari ini.', '22023');
  }
  kasus.kunjungan_terbuka = false;
  if (tanggal) kasus.jadwal_kontrol = tanggal;
  const terakhir = supabaseFake
    .baris('riwayat_entry')
    .filter((r) => r.kasus_id === kasus.id)
    .at(-1);
  if (terakhir?.tindakan_id && terakhir.tindakan_dikonfirmasi === false) {
    terakhir.tindakan_dikonfirmasi = true;
  }
  return { data: { ...kasus }, error: null };
}

/** Prosedur RPC perawatan untuk `supabaseFake.prosedur`. */
export function prosedurPerawatan(nama: string, args: Row): HasilRpc {
  switch (nama) {
    case 'mulai_perawatan': {
      const ada = supabaseFake.baris('kasus_psa').find((k) => k.pasien_id === args.p_pasien_id);
      if (ada) return { data: { ...ada }, error: null };
      const baru = kasusBaru(String(args.p_pasien_id));
      supabaseFake.baris('kasus_psa').push(baru);
      return { data: { ...baru }, error: null };
    }
    case 'buka_kunjungan': {
      const kasus = kasusById(args.p_kasus_id);
      if (!kasus) return gagal('Data perawatan tidak ditemukan.', 'P0002');
      if (kasus.status === 'aktif' && !kasus.kunjungan_terbuka) {
        kasus.kunjungan_ke = Number(kasus.kunjungan_ke) + 1;
        kasus.kunjungan_terbuka = true;
      }
      return { data: { ...kasus }, error: null };
    }
    case 'simpan_langkah':
      return simpanLangkah(args);
    case 'konfirmasi_tindakan': {
      const entri = supabaseFake.baris('riwayat_entry').find((r) => r.id === args.p_entry_id);
      if (!entri) return gagal('Langkah perawatan tidak ditemukan.', 'P0002');
      if (entri.tindakan_id) entri.tindakan_dikonfirmasi = true;
      return { data: null, error: null };
    }
    case 'akhiri_kunjungan':
      return akhiriKunjungan(args);
    case 'mulai_siklus_baru': {
      const kasus = kasusById(args.p_kasus_id);
      if (!kasus) return gagal('Data perawatan tidak ditemukan.', 'P0002');
      if (kasus.status !== 'gagal') {
        return gagal('Siklus baru hanya bisa dimulai jika perawatan gagal.');
      }
      Object.assign(kasus, {
        siklus: Number(kasus.siklus) + 1,
        status: 'aktif',
        selesai: null,
        current_node: 'P01',
        jalur: null,
        jadwal_kontrol: null,
        kunjungan_terbuka: true,
      });
      return { data: { ...kasus }, error: null };
    }
    default:
      return { data: null, error: null };
  }
}

/** Baris kasus fake untuk diperiksa test. */
export function kasusFake(pasienId: string): Row | undefined {
  return supabaseFake.baris('kasus_psa').find((k) => k.pasien_id === pasienId);
}

/** Entri riwayat fake satu pasien, urut dibuat. */
export function riwayatFake(pasienId: string): Row[] {
  return supabaseFake.baris('riwayat_entry').filter((r) => r.pasien_id === pasienId);
}

/**
 * Kasus demo seperti seed: Budi baru dimulai (P01, kunjungan 1 terbuka), Siti di P05 kunjungan 2
 * (sudah diakhiri, langkah terakhir R10/T04 terkonfirmasi), Ahmad menunggu kontrol 6 bulan.
 * Pasang juga prosedur RPC perawatan.
 */
export function isiKasusDemo(): void {
  supabaseFake.prosedur = prosedurPerawatan;
  supabaseFake.isi('kasus_psa', [
    kasusBaru(ID_PASIEN.budi, { id: ID_KASUS.budi }),
    kasusBaru(ID_PASIEN.siti, {
      id: ID_KASUS.siti,
      current_node: 'P05',
      jalur: 'multi',
      kunjungan_ke: 2,
      kunjungan_terbuka: false,
      jumlah_langkah: 8,
    }),
    kasusBaru(ID_PASIEN.ahmad, {
      id: ID_KASUS.ahmad,
      current_node: 'P07',
      jalur: 'sekali',
      kunjungan_ke: 2,
      kunjungan_terbuka: false,
      jadwal_kontrol: format(new Date(Date.now() + 150 * 86_400_000), 'yyyy-MM-dd'),
      jumlah_langkah: 6,
    }),
  ]);
  const siti = { kasus_id: ID_KASUS.siti, pasien_id: ID_PASIEN.siti };
  const langkahSiti: Row[] = [
    {
      node_id: 'P01',
      perawatan_ke: 1,
      input: { hasil: 'bersih' },
      rule_id: 'R01',
      next_node: 'P02',
    },
    {
      node_id: 'P02',
      perawatan_ke: 2,
      input: { hasil: 'sakit' },
      rule_id: 'R04',
      tindakan_id: 'T02',
      tindakan_dikonfirmasi: true,
      next_node: 'P02',
    },
    {
      node_id: 'P02',
      perawatan_ke: 2,
      input: { hasil: 'tidak_sakit' },
      rule_id: 'R03',
      next_node: 'P03',
    },
    {
      node_id: 'P03',
      perawatan_ke: 3,
      input: { hasil: 'positif' },
      rule_id: 'R06',
      tindakan_id: 'T03',
      tindakan_dikonfirmasi: true,
      next_node: 'P03',
    },
    {
      node_id: 'P03',
      perawatan_ke: 3,
      input: { hasil: 'negatif' },
      rule_id: 'R05',
      next_node: 'P04',
    },
    {
      node_id: 'P04',
      perawatan_ke: 4,
      input: { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' },
      rule_id: 'R07',
      next_node: 'P05',
    },
    {
      node_id: 'P05',
      perawatan_ke: 5,
      input: { jalur: 'multi', status: 'belum_selesai' },
      rule_id: 'R10',
      tindakan_id: 'T04',
      tindakan_dikonfirmasi: true,
      next_node: 'P05',
      catatan: 'Saluran akar bengkok, lanjut kunjungan berikutnya',
    },
    {
      node_id: 'P05',
      perawatan_ke: 5,
      kunjungan_ke: 2,
      input: { jalur: 'multi', status: 'belum_selesai' },
      rule_id: 'R10',
      tindakan_id: 'T04',
      tindakan_dikonfirmasi: true,
      next_node: 'P05',
    },
  ];
  supabaseFake.isi(
    'riwayat_entry',
    langkahSiti.map((l) => entriRiwayat({ ...siti, ...l })),
  );
}

/** Langkah jalur bahagia P01 → P06 tidak sakit (kunjungan 1: P01–P05, kunjungan 2: P06). */
function langkahSampaiP07(): Row[] {
  return [
    {
      node_id: 'P01',
      perawatan_ke: 1,
      input: { hasil: 'bersih' },
      rule_id: 'R01',
      next_node: 'P02',
    },
    {
      node_id: 'P02',
      perawatan_ke: 2,
      input: { hasil: 'tidak_sakit' },
      rule_id: 'R03',
      next_node: 'P03',
    },
    {
      node_id: 'P03',
      perawatan_ke: 3,
      input: { hasil: 'negatif' },
      rule_id: 'R05',
      next_node: 'P04',
    },
    {
      node_id: 'P04',
      perawatan_ke: 4,
      input: { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' },
      rule_id: 'R07',
      next_node: 'P05',
    },
    {
      node_id: 'P05',
      perawatan_ke: 6,
      input: { jalur: 'sekali', status: 'selesai' },
      rule_id: 'R09',
      next_node: 'P06',
    },
    {
      node_id: 'P06',
      perawatan_ke: 7,
      kunjungan_ke: 2,
      input: { hasil: 'tidak_sakit' },
      rule_id: 'R11',
      next_node: 'P07',
    },
  ];
}

/**
 * Kasus selesai seperti seed (drg.sinta): Dewi berhasil (P07 tidak sakit, T06) dan Rizky gagal
 * (T01, T03, lalu P07 sakit, T05). Dipakai test halaman hasil akhir.
 */
export function isiKasusSelesai(): void {
  supabaseFake.prosedur = prosedurPerawatan;
  const selesai = {
    current_node: 'SELESAI',
    jalur: 'sekali',
    kunjungan_ke: 3,
    kunjungan_terbuka: false,
  };
  supabaseFake.baris('kasus_psa').push(
    kasusBaru(ID_PASIEN.dewi, {
      id: ID_KASUS.dewi,
      ...selesai,
      status: 'berhasil',
      mulai: '2026-06-02T02:00:00',
      selesai: '2026-12-07T03:00:00',
      jumlah_langkah: 7,
    }),
    kasusBaru(ID_PASIEN.rizky, {
      id: ID_KASUS.rizky,
      ...selesai,
      status: 'gagal',
      mulai: '2026-05-13T02:00:00',
      selesai: '2026-11-20T03:00:00',
      jumlah_langkah: 10,
    }),
  );
  const sinta = { dokter_id: idDemo('drg.sinta') };
  const dewi = { ...sinta, kasus_id: ID_KASUS.dewi, pasien_id: ID_PASIEN.dewi };
  const rizky = { ...sinta, kasus_id: ID_KASUS.rizky, pasien_id: ID_PASIEN.rizky };
  const p07 = (hasil: string, rule_id: string, tindakan_id: string): Row => ({
    node_id: 'P07',
    perawatan_ke: 8,
    kunjungan_ke: 3,
    input: { hasil },
    rule_id,
    tindakan_id,
    tindakan_dikonfirmasi: false,
    next_node: 'SELESAI',
  });
  const [p01, ...lanjut] = langkahSampaiP07();
  supabaseFake.baris('riwayat_entry').push(
    ...[...langkahSampaiP07(), p07('tidak_sakit', 'R13', 'T06')].map((l) =>
      entriRiwayat({ ...dewi, ...l }),
    ),
    ...[
      {
        node_id: 'P01',
        perawatan_ke: 1,
        input: { hasil: 'kotor' },
        rule_id: 'R02',
        tindakan_id: 'T01',
        tindakan_dikonfirmasi: true,
        next_node: 'P01',
      },
      p01,
      ...lanjut.slice(0, 2),
      {
        node_id: 'P04',
        perawatan_ke: 4,
        input: { perkusi: 'positif', palpasi: 'negatif', mobilitas: 'negatif' },
        rule_id: 'R08',
        tindakan_id: 'T03',
        tindakan_dikonfirmasi: true,
        next_node: 'P03',
      },
      ...lanjut.slice(1),
      p07('sakit', 'R14', 'T05'),
    ].map((l) => entriRiwayat({ ...rizky, ...(l as Row) })),
  );
}
