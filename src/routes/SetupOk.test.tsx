import { render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { supabase } from '@/lib/supabase';
import { SetupOk } from './SetupOk';

vi.mock('@/lib/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({ data: { session: null }, error: null }),
    },
  },
}));

afterEach(() => {
  vi.restoreAllMocks();
});

describe('SetupOk', () => {
  it('menampilkan teks setup dan mencatat hasil getSession', async () => {
    const log = vi.spyOn(console, 'log').mockImplementation(() => {});

    render(<SetupOk />);

    expect(screen.getByRole('heading', { name: 'SPK PSA — setup OK' })).toBeInTheDocument();
    await waitFor(() => {
      expect(log).toHaveBeenCalledWith('[setup] supabase.auth.getSession():', { session: null });
    });
    expect(supabase.auth.getSession).toHaveBeenCalled();
  });
});
