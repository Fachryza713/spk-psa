import { lazy, Suspense, type ReactElement } from 'react';
import { Route, Routes } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { MemuatHalaman } from './components/layout/MemuatHalaman';
import { KeHalamanAwal, RequireRole } from './components/layout/RequireRole';
import { RUTE, SEMUA_PERAN, type RutePath } from './features/auth/akses';
import { Forbidden } from './routes/Forbidden';
import { Users } from './routes/admin/Users';
import { Login } from './routes/Login';
import { Segera } from './routes/Segera';

// Halaman pembanding komponen dengan Figma, hanya saat pengembangan (prompt 01).
// Di build produksi import.meta.env.DEV = false, jadi kode dan route ini dibuang.
const UiShowcase = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/UiShowcase').then((m) => ({ default: m.UiShowcase })))
  : null;
const AppShellDemo = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/AppShellDemo').then((m) => ({ default: m.AppShellDemo })))
  : null;

const DASHBOARD = { label: 'Dashboard pasien', to: '/dokter' };

/** Isi tiap route FSD §2.1. Placeholder diganti halaman sesungguhnya di prompt-nya masing-masing. */
const HALAMAN: Record<RutePath, ReactElement> = {
  '/admin/users': <Users />,
  '/resepsionis/pasien': <Segera judul="Data pasien" prompt="07" />,
  '/resepsionis/pasien/baru': (
    <Segera
      judul="Daftarkan pasien"
      prompt="07"
      breadcrumbs={[
        { label: 'Data pasien', to: '/resepsionis/pasien' },
        { label: 'Daftarkan pasien' },
      ]}
    />
  ),
  '/dokter': <Segera judul="Dashboard pasien" prompt="08" />,
  '/dokter/pasien/:id/perawatan': (
    <Segera
      judul="Petunjuk perawatan"
      prompt="09"
      breadcrumbs={[DASHBOARD, { label: 'Perawatan' }]}
    />
  ),
  '/dokter/pasien/:id/rekam-medis': (
    <Segera judul="Rekam medis" prompt="11" breadcrumbs={[DASHBOARD, { label: 'Rekam medis' }]} />
  ),
  '/dokter/pasien/:id/hasil': (
    <Segera judul="Hasil akhir" prompt="12" breadcrumbs={[DASHBOARD, { label: 'Hasil akhir' }]} />
  ),
  '/pohon-keputusan': <Segera judul="Pohon keputusan" prompt="13" />,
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
