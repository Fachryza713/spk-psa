// npm run seed:generate — bangun ulang supabase/functions/_shared/seed-data.json dari skenario
// FSD §10.7 dengan mesin inferensi. Jalankan ulang setiap kali basis pengetahuan atau skenario berubah,
// lalu commit hasilnya. Test scripts/seed-builder.test.ts gagal jika file ini belum diperbarui.
import { writeFileSync } from 'node:fs';
import { buildSeedData, SEED_DATA_PATH } from './seed-builder';

const data = buildSeedData();
writeFileSync(SEED_DATA_PATH, `${JSON.stringify(data, null, 2)}\n`, 'utf8');

const jumlahRiwayat = data.pasien.reduce((n, p) => n + (p.kasus?.riwayat.length ?? 0), 0);
console.log(
  `seed-data.json diperbarui: ${data.users.length} akun, ${data.pasien.length} pasien, ${jumlahRiwayat} entri riwayat.`,
);
