import { describe, expect, it } from 'vitest';
import {
  formatHari,
  formatJarakTanggal,
  formatRelatif,
  formatTanggalPanjang,
  formatTanggalSingkat,
  selisihHari,
  tanggalIso,
} from './format';

// Semua waktu dibuat dengan zona perangkat, sama seperti di browser.
const NOW = new Date(2026, 11, 13, 9, 0); // Minggu, 13 Des 2026 09.00

describe('format tanggal', () => {
  it('tanggal singkat dan panjang', () => {
    expect(formatTanggalSingkat('2026-12-14')).toBe('14 Des 2026');
    expect(formatTanggalPanjang(NOW)).toBe('Minggu, 13 Desember 2026');
  });

  it('relatif lampau: baru saja, jam, hari kalender, bulan', () => {
    expect(formatRelatif(new Date(2026, 11, 13, 8, 59, 30).toISOString(), NOW)).toBe('baru saja');
    expect(formatRelatif(new Date(2026, 11, 13, 7, 0).toISOString(), NOW)).toBe('2 jam lalu');
    expect(formatRelatif(new Date(2026, 11, 12, 23, 0).toISOString(), NOW)).toBe('1 hari lalu');
    expect(formatRelatif(new Date(2026, 11, 10, 10, 0).toISOString(), NOW)).toBe('3 hari lalu');
    expect(formatRelatif(new Date(2026, 9, 13, 10, 0).toISOString(), NOW)).toBe('2 bulan lalu');
  });

  it('jarak tanggal jadwal: hari ini, dalam n hari, n hari lalu, bulan', () => {
    expect(formatJarakTanggal('2026-12-13', NOW)).toBe('hari ini');
    expect(formatJarakTanggal('2026-12-20', NOW)).toBe('dalam 7 hari');
    expect(formatJarakTanggal('2026-12-06', NOW)).toBe('7 hari lalu');
    expect(formatJarakTanggal('2027-05-13', NOW)).toBe('dalam 5 bulan');
    expect(selisihHari('2026-12-12', NOW)).toBe(-1);
  });
});

describe('formatHari, tanggalIso', () => {
  it('nama hari dan tanggal yyyy-MM-dd zona perangkat', () => {
    expect(formatHari('2026-12-21')).toBe('Senin');
    expect(tanggalIso(new Date(2026, 11, 13, 23, 30))).toBe('2026-12-13');
  });
});
