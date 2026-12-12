import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, CircleAlert } from 'lucide-react';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { PageHeader } from '@/components/layout/PageHeader';
import { useBreadcrumbs } from '@/components/layout/breadcrumb-context';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Dialog } from '@/components/ui/Dialog';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { RadioCard } from '@/components/ui/RadioCard';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { Textarea } from '@/components/ui/Textarea';
import { useToast } from '@/components/ui/toast-context';
import { KUNCI_DOKTER, KUNCI_PASIEN } from '@/features/resepsionis/kunci';
import { PetaGigi } from '@/features/resepsionis/PetaGigi';
import {
  hariIni,
  hitungUmur,
  skemaPasienBaru,
  tanggalLahirValid,
  type DataPasien,
  type FormPasien,
} from '@/features/resepsionis/skema-pasien';
import { daftarPasien, PasienError } from '@/lib/db/pasien';
import { listDokterDenganPasien } from '@/lib/db/users';
import { pesanError } from '@/lib/errors';
import { LABEL_JENIS_KELAMIN } from '@/lib/format';
import { MSG_29_ISI, MSG_29_JUDUL, msg28 } from '@/lib/pesan';

const RUTE_DATA_PASIEN = '/resepsionis/pasien';

const KOSONG: Partial<FormPasien> = {
  nama: '',
  tgl_lahir: '',
  telepon: '',
  alamat: '',
  keluhan: '',
  gigi: '',
};

/**
 * Daftarkan pasien baru (FSD §5.2, Figma 8:907 dan 25:20658). Validasi V-01..V-09 saat blur
 * dan submit; no. RM dibuat trigger database (BR-05). Penolakan constraint database
 * ditampilkan di field yang sama dengan pesan validasinya.
 */
