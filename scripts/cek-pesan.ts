// npm run cek:pesan — laporan perbandingan teks pesan di kode dengan katalog FSD §11.
import { fileURLToPath } from 'node:url';
import { cekPesan, TEKS_KODE, TIDAK_DIPAKAI } from './pesan-katalog';

const akar = fileURLToPath(new URL('..', import.meta.url));
const { katalog, temuan } = cekPesan(akar);

console.log(`Katalog FSD §11: ${katalog.size} pesan`);
console.log(`Dicek terhadap kode: ${Object.keys(TEKS_KODE).length} pesan`);
for (const [id, alasan] of Object.entries(TIDAK_DIPAKAI))
  console.log(`Tidak dipakai ${id}: ${alasan}`);

if (temuan.length === 0) {
  console.log('Semua teks pesan sama persis dengan katalog.');
} else {
  for (const t of temuan) console.log(`[${t.jenis}] ${t.id}: ${t.detail}`);
  process.exitCode = 1;
}
