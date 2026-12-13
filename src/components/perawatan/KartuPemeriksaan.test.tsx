import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { KartuPemeriksaan } from './KartuPemeriksaan';

/** Opsi di grup radio; nama kartu radio = label + hint, jadi dicocokkan dari awal. */
function pilih(grup: string, opsi: string) {
  return within(screen.getByRole('radiogroup', { name: grup })).getByRole('radio', {
    name: new RegExp(`^${opsi}`),
  });
}

describe('KartuPemeriksaan (FSD §7.3)', () => {
  it('P04: tombol simpan aktif setelah tiga pilihan', async () => {
    const user = userEvent.setup();
    const onSimpan = vi.fn();
    render(<KartuPemeriksaan node="P04" onSimpan={onSimpan} />);

    expect(
      screen.getByRole('heading', { name: 'Cek saraf dengan perkusi, palpasi, mobilitas' }),
    ).toBeVisible();
    expect(screen.getByText('Perawatan 4')).toBeVisible();
    const simpan = screen.getByRole('button', { name: 'Simpan hasil' });
    expect(simpan).toBeDisabled();

    await user.click(pilih('Perkusi', 'Negatif'));
    await user.click(pilih('Palpasi', 'Positif'));
    expect(simpan).toBeDisabled();
    await user.click(pilih('Mobilitas', 'Negatif'));
    expect(simpan).toBeEnabled();

    await user.type(screen.getByLabelText('Catatan (opsional)'), 'Nyeri tekan gusi');
    await user.click(simpan);
    expect(onSimpan).toHaveBeenCalledWith(
      { perkusi: 'negatif', palpasi: 'positif', mobilitas: 'negatif' },
      'Nyeri tekan gusi',
    );
  });

  it('P03: kartu radio dengan petunjuk dari basis pengetahuan', async () => {
    const user = userEvent.setup();
    render(<KartuPemeriksaan node="P03" onSimpan={vi.fn()} />);
    expect(screen.getByText(/Semprotkan cairan CE/)).toBeVisible();
    const simpan = screen.getByRole('button', { name: 'Simpan hasil' });
    expect(simpan).toBeDisabled();
    await user.click(pilih('Hasil tes CE', 'Positif'));
    expect(simpan).toBeEnabled();
  });

  it('P05: segmented jalur + kartu radio status; nomor perawatan mengikuti status', async () => {
    const user = userEvent.setup();
    render(<KartuPemeriksaan node="P05" nilaiAwal={{ jalur: 'multi' }} onSimpan={vi.fn()} />);
    expect(pilih('Jalur perawatan', 'Multikunjungan')).toBeChecked();
    expect(screen.getByText('Perawatan 5')).toBeVisible();
    await user.click(pilih('Status saluran akar', 'Selesai'));
    expect(screen.getByText('Perawatan 6')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Simpan hasil' })).toBeEnabled();
  });

  it('catatan dibatasi 500 karakter', () => {
    render(<KartuPemeriksaan node="P01" onSimpan={vi.fn()} />);
    expect(screen.getByLabelText('Catatan (opsional)')).toHaveAttribute('maxLength', '500');
    expect(screen.getByText('0/500 karakter')).toBeVisible();
  });
});
