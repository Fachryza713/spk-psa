import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog, type DialogProps } from './Dialog';

function Harness(props: Partial<DialogProps> & { onChange?: (open: boolean) => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        Buka
      </button>
      <Dialog
        open={open}
        onOpenChange={(o) => {
          props.onChange?.(o);
          setOpen(o);
        }}
        title="Keluar dari SPK PSA?"
        description="Anda perlu login lagi untuk melanjutkan."
        confirmLabel="Keluar"
        {...props}
      />
    </>
  );
}

describe('Dialog', () => {
  it('menutup dengan Esc dan mengembalikan fokus ke pemicu', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Buka' }));
    expect(screen.getByRole('dialog', { name: 'Keluar dari SPK PSA?' })).toBeInTheDocument();

    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(onChange).toHaveBeenLastCalledWith(false);
    expect(screen.getByRole('button', { name: 'Buka' })).toHaveFocus();
  });

  it('varian danger memberi fokus awal ke tombol Batal', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        variant="danger"
        title="Hapus akun drg. Sinta (Dokter gigi PSA)?"
        description="Akun ini tidak bisa login lagi. Tindakan ini tidak bisa dibatalkan."
        confirmLabel="Hapus akun"
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Buka' }));
    expect(screen.getByRole('button', { name: 'Batal' })).toHaveFocus();
    expect(screen.getByRole('button', { name: 'Hapus akun' })).toBeInTheDocument();
  });
});
