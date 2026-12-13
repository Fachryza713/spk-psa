import type { Config } from 'tailwindcss';

// Token dari src/index.css (docs/UI-UX-DESIGN-SYSTEM.md §B9.2), disesuaikan dengan variabel Figma
// (docs/figma-map.md, "Keputusan token untuk prompt 01"). Breakpoint bawaan Tailwind sudah sama
// dengan §B4.3 (lg 1024, xl 1280, 2xl 1536), dan skala spasi bawaan (basis 4 px) sama dengan §B4.1.
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'var(--bg)',
        surface: { DEFAULT: 'var(--surface)', muted: 'var(--surface-muted)' },
        border: { DEFAULT: 'var(--border)', strong: 'var(--border-strong)' },
        ink: { DEFAULT: 'var(--ink)', muted: 'var(--ink-muted)', subtle: 'var(--ink-subtle)' },
        primary: {
          DEFAULT: 'var(--primary)',
          strong: 'var(--primary-strong)',
          soft: 'var(--primary-soft)',
        },
        'on-primary': 'var(--on-primary)',
        action: {
          DEFAULT: 'var(--action)',
          strong: 'var(--action-strong)',
          soft: 'var(--action-soft)',
        },
        success: { DEFAULT: 'var(--success)', soft: 'var(--success-soft)' },
        danger: {
          DEFAULT: 'var(--danger)',
          strong: 'var(--danger-strong)',
          soft: 'var(--danger-soft)',
        },
        info: { DEFAULT: 'var(--info)', soft: 'var(--info-soft)' },
        overlay: 'var(--overlay)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      fontSize: {
        display: ['24px', { lineHeight: '32px', fontWeight: '700' }],
        title: ['20px', { lineHeight: '28px', fontWeight: '600' }],
        heading: ['16px', { lineHeight: '24px', fontWeight: '600' }],
        body: ['15px', { lineHeight: '24px', fontWeight: '400' }],
        'body-strong': ['15px', { lineHeight: '24px', fontWeight: '600' }],
        label: ['13px', { lineHeight: '20px', fontWeight: '500' }],
        // Figma "Label Strong" (tombol sm).
        'label-strong': ['13px', { lineHeight: '20px', fontWeight: '600' }],
        caption: ['12px', { lineHeight: '16px', fontWeight: '400' }],
        stat: ['32px', { lineHeight: '40px', fontWeight: '700' }],
        // Figma "Code": JetBrains Mono 700 (dokumen 600).
        code: ['13px', { lineHeight: '20px', fontWeight: '700' }],
        // Figma "Table Header": 12/16 600, letter-spacing 2 % (= 0.02em).
        'table-header': [
          '12px',
          { lineHeight: '16px', fontWeight: '600', letterSpacing: '0.02em' },
        ],
      },
      borderRadius: { sm: 'var(--radius-sm)', md: 'var(--radius-md)' },
      boxShadow: {
        card: 'var(--shadow-card)',
        overlay: 'var(--shadow-overlay)',
        focus: 'var(--focus-ring)',
        // Border 2 px tanpa menggeser layout: border 1 px + inset 1 px (fokus input,
        // RadioCard terpilih, StatCard aktif). Sengaja token bernama: Tailwind membaca
        // shadow arbitrer berisi var() sebagai warna bayangan.
        'inset-primary': 'inset 0 0 0 1px var(--primary)',
        'inset-danger': 'inset 0 0 0 1px var(--danger)',
        'inset-primary-focus': 'inset 0 0 0 1px var(--primary), var(--focus-ring)',
        // Garis bawah header tabel sticky (border sel sticky ikut tergulir).
        'divider-b': 'inset 0 -1px 0 var(--border)',
      },
      transitionTimingFunction: { standard: 'var(--ease-standard)' },
      transitionDuration: { fast: '120ms', base: '150ms', slow: '240ms' },
      zIndex: {
        sticky: '10',
        sidebar: '20',
        dropdown: '30',
        overlay: '40',
        modal: '50',
        toast: '60',
      },
      width: {
        sidebar: '240px',
        'sidebar-collapsed': '72px',
        sheet: '420px',
        dialog: '440px',
        'dialog-form': '560px',
        toast: '360px',
        stepper: '260px',
      },
      height: { topbar: '64px' },
      minWidth: { app: '1024px' },
      maxWidth: { content: '1200px', panel: '720px' },
      keyframes: {
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'fade-out': { from: { opacity: '1' }, to: { opacity: '0' } },
        'dialog-in': {
          from: { opacity: '0', transform: 'translate(-50%, -48%) scale(0.98)' },
          to: { opacity: '1', transform: 'translate(-50%, -50%) scale(1)' },
        },
        'sheet-in': { from: { transform: 'translateX(100%)' }, to: { transform: 'translateX(0)' } },
        'sheet-out': {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(100%)' },
        },
        'toast-in': {
          from: { opacity: '0', transform: 'translateY(8px)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        // Kartu pemeriksaan berikutnya masuk dari kanan (§A7).
        'slide-in': {
          from: { opacity: '0', transform: 'translateX(16px)' },
          to: { opacity: '1', transform: 'translateX(0)' },
        },
      },
      animation: {
        'fade-in': 'fade-in 150ms var(--ease-standard)',
        'fade-out': 'fade-out 150ms var(--ease-standard)',
        'dialog-in': 'dialog-in 240ms var(--ease-standard)',
        'sheet-in': 'sheet-in 240ms var(--ease-standard)',
        'sheet-out': 'sheet-out 240ms var(--ease-standard)',
        'toast-in': 'toast-in 150ms var(--ease-standard)',
        'slide-in': 'slide-in 150ms var(--ease-standard)',
      },
    },
  },
  plugins: [],
} satisfies Config;
