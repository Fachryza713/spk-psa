import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './Table';

/**
 * Kerangka loading data Supabase (§A7: "pakai skeleton di tabel dan kartu"). Tidak ada di
 * Figma; warna `border` di atas `surface`, berdenyut pelan. `prefers-reduced-motion`
 * menghentikan animasi lewat aturan global di index.css.
 */
export function Skeleton({ className }: { className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cn('block animate-pulse rounded-sm bg-border', className)}
    />
  );
}

/** Pembungkus: diumumkan sekali ke pembaca layar, isinya kerangka visual saja. */
export function Memuat({
  label = 'Memuat data…',
  className,
  children,
}: {
  label?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <div aria-busy="true" className={className}>
      <span role="status" className="sr-only">
        {label}
      </span>
      {children}
    </div>
  );
}

// Lebar bar berganti-ganti supaya tidak tampak seperti blok rata.
const LEBAR = ['w-3/4', 'w-1/2', 'w-2/3', 'w-5/6', 'w-2/5'];

export interface SkeletonTabelProps {
  /** Judul kolom asli tabel, supaya tata letak tidak bergeser saat data datang. */
  kolom: { judul: ReactNode; className?: string }[];
  baris?: number;
  label?: string;
}

/** Tabel dengan header asli dan baris kerangka 52 px. */
export function SkeletonTabel({ kolom, baris = 5, label }: SkeletonTabelProps) {
  return (
    <Memuat label={label}>
      <Table aria-hidden="true">
        <TableHeader>
          <tr>
            {kolom.map((k, i) => (
              <TableHead key={i} className={k.className}>
                {k.judul}
              </TableHead>
            ))}
          </tr>
        </TableHeader>
        <TableBody>
          {Array.from({ length: baris }, (_, r) => (
            <TableRow key={r}>
              {kolom.map((_, c) => (
                <TableCell key={c}>
                  <Skeleton className={cn('h-4', LEBAR[(r + c) % LEBAR.length])} />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </Memuat>
  );
}

/** Kartu dengan judul dan beberapa baris teks kerangka. */
export function SkeletonKartu({ baris = 3, className }: { baris?: number; className?: string }) {
  return (
    <div className={cn('rounded-md border border-border bg-surface p-6 shadow-card', className)}>
      <Skeleton className="h-5 w-1/3" />
      <div className="mt-4 space-y-3">
        {Array.from({ length: baris }, (_, i) => (
          <Skeleton key={i} className={cn('h-4', LEBAR[i % LEBAR.length])} />
        ))}
      </div>
    </div>
  );
}

/** Halaman pasien (perawatan, rekam medis, hasil): header, satu kartu ringkas, satu kartu isi. */
export function SkeletonHalaman({ label = 'Memuat halaman…' }: { label?: string }) {
  return (
    <Memuat label={label} className="flex flex-col gap-6">
      <div className="space-y-2">
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <SkeletonKartu baris={2} />
      <SkeletonKartu baris={4} />
    </Memuat>
  );
}
