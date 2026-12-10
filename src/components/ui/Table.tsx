import type { HTMLAttributes, ReactNode, TdHTMLAttributes, ThHTMLAttributes } from 'react';
import { cn } from '@/lib/cn';

export interface TableProps extends HTMLAttributes<HTMLTableElement> {
  /**
   * Tinggi maksimum area tabel (px). Jika diisi, tabel bergulir di wadahnya sendiri dan
   * header menempel di atas wadah. Jika tidak, header menempel saat halaman digulir.
   */
  maxHeight?: number;
  /** Judul tabel untuk pembaca layar. */
  caption?: string;
}

/**
 * Tabel data (§B10.10). Wadah memakai `overflow-clip` (bukan `overflow-auto`) supaya
 * header `sticky` tetap menempel saat halaman digulir.
 */
export function Table({ maxHeight, caption, className, children, ...props }: TableProps) {
  return (
    <div
      className={cn(
        'rounded-md border border-border bg-surface shadow-card',
        maxHeight ? 'overflow-auto' : 'overflow-clip',
      )}
      style={maxHeight ? { maxHeight } : undefined}
    >
      <table className={cn('w-full border-collapse text-body tabular-nums', className)} {...props}>
        {caption && <caption className="sr-only">{caption}</caption>}
        {children}
      </table>
    </div>
  );
}

export function TableHeader({ className, ...props }: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead className={cn('sticky top-0 z-sticky', className)} {...props} />;
}

export function TableBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}

/** Baris 52 px, border bawah, hover `bg`. */
export function TableRow({ className, ...props }: HTMLAttributes<HTMLTableRowElement>) {
  return (
    <tr
      className={cn(
        'h-[52px] border-b border-border transition-colors duration-fast last:border-b-0 hover:bg-bg',
        className,
      )}
      {...props}
    />
  );
}

/** Header kolom: bg surface-muted, Figma "Table Header" 12/16 600 huruf besar, ink-muted. */
export function TableHead({
  className,
  scope = 'col',
  ...props
}: ThHTMLAttributes<HTMLTableCellElement>) {
  return (
    <th
      scope={scope}
      className={cn(
        // Garis bawah lewat inset shadow: border sel sticky ikut tergulir pada border-collapse.
        'h-10 bg-surface-muted px-4 text-left align-middle text-table-header uppercase text-ink-muted',
        'shadow-divider-b',
        className,
      )}
      {...props}
    />
  );
}

export function TableCell({ className, ...props }: TdHTMLAttributes<HTMLTableCellElement>) {
  return <td className={cn('px-4 py-2 align-middle text-ink', className)} {...props} />;
}

/** Kolom aksi paling kanan: tombol `icon` + tooltip, jarak 8 px. */
export function TableActions({ children }: { children: ReactNode }) {
  return <div className="flex items-center justify-end gap-2">{children}</div>;
}

export interface TableEmptyProps {
  /** Jumlah kolom tabel. */
  colSpan: number;
  /** Biasanya `EmptyState`. */
  children: ReactNode;
}

/** Baris tunggal berisi EmptyState saat data kosong. */
export function TableEmpty({ colSpan, children }: TableEmptyProps) {
  return (
    <tr>
      <td colSpan={colSpan} className="p-0">
        {children}
      </td>
    </tr>
  );
}
