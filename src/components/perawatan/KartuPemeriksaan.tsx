import { ArrowRight, LoaderCircle } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { CodeChip } from '@/components/ui/CodeChip';
import { Field } from '@/components/ui/Field';
import { RadioCard } from '@/components/ui/RadioCard';
import { RadioCardGroup } from '@/components/ui/RadioCardGroup';
import { Segmented } from '@/components/ui/Segmented';
import { Textarea } from '@/components/ui/Textarea';
import { validateInput } from '@/engine/inference';
import { jenisKontrol } from '@/features/perawatan/panel';
import { perawatanKeAwal } from '@/knowledge/perawatan-map';
import { NODES, opsiPemicuTindakan, type FieldDef } from '@/knowledge/psa-tree';
import { cn } from '@/lib/cn';
import type { InputPemeriksaan, NodeId } from '@/types';

/** Batas catatan pemeriksaan (FSD §7.3). */
export const MAKS_CATATAN = 500;

export interface KartuPemeriksaanProps {
  node: NodeId;
  /** Nilai awal field, misal jalur P05 dari kasus (BR-08). Tetap bisa diubah. */
  nilaiAwal?: InputPemeriksaan;
  menyimpan?: boolean;
  onSimpan: (input: InputPemeriksaan, catatan: string) => void;
  /** Pindahkan fokus ke judul saat kartu muncul (setelah langkah sebelumnya). */
  fokus?: boolean;
  className?: string;
}

/**
 * Kartu pemeriksaan (FSD §7.3, DESIGN.md §3.4). Isi dibangun dari `NODES[node]`; komponen hanya
 * memilih bentuk kontrol dari struktur field (`jenisKontrol`), tanpa aturan per node.
 */
export function KartuPemeriksaan({
  node,
  nilaiAwal,
  menyimpan = false,
  onSimpan,
  fokus = false,
  className,
}: KartuPemeriksaanProps) {
  const def = NODES[node];
  const [input, setInput] = useState<InputPemeriksaan>(() => ({ ...nilaiAwal }));
  const [catatan, setCatatan] = useState('');
  const judulRef = useRef<HTMLHeadingElement>(null);
  const judulId = useId();
  const kurangId = useId();

  useEffect(() => {
    if (fokus) judulRef.current?.focus();
  }, [fokus]);

  const belumDiisi = validateInput(node, input);
  // State "input belum lengkap" (DESIGN.md §8): tombol nonaktif disertai alasan yang terbaca.
  const labelBelumDiisi = def.fields.filter((f) => belumDiisi.includes(f.key)).map((f) => f.label);
  const ubah = (key: string) => (value: string) => setInput((lama) => ({ ...lama, [key]: value }));
  const jenis = jenisKontrol(def.fields);

  return (
    <section
      aria-labelledby={judulId}
      className={cn('rounded-md border border-border bg-surface p-6 shadow-card', className)}
    >
      <div className="flex items-start gap-3">
        <CodeChip kode={node} className="mt-0.5" />
        <h2
          id={judulId}
          ref={judulRef}
          tabIndex={-1}
          className="min-w-0 flex-1 text-title text-ink outline-none"
        >
          {def.nama}
        </h2>
        <span className="shrink-0 text-label text-ink-muted">
          Perawatan {perawatanKeAwal(node, input)}
        </span>
      </div>

      <h3 className="mt-5 text-label-strong text-ink">Petunjuk</h3>
      <p className="mt-1 text-body text-ink">{def.petunjuk}</p>

      <form
        className="mt-6 flex flex-col gap-5"
        onSubmit={(e) => {
          e.preventDefault();
          if (belumDiisi.length === 0 && !menyimpan) onSimpan(input, catatan);
        }}
      >
        {jenis === 'baris' ? (
          <BarisSegmented node={node} fields={def.fields} input={input} ubah={ubah} />
        ) : (
          def.fields.map((field, i) =>
            jenis === 'gabungan' && i === 0 ? (
              <SegmentedBerlabel
                key={field.key}
                field={field}
                value={input[field.key]}
                onValueChange={ubah(field.key)}
              />
            ) : (
              <RadioCardGroup
                key={field.key}
                label={field.label}
                value={input[field.key]}
                onValueChange={ubah(field.key)}
              >
                {field.options.map((o) => (
                  <RadioCard key={o.value} value={o.value} label={o.label} hint={o.hint} />
                ))}
              </RadioCardGroup>
            ),
          )
        )}

        <Field label="Catatan (opsional)" helper={`${catatan.length}/${MAKS_CATATAN} karakter`}>
          <Textarea
            rows={2}
            maxLength={MAKS_CATATAN}
            value={catatan}
            onChange={(e) => setCatatan(e.target.value)}
          />
        </Field>

        <div className="flex items-center justify-end gap-4">
          {labelBelumDiisi.length > 0 && (
            <p id={kurangId} className="text-label text-ink-muted">
              Belum diisi: {labelBelumDiisi.join(', ')}.
            </p>
          )}
          <Button
            type="submit"
            aria-describedby={labelBelumDiisi.length > 0 ? kurangId : undefined}
            disabled={belumDiisi.length > 0 || menyimpan}
            aria-busy={menyimpan || undefined}
            iconLeft={menyimpan ? <IkonMemuat /> : undefined}
            iconRight={menyimpan ? undefined : <ArrowRight aria-hidden="true" strokeWidth={1.75} />}
          >
            Simpan hasil
          </Button>
        </div>
      </form>
    </section>
  );
}

/** Ikon berputar di tombol saat menyimpan; nama tombol tetap, status lewat `aria-busy`. */
export function IkonMemuat() {
  return <LoaderCircle aria-hidden="true" strokeWidth={1.75} className="animate-spin" />;
}

interface BarisSegmentedProps {
  node: NodeId;
  fields: readonly FieldDef[];
  input: InputPemeriksaan;
  ubah: (key: string) => (value: string) => void;
}

/**
 * Beberapa field berpilihan sama (P04): tiap baris label di kiri, segmented di kanan (§B10.4).
 * Pilihan yang bisa memicu tindakan diberi titik `danger` kecil di samping label.
 */
function BarisSegmented({ node, fields, input, ubah }: BarisSegmentedProps) {
  const id = useId();
  return (
    <div className="flex flex-col divide-y divide-border rounded-md border border-border">
      {fields.map((field) => {
        const value = input[field.key];
        const waspada = value !== undefined && opsiPemicuTindakan(node, field.key, value);
        return (
          <div key={field.key} className="flex items-center justify-between gap-4 px-4 py-3">
            <span id={`${id}-${field.key}`} className="flex items-center gap-2 text-body text-ink">
              {field.label}
              {waspada && <span aria-hidden="true" className="size-2 rounded-full bg-danger" />}
            </span>
            <Segmented
              aria-labelledby={`${id}-${field.key}`}
              options={field.options.map((o) => ({ value: o.value, label: o.label }))}
              value={value}
              onValueChange={ubah(field.key)}
              className="w-56"
            />
          </div>
        );
      })}
    </div>
  );
}

interface SegmentedBerlabelProps {
  field: FieldDef;
  value: string | undefined;
  onValueChange: (value: string) => void;
}

/** Field segmented dengan label di atas (jalur P05). */
function SegmentedBerlabel({ field, value, onValueChange }: SegmentedBerlabelProps) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <span id={id} className="text-label text-ink-muted">
        {field.label}
      </span>
      <Segmented
        aria-labelledby={id}
        options={field.options.map((o) => ({ value: o.value, label: o.label }))}
        value={value}
        onValueChange={onValueChange}
        className="w-full max-w-sm"
      />
    </div>
  );
}
