#!/usr/bin/env node
// Build the server-side bundle (SSR for the 7 P0 pages).
import { build } from 'esbuild';
import { buildEnvironment, enhancedMeasurementDisabled } from './analytics-release-config.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const entry = resolve(root, 'src/entry-server.tsx');

await build({
  entryPoints: [entry],
  // Use .cjs because the package's "type" is "module" — Node would
  // otherwise treat the bundled CommonJS as ESM and reject module/exports.
  outfile: resolve(root, 'dist/server.cjs'),
  bundle: true,
  platform: 'node',
  format: 'cjs',
  target: 'node20',
  jsx: 'automatic',
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.svg': 'text' },
  define: {
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_BUILD_ENV': JSON.stringify(buildEnvironment),
    'process.env.GA4_ENHANCED_MEASUREMENT_DISABLED': JSON.stringify(enhancedMeasurementDisabled),
    'process.platform': JSON.stringify(process.platform)
  },
  sourcemap: false,
  minify: false
});

console.log('server bundle ->', 'dist/server.cjs');
