import { describe, expect, it } from 'vitest';
import type { PasienDashboard } from '@/lib/db/pasien';
import {
  bacaTab,
  inisial,
  jumlahPerluDitangani,
  kelompokkanPasien,
  namaSapaan,
  tabDefault,
  waktuSapaan,
} from './dashboard';

function pasien(nama: string, data: Partial<PasienDashboard>): PasienDashboard {
  return {
    id: nama,
    no_rm: 'RM-2026-0001',
    nama,
    gigi: '36',
    keluhan: null,
    created_at: '2026-12-01T00:00:00Z',
    status: 'baru',
    current_node: null,
    siklus: null,
    jalur: null,
    kunjungan_ke: null,
    jadwal_kontrol: null,
    kasus_updated_at: null,
    kasus_selesai: null,
    langkah_terakhir_node_id: null,
    langkah_terakhir_tindakan_id: null,
    langkah_terakhir_at: null,
    ...data,
  };
}

const nama = (rows: PasienDashboard[]) => rows.map((p) => p.nama);

describe('kelompokkanPasien (FSD §6.2)', () => {
  const k = kelompokkanPasien([
    pasien('Baru2', { created_at: '2026-12-10T00:00:00Z' }),
    pasien('Baru1', { created_at: '2026-12-01T00:00:00Z' }),
    pasien('Rawat lama', {
      status: 'dalam_perawatan',
      langkah_terakhir_at: '2026-12-01T00:00:00Z',
    }),
    pasien('Rawat baru', {
      status: 'dalam_perawatan',
      langkah_terakhir_at: '2026-12-11T00:00:00Z',
    }),
    pasien('Kontrol jauh', { status: 'menunggu_kontrol', jadwal_kontrol: '2027-05-01' }),
    pasien('Kontrol dekat', { status: 'menunggu_kontrol', jadwal_kontrol: '2026-12-20' }),
    pasien('Gagal', { status: 'gagal', kasus_selesai: '2026-11-01T00:00:00Z' }),
    pasien('Berhasil', { status: 'berhasil', kasus_selesai: '2026-12-05T00:00:00Z' }),
  ]);

  it('urutan per tab', () => {
    expect(nama(k.baru)).toEqual(['Baru1', 'Baru2']);
    expect(nama(k.dalam_perawatan)).toEqual(['Rawat baru', 'Rawat lama']);
    expect(nama(k.menunggu_kontrol)).toEqual(['Kontrol dekat', 'Kontrol jauh']);
    expect(nama(k.selesai)).toEqual(['Berhasil', 'Gagal']);
    expect(jumlahPerluDitangani(k)).toBe(6);
  });

  it('tab default: Pasien baru jika ada, selain itu Dalam perawatan', () => {
    expect(tabDefault(k)).toBe('baru');
    expect(tabDefault({ ...k, baru: [] })).toBe('dalam_perawatan');
  });
});

describe('bacaTab, sapaan, inisial', () => {
  it('hanya nilai ?tab= yang dikenal', () => {
    expect(bacaTab('selesai')).toBe('selesai');
    expect(bacaTab('lain')).toBeNull();
    expect(bacaTab(null)).toBeNull();
  });

  it.each([
    [3, 'malam'],
    [4, 'pagi'],
    [10, 'pagi'],
    [11, 'siang'],
    [14, 'siang'],
    [15, 'sore'],
    [17, 'sore'],
    [18, 'malam'],
    [23, 'malam'],
  ] as const)('jam %i → %s', (jam, hasil) => {
    expect(waktuSapaan(jam)).toBe(hasil);
  });

  it('nama sapaan dan inisial', () => {
    expect(namaSapaan('drg. Andi Wijaya')).toBe('drg. Andi');
    expect(namaSapaan('Budi Santoso')).toBe('Budi');
    expect(inisial('Siti Rahmawati')).toBe('SR');
    expect(inisial('Ahmad')).toBe('A');
  });
});
