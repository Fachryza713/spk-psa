import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Field } from './Field';
import { Input } from './Input';

describe('Field', () => {
  it('menghubungkan label dan helper ke input', () => {
    render(
      <Field label="Nama lengkap" required helper="Sesuai kartu identitas.">
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText(/Nama lengkap/);
    expect(input).toBeRequired();
    expect(input).not.toHaveAttribute('aria-invalid');
    expect(input).toHaveAccessibleDescription('Sesuai kartu identitas.');
  });

  it('menampilkan pesan error dan aria-invalid', () => {
    render(
      <Field
        label="Nama lengkap"
        required
        helper="Sesuai kartu identitas."
        error="Nama wajib diisi, 3–60 karakter."
      >
        <Input />
      </Field>,
    );
    const input = screen.getByLabelText(/Nama lengkap/);
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Nama wajib diisi, 3–60 karakter.');
    expect(screen.getByText('Nama wajib diisi, 3–60 karakter.')).toBeInTheDocument();
    // Error menggantikan helper.
    expect(screen.queryByText('Sesuai kartu identitas.')).not.toBeInTheDocument();
  });
});
