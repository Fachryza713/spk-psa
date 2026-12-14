// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { bacaKatalog, cekPesan, TEKS_KODE, TIDAK_DIPAKAI } from './pesan-katalog';

const akar = fileURLToPath(new URL('..', import.meta.url));

describe('Katalog pesan FSD §11', () => {
  it('membaca tabel katalog, termasuk `\\|` di dalam teks', () => {
    const md = [
      '## 11. Katalog pesan',
      '',
      '| ID | Jenis | Teks |',
      '|---|---|---|',
      '| MSG-01 | inline | Username wajib diisi. |',
      '| MSG-33 | info | Kontrol paska {1 minggu \\| 6 bulan} dijadwalkan {tanggal}. |',
      '',
      '## 12. Lain',
      '| MSG-99 | x | bukan katalog |',
    ].join('\n');
    expect([...bacaKatalog(md)]).toEqual([
      ['MSG-01', 'Username wajib diisi.'],
      ['MSG-33', 'Kontrol paska {1 minggu | 6 bulan} dijadwalkan {tanggal}.'],
    ]);
  });

  it('setiap pesan di kode sama persis dengan katalog dan tidak ditulis ulang', () => {
    const { katalog, temuan } = cekPesan(akar);
    expect(temuan).toEqual([]);
    // Semua ID katalog tercakup: dipakai di kode atau dicatat sebagai tidak dipakai.
    expect([...katalog.keys()].sort()).toEqual(
      [...Object.keys(TEKS_KODE), ...Object.keys(TIDAK_DIPAKAI)].sort(),
    );
  });
});