export function PasienBaru() {
  useBreadcrumbs([{ label: 'Data pasien', to: RUTE_DATA_PASIEN }, { label: 'Daftarkan pasien' }]);
  const navigate = useNavigate();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const dokter = useQuery({ queryKey: KUNCI_DOKTER, queryFn: listDokterDenganPasien });
  const [dialogBatal, setDialogBatal] = useState(false);

  const {
    register,
    control,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<FormPasien, unknown, DataPasien>({
    resolver: zodResolver(skemaPasienBaru),
    mode: 'onBlur',
    defaultValues: KOSONG,
  });
  const tglLahir = useWatch({ control, name: 'tgl_lahir' });
  const gigi = useWatch({ control, name: 'gigi' });
  const umur = tglLahir && tanggalLahirValid(tglLahir) ? hitungUmur(tglLahir) : null;

  const mutasi = useMutation({
    mutationFn: daftarPasien,
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: KUNCI_PASIEN }),
        queryClient.invalidateQueries({ queryKey: KUNCI_DOKTER }),
      ]),
  });

  const simpan = handleSubmit(async (data) => {
    try {
      const pasien = await mutasi.mutateAsync(data);
      navigate(RUTE_DATA_PASIEN, { state: { sorotId: pasien.id } });
      toast({ message: msg28(pasien.nama, pasien.no_rm), variant: 'success' });
    } catch (error) {
      if (error instanceof PasienError) {
        setError(error.field, { message: error.message }, { shouldFocus: true });
        // Dokter tujuan mungkin baru dihapus admin: muat ulang pilihan dokter.
        if (error.field === 'dokter_id') void dokter.refetch();
        return;
      }
      toast({ message: pesanError(error), variant: 'error' });
    }
  });

  const batal = () => {
    if (isDirty) setDialogBatal(true);
    else navigate(RUTE_DATA_PASIEN);
  };

  return (
    <>
      <div className="mb-4">
        <Button
          variant="ghost"
          size="sm"
          iconLeft={<ArrowLeft aria-hidden="true" />}
          onClick={batal}
        >
          Data pasien
        </Button>
      </div>
      <PageHeader
        title="Daftarkan pasien"
        subtitle="Isi identitas dan gigi yang akan dirawat, lalu pilih dokter tujuan."
      />

      <form noValidate onSubmit={(e) => void simpan(e)} className="flex flex-col gap-4">
        <div className="grid grid-cols-2 items-start gap-6">
          <Card title="Identitas">
            <div className="flex flex-col gap-4">
              <Field label="Nama lengkap" required error={errors.nama?.message}>
                <Input autoComplete="off" placeholder="Contoh: Nur Aini" {...register('nama')} />
              </Field>
              <div className="grid grid-cols-2 items-start gap-4">
                <Field
                  label="Tanggal lahir"
                  required
                  helper={umur !== null ? `${umur} th` : undefined}
                  error={errors.tgl_lahir?.message}
                >
                  <Input type="date" max={hariIni()} {...register('tgl_lahir')} />
                </Field>
                <Field
                  label="No. telepon"
                  helper="Contoh: 081234567890"
                  error={errors.telepon?.message}
                >
                  <Input type="tel" inputMode="tel" autoComplete="off" {...register('telepon')} />
                </Field>
              </div>
              <Controller
                control={control}
                name="jenis_kelamin"
                render={({ field, fieldState }) => (
                  <RadioCardGroup
                    label="Jenis kelamin"
                    required
                    value={field.value ?? ''}
                    onValueChange={field.onChange}
                    error={fieldState.error?.message}
                  >
                    {/* ref di kartu pertama: RHF memfokuskannya jika belum dipilih. */}
                    <RadioCard ref={field.ref} value="L" label={LABEL_JENIS_KELAMIN.L} />
                    <RadioCard value="P" label={LABEL_JENIS_KELAMIN.P} />
                  </RadioCardGroup>
                )}
              />
              <Field label="Alamat" error={errors.alamat?.message}>
                <Textarea {...register('alamat')} />
              </Field>
            </div>
          </Card>

          <Card title="Perawatan">
            <div className="flex flex-col gap-4">
              <Field label="Keluhan utama" error={errors.keluhan?.message}>
                <Textarea {...register('keluhan')} />
              </Field>
              <div className="flex flex-col gap-4">
                <Field label="Gigi yang dirawat" required error={errors.gigi?.message}>
                  <Input
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={2}
                    placeholder="Contoh: 36"
                    {...register('gigi')}
                  />
                </Field>
                <PetaGigi
                  value={gigi ?? ''}
                  onPilih={(g) => setValue('gigi', g, { shouldDirty: true, shouldValidate: true })}
                />
              </div>
              <Controller
                control={control}
                name="dokter_id"
                render={({ field, fieldState }) =>
                  dokter.isError ? (
                    <p className="flex items-center gap-1.5 text-label text-danger">
                      <CircleAlert aria-hidden="true" strokeWidth={1.75} className="size-4" />
                      {pesanError(dokter.error)}
                    </p>
                  ) : (
                    <RadioCardGroup
                      label="Dokter tujuan"
                      required
                      value={field.value ?? ''}
                      onValueChange={field.onChange}
                      error={fieldState.error?.message}
                    >
                      {(dokter.data ?? []).map((d, i) => (
                        <RadioCard
                          key={d.id}
                          ref={i === 0 ? field.ref : undefined}
                          value={d.id}
                          label={d.nama}
                          hint={`${d.pasienAktif} pasien aktif`}
                        />
                      ))}
                    </RadioCardGroup>
                  )
                }
              />
            </div>
          </Card>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="secondary" onClick={batal} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" disabled={isSubmitting}>
            Daftarkan pasien
          </Button>
        </div>
      </form>

      {/* MSG-29 (Figma 20:8089): fokus awal di "Kembali ke form" karena varian danger. */}
      <Dialog
        open={dialogBatal}
        onOpenChange={setDialogBatal}
        variant="danger"
        icon={CircleAlert}
        title={MSG_29_JUDUL}
        description={MSG_29_ISI}
        cancelLabel="Kembali ke form"
        confirmLabel="Batalkan"
        onConfirm={() => {
          setDialogBatal(false);
          navigate(RUTE_DATA_PASIEN);
        }}
      />
    </>
  );
}
