import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// Vitest dijalankan tanpa `globals`, jadi cleanup otomatis Testing Library tidak terpasang.
afterEach(() => {
  cleanup();
});

// jsdom belum punya ResizeObserver, yang dipakai Radix (radio group, tooltip).
if (!('ResizeObserver' in globalThis)) {
  class ResizeObserverStub {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  globalThis.ResizeObserver = ResizeObserverStub as unknown as typeof ResizeObserver;
}
