#!/usr/bin/env node
// Deterministic production prerender for Cloudflare Workers Static Assets.
//
// This script consumes the SSR authority established in
// src/entry-server.tsx (the same `render(pathname, ctx)` function used by
// scripts/preview.mjs and accepted by Gate t_58db68cf) and emits:
//
//   dist-static/
//     index.html                      <- /
//     pricing/index.html              <- /pricing/
//     privacy/index.html              <- /privacy/
//     terms/index.html                <- /terms/
//     refund/index.html               <- /refund/
//     contact/index.html              <- /contact/
//     about/index.html                <- /about/
//     faq/index.html                  <- /faq
//     cookies/index.html              <- /cookies/
//     404.html                        <- unknown route fallback
//     robots.txt                      <- copied from public/robots.txt
//     sitemap.xml                     <- generated from the public route list and content history
//     llms.txt                        <- copied from public/llms.txt
//     build/client.js                 <- copied from public/build/client.js
//     build/styles.css                <- copied from public/build/styles.css
//     og/...                          <- copied from public/og/*
//     assets/...                      <- copied from public/assets/*
//
// Cloudflare Workers Static Assets then serves:
//   - /foo (no extension, no slash) -> 308 redirect to /foo/
//   - /foo/ where foo/index.html exists -> serve foo/index.html
//   - /foo/index.html -> serve as-is
//   - /build/client.js, /og/og-default.png, etc. -> serve directly
//   - Unknown -> 404 (handled by site Worker → swaps body to /404.html)
//
// We reuse render() so there is exactly ONE route registry. There is no
// hand-written page text. If a future page is added to src/pages/, the
// developer adds it to entry-server.tsx's ROUTES map and the prerender
// picks it up automatically (the drift test fails if they desync).

import { execFileSync } from 'node:child_process';
import { mkdir, copyFile, writeFile, readdir, stat, rm } from 'node:fs/promises';
import { renderSitemap } from '../../site-worker/src/index.js';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const distServerPath = resolve(root, 'dist/server.cjs');
const publicDir = resolve(root, 'public');
const outDir = resolve(root, 'dist-static');

// 1. Load the SSR authority (built by build-server.mjs as CJS).
let render;
try {
  const requireFromHere = createRequire(import.meta.url);
  render = requireFromHere(distServerPath).default;
  if (typeof render !== 'function') throw new Error('render is not a function');
} catch (e) {
  console.error('prerender: failed to load dist/server.cjs. Run `npm run build:server` first.', e.message);
  process.exit(1);
}

// 2. Discover the accepted HTML route registry by reading the rendered
//    HTML for each known route and asking render() if it produces the
//    404 shell. We then assert that the same set of accepted routes is
//    reflected in:
//      - the client ROUTES map in entry-client.tsx
//      - the server ROUTES map in entry-server.tsx (via its source text)
//      - the prerender output filenames
//      - the rendered HTML on the wire
//
//    This is the single source of truth: any new route must be added to
//    BOTH entry-server.tsx and entry-client.tsx AND produced by the
//    prerender, and the drift test will fail if any of those go stale.

const NOT_FOUND_MARKER = '<title>404 – Page not found';

/**
 * Ask the SSR render() whether a given pathname produces a known route or
 * the 404 shell. Pure function — no file IO, no side effects.
 */
function isAcceptedPath(pathname) {
  const html = render(pathname, { referrerChannel: 'direct' });
  return !html.includes(NOT_FOUND_MARKER);
}

/**
 * List the route registry from src/entry-server.tsx by string-grep.
 * The registry is `ROUTES: Record<string, ...> = { ... }` and each entry
 * starts with `'/<path>': {`. We intentionally do NOT parse the TS file —
 * we just sniff the keys, which is enough for drift detection.
 */
