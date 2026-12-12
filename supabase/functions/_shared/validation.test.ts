import { describe, expect, it } from 'vitest';
import { skemaFormUserBaru, skemaUserBaru } from './validation.ts';

function pesanPerField(hasil: {
  success: boolean;
  error?: { issues: { path: PropertyKey[]; message: string }[] };
}) {
  return Object.fromEntries((hasil.error?.issues ?? []).map((i) => [String(i.path[0]), i.message]));
}

describe('skema user baru (FSD §4.2)', () => {
  it('menerima data valid dan memangkas nama serta username', () => {
    const hasil = skemaUserBaru.parse({
      nama: '  Dewi Anggraini ',
      username: ' dewi.a ',
      password: 'rahasia',
      role: 'dokter',
    });
    expect(hasil).toEqual({
      nama: 'Dewi Anggraini',
      username: 'dewi.a',
      password: 'rahasia',
      role: 'dokter',
    });
  });

  it('semua field salah sekaligus memberi MSG-10, 11, 13, 14, 15 (Figma 25:20366)', () => {
    const hasil = skemaFormUserBaru.safeParse({
      nama: '',
      username: 'Dewi A',
      password: 'abc',
      konfirmasi: 'abcd',
      role: undefined,
    });
    expect(pesanPerField(hasil)).toEqual({
      nama: 'Nama wajib diisi, 3–60 karakter.',
      username: 'Username 3–20 karakter, hanya huruf kecil, angka, titik, dan garis bawah.',
      password: 'Password minimal 6 karakter.',
      konfirmasi: 'Konfirmasi password tidak sama.',
      role: 'Pilih peran user.',
    });
  });

  it('nama lebih dari 60 karakter ditolak', () => {
    const hasil = skemaUserBaru.safeParse({
      nama: 'a'.repeat(61),
      username: 'dewi',
      password: 'rahasia',
      role: 'dokter',
    });
    expect(pesanPerField(hasil).nama).toBe('Nama wajib diisi, 3–60 karakter.');
  });
});
