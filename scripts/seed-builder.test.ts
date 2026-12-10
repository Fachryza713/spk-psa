// @vitest-environment node
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { evaluate } from '@/engine/inference';
import { USERNAME_EMAIL_DOMAIN } from '@/lib/auth-email';
import type { NodeId } from '@/types';
import type { SeedData, SeedPasien } from '../supabase/functions/_shared/seed.ts';
import { buildSeedData, SEED_DATA_PATH } from './seed-builder';

const tersimpan = JSON.parse(readFileSync(SEED_DATA_PATH, 'utf8')) as SeedData;
const data = buildSeedData();

const pasien = (nama: string): SeedPasien => {
  const p = data.pasien.find((x) => x.nama === nama);
  if (!p) throw new Error(`pasien ${nama} tidak ada`);
  return p;
};

/** Status turunan seperti view v_pasien (FSD §9.3). */
function status(p: SeedPasien): string {
  const k = p.kasus;
  if (!k || k.jumlah_langkah === 0) return 'baru';
  if (k.status !== 'aktif') return k.status;
  if (k.current_node === 'P06' || k.current_node === 'P07') return 'menunggu_kontrol';
  return 'dalam_perawatan';
}

describe('seed-data.json', () => {
  it('sama dengan hasil generate ulang (jalankan `npm run seed:generate` jika berbeda)', () => {
    expect(tersimpan).toEqual(data);
  });
});

describe('akun demo (PRD §5)', () => {
  it('berisi 4 akun dengan password dan peran sesuai PRD', () => {
    expect(data.users.map((u) => [u.username, u.password, u.role])).toEqual([
      ['admin', 'admin123', 'admin'],
      ['resepsionis', 'resep123', 'resepsionis'],
      ['drg.andi', 'dokter123', 'dokter'],
      ['drg.sinta', 'dokter123', 'dokter'],
    ]);
  });

  it('memakai email sintetis username@domain', () => {
    for (const u of data.users) expect(u.email).toBe(`${u.username}@${USERNAME_EMAIL_DOMAIN}`);
  });

  it('pasien didaftarkan resepsionis dan ditangani dokter yang ada', () => {
    expect(data.pendaftar).toBe('resepsionis');
    const dokter = data.users.filter((u) => u.role === 'dokter').map((u) => u.username);
    for (const p of data.pasien) expect(dokter).toContain(p.dokter);
  });
});

describe('pasien demo (FSD §10.7)', () => {
  it.each([
    ['Budi Santoso', 'L', '1990', '36', 'drg.andi', 'baru'],
    ['Siti Rahmawati', 'P', '1985', '46', 'drg.andi', 'dalam_perawatan'],
    ['Ahmad Fauzi', 'L', '1978', '21', 'drg.andi', 'menunggu_kontrol'],
    ['Dewi Lestari', 'P', '1995', '16', 'drg.sinta', 'berhasil'],
    ['Rizky Pratama', 'L', '1988', '37', 'drg.sinta', 'gagal'],
  ])('%s: %s, lahir %s, gigi %s, %s, status %s', (nama, jk, tahun, gigi, dokter, harapan) => {
    const p = pasien(nama);
    expect([p.jenis_kelamin, p.tgl_lahir.slice(0, 4), p.gigi, p.dokter]).toEqual([
      jk,
      tahun,
      gigi,
      dokter,
    ]);
    expect(status(p)).toBe(harapan);
  });

  it('urut tanggal daftar, terlama dulu; Budi didaftarkan hari ini', () => {
    const urut = data.pasien.map((p) => p.terdaftar.dayOffset * 1440 + p.terdaftar.minuteOffset);
    expect(urut).toEqual([...urut].sort((a, b) => a - b));
    expect(pasien('Budi Santoso').terdaftar.dayOffset).toBe(0);
    expect(pasien('Budi Santoso').kasus).toBeNull();
  });

  it('Siti: 2 kunjungan (10 dan 3 hari lalu) dengan T02, T03, T04; berhenti di P05', () => {
    const k = pasien('Siti Rahmawati').kasus;
    if (!k) throw new Error('kasus Siti kosong');
    expect([...new Set(k.riwayat.map((r) => r.kunjungan_ke))]).toEqual([1, 2]);
    expect([...new Set(k.riwayat.map((r) => r.waktu.dayOffset))]).toEqual([-10, -3]);
    expect(k.riwayat.map((r) => r.tindakan_id).filter(Boolean)).toEqual([
      'T02',
      'T03',
      'T04',
      'T04',
    ]);
    expect([k.current_node, k.jalur, k.kunjungan_terbuka]).toEqual(['P05', 'multi', false]);
  });

  it('Ahmad: menunggu kontrol 6 bulan sekitar 5 bulan lagi', () => {
    const k = pasien('Ahmad Fauzi').kasus;
    expect(k?.current_node).toBe('P07');
    expect(k?.jadwal_kontrol?.dayOffset).toBeGreaterThanOrEqual(140);
    expect(k?.jadwal_kontrol?.dayOffset).toBeLessThanOrEqual(160);
  });

  it('Dewi berakhir dengan T06 (R13), Rizky dengan T05 (R14)', () => {
    expect(pasien('Dewi Lestari').kasus?.riwayat.at(-1)).toMatchObject({
      rule_id: 'R13',
      tindakan_id: 'T06',
    });
    expect(pasien('Rizky Pratama').kasus?.riwayat.at(-1)).toMatchObject({
      rule_id: 'R14',
      tindakan_id: 'T05',
    });
  });

  it('semua waktu riwayat sudah lewat (tidak ada kunjungan di masa depan)', () => {
    for (const p of data.pasien) {
      for (const r of p.kasus?.riwayat ?? []) expect(r.waktu.dayOffset).toBeLessThanOrEqual(0);
    }
  });
});

describe('riwayat cocok dengan aturan R01–R14', () => {
  const kasusList = data.pasien.flatMap((p) => (p.kasus ? [[p.nama, p.kasus] as const] : []));

  it.each(kasusList)('%s: setiap entri = hasil evaluate() dan tahapnya bersambung', (_, k) => {
    let node = 'P01';
    for (const r of k.riwayat) {
      expect(r.node_id).toBe(node);
      const hasil = evaluate(r.node_id as NodeId, r.input);
      expect([r.rule_id, r.tindakan_id, r.next_node]).toEqual([
        hasil.rule.id,
        hasil.tindakan?.id ?? null,
        hasil.next,
      ]);
      expect(r.tindakan_dikonfirmasi === null).toBe(r.tindakan_id === null);
      node = r.next_node;
    }
    expect(k.current_node).toBe(node);
    expect(k.jumlah_langkah).toBe(k.riwayat.length);
  });
});
