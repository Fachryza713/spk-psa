// Menu sidebar per peran (UI-UX-DESIGN-SYSTEM §A4, review desain 2026-12-14: pohon keputusan
// khusus dokter, Reset data demo di grup "DATA DEMO").
import { describe, expect, it } from 'vitest';
import { bolehDibuka } from '@/features/auth/akses';
import { ROLE_LABEL, type Role } from '@/types/role';
import { kelompokkanMenu, MENU_BY_ROLE } from './menu';

const PERAN = Object.keys(ROLE_LABEL) as Role[];

describe('MENU_BY_ROLE', () => {
  it('label menu per peran', () => {
    const label = (role: Role) => MENU_BY_ROLE[role].map((i) => i.label);
    expect(label('admin')).toEqual(['Manajemen user', 'Tentang', 'Reset data demo']);
    expect(label('resepsionis')).toEqual(['Data pasien', 'Daftarkan pasien', 'Tentang']);
    expect(label('dokter')).toEqual(['Dashboard pasien', 'Pohon keputusan', 'Tentang']);
  });

  it('Pohon keputusan hanya di menu dokter', () => {
    for (const role of PERAN) {
      const adaPohon = MENU_BY_ROLE[role].some((i) => i.to === '/pohon-keputusan');
      expect(adaPohon, role).toBe(role === 'dokter');
    }
  });

  it('setiap tautan menu boleh dibuka peran itu', () => {
    for (const role of PERAN) {
      for (const item of MENU_BY_ROLE[role]) {
        if (item.to) expect(bolehDibuka(role, item.to), `${role} ${item.to}`).toBe(true);
      }
    }
  });
});

describe('kelompokkanMenu', () => {
  it('admin: grup utama, lalu grup "Data demo" berisi Reset data demo', () => {
    const grup = kelompokkanMenu(MENU_BY_ROLE.admin).map((g) => ({
      label: g.label,
      items: g.items.map((i) => i.key),
    }));
    expect(grup).toEqual([
      { label: undefined, items: ['users', 'tentang'] },
      { label: 'Data demo', items: ['reset-demo'] },
    ]);
  });

  it('resepsionis dan dokter: satu grup tanpa label', () => {
    for (const role of ['resepsionis', 'dokter'] as const) {
      const grup = kelompokkanMenu(MENU_BY_ROLE[role]);
      expect(grup).toHaveLength(1);
      expect(grup[0]?.label).toBeUndefined();
    }
  });
});
