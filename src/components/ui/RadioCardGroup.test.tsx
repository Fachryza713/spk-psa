import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { RadioCard } from './RadioCard';
import { RadioCardGroup } from './RadioCardGroup';

function renderGroup(onValueChange = vi.fn()) {
  render(
    <RadioCardGroup label="Hasil tes CE" onValueChange={onValueChange}>
      <RadioCard value="negatif" label="Negatif" hint="Tidak terasa sakit" />
      <RadioCard value="positif" label="Positif" hint="Terasa sakit" />
      <RadioCard value="ragu" label="Ragu-ragu" />
    </RadioCardGroup>,
  );
  return onValueChange;
}

describe('RadioCardGroup', () => {
  it('memakai role radiogroup yang diberi nama dari label', () => {
    renderGroup();
    expect(screen.getByRole('radiogroup', { name: 'Hasil tes CE' })).toBeInTheDocument();
    expect(screen.getAllByRole('radio')).toHaveLength(3);
  });

  it('bisa dipilih dengan tombol panah', async () => {
    const user = userEvent.setup();
    // Radix memilih kartu saat fokus pindah selama tombol panah masih ditekan, seperti di
    // browser. Tekan lalu lepas sebagai dua langkah supaya fokus pindah sebelum keyup.
    const press = (key: string) => user.keyboard(`{${key}>}{/${key}}`);
    const onValueChange = renderGroup();
    const [negatif, positif, ragu] = screen.getAllByRole('radio') as [
      HTMLElement,
      HTMLElement,
      HTMLElement,
    ];

    await user.tab();
    expect(negatif).toHaveFocus();

    await press('ArrowDown');
    expect(positif).toHaveFocus();
    expect(positif).toHaveAttribute('aria-checked', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('positif');

    await press('ArrowRight');
    expect(ragu).toHaveAttribute('aria-checked', 'true');
    expect(positif).toHaveAttribute('aria-checked', 'false');

    await press('ArrowUp');
    expect(positif).toHaveAttribute('aria-checked', 'true');
    expect(onValueChange).toHaveBeenLastCalledWith('positif');
  });
});
