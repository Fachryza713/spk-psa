// Membangun isi seed-data.json dari skenario FSD §10.7 dengan menjalankan mesin inferensi
// (evaluate → buildEntry → applyEffects), bukan menulis riwayat manual. Dengan begitu riwayat
// demo selalu konsisten dengan aturan R01–R14.
//
// Perubahan kasus mengikuti semantik RPC di supabase/migrations/0004_rpc.sql
// (simpan_langkah, konfirmasi_tindakan, akhiri_kunjungan, buka_kunjungan).
//
// Semua waktu dihitung terhadap tanggal acuan tetap, lalu disimpan sebagai offset. Hasilnya
// sama setiap kali dibangun ulang, dan saat dimuat offset ditambahkan ke waktu sekarang.
import { fileURLToPath } from 'node:url';
import { addDays, addMinutes, differenceInCalendarDays, parseISO } from 'date-fns';
import { applyEffects, buildEntry, evaluate } from '@/engine/inference';
import { usernameToEmail } from '@/lib/auth-email';
import type { CurrentNode, InputPemeriksaan, NodeId } from '@/types';
import type {
  SeedData,
  SeedKasus,
  SeedPasien,
  SeedUser,
  SeedWaktu,
} from '../supabase/functions/_shared/seed.ts';

export const SEED_DATA_PATH = fileURLToPath(
  new URL('../supabase/functions/_shared/seed-data.json', import.meta.url),
);

/** Tanggal acuan tetap (waktu lokal). Hanya selisih terhadap tanggal ini yang disimpan. */
const ACUAN = new Date(2026, 0, 15, 9, 0, 0);
/** Jeda antarlangkah dalam satu kunjungan, dalam menit. */
const JEDA_LANGKAH = 5;

function keDate(w: SeedWaktu): Date {
  return addMinutes(addDays(ACUAN, w.dayOffset), w.minuteOffset);
}

function hariDari(tanggal: string): number {
  return differenceInCalendarDays(parseISO(tanggal), ACUAN);
}

/** Simulasi satu kasus PSA, langkah demi langkah, seperti yang dilakukan dokter di aplikasi. */
class Perawatan {
  private readonly kasus: SeedKasus;
  private hari: number;
  private menit = 0;

  constructor(hariMulai: number) {
    this.hari = hariMulai;
    this.kasus = {
      siklus: 1,
      jalur: null,
      current_node: 'P01',
      kunjungan_ke: 1,
      kunjungan_terbuka: true,
      jadwal_kontrol: null,
      status: 'aktif',
      jumlah_langkah: 0,
      mulai: { dayOffset: hariMulai, minuteOffset: -5 },
      selesai: null,
      riwayat: [],
    };
  }

  /** "Simpan hasil" (FSD §7.6 B, RPC simpan_langkah). */
  langkah(node: NodeId, input: InputPemeriksaan, catatan?: string): this {
    const k = this.kasus;
    if (k.status !== 'aktif' || !k.kunjungan_terbuka) {
      throw new Error(`Skenario seed: ${node} disimpan saat kasus selesai atau kunjungan ditutup`);
    }

    const waktu: SeedWaktu = { dayOffset: this.hari, minuteOffset: this.menit };
    const hasil = evaluate(node, input);
    const entry = buildEntry(
      { current_node: k.current_node as CurrentNode },
      node,
      input,
      hasil,
      catatan,
    );
    const patch = applyEffects({ siklus: k.siklus }, hasil, keDate(waktu));

    k.riwayat.push({
      siklus: k.siklus,
      kunjungan_ke: k.kunjungan_ke,
      perawatan_ke: entry.perawatan_ke,
      node_id: entry.node_id,
      input: entry.input,
      rule_id: entry.rule_id,
      tindakan_id: entry.tindakan_id ?? null,
      tindakan_dikonfirmasi: entry.tindakan_id ? false : null,
      next_node: entry.next_node,
      catatan: entry.catatan ?? null,
      waktu,
    });

    k.current_node = entry.next_node;
    if ('jalur' in patch) k.jalur = patch.jalur ?? null;
    if ('jadwal_kontrol' in patch) {
      k.jadwal_kontrol = patch.jadwal_kontrol
        ? { dayOffset: hariDari(patch.jadwal_kontrol) }
        : null;
    }
    if (patch.siklus !== undefined) k.siklus = patch.siklus;
    if (patch.status) {
      k.status = patch.status;
      k.selesai = waktu;
      k.kunjungan_terbuka = false;
    }
    k.jumlah_langkah += 1;
    this.menit += JEDA_LANGKAH;
    return this;
  }

