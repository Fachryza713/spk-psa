import { describe, expect, it } from 'vitest';
import { RULES } from '@/knowledge/psa-tree';
import { kalimatAkibat, susunDaftar } from './daftar';

const r = (id: string) => RULES.find((x) => x.id === id)!;

describe('daftar aturan bertingkat (alternatif teks diagram)', () => {
  it('kalimat akibat dari basis pengetahuan', () => {
    expect(kalimatAkibat(r('R01'))).toBe('Lanjut ke P02');
    expect(kalimatAkibat(r('R02'))).toBe('T01 Rujuk ke bagian perio, lalu cek ulang P01');
    expect(kalimatAkibat(r('R08'))).toBe('T03 Matikan saraf, lalu cek ulang P03');
    expect(kalimatAkibat(r('R09'))).toBe('Jadwal kontrol +7 hari, lanjut ke P06');
    expect(kalimatAkibat(r('R12'))).toBe(
      'T05 Ulangi perawatan dari P01, siklus baru, mulai lagi dari P01',
    );
    expect(kalimatAkibat(r('R13'))).toBe('T06 PSA berhasil, perawatan selesai');
    expect(kalimatAkibat(r('R14'))).toBe(
      'T05 Ulangi perawatan dari P01, PSA gagal, perawatan selesai',
    );
  });

  it('tujuh node, setiap aturan muncul sekali di node-nya', () => {
    const daftar = susunDaftar();
    expect(daftar.map((d) => d.node.id)).toEqual(['P01', 'P02', 'P03', 'P04', 'P05', 'P06', 'P07']);
    expect(daftar.flatMap((d) => d.cabang.map((c) => c.rule.id))).toEqual(RULES.map((x) => x.id));
    expect(daftar[3]?.cabang.map((c) => c.hasil)).toEqual(['Semua negatif', 'Salah satu positif']);
  });
});
