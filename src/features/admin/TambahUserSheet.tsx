import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import type { z } from 'zod';
import { skemaFormUserBaru, type UserBaru } from '@shared/validation';
import { Button } from '@/components/ui/Button';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { RadioCard } from '@/components/ui/RadioCard';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { Sheet } from '@/components/ui/Sheet';
import { useToast } from '@/components/ui/toast-context';
import { AdminError, tambahUser } from '@/lib/db/admin';
import { pesanError } from '@/lib/errors';
import { msg16 } from '@/lib/pesan';
import type { User } from '@/types';
import { ROLE_LABEL } from '@/types/role';
import { KUNCI_USERS } from './kunci';

type FormUser = z.input<typeof skemaFormUserBaru>;
type DataUser = z.output<typeof skemaFormUserBaru>;

const KOSONG: Partial<FormUser> = { nama: '', username: '', password: '', konfirmasi: '' };
const FIELD_FORM = ['nama', 'username', 'password', 'role'] as const;
const FORM_ID = 'form-tambah-user';

export interface TambahUserSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Dipanggil setelah akun dibuat, misal untuk menyorot baris baru. */
  onDibuat: (user: User) => void;
}

/**
 * Sheet "Tambah user" (FSD §4.2, Figma 7:422 dan 25:20366). Skema validasinya sama dengan yang
 * dipakai Edge Function admin-users (`@shared/validation`). Validasi saat blur dan submit;
 * RHF memfokuskan field error pertama.
 */
export function TambahUserSheet({ open, onOpenChange, onDibuat }: TambahUserSheetProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const {
    register,
    control,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<FormUser, unknown, DataUser>({
    resolver: zodResolver(skemaFormUserBaru),
    mode: 'onBlur',
    defaultValues: KOSONG,
  });
  const mutasi = useMutation({
    mutationFn: (data: UserBaru) => tambahUser(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: KUNCI_USERS }),
  });

  const ubahTerbuka = (buka: boolean) => {
    if (!buka && isSubmitting) return;
    if (!buka) reset(KOSONG);
    onOpenChange(buka);
  };

  const simpan = handleSubmit(async ({ nama, username, password, role }) => {
    try {
      const user = await mutasi.mutateAsync({ nama, username, password, role });
      reset(KOSONG);
      onOpenChange(false);
      toast({ message: msg16(user.nama), variant: 'success' });
      onDibuat(user);
    } catch (error) {
      // MSG-12 dan error validasi server lain ditampilkan di field-nya.
      const field = error instanceof AdminError ? error.field : undefined;
      const fieldForm = FIELD_FORM.find((f) => f === field);
      if (fieldForm && error instanceof AdminError) {
        setError(fieldForm, { message: error.message }, { shouldFocus: true });
        return;
      }
      toast({ message: pesanError(error), variant: 'error' });
    }
  });

  return (
    <Sheet
      open={open}
      onOpenChange={ubahTerbuka}
      title="Tambah user"
      footer={
        <>
          <Button variant="secondary" onClick={() => ubahTerbuka(false)} disabled={isSubmitting}>
            Batal
          </Button>
          <Button type="submit" form={FORM_ID} disabled={isSubmitting}>
            Simpan
          </Button>
        </>
      }
    >
      <form
        id={FORM_ID}
        noValidate
        onSubmit={(e) => void simpan(e)}
        className="flex flex-col gap-4"
      >
        <Field label="Nama lengkap" required error={errors.nama?.message}>
          <Input autoComplete="off" placeholder="Contoh: Dewi Anggraini" {...register('nama')} />
        </Field>
        <Field label="Username" required error={errors.username?.message}>
          <Input
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            {...register('username')}
          />
        </Field>
        <Field
          label="Password"
          required
          helper="Minimal 6 karakter."
          error={errors.password?.message}
        >
          <PasswordInput autoComplete="new-password" {...register('password')} />
        </Field>
        <Field label="Konfirmasi password" required error={errors.konfirmasi?.message}>
          <PasswordInput autoComplete="new-password" {...register('konfirmasi')} />
        </Field>
        <Controller
          control={control}
          name="role"
          render={({ field, fieldState }) => (
            <RadioCardGroup
              label="Peran"
              required
              value={field.value}
              onValueChange={field.onChange}
              error={fieldState.error?.message}
            >
              {/* ref di kartu pertama: RHF memfokuskannya jika peran belum dipilih. */}
              <RadioCard
                ref={field.ref}
                value="dokter"
                label={ROLE_LABEL.dokter}
                hint="Menjalankan perawatan"
              />
              <RadioCard
                value="resepsionis"
                label={ROLE_LABEL.resepsionis}
                hint="Mendaftarkan pasien"
              />
            </RadioCardGroup>
          )}
        />
      </form>
    </Sheet>
  );
}
