// Pembanding teks pesan di kode dengan katalog FSD §11 (prompt 14).
// Dipakai `npm run cek:pesan` (laporan) dan scripts/pesan-katalog.test.ts (gagal jika berbeda).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import * as P from '@/lib/pesan';

/** Isi tabel FSD §11: ID → teks, `\|` di markdown dikembalikan jadi `|`. */
export function bacaKatalog(fsd: string): Map<string, string> {
  const mulai = fsd.indexOf('## 11. Katalog pesan');
  const akhir = fsd.indexOf('\n## ', mulai + 1);
  if (mulai < 0) throw new Error('Bagian "## 11. Katalog pesan" tidak ada di FSD.md');
  const katalog = new Map<string, string>();
  for (const baris of fsd.slice(mulai, akhir < 0 ? undefined : akhir).split('\n')) {
    const m = /^\| (MSG-\d{2}) \| [^|]+ \| (.+) \|\s*$/.exec(baris);
    if (m?.[1] && m[2]) katalog.set(m[1], m[2].replace(/\\\|/g, '|').trim());
  }
  return katalog;
}

// Placeholder katalog dimasukkan apa adanya ke fungsi pembentuk pesan, jadi hasilnya harus
// sama huruf demi huruf dengan teks katalog. Dialog yang dipecah judul + isi digabung spasi.
const n = '{n}' as unknown as number;

/** Teks pesan menurut kode (src/lib/pesan.ts dan supabase/functions/_shared/pesan.ts). */
export const TEKS_KODE: Record<string, string> = {
  'MSG-01': P.MSG_01,
  'MSG-02': P.MSG_02,
  'MSG-03': P.MSG_03,
  'MSG-04': `${P.MSG_04_JUDUL} ${P.MSG_04_ISI}`,
  'MSG-05': P.MSG_05,
  'MSG-06': P.MSG_06,
  'MSG-10': P.MSG_10,
  'MSG-11': P.MSG_11,
  'MSG-12': P.msg12('{username}'),
  'MSG-13': P.MSG_13,
  'MSG-14': P.MSG_14,
  'MSG-15': P.MSG_15,
  'MSG-16': P.msg16('{nama}'),
  'MSG-17': P.msg17('{nama}', n),
  'MSG-18': `${P.msg18Judul('{nama}', '{peran}')} ${P.MSG_18_ISI}`,
  'MSG-19': P.msg19('{nama}'),
  'MSG-20': `${P.MSG_20_JUDUL} ${P.MSG_20_ISI}`,
  'MSG-21': P.MSG_21,
  'MSG-22': P.MSG_22,
  'MSG-23': P.MSG_23,
  'MSG-24': P.MSG_24,
  'MSG-25': P.msg25('{max}' as unknown as number),
  'MSG-26': P.MSG_26,
  'MSG-27': P.MSG_27,
  'MSG-28': P.msg28('{nama}', '{noRM}'),
  'MSG-29': `${P.MSG_29_JUDUL} ${P.MSG_29_ISI}`,
  'MSG-30': P.MSG_30,
  'MSG-31': P.msg31('{nama}', '{dokter}'),
  'MSG-32': P.MSG_32,
  'MSG-33': P.msg33('{1 minggu | 6 bulan}', '{tanggal}', '{relatif}'),
  'MSG-34': P.MSG_34,
  'MSG-35': P.msg35('{node}', '{next}'),
  'MSG-36': P.MSG_36,
  'MSG-37': P.msg37('{tanggal}'),
  'MSG-38': `${P.MSG_38_JUDUL} ${P.msg38('{node}')}`,
  'MSG-39': P.MSG_39,
  'MSG-40': P.MSG_40,
  'MSG-41': P.MSG_41,
  'MSG-42': `${P.msg42Judul('{n+1}' as unknown as number)} ${P.MSG_42_ISI}`,
  'MSG-52': P.MSG_52,
};

/** Pesan katalog yang sengaja tidak dipakai, beserta alasannya. */
export const TIDAK_DIPAKAI: Record<string, string> = {
  'MSG-50': 'Data tersimpan di Supabase, bukan localStorage; tidak ada data lokal yang bisa rusak.',
  'MSG-51': 'Tidak ada versi data lokal; skema database dikelola lewat migration.',
};

export interface Temuan {
  id: string;
  jenis: 'beda' | 'tidak-ada-di-kode' | 'tidak-ada-di-katalog' | 'rujukan-salah' | 'teks-ganda';
  detail: string;
}

const KODE = /\.(ts|tsx)$/;
const BUKAN_SUMBER = /\.test\.(ts|tsx)$|[\\/]test[\\/]|[\\/]types[\\/]database\.ts$/;

function daftarFile(dir: string): string[] {
  return readdirSync(dir).flatMap((nama) => {
    const p = join(dir, nama);
    if (statSync(p).isDirectory()) return daftarFile(p);
    return KODE.test(p) && !BUKAN_SUMBER.test(p) ? [p] : [];
  });
}

/**
 * Bandingkan kode dengan katalog:
 * 1. setiap pesan katalog ada di kode dengan teks yang sama persis (kecuali TIDAK_DIPAKAI);
 * 2. setiap rujukan `MSG-xx` di komentar/kode ada di katalog;
 * 3. teks pesan tetap tidak ditulis ulang di luar file pesan (harus memakai konstanta).
 */
export function cekPesan(akar: string): { katalog: Map<string, string>; temuan: Temuan[] } {
  const katalog = bacaKatalog(readFileSync(join(akar, 'docs/FSD.md'), 'utf8'));
  const temuan: Temuan[] = [];

  for (const [id, teks] of katalog) {
    if (id in TIDAK_DIPAKAI) continue;
    const kode = TEKS_KODE[id];
    if (kode === undefined) temuan.push({ id, jenis: 'tidak-ada-di-kode', detail: teks });
    else if (kode !== teks)
      temuan.push({ id, jenis: 'beda', detail: `katalog: ${teks}\n    kode:    ${kode}` });
  }
  for (const id of Object.keys(TEKS_KODE)) {
    if (!katalog.has(id))
      temuan.push({ id, jenis: 'tidak-ada-di-katalog', detail: TEKS_KODE[id] ?? '' });
  }

  const fileSumber = [
    ...daftarFile(join(akar, 'src')),
    ...daftarFile(join(akar, 'supabase/functions')),
  ];
  const filePesan = /[\\/](lib|_shared)[\\/]pesan\.ts$/;
  // Teks tetap (tanpa placeholder) yang cukup panjang untuk dikenali.
  const teksTetap = [...katalog].filter(
    ([id, t]) => !/\{/.test(t) && t.length > 15 && !(id in TIDAK_DIPAKAI),
  );
  for (const file of fileSumber) {
    const isi = readFileSync(file, 'utf8');
    const rel = relative(akar, file).replace(/\\/g, '/');
    for (const m of isi.matchAll(/MSG-(\d{2})/g)) {
      const id = `MSG-${m[1]}`;
      if (!katalog.has(id)) temuan.push({ id, jenis: 'rujukan-salah', detail: rel });
    }
    if (filePesan.test(file)) continue;
    for (const [id, teks] of teksTetap) {
      if (isi.includes(`'${teks}'`) || isi.includes(`"${teks}"`) || isi.includes(`\`${teks}\``))
        temuan.push({
          id,
          jenis: 'teks-ganda',
          detail: `${rel} menulis ulang teks; pakai konstanta`,
        });
    }
  }
  return { katalog, temuan };
}
