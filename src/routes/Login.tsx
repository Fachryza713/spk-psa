import { zodResolver } from '@hookform/resolvers/zod';
import { LoaderCircle } from 'lucide-react';
import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Navigate, useSearchParams } from 'react-router-dom';
import { z } from 'zod';
import { MemuatHalaman } from '@/components/layout/MemuatHalaman';
import { Badge } from '@/components/ui/Badge';
import { Banner } from '@/components/ui/Banner';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Field } from '@/components/ui/Field';
import { Input } from '@/components/ui/Input';
import { Logo } from '@/components/ui/Logo';
import { PasswordInput } from '@/components/ui/PasswordInput';
import { tujuanSetelahLogin } from '@/features/auth/akses';
import { AKUN_DEMO, tampilkanAkunDemo, type AkunDemo } from '@/features/auth/akun-demo';
import { useAuth } from '@/features/auth/auth-context';
import { NODE_IDS, NODES } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import { LoginGagalError } from '@/lib/db/auth';
import { pesanError } from '@/lib/errors';
import { MSG_01, MSG_02 } from '@/lib/pesan';
import { ROLE_LABEL } from '@/types/role';

// V-01 (FSD §3.1): username di-trim lalu tidak boleh kosong; password tidak di-trim.
const skemaLogin = z.object({
  username: z.string().trim().min(1, MSG_01),
  password: z.string().min(1, MSG_02),
});

type FormLogin = z.input<typeof skemaLogin>;

const AKUN_DEMO_TAMPIL = tampilkanAkunDemo(import.meta.env.VITE_SHOW_DEMO_ACCOUNTS);

/**
 * Halaman login (FSD §3.1, UI-UX-DESIGN-SYSTEM §A6.1): panel merek 40 % di kiri, form 60 %
 * di kanan, dan kotak akun demo yang bisa diklik (FR-AUTH-08).
 */
export function Login() {
  const { profile, loading, login } = useAuth();
  const [params] = useSearchParams();
  const [pesanGagal, setPesanGagal] = useState<string | null>(null);
  const tombolMasuk = useRef<HTMLButtonElement>(null);
  const {
    register,
    handleSubmit,
    setValue,
    setFocus,
    clearErrors,
    formState: { errors, isSubmitting },
  } = useForm<FormLogin, unknown, z.output<typeof skemaLogin>>({
    resolver: zodResolver(skemaLogin),
    defaultValues: { username: '', password: '' },
  });

  if (loading) return <MemuatHalaman penuh />;
  // Sudah login (atau baru berhasil login): ke ?redirect yang diizinkan, atau halaman awal peran.
  if (profile) {
    return <Navigate replace to={tujuanSetelahLogin(profile.role, params.get('redirect'))} />;
  }

  const kirim = handleSubmit(async ({ username, password }) => {
    setPesanGagal(null);
    try {
      await login(username, password);
    } catch (error) {
      setPesanGagal(pesanError(error));
      if (error instanceof LoginGagalError) {
        // FSD §3.1 langkah 3: kosongkan password dan fokus ke sana.
        setValue('password', '');
        setFocus('password');
      }
    }
  });

  const pilihAkun = (akun: AkunDemo) => {
    setValue('username', akun.username);
    setValue('password', akun.password);
    clearErrors();
    setPesanGagal(null);
    tombolMasuk.current?.focus();
  };

  return (
    <div className="flex min-h-screen min-w-app bg-bg">
      <aside className="flex w-2/5 flex-col justify-between bg-primary p-12 text-on-primary">
        <div>
          <p className="flex items-center gap-3 text-title">
            {/* Logo dibuat untuk latar terang: di panel primary tetap di dalam kotak putih. */}
            <span
              aria-hidden="true"
              className="flex size-10 items-center justify-center rounded-sm bg-on-primary"
            >
              <Logo variant="mark" size={28} />
            </span>
            SPK PSA
          </p>
          <p className="mt-8 max-w-sm text-display">
            Panduan langkah demi langkah perawatan saluran akar gigi.
          </p>
        </div>

        {/* Figma 6:216: daftar tahap pemeriksaan, dibaca dari basis pengetahuan. */}
        <div className="my-10">
          <p className="text-label-strong">Alur pemeriksaan</p>
          <ol className="mt-3 flex flex-col gap-2">
            {NODE_IDS.map((id) => (
              <li key={id} className="flex items-baseline gap-3 text-label">
                <span className="font-mono text-code">{id}</span>
                <span>{NODES[id].nama}</span>
              </li>
            ))}
          </ol>
        </div>

        <p className="max-w-sm text-body">Berbasis TA Zulfahmi (2014), Teknik Informatika UII</p>
      </aside>

      <main className="flex w-3/5 items-center justify-center p-12">
        <div className="w-full max-w-[420px]">
          {/* DESIGN.md §5.1: form di dalam kartu, kotak akun demo di bawahnya. */}
          <Card as="div">
            <h1 className="text-display text-ink">Masuk</h1>

            {pesanGagal && (
              <Banner variant="error" className="mt-6">
                {pesanGagal}
              </Banner>
            )}

            <form noValidate onSubmit={(e) => void kirim(e)} className="mt-6 flex flex-col gap-4">
              <Field label="Username" required error={errors.username?.message}>
                <Input
                  autoComplete="username"
                  autoCapitalize="none"
                  spellCheck={false}
                  {...register('username')}
                />
              </Field>
              <Field label="Password" required error={errors.password?.message}>
                <PasswordInput autoComplete="current-password" {...register('password')} />
              </Field>
              <Button
                ref={tombolMasuk}
                type="submit"
                className="mt-2 w-full"
                disabled={isSubmitting}
                iconLeft={
                  isSubmitting ? (
                    <LoaderCircle aria-hidden="true" strokeWidth={1.75} className="animate-spin" />
                  ) : undefined
                }
              >
                Masuk
              </Button>
            </form>
          </Card>

          {AKUN_DEMO_TAMPIL && <KotakAkunDemo onPilih={pilihAkun} />}
        </div>
      </main>
    </div>
  );
}

function KotakAkunDemo({ onPilih }: { onPilih: (akun: AkunDemo) => void }) {
  return (
    <Card title="Akun demo" headingLevel="h2" className="mt-6">
      <p className="-mt-2 mb-3 text-caption text-ink-muted">
        Klik salah satu akun untuk mengisi form.
      </p>
      <ul className="flex flex-col">
        {AKUN_DEMO.map((akun) => (
          <li key={akun.username}>
            <button
              type="button"
              onClick={() => onPilih(akun)}
              className={cn(
                'grid w-full grid-cols-[minmax(0,1fr)_88px_128px] items-center gap-3 rounded-sm px-3 py-2 text-left outline-none',
                'transition-colors duration-fast ease-standard hover:bg-surface-muted focus-visible:shadow-focus',
              )}
            >
              <span className="font-mono text-code text-ink">{akun.username}</span>
              <span className="font-mono text-code text-ink-muted">{akun.password}</span>
              <Badge tone="neutral" className="justify-self-end">
                {ROLE_LABEL[akun.role]}
              </Badge>
            </button>
          </li>
        ))}
      </ul>
    </Card>
  );
}
