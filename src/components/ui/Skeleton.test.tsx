import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SkeletonHalaman, SkeletonTabel } from './Skeleton';

describe('Skeleton (§A7: loading data Supabase)', () => {
  it('tabel: diumumkan sekali, kerangka disembunyikan dari pembaca layar', () => {
    const { container } = render(
      <SkeletonTabel
        label="Memuat data pasien…"
        baris={3}
        kolom={[{ judul: 'No. RM' }, { judul: 'Nama' }]}
      />,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Memuat data pasien…');
    expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    expect(container.querySelectorAll('thead th')).toHaveLength(2);
    expect(container.querySelectorAll('tbody tr')).toHaveLength(3);
  });

  it('halaman pasien: status default "Memuat halaman…"', () => {
    render(<SkeletonHalaman />);
    expect(screen.getByRole('status')).toHaveTextContent('Memuat halaman…');
  });
});
