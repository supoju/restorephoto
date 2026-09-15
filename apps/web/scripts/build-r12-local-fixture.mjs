#!/usr/bin/env node
// Builds the R12 browser-only fixture into a caller-provided temporary output
// directory. It is deliberately outside the normal build route registry.
import { build } from 'esbuild';
import { resolve } from 'node:path';
import { mkdir, writeFile, copyFile } from 'node:fs/promises';

const output = process.argv[2];
if (!output) throw new Error('usage: build-r12-local-fixture.mjs <temporary-output-directory>');
const root = resolve(new URL('..', import.meta.url).pathname);
await mkdir(output, { recursive: true });
await build({
  entryPoints: [resolve(root, 'src/r12-local-fixture.tsx')],
  outfile: resolve(output, 'fixture.js'),
  bundle: true,
  platform: 'browser',
  format: 'iife',
  target: 'es2020',
  jsx: 'automatic',
  define: { 'process.env.NODE_ENV': '"test"' },
  alias: { '@/lib/service-guard': resolve(root, 'src/r12-local-service-guard.ts') },
  minify: false
});
await copyFile(resolve(root, 'public/build/styles.css'), resolve(output, 'styles.css'));
await writeFile(resolve(output, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>R12 local fixture</title><link rel="stylesheet" href="/styles.css"></head><body><main class="site-main"><div id="app"></div></main><script src="/fixture.js"></script></body></html>`);
console.log(output);
