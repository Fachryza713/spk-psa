import { QueryClient } from '@tanstack/react-query';

// Satu QueryClient untuk seluruh aplikasi. Data server (Supabase) dibaca lewat TanStack Query;
// Zustand hanya untuk state UI kecil (AGENT.md §1).
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
  },
});
