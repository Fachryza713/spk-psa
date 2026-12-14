import {
  GitFork,
  Info,
  LayoutDashboard,
  RotateCcw,
  UserPlus,
  Users,
  UsersRound,
  type LucideIcon,
} from 'lucide-react';
import type { Role } from '@/types/role';

export interface NavItemDef {
  key: string;
  label: string;
  icon: LucideIcon;
  /** Route tujuan. Tanpa `to`, item adalah aksi (misal Reset data demo membuka dialog). */
  to?: string;
  /** Label grup di atas item ini (Figma 7:254: "DATA DEMO"). Tanpa `grup` = grup utama. */
  grup?: string;
}

/** Menu sidebar per peran (UI-UX-DESIGN-SYSTEM §A4). Pohon keputusan hanya untuk dokter (FSD §2.1). */
export const MENU_BY_ROLE: Record<Role, NavItemDef[]> = {
  admin: [
    { key: 'users', label: 'Manajemen user', icon: Users, to: '/admin/users' },
    { key: 'tentang', label: 'Tentang', icon: Info, to: '/tentang' },
    // Aksi, bukan route: membuka dialog Reset data demo (AppLayout, FSD §4.4).
    { key: 'reset-demo', label: 'Reset data demo', icon: RotateCcw, grup: 'Data demo' },
  ],
  resepsionis: [
    { key: 'pasien', label: 'Data pasien', icon: UsersRound, to: '/resepsionis/pasien' },
    {
      key: 'pasien-baru',
      label: 'Daftarkan pasien',
      icon: UserPlus,
      to: '/resepsionis/pasien/baru',
    },
    { key: 'tentang', label: 'Tentang', icon: Info, to: '/tentang' },
  ],
  dokter: [
    { key: 'dashboard', label: 'Dashboard pasien', icon: LayoutDashboard, to: '/dokter' },
    { key: 'pohon', label: 'Pohon keputusan', icon: GitFork, to: '/pohon-keputusan' },
    { key: 'tentang', label: 'Tentang', icon: Info, to: '/tentang' },
  ],
};

/**
 * Item aktif = route dengan awalan terpanjang yang cocok, supaya `/dokter/pasien/x/perawatan`
 * tetap menyorot "Dashboard pasien" dan `/resepsionis/pasien/baru` tidak menyorot "Data pasien".
 */
export function findActiveKey(items: NavItemDef[], path: string): string | undefined {
  let best: NavItemDef | undefined;
  for (const item of items) {
    if (!item.to) continue;
    const match = path === item.to || path.startsWith(`${item.to}/`);
    if (match && (!best?.to || item.to.length > best.to.length)) best = item;
  }
  return best?.key;
}

export interface GrupMenu {
  /** Label grup; undefined untuk grup utama tanpa label. */
  label?: string;
  items: NavItemDef[];
}

/** Kelompokkan item berurutan yang `grup`-nya sama (urutan menu tidak berubah). */
export function kelompokkanMenu(items: readonly NavItemDef[]): GrupMenu[] {
  const hasil: GrupMenu[] = [];
  for (const item of items) {
    const terakhir = hasil.at(-1);
    if (terakhir && terakhir.label === item.grup) terakhir.items.push(item);
    else hasil.push({ label: item.grup, items: [item] });
  }
  return hasil;
}
