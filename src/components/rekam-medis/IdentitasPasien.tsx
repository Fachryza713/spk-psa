import type { ReactNode } from 'react';
import { Card } from '@/components/ui/Card';
import { StatusBadge } from '@/components/ui/StatusBadge';
import { formatTanggalSingkat, LABEL_JENIS_KELAMIN } from '@/lib/format';
import type { PasienView } from '@/types';

export interface IdentitasPasienProps {
  pasien: PasienView;
}

/** Bagian identitas rekam medis (FSD §9.1): semua field pasien, dokter, status, mulai kasus. */
export function IdentitasPasien({ pasien }: IdentitasPasienProps) {
  return (
    <Card title="Identitas pasien" className="mb-6 print:mb-4 print:shadow-none">
      <dl className="grid grid-cols-4 gap-x-6 gap-y-4">
        <Item label="No. RM">
          <span className="font-mono">{pasien.no_rm}</span>
        </Item>
        <Item label="Tanggal lahir">
          {formatTanggalSingkat(pasien.tgl_lahir)} ({pasien.umur} th)
        </Item>
        <Item label="Jenis kelamin">{LABEL_JENIS_KELAMIN[pasien.jenis_kelamin]}</Item>
        <Item label="Gigi">{pasien.gigi}</Item>
        <Item label="Telepon">{pasien.telepon ?? '—'}</Item>
        <Item label="Dokter saat ini">{pasien.dokter_nama}</Item>
        <Item label="Status">
          <StatusBadge status={pasien.status} />
        </Item>
        <Item label="Mulai perawatan">
          {pasien.kasus_mulai ? formatTanggalSingkat(pasien.kasus_mulai) : 'Belum dimulai'}
        </Item>
        <Item label="Alamat" lebar>
          {pasien.alamat ?? '—'}
        </Item>
        <Item label="Keluhan" lebar>
          {pasien.keluhan ?? '—'}
        </Item>
      </dl>
    </Card>
  );
}

function Item({ label, lebar, children }: { label: string; lebar?: boolean; children: ReactNode }) {
  return (
    <div className={lebar ? 'col-span-2 min-w-0' : 'min-w-0'}>
      <dt className="text-caption text-ink-muted">{label}</dt>
      <dd className="mt-1 break-words text-label text-ink">{children}</dd>
    </div>
  );
}
