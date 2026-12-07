import type { Config } from 'tailwindcss';

// Token warna, tipografi, radius, dan bayangan ditambahkan di prompt 01
// (docs/UI-UX-DESIGN-SYSTEM.md §B9.2, disesuaikan dengan docs/figma-map.md).
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {},
  },
  plugins: [],
} satisfies Config;