  /** Tombol utama kartu rekomendasi (FSD §7.5, RPC konfirmasi_tindakan). */
  konfirmasi(): this {
    const terakhir = this.kasus.riwayat.at(-1);
    if (!terakhir || terakhir.tindakan_id === null) {
      throw new Error('Skenario seed: tidak ada tindakan untuk dikonfirmasi');
    }
    terakhir.tindakan_dikonfirmasi = true;
    return this;
  }

  /** Akhiri kunjungan (FSD §7.8, RPC akhiri_kunjungan). */
  akhiriKunjungan(): this {
    this.kasus.kunjungan_terbuka = false;
    const terakhir = this.kasus.riwayat.at(-1);
    if (terakhir?.tindakan_dikonfirmasi === false) terakhir.tindakan_dikonfirmasi = true;
    return this;
  }

  /**
   * Kunjungan berikutnya (FSD §7.6 A2, RPC buka_kunjungan). Tanpa argumen, pasien datang
   * tepat pada jadwal kontrol.
   */
  kunjunganBerikutnya(hari?: number): this {
    const k = this.kasus;
    const tujuan = hari ?? k.jadwal_kontrol?.dayOffset;
    if (tujuan === undefined || k.status !== 'aktif' || k.kunjungan_terbuka) {
      throw new Error('Skenario seed: kunjungan berikutnya tidak bisa dibuka');
    }
    if (tujuan > 0) throw new Error(`Skenario seed: kunjungan di masa depan (hari ${tujuan})`);
    k.kunjungan_ke += 1;
    k.kunjungan_terbuka = true;
    this.hari = tujuan;
    this.menit = 0;
    return this;
  }

  hasil(): SeedKasus {
    return this.kasus;
  }
}

const SEMUA_NEGATIF = { perkusi: 'negatif', palpasi: 'negatif', mobilitas: 'negatif' };

/** P01 bersih → P02 tidak sakit → P03 negatif → P04 negatif → P05 sekali selesai, akhiri kunjungan. */
function sampaiPengisianSaluranAkar(p: Perawatan): Perawatan {
  return p
    .langkah('P01', { hasil: 'bersih' })
    .langkah('P02', { hasil: 'tidak_sakit' })
    .langkah('P03', { hasil: 'negatif' })
    .langkah('P04', SEMUA_NEGATIF)
    .langkah('P05', { jalur: 'sekali', status: 'selesai' })
    .akhiriKunjungan();
}

const AKUN: Omit<SeedUser, 'email'>[] = [
  { username: 'admin', password: 'admin123', nama: 'Admin Klinik', role: 'admin' },
  { username: 'resepsionis', password: 'resep123', nama: 'Rina Wulandari', role: 'resepsionis' },
  { username: 'drg.andi', password: 'dokter123', nama: 'drg. Andi Wijaya', role: 'dokter' },
  { username: 'drg.sinta', password: 'dokter123', nama: 'drg. Sinta Maharani', role: 'dokter' },
];

type DataPasien = Omit<SeedPasien, 'terdaftar' | 'kasus'>;

function pasienDenganKasus(data: DataPasien, perawatan: Perawatan): SeedPasien {
  const kasus = perawatan.hasil();
  return {
    ...data,
    // Didaftarkan 20 menit sebelum perawatan pertama.
    terdaftar: { dayOffset: kasus.mulai.dayOffset, minuteOffset: -20 },
    kasus,
  };
}

