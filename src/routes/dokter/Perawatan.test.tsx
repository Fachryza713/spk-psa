import { cleanup, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ID_PASIEN, isiPasienDemo } from '@/test/pasien-demo';
import { isiKasusDemo, kasusFake, prosedurPerawatan, riwayatFake } from '@/test/perawatan-fake';
import { idDemo, renderApp, siapkanAkunDemo } from '@/test/render-app';
import { supabaseFake, type ProsedurFake } from '@/test/supabase-fake';

vi.mock('@/lib/supabase', () => import('@/test/supabase-fake'));

beforeEach(() => {
  siapkanAkunDemo();
  isiPasienDemo();
  isiKasusDemo();
  supabaseFake.sesiAktif(idDemo('drg.andi'));
});

const PATH_BUDI = `/dokter/pasien/${ID_PASIEN.budi}/perawatan`;

async function bukaPerawatan(path = PATH_BUDI, opsi?: { strictMode?: boolean }) {
  const app = renderApp(path, opsi);
  await screen.findByRole('navigation', { name: 'Tahap perawatan' });
  return app;
}

function kartuPemeriksaan(nama: string) {
  return screen.findByRole('heading', { level: 2, name: nama });
}

function pilih(grup: string, opsi: string) {
  return within(screen.getByRole('radiogroup', { name: grup })).getByRole('radio', {
    name: new RegExp(`^${opsi}`),
  });
}

function panggilan(nama: string) {
  return supabaseFake.rpcCalls.filter((c) => c.nama === nama);
}

function tahap(node: string) {
  return within(screen.getByRole('navigation', { name: 'Tahap perawatan' })).getByText(
    (_, el) => el?.tagName === 'LI' && (el.textContent ?? '').startsWith(node),
  );
}

