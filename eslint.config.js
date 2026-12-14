import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

export default defineConfig([
  globalIgnores([
    'dist',
    'coverage',
    'supabase/.temp',
    'src/types/database.ts',
    'test-results',
    'playwright-report',
  ]),
  {
    files: ['**/*.{js,ts,tsx}'],
    extends: [js.configs.recommended, prettier],
  },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      tseslint.configs.recommended,
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      prettier,
    ],
    languageOptions: {
      ecmaVersion: 2022,
      globals: globals.browser,
    },
  },
  {
    files: ['scripts/**/*.ts', 'e2e/**/*.ts', '*.config.{js,ts}'],
    languageOptions: { globals: globals.node },
  },
  {
    // Helper test tidak ikut Fast Refresh, jadi boleh mengekspor fungsi bersama komponen.
    files: ['src/test/**/*.{ts,tsx}', 'src/**/*.test.{ts,tsx}'],
    rules: { 'react-refresh/only-export-components': 'off' },
  },
  {
    // Kunci service role melewati RLS. Hanya boleh dipakai skrip Node di scripts/, tidak di src/.
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'Identifier[name=/SERVICE_ROLE/]',
          message:
            'SUPABASE_SERVICE_ROLE_KEY tidak boleh dipakai di src/. Pakai hanya di scripts/.',
        },
        {
          selector: 'Literal[value=/SERVICE_ROLE/]',
          message:
            'SUPABASE_SERVICE_ROLE_KEY tidak boleh dipakai di src/. Pakai hanya di scripts/.',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/scripts/**'],
              message: 'Kode di src/ tidak boleh meng-import skrip Node dari scripts/.',
            },
          ],
        },
      ],
    },
  },
  {
    // Basis pengetahuan dan mesin inferensi harus murni (AGENT.md §4–5): tanpa React dan Supabase.
    files: ['src/knowledge/**/*.ts', 'src/engine/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/scripts/**'],
              message: 'Kode di src/ tidak boleh meng-import skrip Node dari scripts/.',
            },
            {
              group: [
                'react',
                'react-*',
                '@supabase/*',
                '@tanstack/*',
                '@/lib/supabase',
                '@/lib/db/*',
                '@/components/*',
                '@/routes/*',
                '@/store/*',
              ],
              message:
                'src/knowledge dan src/engine harus murni: jangan import React, Supabase, UI, atau store.',
            },
          ],
        },
      ],
    },
  },
]);