/** Isi seed-data.json (FSD §10.7). */
export function buildSeedData(): SeedData {
  const pasien: SeedPasien[] = [
    {
      nama: 'Budi Santoso',
      tgl_lahir: '1990-04-12',
      jenis_kelamin: 'L',
      telepon: '081234567801',
      alamat: 'Jl. Kaliurang Km 5, Sleman',
      keluhan: 'Gigi geraham kiri bawah berlubang dan ngilu saat minum dingin.',
      gigi: '36',
      dokter: 'drg.andi',
      terdaftar: { dayOffset: 0, minuteOffset: -45 },
      kasus: null,
    },
    pasienDenganKasus(
      {
        nama: 'Siti Rahmawati',
        tgl_lahir: '1985-08-23',
        jenis_kelamin: 'P',
        telepon: '081234567802',
        alamat: 'Jl. Malioboro No. 12, Yogyakarta',
        keluhan: 'Gigi geraham kanan bawah sakit berdenyut.',
        gigi: '46',
        dokter: 'drg.andi',
      },
      new Perawatan(-10)
        .langkah('P01', { hasil: 'bersih' })
        .langkah('P02', { hasil: 'sakit' }, 'Nyeri spontan sejak tiga hari lalu.')
        .konfirmasi()
        .langkah('P02', { hasil: 'tidak_sakit' })
        .langkah('P03', { hasil: 'positif' })
        .konfirmasi()
        .langkah('P03', { hasil: 'negatif' })
        .langkah('P04', SEMUA_NEGATIF)
        .langkah(
          'P05',
          { jalur: 'multi', status: 'belum_selesai' },
          'Saluran akar sempit, pengisian dilanjutkan kunjungan berikutnya.',
        )
        .akhiriKunjungan()
        .kunjunganBerikutnya(-3)
        .langkah('P05', { jalur: 'multi', status: 'belum_selesai' })
        .akhiriKunjungan(),
    ),
    pasienDenganKasus(
      {
        nama: 'Ahmad Fauzi',
        tgl_lahir: '1978-11-05',
        jenis_kelamin: 'L',
        telepon: '081234567803',
        alamat: 'Jl. Gejayan No. 8, Sleman',
        keluhan: 'Gigi depan atas berubah warna setelah terbentur.',
        gigi: '21',
        dokter: 'drg.andi',
      },
      // Kunjungan kontrol 1 minggu sekitar sebulan lalu → kontrol 6 bulan sekitar 5 bulan lagi.
      sampaiPengisianSaluranAkar(new Perawatan(-37))
        .kunjunganBerikutnya()
        .langkah('P06', { hasil: 'tidak_sakit' })
        .akhiriKunjungan(),
    ),
    pasienDenganKasus(
      {
        nama: 'Dewi Lestari',
        tgl_lahir: '1995-02-17',
        jenis_kelamin: 'P',
        telepon: '081234567804',
        alamat: 'Jl. Parangtritis Km 3, Bantul',
        keluhan: 'Gigi geraham kanan atas sakit saat mengunyah.',
        gigi: '16',
        dokter: 'drg.sinta',
      },
      sampaiPengisianSaluranAkar(new Perawatan(-200))
        .kunjunganBerikutnya()
        .langkah('P06', { hasil: 'tidak_sakit' })
        .akhiriKunjungan()
        .kunjunganBerikutnya()
        .langkah('P07', { hasil: 'tidak_sakit' }),
    ),
    pasienDenganKasus(
      {
        nama: 'Rizky Pratama',
        tgl_lahir: '1988-06-30',
        jenis_kelamin: 'L',
        telepon: '081234567805',
        alamat: 'Jl. Magelang Km 7, Sleman',
        keluhan: 'Gigi geraham kiri bawah bengkak dan sakit.',
        gigi: '37',
        dokter: 'drg.sinta',
      },
      new Perawatan(-215)
        .langkah('P01', { hasil: 'kotor' }, 'Banyak karang gigi.')
        .konfirmasi()
        .langkah('P01', { hasil: 'bersih' })
        .langkah('P02', { hasil: 'tidak_sakit' })
        .langkah('P03', { hasil: 'negatif' })
        .langkah('P04', { perkusi: 'positif', palpasi: 'negatif', mobilitas: 'negatif' })
        .konfirmasi()
        .langkah('P03', { hasil: 'negatif' })
        .langkah('P04', SEMUA_NEGATIF)
        .langkah('P05', { jalur: 'sekali', status: 'selesai' })
        .akhiriKunjungan()
        .kunjunganBerikutnya()
        .langkah('P06', { hasil: 'tidak_sakit' })
        .akhiriKunjungan()
        .kunjunganBerikutnya()
        .langkah('P07', { hasil: 'sakit' }, 'Nyeri tekan dan gambaran radiolusen di apeks.'),
    ),
  ];

  const urutan = (p: SeedPasien) => p.terdaftar.dayOffset * 1440 + p.terdaftar.minuteOffset;

  return {
    version: 1,
    pendaftar: 'resepsionis',
    users: AKUN.map((u) => ({ ...u, email: usernameToEmail(u.username) })),
    pasien: [...pasien].sort((a, b) => urutan(a) - urutan(b)),
  };
}