describe('Petunjuk perawatan (FSD §7)', () => {
  it('Budi P01 → P05: tiap langkah tersimpan, toast MSG-35, kartu berikutnya', async () => {
    const { user } = await bukaPerawatan();

    expect(screen.getByRole('heading', { level: 1, name: 'Budi Santoso' })).toBeVisible();
    expect(screen.getByText('RM-2026-0001')).toBeVisible();
    expect(screen.getByRole('link', { name: 'Rekam medis' })).toHaveAttribute(
      'href',
      `/dokter/pasien/${ID_PASIEN.budi}/rekam-medis`,
    );
    expect(tahap('P01')).toHaveAttribute('aria-current', 'step');
    expect(screen.getByText('Belum ada langkah perawatan untuk pasien ini.')).toBeVisible();

    await kartuPemeriksaan('Cek kebersihan mulut dan gigi');
    await user.click(pilih('Kebersihan mulut dan gigi', 'Bersih'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    expect(await screen.findByText('P01 normal → lanjut ke P02.')).toBeVisible();

    const judulP02 = await kartuPemeriksaan('Cek sakit gigi');
    expect(judulP02).toHaveFocus();
    await user.click(pilih('Keluhan sakit gigi', 'Tidak sakit'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    await kartuPemeriksaan('Cek saraf dengan cairan CE');
    await user.click(pilih('Hasil tes CE', 'Negatif'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    await kartuPemeriksaan('Cek saraf dengan perkusi, palpasi, mobilitas');
    for (const grup of ['Perkusi', 'Palpasi', 'Mobilitas']) {
      await user.click(pilih(grup, 'Negatif'));
    }
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    await kartuPemeriksaan('Cek saluran akar dengan rontgen, ambil dan isi saluran akar');
    expect(riwayatFake(ID_PASIEN.budi).map((e) => `${e.node_id}:${e.rule_id}`)).toEqual([
      'P01:R01',
      'P02:R03',
      'P03:R05',
      'P04:R07',
    ]);
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({ current_node: 'P05', kunjungan_ke: 1 });
    for (const node of ['P01', 'P02', 'P03', 'P04']) {
      expect(tahap(node)).toHaveTextContent(/selesai$/);
    }
    expect(tahap('P05')).toHaveAttribute('aria-current', 'step');
    // Langkah terakhir: tiga entri terbaru, terbaru dulu.
    const langkah = within(screen.getByRole('region', { name: 'Langkah terakhir' }));
    const baris = langkah.getAllByRole('listitem');
    expect(baris).toHaveLength(3);
    expect(baris[0]).toHaveTextContent('P04Perkusi −, Palpasi −, Mobilitas −R07');
  });

  it('P03 Positif → rekomendasi T03 + R06 → konfirmasi → kartu P03 lagi', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P03' });
    const { user } = await bukaPerawatan();

    await kartuPemeriksaan('Cek saraf dengan cairan CE');
    await user.type(screen.getByLabelText('Catatan (opsional)'), 'Ngilu tajam');
    await user.click(pilih('Hasil tes CE', 'Positif'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    const kartu = await screen.findByRole('region', { name: 'T03 Matikan saraf' });
    expect(kartu).toHaveAttribute('aria-live', 'polite');
    const judul = within(kartu).getByRole('heading', { name: 'T03 Matikan saraf' });
    expect(judul).toHaveFocus();
    expect(within(kartu).getByText('Rekomendasi sistem')).toBeVisible();
    expect(within(kartu).getByText('R06')).toBeVisible();
    expect(within(kartu).getByText('JIKA P03 = Positif MAKA T03')).toBeVisible();
    expect(within(kartu).getByText(/Saraf masih vital/)).toBeVisible();
    expect(within(kartu).getByText('Keputusan tetap di tangan dokter.')).toBeVisible();
    // BR-09: kartu pemeriksaan tidak tersedia selama rekomendasi tampil.
    expect(screen.queryByRole('button', { name: 'Simpan hasil' })).not.toBeInTheDocument();

    const [entri] = riwayatFake(ID_PASIEN.budi);
    expect(entri).toMatchObject({
      rule_id: 'R06',
      tindakan_id: 'T03',
      tindakan_dikonfirmasi: false,
      catatan: 'Ngilu tajam',
    });

    await user.click(
      within(kartu).getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }),
    );
    expect(await kartuPemeriksaan('Cek saraf dengan cairan CE')).toHaveFocus();
    expect(panggilan('konfirmasi_tindakan')).toEqual([
      { nama: 'konfirmasi_tindakan', args: { p_entry_id: entri?.id } },
    ]);
    expect(entri?.tindakan_dikonfirmasi).toBe(true);
    // Kartu baru dengan isian kosong; P03 sudah diperiksa dua kali → ×2 setelah langkah kedua.
    expect(pilih('Hasil tes CE', 'Positif')).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Simpan hasil' })).toBeDisabled();
  });

  it('P04 palpasi positif → T03 dengan R08 → konfirmasi → kembali ke P03 (PRD §12 no. 7)', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P04' });
    const { user } = await bukaPerawatan();
    await kartuPemeriksaan('Cek saraf dengan perkusi, palpasi, mobilitas');
    await user.click(pilih('Perkusi', 'Negatif'));
    await user.click(pilih('Palpasi', 'Positif'));
    await user.click(pilih('Mobilitas', 'Negatif'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));

    const kartu = await screen.findByRole('region', { name: 'T03 Matikan saraf' });
    expect(within(kartu).getByText('R08')).toBeVisible();
    expect(
      within(kartu).getByText('JIKA perkusi, palpasi, atau mobilitas Positif MAKA T03'),
    ).toBeVisible();
    await user.click(
      within(kartu).getByRole('button', { name: 'Tindakan sudah dilakukan — cek ulang P03' }),
    );
    await kartuPemeriksaan('Cek saraf dengan cairan CE');
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({ current_node: 'P03' });
    expect(tahap('P03')).toHaveAttribute('aria-current', 'step');
  });

  it('BR-09: refresh saat rekomendasi tampil menampilkan kartu rekomendasi lagi', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { current_node: 'P02' });
    const { user } = await bukaPerawatan();
    await kartuPemeriksaan('Cek sakit gigi');
    await user.click(pilih('Keluhan sakit gigi', 'Sakit'));
    await user.click(screen.getByRole('button', { name: 'Simpan hasil' }));
    await screen.findByRole('region', { name: 'T02 Beri obat penghilang rasa sakit' });

    cleanup();
    await bukaPerawatan();
    expect(
      await screen.findByRole('region', { name: 'T02 Beri obat penghilang rasa sakit' }),
    ).toBeVisible();
    expect(screen.queryByRole('button', { name: 'Simpan hasil' })).not.toBeInTheDocument();
  });

  it('buka_kunjungan sekali per halaman (StrictMode); kunjungan berikutnya untuk Siti', async () => {
    await bukaPerawatan(`/dokter/pasien/${ID_PASIEN.siti}/perawatan`, { strictMode: true });
    await kartuPemeriksaan('Cek saluran akar dengan rontgen, ambil dan isi saluran akar');

    expect(panggilan('buka_kunjungan')).toEqual([
      { nama: 'buka_kunjungan', args: { p_kasus_id: kasusFake(ID_PASIEN.siti)?.id } },
    ]);
    expect(kasusFake(ID_PASIEN.siti)).toMatchObject({ kunjungan_ke: 3, kunjungan_terbuka: true });

    const stepper = within(screen.getByRole('navigation', { name: 'Tahap perawatan' }));
    expect(stepper.getByText('Multikunjungan')).toBeVisible();
    expect(stepper.getByText('3')).toBeVisible();
    expect(tahap('P02')).toHaveTextContent('2 kali diperiksa');
    expect(tahap('P05')).toHaveTextContent('2 kali diperiksa');
    expect(tahap('P05')).toHaveAttribute('aria-current', 'step');
    expect(tahap('P06')).toHaveTextContent(/belum$/);
  });

  it('kasus tidak aktif diarahkan ke hasil akhir', async () => {
    Object.assign(kasusFake(ID_PASIEN.budi) ?? {}, { status: 'berhasil', current_node: 'SELESAI' });
    const { lokasi } = renderApp(PATH_BUDI);
    await waitFor(() => expect(lokasi()).toBe(`/dokter/pasien/${ID_PASIEN.budi}/hasil`));
  });

  it('pasien tanpa kasus: tombol Mulai perawatan membuat kasus', async () => {
    const kasus = supabaseFake.baris('kasus_psa');
    kasus.splice(
      kasus.findIndex((k) => k.pasien_id === ID_PASIEN.budi),
      1,
    );
    const { user } = renderApp(PATH_BUDI);
    await user.click(await screen.findByRole('button', { name: 'Mulai perawatan' }));
    await kartuPemeriksaan('Cek kebersihan mulut dan gigi');
    expect(kasusFake(ID_PASIEN.budi)).toMatchObject({ current_node: 'P01', status: 'aktif' });
  });

  it('tombol simpan nonaktif selama menyimpan; error RPC → toast + muat ulang', async () => {
    let lepas: () => void = () => {};
    const tunda = new Promise<void>((r) => (lepas = r));
    supabaseFake.prosedur = ((nama, args) =>
      nama === 'simpan_langkah'
        ? tunda.then(() => ({
            data: null,
            error: {
              message: 'Tahap P01 tidak sesuai. Pasien sedang di tahap P02. Muat ulang halaman.',
              code: 'P0001',
              hint: 'spk_psa',
            },
          }))
        : prosedurPerawatan(nama, args)) as ProsedurFake;
    const { user } = await bukaPerawatan();
    await kartuPemeriksaan('Cek kebersihan mulut dan gigi');
    await user.click(pilih('Kebersihan mulut dan gigi', 'Bersih'));
    const simpan = screen.getByRole('button', { name: 'Simpan hasil' });
    await user.click(simpan);
    expect(simpan).toBeDisabled();
    expect(simpan).toHaveAttribute('aria-busy', 'true');

    lepas();
    expect(
      await screen.findByText(
        'Tahap P01 tidak sesuai. Pasien sedang di tahap P02. Muat ulang halaman.',
      ),
    ).toBeVisible();
    await waitFor(() => expect(simpan).toBeEnabled());
    expect(riwayatFake(ID_PASIEN.budi)).toHaveLength(0);
  });
});
