import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';

export default defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // Internal links are deliberately plain <a>: every navigation is a full
      // document load, which is what drives the cross-document view transitions
      // (@view-transition in app/globals.css). <Link> would bypass them.
      '@next/next/no-html-link-for-pages': 'off',
      // Content has one door, so every theme reads the same source.
      'no-restricted-imports': [
        'error',
        { patterns: [{ group: ['@/content/site', '@/content/profile', '@/content/work', '@/content/sections'], message: 'Import from @/content/portfolio.' }] },
      ],
    },
  },
  globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts']),
]);
