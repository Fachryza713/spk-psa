import { lazy, Suspense, type ReactElement } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { MemuatHalaman } from './components/layout/MemuatHalaman';
import { KeHalamanAwal, RequireRole } from './components/layout/RequireRole';
import { RUTE, SEMUA_PERAN, type RutePath } from './features/auth/akses';
import { Forbidden } from './routes/Forbidden';
import { Users } from './routes/admin/Users';
import { Dashboard } from './routes/dokter/Dashboard';
import { Hasil } from './routes/dokter/Hasil';
import { Perawatan } from './routes/dokter/Perawatan';
import { RekamMedis } from './routes/dokter/RekamMedis';
import { DataPasien } from './routes/resepsionis/Pasien';
import { PasienBaru } from './routes/resepsionis/PasienBaru';
import { Login } from './routes/Login';
import { Segera } from './routes/Segera';

// Halaman pembanding komponen dengan Figma, hanya saat pengembangan (prompt 01).
// Di build produksi import.meta.env.DEV = false, jadi kode dan route ini dibuang.
const UiShowcase = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/UiShowcase').then((m) => ({ default: m.UiShowcase })))
  : null;
// Pohon keputusan memuat React Flow (besar), jadi dipisah ke chunk sendiri.
const PohonKeputusan = lazy(() =>
  import('./routes/PohonKeputusan').then((m) => ({ default: m.PohonKeputusan })),
);

const AppShellDemo = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/AppShellDemo').then((m) => ({ default: m.AppShellDemo })))
  : null;

/** Isi tiap route FSD §2.1. Placeholder diganti halaman sesungguhnya di prompt-nya masing-masing. */
const HALAMAN: Record<RutePath, ReactElement> = {
  '/admin/users': <Users />,
  '/resepsionis/pasien': <DataPasien />,
  '/resepsionis/pasien/baru': <PasienBaru />,
  '/dokter': <Dashboard />,
  '/dokter/pasien/:id/perawatan': <Perawatan />,
  '/dokter/pasien/:id/rekam-medis': <RekamMedis />,
  '/dokter/pasien/:id/hasil': <Hasil />,
  '/pohon-keputusan': (
    <Suspense fallback={<MemuatHalaman />}>
      <PohonKeputusan />
    </Suspense>
  ),
  '/tentang': <Segera judul="Tentang" prompt="14" />,
};

/** Router lengkap FSD §2.1. Guard per route ada di `RequireRole`. */
export function App() {
  return (
    <Suspense fallback={<MemuatHalaman penuh />}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/403" element={<Forbidden />} />
        <Route
          element={
            <RequireRole roles={SEMUA_PERAN}>
              <AppLayout />
            </RequireRole>
          }
        >
          {RUTE.map((rute) => (
            <Route
              key={rute.path}
              path={rute.path}
              element={
                <RequireRole roles={rute.roles} pasien={'pasien' in rute && rute.pasien}>
                  {HALAMAN[rute.path]}
                </RequireRole>
              }
            />
          ))}
        </Route>
        {UiShowcase && <Route path="/_ui" element={<UiShowcase />} />}
        {AppShellDemo && <Route path="/_ui/app-shell" element={<AppShellDemo />} />}
        <Route path="*" element={<KeHalamanAwal />} />
      </Routes>
    </Suspense>
  );
}
