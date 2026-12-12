import {
  Activity,
  CalendarClock,
  CircleCheck,
  CircleX,
  Sparkles,
  type LucideIcon,
} from 'lucide-react';
import { Badge, type BadgeTone } from './Badge';
import { LABEL_STATUS } from './status-label';

export type StatusPasien = 'baru' | 'dalam_perawatan' | 'menunggu_kontrol' | 'berhasil' | 'gagal';

// Ikon dan warna dari UI-UX-DESIGN-SYSTEM §B2.3. Label di status-label.ts.
const STATUS: Record<StatusPasien, { tone: BadgeTone; icon: LucideIcon }> = {
  baru: { tone: 'primary', icon: Sparkles },
  dalam_perawatan: { tone: 'muted', icon: Activity },
  menunggu_kontrol: { tone: 'info', icon: CalendarClock },
  berhasil: { tone: 'success', icon: CircleCheck },
  gagal: { tone: 'danger', icon: CircleX },
};

export interface StatusBadgeProps {
  status: StatusPasien;
  className?: string;
}

/** Badge status pasien: selalu teks + ikon, tidak hanya warna. */
export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { tone, icon } = STATUS[status];
  const label = LABEL_STATUS[status];
  return (
    <Badge tone={tone} icon={icon} className={className}>
      {label}
    </Badge>
  );
}