async function readServerRegistryKeys() {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(resolve(root, 'src/entry-server.tsx'), 'utf8');
  const re = /^\s*['"](\/[a-z0-9_\-/]*)['"]\s*:\s*\{/gim;
  const keys = new Set();
  let m;
  while ((m = re.exec(src))) keys.add(m[1]);
  return keys;
}

/**
 * Same as above for the client registry in src/entry-client.tsx.
 */
async function readClientRegistryKeys() {
  const { readFile } = await import('node:fs/promises');
  const src = await readFile(resolve(root, 'src/entry-client.tsx'), 'utf8');
  const re = /^\s*['"](\/[a-z0-9_\-/]*)['"]\s*:\s*\{/gim;
  const keys = new Set();
  let m;
  while ((m = re.exec(src))) keys.add(m[1]);
  return keys;
}

/**
 * Recursively copy a directory tree from src → dst.
 */
async function copyDir(src, dst) {
  await mkdir(dst, { recursive: true });
  const entries = await readdir(src, { withFileTypes: true });
  for (const e of entries) {
    const s = resolve(src, e.name);
    const d = resolve(dst, e.name);
    if (e.isDirectory()) await copyDir(s, d);
    else await copyFile(s, d);
  }
}

// 3. Build the deterministic registry by exercising render(). We start
//    from the server registry keys and probe each one; if render() doesn't
//    accept it, we drop it from the prerender plan and the drift test will
//    surface the disagreement.
const serverKeys = await readServerRegistryKeys();
const clientKeys = await readClientRegistryKeys();
const drift = {
  serverOnly: [...serverKeys].filter((k) => !clientKeys.has(k)),
  clientOnly: [...clientKeys].filter((k) => !serverKeys.has(k))
};
if (drift.serverOnly.length || drift.clientOnly.length) {
  console.error('prerender: route registry drift between entry-server.tsx and entry-client.tsx:', drift);
  process.exit(2);
}

const accepted = new Set();
for (const k of serverKeys) {
  if (isAcceptedPath(k)) accepted.add(k);
  else console.error(`prerender: server registry claims ${k} but render() returns 404 shell; dropping from prerender`);
}
if (!accepted.has('/')) {
  console.error('prerender: root / missing from accepted routes; aborting');
  process.exit(2);
}

// Use the guide's substantive source revision, not the checkout or build date.
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();
if (git('rev-parse', '--is-shallow-repository') === 'true') {
  throw new Error('prerender: fetch full Git history to resolve the restoration guide sitemap lastmod');
}
const guideLastModified = git('log', '-1', '--full-history', '--no-merges', '--format=%as', '--', 'src/components/HowToRestoreOldPhotosGuide.tsx');
if (!/^\d{4}-\d{2}-\d{2}$/.test(guideLastModified)) {
  throw new Error('prerender: no committed content date found for HowToRestoreOldPhotosGuide.tsx');
}

// 4. Wipe and recreate dist-static/ deterministically. We delete the
//    directory entirely so a renamed route's stale file cannot survive
//    from a previous build.
await rm(outDir, { recursive: true, force: true });
await mkdir(outDir, { recursive: true });

// 5. Emit HTML for each accepted route.
const ROUTE_TITLES = {
  '/': 'Home',
  '/pricing': 'Pricing',
  '/privacy': 'Privacy',
  '/terms': 'Terms',
  '/refund': 'Refund',
  '/contact': 'Contact',
  '/about': 'About',
  '/faq': 'FAQ',
  '/cookies': 'Cookies',
  '/auth/complete': 'Sign-in complete'
};

for (const route of accepted) {
  const html = render(route, { referrerChannel: 'direct' });
  const outPath = route === '/'
    ? resolve(outDir, 'index.html')
    : resolve(outDir, route.replace(/^\//, ''), 'index.html');
  await mkdir(dirname(outPath), { recursive: true });
  await writeFile(outPath, html, 'utf8');
  // Drift gate: every prerendered HTML must carry noindex,follow and a
  // non-empty <h1>. The SSR authority already guarantees this; we re-check
  // here so a future refactor of entry-server.tsx cannot ship a page that
  // drops the noindex signal.
  if (!/<meta name="robots" content="noindex,follow">/.test(html)) {
    console.error(`prerender: ${route} missing <meta name="robots" content="noindex,follow">; aborting`);
    process.exit(2);
  }
  if (!/<h1[\s>]/.test(html)) {
    console.error(`prerender: ${route} has no <h1>; aborting`);
    process.exit(2);
  }
  if (!/<div id="app">/.test(html)) {
    console.error(`prerender: ${route} missing hydration mount #app; aborting`);
    process.exit(2);
  }
}

// 6. Emit the 404 page. The site Worker swaps unknown-route 404s to this
//    body so users get a consistent offline page.
const notFoundHtml = render('/this-route-definitely-does-not-exist', { referrerChannel: 'direct' });
await writeFile(resolve(outDir, '404.html'), notFoundHtml, 'utf8');

// 7. Emit the production sitemap. The Worker serves it only when indexing
//    is enabled; public/sitemap.xml remains the empty local preview fallback.
await writeFile(resolve(outDir, 'sitemap.xml'), renderSitemap(guideLastModified), 'utf8');
for (const opsPath of ['robots.txt', 'llms.txt', 'favicon.ico']) {
  await copyFile(resolve(publicDir, opsPath), resolve(outDir, opsPath));
}

// 8. Copy built client JS, CSS, OG assets, public/assets/ from public/.
async function copyIfExists(srcRelative) {
  const src = resolve(publicDir, srcRelative);
  const dst = resolve(outDir, srcRelative);
  try {
    const s = await stat(src);
    if (s.isDirectory()) {
      await copyDir(src, dst);
    } else {
      await mkdir(dirname(dst), { recursive: true });
      await copyFile(src, dst);
    }
  } catch (e) {
    if (e.code !== 'ENOENT') throw e;
  }
}

await copyIfExists('build');
await copyIfExists('og');
await copyIfExists('assets');

console.log('prerender: wrote', accepted.size, 'routes + 404.html to', outDir);
for (const r of accepted) console.log('  -', r);