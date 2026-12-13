import { describe, expect, it } from 'vitest';
import { kontrolMenuju, LABEL_KONTROL, validasiTanggalKontrol } from './kontrol';

describe('kontrol', () => {
  it('kode kontrol dari aturan R09/R11', () => {
    expect(kontrolMenuju('P06')).toBe('7d');
    expect(kontrolMenuju('P07')).toBe('6m');
    expect(kontrolMenuju('P05')).toBeUndefined();
    expect(LABEL_KONTROL['6m']).toBe('6 bulan');
  });

  it('V-10: tanggal sebelum hari ini → MSG-36', () => {
    expect(validasiTanggalKontrol('2026-12-12', '2026-12-13')).toBe(
      'Tanggal kontrol tidak boleh sebelum hari ini.',
    );
    expect(validasiTanggalKontrol('2026-12-13', '2026-12-13')).toBeUndefined();
    expect(validasiTanggalKontrol('', '2026-12-13')).toBeUndefined();
  });
});
