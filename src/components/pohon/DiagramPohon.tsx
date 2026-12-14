import {
  BaseEdge,
  Background,
  Controls,
  Handle,
  Position,
  ReactFlow,
  type EdgeProps,
  type NodeProps,
  type ReactFlowInstance,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';
import { CalendarClock, Flag } from 'lucide-react';
import { createContext, useCallback, useContext, useMemo, useRef, type CSSProperties } from 'react';
import { CodeChip } from '@/components/ui/CodeChip';
import type { EdgePohon, GrafPohon, JenisNode, NodePohon } from '@/features/pohon/buildGraph';
import { cn } from '@/lib/cn';
import type { NodeId } from '@/types';

// Label kontrol bawaan React Flow dalam Bahasa Indonesia.
const LABEL_ARIA = {
  'controls.ariaLabel': 'Kontrol diagram',
  'controls.zoomIn.ariaLabel': 'Perbesar',
  'controls.zoomOut.ariaLabel': 'Perkecil',
  'controls.fitView.ariaLabel': 'Tampilkan seluruh diagram',
  'controls.interactive.ariaLabel': 'Kunci interaksi',
} as const;

// Warna node dari token (DESIGN.md §5.7, USER-WORKFLOW §6): P teal, T amber, kontrol biru,
// berhasil hijau, gagal merah.
const GAYA_NODE: Record<JenisNode, string> = {
  mulai: 'rounded-full border-border-strong bg-surface text-ink',
  pemeriksaan: 'rounded-md border-primary bg-primary-soft text-primary-strong',
  tindakan: 'rounded-md border-action bg-action-soft text-action-strong',
  kontrol: 'rounded-md border-info bg-info-soft text-info',
  berhasil: 'rounded-full border-success bg-success-soft text-success',
  gagal: 'rounded-full border-danger bg-danger-soft text-danger',
};

interface KonteksDiagram {
  dipilih: NodeId | null;
  onPilih: (node: NodeId) => void;
}

const DiagramContext = createContext<KonteksDiagram>({ dipilih: null, onPilih: () => {} });

const HANDLE_TERSEMBUNYI: CSSProperties = { opacity: 0, pointerEvents: 'none' };

// CSS React Flow memakai light-dark(): tanpa ini kanvas menjadi gelap di sistem bermode gelap,
// padahal aplikasi hanya punya tema terang. Latar memakai token.
const GAYA_KANVAS: CSSProperties = { colorScheme: 'light', backgroundColor: 'var(--surface)' };

/** Ruang kanan untuk label panah di jalur kanan (px, koordinat diagram). */
const RUANG_LABEL_LAJUR = 48;

/** Batas horizontal diagram: node dan jalur panah kembali. */
function batasX(graf: GrafPohon): { min: number; max: number } {
  let min = Infinity;
  let max = -Infinity;
  for (const n of graf.nodes) {
    min = Math.min(min, n.position.x);
    max = Math.max(max, n.position.x + (n.width ?? 0));
  }
  for (const e of graf.edges) {
    if (e.data?.lajur !== undefined) max = Math.max(max, e.data.lajur + RUANG_LABEL_LAJUR);
  }
  return { min, max };
}

/** Node pohon: chip kode + judul. Node pemeriksaan adalah tombol yang membuka detail di panel. */
function NodePohonView({ data }: NodeProps<NodePohon>) {
  const { dipilih, onPilih } = useContext(DiagramContext);
  const terpilih = data.node !== undefined && data.node === dipilih;
  const isi = (
    <>
      {data.jenis === 'kontrol' && (
        <CalendarClock aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      )}
      {data.jenis === 'mulai' && (
        <Flag aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0" />
      )}
      {data.kode && (
        <>
          <CodeChip
            kode={data.kode}
            className={data.jenis === 'pemeriksaan' ? 'bg-surface' : undefined}
          />{' '}
        </>
      )}
      <span className="line-clamp-2 min-w-0 text-left">{data.judul}</span>
    </>
  );
  const kelas = cn(
    'flex size-full items-center gap-2 border px-3 py-2 text-label',
    GAYA_NODE[data.jenis],
    data.sorot === 'dilalui' && 'border-2',
    data.jenis === 'mulai' && 'justify-center',
  );
  return (
    <>
      <Handle type="target" position={Position.Top} id="atas" style={HANDLE_TERSEMBUNYI} />
      <Handle type="target" position={Position.Left} id="kiri" style={HANDLE_TERSEMBUNYI} />
      <Handle
        type="target"
        position={Position.Right}
        id="kanan-masuk"
        style={{ ...HANDLE_TERSEMBUNYI, top: '30%' }}
      />
      {data.node ? (
        <button
          type="button"
          className={cn(
            kelas,
            'nodrag nopan cursor-pointer outline-none hover:brightness-95 focus-visible:shadow-focus',
            terpilih && 'shadow-focus',
          )}
          aria-pressed={terpilih}
          onClick={() => onPilih(data.node as NodeId)}
        >
          {isi}
          {/* Nama aksesibel = teks terlihat + akibatnya (WCAG 2.5.3 label in name). */}
          <span className="sr-only">, tampilkan petunjuk</span>
        </button>
      ) : (
        <div className={kelas}>{isi}</div>
      )}
      <Handle type="source" position={Position.Bottom} id="bawah" style={HANDLE_TERSEMBUNYI} />
      <Handle
        type="source"
        position={Position.Right}
        id="kanan"
        style={{ ...HANDLE_TERSEMBUNYI, top: '70%' }}
      />
    </>
  );
}

/**
 * Panah kembali di sisi kanan (DESIGN.md §5.7): keluar ke kanan sampai jalur `data.lajur`,
 * naik atau turun, lalu masuk ke sisi kanan node tujuan. Sudut dibulatkan.
 */
function EdgeLajur({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  data,
  style,
  markerEnd,
  label,
  labelStyle,
  labelShowBg,
  labelBgStyle,
  labelBgPadding,
  labelBgBorderRadius,
}: EdgeProps<EdgePohon>) {
  const lajur = data?.lajur ?? Math.max(sourceX, targetX) + 40;
  const r = 10;
  const arah = targetY < sourceY ? -1 : 1;
  const path = [
    `M ${sourceX} ${sourceY}`,
    `H ${lajur - r}`,
    `Q ${lajur} ${sourceY} ${lajur} ${sourceY + arah * r}`,
    `V ${targetY - arah * r}`,
    `Q ${lajur} ${targetY} ${lajur - r} ${targetY}`,
    `H ${targetX}`,
  ].join(' ');
  return (
    <BaseEdge
      id={id}
      path={path}
      style={style}
      markerEnd={markerEnd}
      label={label}
      labelX={lajur}
      labelY={(sourceY + targetY) / 2}
      labelStyle={labelStyle}
      labelShowBg={labelShowBg}
      labelBgStyle={labelBgStyle}
      labelBgPadding={labelBgPadding}
      labelBgBorderRadius={labelBgBorderRadius}
    />
  );
}

const nodeTypes = { pohon: NodePohonView };
const edgeTypes = { lajur: EdgeLajur };

/** Gaya panah dari jenis dan sorotannya. Warna lewat CSS variable token, bukan hex. */
function gayaEdge(edge: EdgePohon): EdgePohon {
  const dilalui = edge.data?.sorot === 'dilalui';
  const warna = dilalui ? 'var(--primary)' : 'var(--border-strong)';
  return {
    ...edge,
    className: edge.data?.sorot === 'redup' ? 'opacity-35' : undefined,
    style: {
      stroke: warna,
      strokeWidth: dilalui ? 2.5 : 1.5,
      ...(edge.data?.jenis === 'siklus-baru' ? { strokeDasharray: '6 4' } : {}),
    },
    markerEnd:
      typeof edge.markerEnd === 'object' ? { ...edge.markerEnd, color: warna } : edge.markerEnd,
    labelStyle: {
      fontSize: 11,
      fontWeight: dilalui ? 600 : 500,
      fill: dilalui ? 'var(--primary-strong)' : 'var(--ink-muted)',
    },
    labelShowBg: true,
    labelBgStyle: { fill: 'var(--bg)' },
    labelBgPadding: [4, 2],
    labelBgBorderRadius: 4,
  };
}

export interface DiagramPohonProps {
  graf: GrafPohon;
  dipilih: NodeId | null;
  onPilih: (node: NodeId) => void;
  className?: string;
}

/**
 * Kanvas pohon keputusan (React Flow): zoom, geser, fit view; node tidak bisa digeser,
 * dihubungkan, atau diedit. Posisi node manual dari tree-layout.
 */
export function DiagramPohon({ graf, dipilih, onPilih, className }: DiagramPohonProps) {
  const nodes = useMemo(
    () =>
      graf.nodes.map((n) => ({
        ...n,
        className: n.data.sorot === 'redup' ? 'opacity-35' : undefined,
        // React Flow mematikan pointer events node yang tidak bisa dipilih atau digeser;
        // node pemeriksaan tetap bisa diklik untuk membuka petunjuknya.
        style: n.data.node ? { pointerEvents: 'all' as const } : undefined,
      })),
    [graf.nodes],
  );
  const edges = useMemo(() => graf.edges.map(gayaEdge), [graf.edges]);
  const konteks = useMemo(() => ({ dipilih, onPilih }), [dipilih, onPilih]);
  const wadah = useRef<HTMLDivElement>(null);
  const batas = useMemo(() => batasX(graf), [graf]);

  // Tampilan awal: lebar diagram pas dengan kanvas dan rata atas (pohon jauh lebih tinggi
  // daripada lebar). Gulir untuk turun; tombol "Tampilkan seluruh diagram" untuk fit view.
  const awal = useCallback(
    (rf: ReactFlowInstance<NodePohon, EdgePohon>) => {
      const lebarKanvas = wadah.current?.clientWidth ?? 0;
      const lebarGraf = batas.max - batas.min;
      const zoom = Math.min(1, Math.max(0.4, (lebarKanvas - 32) / lebarGraf));
      void rf.setViewport({
        x: (lebarKanvas - lebarGraf * zoom) / 2 - batas.min * zoom,
        y: 16,
        zoom,
      });
    },
    [batas],
  );

  return (
    <DiagramContext.Provider value={konteks}>
      <div
        ref={wadah}
        className={cn(
          'overflow-hidden rounded-md border border-border bg-surface shadow-card',
          className,
        )}
      >
        <ReactFlow<NodePohon, EdgePohon>
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          edgeTypes={edgeTypes}
          nodesDraggable={false}
          nodesConnectable={false}
          nodesFocusable={false}
          edgesFocusable={false}
          elementsSelectable={false}
          zoomOnDoubleClick={false}
          panOnScroll
          onInit={awal}
          fitViewOptions={{ padding: 0.06 }}
          style={GAYA_KANVAS}
          minZoom={0.3}
          maxZoom={1.75}
          ariaLabelConfig={LABEL_ARIA}
        >
          <Background gap={24} size={1} color="var(--border)" />
          {/* Tombol zoom bawaan 26 px diperbesar ke 40 px (target klik §B13). */}
          <Controls
            showInteractive={false}
            position="bottom-left"
            className="[&_.react-flow\_\_controls-button]:size-10 [&_svg]:!max-h-4 [&_svg]:!max-w-4"
          />
        </ReactFlow>
      </div>
    </DiagramContext.Provider>
  );
}
