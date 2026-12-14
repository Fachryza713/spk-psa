import { describe, expect, it } from 'vitest';
import { bolehDibuka, HALAMAN_AWAL, tujuanSetelahLogin } from './akses';

describe('HALAMAN_AWAL (FSD §2.1)', () => {
  it('menunjuk halaman awal setiap peran', () => {
    expect(HALAMAN_AWAL).toEqual({
      admin: '/admin/users',
      resepsionis: '/resepsionis/pasien',
      dokter: '/dokter',
    });
  });
});

describe('bolehDibuka', () => {
  it.each([
    ['admin', '/admin/users', true],
    ['resepsionis', '/admin/users', false],
    ['resepsionis', '/resepsionis/pasien/baru', true],
    ['dokter', '/resepsionis/pasien', false],
    ['dokter', '/dokter/pasien/7b0c/perawatan', true],
    ['dokter', '/dokter/pasien/7b0c/rekam-medis', true],
    ['dokter', '/dokter/pasien/7b0c/hasil', true],
    ['admin', '/dokter', false],
    // Pohon keputusan khusus dokter (review desain 2026-12-14).
    ['admin', '/pohon-keputusan', false],
    ['resepsionis', '/pohon-keputusan', false],
    ['dokter', '/pohon-keputusan', true],
    ['resepsionis', '/tentang', true],
    ['dokter', '/dokter/pasien/7b0c', false],
    ['dokter', '/403', false],
    ['dokter', '/login', false],
  ] as const)('%s membuka %s → %s', (role, path, harapan) => {
    expect(bolehDibuka(role, path)).toBe(harapan);
  });
});

describe('tujuanSetelahLogin', () => {
  it('tanpa redirect → halaman awal peran', () => {
    expect(tujuanSetelahLogin('dokter', null)).toBe('/dokter');
  });

  it('redirect yang diizinkan untuk peran itu dipakai, termasuk query-nya', () => {
    expect(tujuanSetelahLogin('dokter', '/dokter/pasien/abc/rekam-medis?siklus=2')).toBe(
      '/dokter/pasien/abc/rekam-medis?siklus=2',
    );
    expect(tujuanSetelahLogin('admin', '/tentang')).toBe('/tentang');
  });

  it('redirect milik peran lain → halaman awal peran', () => {
    expect(tujuanSetelahLogin('resepsionis', '/admin/users')).toBe('/resepsionis/pasien');
  });

  it('redirect ke pohon keputusan hanya dipakai dokter', () => {
    expect(tujuanSetelahLogin('admin', '/pohon-keputusan')).toBe('/admin/users');
    expect(tujuanSetelahLogin('resepsionis', '/pohon-keputusan')).toBe('/resepsionis/pasien');
    expect(tujuanSetelahLogin('dokter', '/pohon-keputusan?pasien=abc')).toBe(
      '/pohon-keputusan?pasien=abc',
    );
  });

  it.each(['//evil.example/dokter', 'https://evil.example/dokter', '/\\evil.example', 'dokter'])(
    'redirect ke luar aplikasi (%s) diabaikan',
    (redirect) => {
      expect(tujuanSetelahLogin('dokter', redirect)).toBe('/dokter');
    },
  );
});
