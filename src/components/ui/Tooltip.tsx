import * as RadixTooltip from '@radix-ui/react-tooltip';
import type { ReactElement, ReactNode } from 'react';

export interface TooltipProps {
  /** Teks tooltip (biasanya sama dengan `aria-label` tombol ikon). */
  content: ReactNode;
  /** Satu elemen yang bisa difokus (dirender `asChild`). */
  children: ReactElement;
  side?: 'top' | 'right' | 'bottom' | 'left';
}

/**
 * Tooltip untuk tombol ikon (§B7) dan sidebar mode ikon (§B10.20). Muncul saat hover dan
 * fokus keyboard, hilang dengan Esc. Tidak ada di Figma: mengikuti Toast Info `3:146`
 * (surface, radius md, shadow-overlay) dengan teks Caption.
 */
export function Tooltip({ content, children, side = 'top' }: TooltipProps) {
  return (
    <RadixTooltip.Provider delayDuration={300} skipDelayDuration={200}>
      <RadixTooltip.Root>
        <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
        <RadixTooltip.Portal>
          <RadixTooltip.Content
            side={side}
            sideOffset={6}
            className="z-toast max-w-xs rounded-md border border-border bg-surface px-2.5 py-1.5 text-caption text-ink shadow-overlay data-[state=closed]:animate-fade-out data-[state=delayed-open]:animate-fade-in"
          >
            {content}
          </RadixTooltip.Content>
        </RadixTooltip.Portal>
      </RadixTooltip.Root>
    </RadixTooltip.Provider>
  );
}
