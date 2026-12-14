// Prompt 14: halaman Tentang (FR-SYS-03, DESIGN.md §5.8, NFR-SEC-04).
import { screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
});

async function bukaTentang(akun: string) {
  supabaseFake.sesiAktif(idDemo(akun));
  renderApp('/tentang');
  await screen.findByRole('heading', { level: 1, name: 'Tentang SPK PSA' });
}

describe('Tentang (FR-SYS-03)', () => {
  it.each(['admin', 'resepsionis', 'drg.andi'])('bisa dibuka %s', async (akun) => {
    await bukaTentang(akun);
    expect(
      screen.getByRole('img', { name: 'SPK PSA — Sistem Pendukung Keputusan' }),
    ).toHaveAttribute('src', '/brand/logo-full.png');
  });

  it('info TA acuan, tautan DSpace, dan anggota kelompok', async () => {
    await bukaTentang('drg.andi');
    const ta = screen.getByRole('region', { name: 'Tugas akhir acuan' });
    expect(ta).toHaveTextContent('Zulfahmi (2014)');
    expect(ta).toHaveTextContent('Dr. Sri Kusumadewi');
    expect(ta).toHaveTextContent('Teknik Informatika, Universitas Islam Indonesia');
    const tautan = within(ta).getByRole('link', { name: /Repositori DSpace UII/ });
    expect(tautan).toHaveAttribute('href', 'https://dspace.uii.ac.id/123456789/65176');
    expect(tautan).toHaveAttribute('target', '_blank');
    expect(tautan).toHaveAttribute('rel', 'noopener noreferrer');

    const anggota = screen.getByRole('region', { name: 'Anggota kelompok' });
    expect(within(anggota).getAllByRole('listitem')).toHaveLength(3);
  });

  it('tabel kategori CDSS: solicited ya, unsolicited dan autonomous tidak, dengan alasan', async () => {
    await bukaTentang('resepsionis');
    const tabel = screen.getByRole('table', { name: 'Kategori clinical decision support system' });
    const baris = within(tabel).getAllByRole('row').slice(1);
    expect(baris.map((b) => within(b).getByRole('rowheader').textContent)).toEqual([
      'Solicited advice',
      'Unsolicited advice',
      'Autonomous system',
    ]);
    expect(baris.map((b) => within(b).getAllByRole('cell')[0]?.textContent)).toEqual([
      'Ya',
      'Tidak',
      'Tidak',
    ]);
    for (const b of baris) expect(within(b).getAllByRole('cell')[1]?.textContent).not.toBe('');
  });

  it('batasan, keterbatasan keamanan (NFR-SEC-04), disclaimer, tiga fitur pengembangan', async () => {
    await bukaTentang('admin');
    expect(screen.getByRole('region', { name: 'Batasan sistem' })).toHaveTextContent(
      '7 pemeriksaan, 6 tindakan, dan 14 aturan',
    );
    const keamanan = screen.getByRole('region', { name: 'Keterbatasan keamanan prototype' });
    expect(keamanan).toHaveTextContent('localStorage');
    expect(keamanan).toHaveTextContent('Jangan memasukkan data pasien sungguhan.');
    const disclaimer = screen.getByRole('region', { name: 'Disclaimer' });
    expect(within(disclaimer).getByRole('note')).toHaveTextContent(
      'Bukan alat bantu klinis yang tervalidasi.',
    );
    expect(disclaimer).toHaveTextContent('Keputusan tetap di tangan dokter.');

    const fitur = screen.getByRole('region', { name: 'Fitur pengembangan — belum tersedia' });
    const kartu = within(fitur).getAllByRole('listitem');
    expect(kartu).toHaveLength(3);
    for (const k of kartu) expect(k).toHaveTextContent('Belum tersedia');
    expect(screen.queryByText(/Segera dibangun/)).not.toBeInTheDocument();
  });
});
