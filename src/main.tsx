import { QueryClientProvider } from '@tanstack/react-query';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import { App } from './App';
import { ToastProvider } from './components/ui/ToastProvider';
import { AuthProvider } from './features/auth/AuthProvider';
import { queryClient } from './lib/queryClient';
import './index.css';

// Pemeriksaan aksesibilitas otomatis (§B13): hanya mode dev, hasilnya di console browser.
// Import dinamis supaya axe-core tidak ikut ke build produksi.
if (import.meta.env.DEV) {
  void Promise.all([import('@axe-core/react'), import('react'), import('react-dom')]).then(
    ([axe, react, reactDom]) => axe.default(react.default, reactDom.default, 1000),
  );
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Elemen #root tidak ditemukan di index.html.');
}

createRoot(rootElement).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
        <ToastProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </QueryClientProvider>
  </StrictMode>,
);
