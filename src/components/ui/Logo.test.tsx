import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Logo } from './Logo';

describe('Logo', () => {
  it('full: alt "SPK PSA", ukuran eksplisit mengikuti rasio', () => {
    render(<Logo variant="full" size={120} />);
    const img = screen.getByRole('img', { name: 'SPK PSA' });
    expect(img).toHaveAttribute('src', '/brand/logo-full.png');
    expect(img).toHaveAttribute('height', '120');
    expect(img).toHaveAttribute('width', '122');
  });

  it('mark: dekoratif (alt kosong, aria-hidden), default 32 px', () => {
    const { container } = render(<Logo />);
    const img = container.querySelector('img');
    expect(img).toHaveAttribute('src', '/brand/logo-mark.png');
    expect(img).toHaveAttribute('alt', '');
    expect(img).toHaveAttribute('aria-hidden', 'true');
    expect(img).toHaveAttribute('height', '32');
    expect(img).toHaveAttribute('width', '32');
    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });

  it('mark berdiri sendiri bisa diberi alt', () => {
    render(<Logo alt="SPK PSA" size={40} />);
    expect(screen.getByRole('img', { name: 'SPK PSA' })).not.toHaveAttribute('aria-hidden');
  });
});
