#!/usr/bin/env node
// Build the client and server bundles, then prerender the site Worker assets.
// Fail-closed on legal-freeze drift: runs `generate-legal-freeze.mjs
// --check` before client/server bundles so a source-JSON SHA-256 drift,
// checked-in TS artifact drift, or pin drift aborts the build with a
// non-zero exit code (Stage 09E §5.2).
import { spawn } from 'node:child_process';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function run(label, cmd, args, opts = {}) {
  return new Promise((resolveP, rejectP) => {
    console.log('>>>', label, cmd, args.join(' '));
    const proc = spawn(cmd, args, { cwd: root, stdio: 'inherit', ...opts });
    proc.on('exit', code => code === 0 ? resolveP() : rejectP(new Error(`${label} exit ${code}`)));
  });
}

// Stage 09E §5.2 — generator --check runs FIRST so the build aborts on
// any drift before client/server bundles get produced. The generator
// reads docs/copy/legal-public-content-freeze.json and the checked-in
// TS artifact, fails closed on hash/artifact/pin drift, and never
// rewrites in --check mode.
await run('generate:legal-freeze:check', 'node', ['./scripts/generate-legal-freeze.mjs', '--check']);
await run('restoration-offers:check', 'node', ['./scripts/generate-restoration-plans.mjs', '--check']);
await run('build:client', 'node', ['./scripts/build-client.mjs']);
await run('build:server', 'node', ['./scripts/build-server.mjs']);
// Run the repository-local renderer in this build process after both bundles
// are ready. Preview and release consume the same static asset directory.
await import('./prerender.mjs');

// A successful bundle alone is not a deployable site. Fail closed if any
// essential page or hydration asset is missing from the Worker output.
const staticRoot = resolve(root, 'dist-static');
for (const relativePath of [
  'index.html', '404.html', 'auth/complete/index.html',
  'privacy/index.html', 'terms/index.html', 'refund/index.html',
  'cookies/index.html', 'about/index.html', 'contact/index.html',
  'pricing/index.html', 'how-to-unblur-a-photo/index.html',
  'restore-blurry-face-photo/index.html', 'build/client.js', 'build/styles.css'
]) {
  const output = await stat(resolve(staticRoot, relativePath));
  if (!output.isFile() || output.size === 0) {
    throw new Error(`build: invalid Worker asset dist-static/${relativePath}`);
  }
}
// An existing HTML file can still be a homepage fallback or an incomplete
// guide. Check the actual Worker asset, not just the SSR route registry.
const guidePath = '/how-to-unblur-a-photo';
const guideHtml = await readFile(resolve(staticRoot, guidePath.slice(1), 'index.html'), 'utf8');
const guideMain = guideHtml.match(/<main\b[^>]*>([\s\S]*?)<\/main>/)?.[1] ?? '';
if (!guideHtml.includes('<title>How to Unblur a Photo | RestorePhoto</title>') ||
    !guideHtml.includes(`<link rel="canonical" href="https://restorephoto.org${guidePath}">`) ||
    !guideHtml.includes(`data-current-path="${guidePath}"`) ||
    !guideMain.includes('<h1>How to Unblur a Photo</h1>') ||
    !['motion-blur', 'missed-focus', 'compression', 'scan-quality', 'unblur-compare-heading']
      .every(id => guideMain.includes(`id="${id}"`)) ||
    !guideMain.includes('href="/restore-blurry-face-photo/"')) {
  throw new Error(`build: incomplete or incorrect guide in dist-static${guidePath}/index.html`);
}
console.log('build OK: dist-static is ready');
