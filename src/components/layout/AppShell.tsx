import { Monitor } from 'lucide-react';
import type { ReactNode } from 'react';
import { ROLE_LABEL, type Role } from '@/types/role';
import { MENU_BY_ROLE, type NavItemDef } from './menu';
import { Sidebar } from './Sidebar';
import { Topbar, type Crumb } from './Topbar';

const DISCLAIMER = 'Prototype untuk keperluan akademik. Bukan alat bantu klinis yang tervalidasi.';

export interface AppShellProps {
  role: Role;
  userName: string;
  breadcrumbs: Crumb[];
  onLogout: () => void;
  /** Default: menu peran dari §A4. */
  menu?: NavItemDef[];
  onMenuAction?: (key: string) => void;
  /** Ganti path aktif sidebar (untuk halaman /_ui). */
  activePath?: string;
  children: ReactNode;
}

/**
 * Kerangka semua halaman setelah login (FSD §2.2, Figma 5:51): sidebar, topbar, konten
 * max 1200 px dengan padding 32 px, dan footer disclaimer akademik.
 */
export function AppShell({
  role,
  userName,
  breadcrumbs,
  onLogout,
  menu,
  onMenuAction,
  activePath,
  children,
}: AppShellProps) {
  return (
    <div className="flex min-h-screen min-w-app bg-bg print:block print:min-h-0 print:min-w-0 print:bg-surface">
      <a
        href="#konten"
        className="sr-only rounded-sm bg-surface px-4 py-2 text-label-strong text-primary shadow-overlay focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-toast focus:shadow-focus"
      >
        Lewati ke konten
      </a>
      <Sidebar
        role={role}
        items={menu ?? MENU_BY_ROLE[role]}
        onLogout={onLogout}
        onAction={onMenuAction}
        activePath={activePath}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        {/* §B4.3: di bawah 1024 px tampil pesan, aplikasi tetap bisa dipakai dengan scroll. */}
        <p
          role="note"
          className="no-print flex items-center gap-2 bg-info-soft px-8 py-2 text-label text-info lg:hidden"
        >
          <Monitor aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
          Gunakan layar minimal 1024 px untuk pengalaman terbaik
        </p>
        <Topbar breadcrumbs={breadcrumbs} userName={userName} roleLabel={ROLE_LABEL[role]} />
        <main id="konten" tabIndex={-1} className="flex-1 p-8 outline-none print:p-0">
          <div className="mx-auto max-w-content print:max-w-none">{children}</div>
        </main>
        <footer className="border-t border-border px-8">
          <p className="mx-auto flex h-12 max-w-content items-center text-caption text-ink-subtle">
            {DISCLAIMER}
          </p>
        </footer>
      </div>
    </div>
  );
}
