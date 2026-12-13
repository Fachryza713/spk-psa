import * as RadixTabs from '@radix-ui/react-tabs';
import { forwardRef, type ComponentPropsWithoutRef, type ElementRef } from 'react';
import { cn } from '@/lib/cn';

/** Root tab (Radix). Panah kiri/kanan memindah tab, Home/End ke ujung. */
export const Tabs = RadixTabs.Root;

export interface TabsListProps extends ComponentPropsWithoutRef<typeof RadixTabs.List> {
  /** `plain`: tanpa gaya bawaan, misal deretan StatCard sebagai tab (§B10.8). */
  variant?: 'underline' | 'plain';
}

export const TabsList = forwardRef<ElementRef<typeof RadixTabs.List>, TabsListProps>(
  function TabsList({ className, variant = 'underline', ...props }, ref) {
    return (
      <RadixTabs.List
        ref={ref}
        className={cn(
          variant === 'underline' && 'flex items-end border-b border-border',
          className,
        )}
        {...props}
      />
    );
  },
);

export interface TabsTriggerProps extends ComponentPropsWithoutRef<typeof RadixTabs.Trigger> {
  /** Jumlah item, ditulis dalam kurung: "Pasien baru (3)". */
  count?: number;
}

/**
 * Tab 40 px, padding 12 px, garis bawah 2 px `primary` untuk tab aktif; teks aktif `ink` 600,
 * lainnya `ink-muted` (§B10.9, Figma Tab 4:98 dan 9:1150).
 */
export const TabsTrigger = forwardRef<ElementRef<typeof RadixTabs.Trigger>, TabsTriggerProps>(
  function TabsTrigger({ className, count, children, asChild, ...props }, ref) {
    if (asChild) {
      return (
        <RadixTabs.Trigger ref={ref} asChild className={className} {...props}>
          {children}
        </RadixTabs.Trigger>
      );
    }
    return (
      <RadixTabs.Trigger
        ref={ref}
        className={cn(
          'relative -mb-px h-10 rounded-t-sm px-3 text-label text-ink-muted outline-none',
          'transition-colors duration-fast ease-standard hover:text-ink focus-visible:shadow-focus',
          'data-[state=active]:font-semibold data-[state=active]:text-ink',
          'after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full',
          'data-[state=active]:after:bg-primary',
          className,
        )}
        {...props}
      >
        {children}
        {/* Spasi di luar span supaya nama aksesibelnya "Pasien baru (3)", bukan "Pasien baru(3)". */}
        {count !== undefined && (
          <>
            {' '}
            <span className="tabular-nums">({count})</span>
          </>
        )}
      </RadixTabs.Trigger>
    );
  },
);

export interface TabsContentProps extends ComponentPropsWithoutRef<typeof RadixTabs.Content> {
  /** `false`: tanpa jarak atas, misal isi tab yang menempel ke garis tab di dalam kartu. */
  padded?: boolean;
}

export const TabsContent = forwardRef<ElementRef<typeof RadixTabs.Content>, TabsContentProps>(
  function TabsContent({ className, padded = true, ...props }, ref) {
    return (
      <RadixTabs.Content
        ref={ref}
        className={cn(padded && 'pt-4', 'outline-none focus-visible:shadow-focus', className)}
        {...props}
      />
    );
  },
);
