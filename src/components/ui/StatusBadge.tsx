import {
  Activity,
  CalendarClock,
  CircleCheck,
  CircleX,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type BadgeTone } from './Badge';

export type StatusPasien = 'baru' | 'dalam_perawatan' | 'menunggu_kontrol' | 'berhasil' | 'gagal';

// Label mengikuti Figma Badge Status 3:83 ("Berhasil", "Gagal"; DESIGN.md §3.2 menulis
// "PSA berhasil"/"PSA gagal"). Ikon dan warna dari UI-UX-DESIGN-SYSTEM §B2.3.
const STATUS: Record<StatusPasien, { label: string; tone: BadgeTone; icon: LucideIcon }> = {
  baru: { label: 'Baru', tone: 'primary', icon: Sparkles },
  dalam_perawatan: { label: 'Dalam perawatan', tone: 'muted', icon: Activity },
  menunggu_kontrol: { label: 'Menunggu kontrol', tone: 'info', icon: CalendarClock },
  berhasil: { label: 'Berhasil', tone: 'success', icon: CircleCheck },
  gagal: { label: 'Gagal', tone: 'danger', icon: CircleX },
};

export interface StatusBadgeProps {
  status: StatusPasien;
  className?: string;
}

/** Badge status pasien: selalu teks + ikon, tidak hanya warna. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { label, tone, icon } = STATUS[status];
  return (
    <Badge tone={tone} icon={icon} className={className}>
      {label}
    </Badge>
  );
}
