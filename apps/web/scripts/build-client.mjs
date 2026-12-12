#!/usr/bin/env node
// Build the client-side bundle (hydrates whatever the server rendered).
// Also bundles the CSS into public/build/styles.css so <link rel="stylesheet">
// can load it without an extra HTTP roundtrip.
import { build } from 'esbuild';
import { buildEnvironment, enhancedMeasurementDisabled } from './analytics-release-config.mjs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';
import { mkdir, copyFile, readFile, writeFile, stat } from 'node:fs/promises';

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
    'process.env.NODE_ENV': '"production"',
    'process.env.NEXT_PUBLIC_BUILD_ENV': JSON.stringify(buildEnvironment),
    'process.env.GA4_ENHANCED_MEASUREMENT_DISABLED': JSON.stringify(enhancedMeasurementDisabled)
  },
  sourcemap: false,
  minify: true
});

// CSS bundle: entry-server.tsx references /build/styles.css.
//
// Stage 12C-R2 (P0-1): the previous build concatenated ONLY tokens.css +
// app.css, and app.css declared the archival authority through
// `@import url('@/styles/archival.css')`. `@/` is a TS/bundler path alias,
// so the browser resolved that import against the document origin, 404'd,
// and rendered zero archival rules — independent QA measured the Pilot
// ivory `#F4EFE6` body on every route. We now resolve the whole cascade
// here, in an explicit deterministic order, and fail the build if any
// source sheet re-introduces an `@import` (which esbuild would not
// resolve for us either, since these files are not part of the JS graph).
//
// Order contract (asserted in tests/stage-12c-r2-repair.test.ts §P0-1):
//   1. tokens.css    — CSS custom properties (both palettes)
//   2. app.css       — Pilot base layer + per-page component rules
//   3. archival.css  — Stage 12A-R1 dark authority; emitted LAST so it wins
//                      the cascade at equal specificity.
const CSS_BUNDLE_ORDER = ['tokens.css', 'app.css', 'archival.css'];

const cssParts = [];
for (const name of CSS_BUNDLE_ORDER) {
  const file = resolve(root, 'src/styles', name);
  const css = await readFile(file, 'utf8');
  // Strip /* comments */ first: the sheets document this very pitfall in
  // prose, and a comment mentioning `@import` is not an at-rule.
  const declarations = css.replace(/\/\*[\s\S]*?\*\//g, '');
  if (/@import/.test(declarations)) {
    console.error(
      `build-client: ${name} contains an @import at-rule. Browser-unresolvable ` +
      `aliases silently drop the whole sheet (Stage 12C-R2 P0-1). Add the ` +
      `file to CSS_BUNDLE_ORDER instead.`
    );
    process.exit(2);
  }
  cssParts.push(`/* ==== bundled: src/styles/${name} ==== */\n${css.trim()}\n`);
}
await writeFile(resolve(outDir, 'styles.css'), cssParts.join('\n'), 'utf8');

// Project-owned favicon (Stage 12C-R2 P1-4): every rendered document links
// /favicon.ico, so the asset must exist in public/ before the prerender
// copies it. Fail the build loudly rather than shipping a console 404.
const faviconPath = resolve(root, 'public/favicon.ico');
try {
  await stat(faviconPath);
} catch {
  console.error('build-client: public/favicon.ico is missing (Stage 12C-R2 P1-4).');
  process.exit(2);
}

console.log('client bundle ->', 'public/build/client.js');
console.log('styles bundle ->', 'public/build/styles.css', `(${CSS_BUNDLE_ORDER.join(' + ')})`);