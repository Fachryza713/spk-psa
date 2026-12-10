import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { Spinner } from './components/ui/Spinner';

// Router sementara dari prompt 00. Route lengkap (FSD §2.1) dibuat di prompt 05.
// SetupOk dimuat lazy supaya client Supabase (yang butuh .env.local) tidak ikut dimuat di /_ui.
const SetupOk = lazy(() => import('./routes/SetupOk').then((m) => ({ default: m.SetupOk })));

// Halaman pembanding komponen dengan Figma, hanya saat pengembangan (prompt 01).
// Di build produksi import.meta.env.DEV = false, jadi kode dan route ini dibuang.
const UiShowcase = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/UiShowcase').then((m) => ({ default: m.UiShowcase })))
  : null;
const AppShellDemo = import.meta.env.DEV
  ? lazy(() => import('./routes/dev/AppShellDemo').then((m) => ({ default: m.AppShellDemo })))
  : null;

export function App() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Spinner size="md" showLabel label="Memuat halaman…" />
        </div>
      }
    >
      <Routes>
        <Route path="/" element={<SetupOk />} />
        {UiShowcase && <Route path="/_ui" element={<UiShowcase />} />}
        {AppShellDemo && <Route path="/_ui/app-shell" element={<AppShellDemo />} />}
      </Routes>
    </Suspense>
  );
}
