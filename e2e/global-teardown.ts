import { execSync } from 'node:child_process';

/** Pulihkan data demo setelah uji: uji mengubah pasien seed (Budi, Siti). */
export default function globalTeardown() {
  execSync('npm run seed', { stdio: 'inherit' });
}
