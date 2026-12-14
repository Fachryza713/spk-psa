import { LogOut } from 'lucide-react';
import { useId, type ReactElement, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Badge } from '@/components/ui/Badge';
import { Logo } from '@/components/ui/Logo';
import { Tooltip } from '@/components/ui/Tooltip';
import { cn } from '@/lib/cn';
import { useMediaQuery } from '@/lib/useMediaQuery';
import { ROLE_LABEL, type Role } from '@/types/role';
import { findActiveKey, kelompokkanMenu, type NavItemDef } from './menu';

export interface SidebarProps {
  role: Role;
  /** Daftar menu. Biasanya `MENU_BY_ROLE[role]`. */
  items: NavItemDef[];
  /** Tombol Keluar. Handler (dialog MSG-04 + logout Supabase) diisi di prompt 05. */
  onLogout: () => void;
  /** Dipanggil untuk item tanpa `to` (misal "reset-demo"). */
  onAction?: (key: string) => void;
  /** Ganti path aktif (untuk halaman /_ui). Default: lokasi router. */
  activePath?: string;
}

// Figma Nav Item 4:71: tinggi 40, radius sm, ikon 20 + label Body.
// Aktif: bg primary-soft, teks/ikon primary-strong 600. Hover: bg surface-muted.
const itemClass =
  'flex h-10 w-10 items-center justify-center gap-3 rounded-sm text-body text-ink-muted outline-none ' +
  'transition-colors duration-fast ease-standard hover:bg-surface-muted hover:text-ink ' +
  'focus-visible:shadow-focus xl:w-full xl:justify-start xl:px-3 [&_svg]:size-5 [&_svg]:shrink-0';
const activeClass =
  'bg-primary-soft font-semibold text-primary-strong hover:bg-primary-soft hover:text-primary-strong';

/**
 * Sidebar per peran (UI-UX-DESIGN-SYSTEM §A4, §B10.20, Figma Sidebar 5:52).
 * 240 px di ≥ 1280 px; 72 px ikon saja di bawahnya, dengan tooltip label di kanan.
 */
export function Sidebar({ role, items, onLogout, onAction, activePath }: SidebarProps) {
  const location = useLocation();
  const wide = useMediaQuery('(min-width: 1280px)');
  const activeKey = findActiveKey(items, activePath ?? location.pathname);
  const idGrup = useId();

  // Mode ikon: label tetap ada untuk pembaca layar (sr-only) dan muncul sebagai tooltip.
  const withTooltip = (label: string, el: ReactElement) =>
    wide ? (
      el
    ) : (
      <Tooltip content={label} side="right">
        {el}
      </Tooltip>
    );

  const label = (text: ReactNode) => <span className="sr-only xl:not-sr-only">{text}</span>;

  const navItem = (item: NavItemDef) => {
    const Icon = item.icon;
    const isActive = item.key === activeKey;
    const content = (
      <>
        <Icon aria-hidden="true" strokeWidth={1.75} />
        {label(item.label)}
      </>
    );
    return (
      <li key={item.key}>
        {item.to
          ? withTooltip(
              item.label,
              <Link
                to={item.to}
                aria-current={isActive ? 'page' : undefined}
                className={cn(itemClass, isActive && activeClass)}
              >
                {content}
              </Link>,
            )
          : withTooltip(
              item.label,
              <button type="button" onClick={() => onAction?.(item.key)} className={itemClass}>
                {content}
              </button>,
            )}
      </li>
    );
  };

  return (
    <aside className="sticky top-0 z-sidebar flex h-screen w-sidebar-collapsed shrink-0 flex-col border-r border-border bg-surface xl:w-sidebar">
      <div className="flex h-topbar shrink-0 items-center gap-3 px-4 xl:px-6">
        {/* 40 px di mode ikon, 32 px di ≥ 1280 px; width/height = 40 px untuk rasio gambar. */}
        <Logo variant="mark" size={40} className="h-10 w-auto xl:h-8" />
        <span className="sr-only text-heading text-ink xl:not-sr-only">SPK PSA</span>
      </div>

      <nav aria-label="Menu utama" className="flex-1 overflow-y-auto px-4 py-4">
        {kelompokkanMenu(items).map((grup, i) => {
          const idLabel = `${idGrup}-${i}`;
          return (
            // Grup berlabel (Figma 7:254 "DATA DEMO"): label di ≥ 1280 px; di mode ikon label
            // hanya untuk pembaca layar dan grup dipisah garis.
            <div
              key={grup.label ?? `grup-${i}`}
              className={cn(i > 0 && 'mt-4 border-t border-border pt-4 xl:border-t-0 xl:pt-0')}
            >
              {grup.label && (
                <p
                  id={idLabel}
                  className="sr-only text-table-header uppercase text-ink-subtle xl:not-sr-only xl:px-3 xl:pb-2"
                >
                  {grup.label}
                </p>
              )}
              <ul
                aria-labelledby={grup.label ? idLabel : undefined}
                className="flex flex-col gap-1"
              >
                {grup.items.map(navItem)}
              </ul>
            </div>
          );
        })}
      </nav>

      <div className="flex shrink-0 flex-col gap-3 border-t border-border p-4">
        <Badge tone="neutral" className="hidden self-start xl:inline-flex">
          {ROLE_LABEL[role]}
        </Badge>
        {withTooltip(
          'Keluar',
          <button type="button" onClick={onLogout} className={itemClass}>
            <LogOut aria-hidden="true" strokeWidth={1.75} />
            {label('Keluar')}
          </button>,
        )}
      </div>
    </aside>
  );
}
