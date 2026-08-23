#!/usr/bin/env node
// Build the client-side bundle (hydrates whatever the server rendered).
// Also bundles the CSS into public/build/styles.css so <link rel="stylesheet">
// can load it without an extra HTTP roundtrip.
import { build } from 'esbuild';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { mkdir, copyFile, readFile, writeFile } from 'node:fs/promises';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const outDir = resolve(root, 'public/build');
await mkdir(outDir, { recursive: true });

// Client JS bundle
await build({
  entryPoints: [resolve(root, 'src/entry-client.tsx')],
  outfile: resolve(outDir, 'client.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  loader: { '.png': 'file', '.webp': 'file', '.jpg': 'file', '.svg': 'text' },
  define: {
    'process.env.NODE_ENV': '"production"'
  },
  sourcemap: false,
  minify: true
});

// CSS bundle: the entry-server.tsx references /build/styles.css. We do a
// trivial concat of tokens.css + app.css because esbuild does not natively
// bundle CSS imports via @import. This keeps the entry-server's reference
// working without a CSS preprocessor dependency.
const tokensCss = await readFile(resolve(root, 'src/styles/tokens.css'), 'utf8');
const appCss = await readFile(resolve(root, 'src/styles/app.css'), 'utf8');
await writeFile(resolve(outDir, 'styles.css'), tokensCss + '\n' + appCss, 'utf8');

console.log('client bundle ->', 'public/build/client.js');
console.log('styles bundle ->', 'public/build/styles.css');