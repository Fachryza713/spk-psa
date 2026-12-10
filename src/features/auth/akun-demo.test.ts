import { describe, expect, it } from 'vitest';
import { tampilkanAkunDemo } from './akun-demo';

describe('tampilkanAkunDemo (VITE_SHOW_DEMO_ACCOUNTS)', () => {
  it.each([
    [undefined, true],
    ['', true],
    ['true', true],
    ['false', false],
    [' FALSE ', false],
  ])('%j → %s', (nilai, harapan) => {
    expect(tampilkanAkunDemo(nilai)).toBe(harapan);
  });
});
