// Prompt 13: pohon keputusan (FR-PHN-01..03), sorotan jalur pasien, alternatif daftar.
import { screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { entriRiwayat, ID_KASUS, isiKasusDemo, kasusFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  isiKasusDemo();
});

async function bukaPohon(path: string, akun = 'drg.andi') {
  supabaseFake.sesiAktif(idDemo(akun));
  const app = renderApp(path);
  await screen.findByRole('heading', { level: 1, name: 'Pohon keputusan PSA' }, { timeout: 5000 });
  return app;
}

/** Elemen node React Flow berdasarkan id graf. */
function nodeDiagram(id: string): HTMLElement {
  const el = document.querySelector<HTMLElement>(`.react-flow__node[data-id="${id}"]`);
  if (!el) throw new Error(`node ${id} tidak ada`);
  return el;
}

function barisDilalui(): string[] {
  const tabel = screen.getByRole('table', { name: /Aturan basis pengetahuan/ });
  return within(tabel)
    .getAllByText('(dilalui)')
    .map(
      (el) =>
        el.closest('tr')?.querySelector('th')?.textContent?.replace('(dilalui)', '').trim() ?? '',
    );
}

describe('Pohon keputusan (FR-PHN-01, FR-PHN-03)', () => {
  it('dokter: diagram dari basis pengetahuan dan tabel R01–R14', async () => {
    await bukaPohon('/pohon-keputusan');

    const tabel = screen.getByRole('table', { name: /Aturan basis pengetahuan R01–R14/ });
    expect(within(tabel).getAllByRole('row')).toHaveLength(1 + 14);
    expect(within(tabel).getByText('JIKA P03 = Positif MAKA T03')).toBeVisible();
    for (const id of [
      'mulai',
      'P01',
      'P07',
      'T03-R06',
      'T03-R08',
      'T05-R12',
      'T05-R14',
      'T06-R13',
    ]) {
      expect(nodeDiagram(id)).toBeInTheDocument();
    }
    expect(document.querySelectorAll('.react-flow__node')).toHaveLength(18);
    expect(screen.queryByRole('region', { name: 'Sorotan jalur pasien' })).not.toBeInTheDocument();
  });

  it('peran selain dokter tidak bisa membuka pohon keputusan, termasuk dengan ?pasien', async () => {
    supabaseFake.sesiAktif(idDemo('resepsionis'));
    const { lokasi } = renderApp(`/pohon-keputusan?pasien=${ID_PASIEN.siti}`);

    expect(await screen.findByRole('heading', { name: 'Akses ditolak' })).toBeInTheDocument();
    expect(lokasi()).toBe('/403');
    expect(screen.queryByRole('region', { name: 'Sorotan jalur pasien' })).not.toBeInTheDocument();
    expect(supabaseFake.rpcCalls).toHaveLength(0);
  });

  it('klik node P → nama dan petunjuk di panel; panel bisa dilipat', async () => {
    const { user } = await bukaPohon('/pohon-keputusan');
    await user.click(screen.getByRole('button', { name: /^P03 Cek saraf dengan cairan CE/ }));

    const detail = screen.getByRole('region', { name: 'Cek saraf dengan cairan CE' });
    expect(within(detail).getByText(/Semprotkan cairan CE/)).toBeVisible();
    expect(within(detail).getByText('Negatif / Positif')).toBeVisible();
    await user.click(within(detail).getByRole('button', { name: 'Tutup detail node' }));
    expect(
      screen.queryByRole('region', { name: 'Cek saraf dengan cairan CE' }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Lipat panel aturan' }));
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Tampilkan panel aturan' }));
    expect(screen.getByRole('table')).toBeVisible();
  });

  it('tampilkan sebagai daftar: node P01–P07 dengan cabang aturannya', async () => {
    const { user } = await bukaPohon('/pohon-keputusan');
    await user.click(screen.getByRole('button', { name: 'Tampilkan sebagai daftar' }));

    const daftar = screen.getByRole('list', { name: 'Pohon keputusan sebagai daftar' });
    expect(within(daftar).getAllByRole('heading', { level: 2 })).toHaveLength(7);
    expect(
      within(daftar).getByText(
        (_, el) =>
          el?.textContent === 'Jika Salah satu positif: T03 Matikan saraf, lalu cek ulang P03.',
      ),
    ).toBeVisible();
    expect(document.querySelector('.react-flow')).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Tampilkan sebagai diagram' }));
    expect(document.querySelector('.react-flow')).not.toBeNull();
  });
});

describe('Sorotan jalur pasien (FR-PHN-02)', () => {
  it('Siti: jalur dengan loop P02 dan P03 disorot, sisanya redup 35%', async () => {
    await bukaPohon(`/pohon-keputusan?pasien=${ID_PASIEN.siti}`);

    const bar = await screen.findByRole('region', { name: 'Sorotan jalur pasien' });
    await within(bar).findByText('Siti Rahmawati');
    expect(bar).toHaveTextContent('Pasien: Siti Rahmawati (jalur disorot)');
    expect(bar).toHaveTextContent('Siklus 1');

    for (const id of ['P01', 'P02', 'T02-R04', 'P03', 'T03-R06', 'P04', 'P05', 'T04-R10']) {
      expect(nodeDiagram(id), id).not.toHaveClass('opacity-35');
    }
    for (const id of ['P06', 'P07', 'T01-R02', 'T03-R08', 'kontrol-R09', 'T06-R13']) {
      expect(nodeDiagram(id), id).toHaveClass('opacity-35');
    }
    expect(barisDilalui()).toEqual(['R01', 'R03', 'R04', 'R05', 'R06', 'R07', 'R10']);
  });

  it('Tutup sorotan → /pohon-keputusan tanpa redup', async () => {
    const { user, lokasi } = await bukaPohon(`/pohon-keputusan?pasien=${ID_PASIEN.siti}`);
    const bar = await screen.findByRole('region', { name: 'Sorotan jalur pasien' });
    await within(bar).findByText('Siti Rahmawati');
    await user.click(within(bar).getByRole('link', { name: 'Tutup sorotan' }));

    await waitFor(() => expect(lokasi()).toBe('/pohon-keputusan'));
    expect(screen.queryByRole('region', { name: 'Sorotan jalur pasien' })).not.toBeInTheDocument();
    expect(document.querySelectorAll('.react-flow__node.opacity-35')).toHaveLength(0);
  });

  it('pilihan siklus: default siklus aktif, siklus lama bisa dipilih', async () => {
    // Siti setelah R12 (P06 sakit → siklus 2), lalu P01 bersih di siklus 2.
    Object.assign(kasusFake(ID_PASIEN.siti)!, { siklus: 2, current_node: 'P02' });
    supabaseFake.baris('riwayat_entry').push(
      entriRiwayat({
        kasus_id: ID_KASUS.siti,
        pasien_id: ID_PASIEN.siti,
        siklus: 2,
        kunjungan_ke: 3,
        node_id: 'P01',
        perawatan_ke: 1,
        input: { hasil: 'bersih' },
        rule_id: 'R01',
        next_node: 'P02',
      }),
    );
    const { user } = await bukaPohon(`/pohon-keputusan?pasien=${ID_PASIEN.siti}`);
    const bar = await screen.findByRole('region', { name: 'Sorotan jalur pasien' });
    const select = await within(bar).findByRole('combobox');
    expect(select).toHaveDisplayValue('Siklus 2 (aktif)');
    expect(barisDilalui()).toEqual(['R01']);
    expect(nodeDiagram('P03')).toHaveClass('opacity-35');

    await user.selectOptions(select, '1');
    expect(barisDilalui()).toEqual(['R01', 'R03', 'R04', 'R05', 'R06', 'R07', 'R10']);
    expect(nodeDiagram('P03')).not.toHaveClass('opacity-35');
  });

  it('pasien tanpa langkah: MSG-41, tanpa redup', async () => {
    await bukaPohon(`/pohon-keputusan?pasien=${ID_PASIEN.budi}`);
    const bar = await screen.findByRole('region', { name: 'Sorotan jalur pasien' });
    await within(bar).findByText('Budi Santoso');
    expect(bar).toHaveTextContent('Belum ada langkah perawatan untuk pasien ini.');
    expect(document.querySelectorAll('.react-flow__node.opacity-35')).toHaveLength(0);
  });

  it('pasien dokter lain → toast MSG-40, sorotan ditutup', async () => {
    const { lokasi } = await bukaPohon(`/pohon-keputusan?pasien=${ID_PASIEN.dewi}`);

    expect(await screen.findByText('Pasien tidak ditemukan.')).toBeVisible();
    await waitFor(() => expect(lokasi()).toBe('/pohon-keputusan'));
    expect(screen.queryByRole('region', { name: 'Sorotan jalur pasien' })).not.toBeInTheDocument();
  });
});

describe('Tautan ke sorotan', () => {
  it('header pasien di halaman perawatan → /pohon-keputusan?pasien=:id', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    renderApp(`/dokter/pasien/${ID_PASIEN.siti}/perawatan`);
    expect(await screen.findByRole('link', { name: 'Jalur di pohon' })).toHaveAttribute(
      'href',
      `/pohon-keputusan?pasien=${ID_PASIEN.siti}`,
    );
  });

  it('rekam medis → /pohon-keputusan?pasien=:id', async () => {
    supabaseFake.sesiAktif(idDemo('drg.andi'));
    renderApp(`/dokter/pasien/${ID_PASIEN.siti}/rekam-medis`);
    expect(await screen.findByRole('link', { name: 'Jalur di pohon' })).toHaveAttribute(
      'href',
      `/pohon-keputusan?pasien=${ID_PASIEN.siti}`,
    );
  });
});
