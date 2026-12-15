#!/usr/bin/env node
// Build the client and server bundles, then prerender the site Worker assets.
// Fail-closed on legal-freeze drift: runs `generate-legal-freeze.mjs
// --check` before client/server bundles so a source-JSON SHA-256 drift,
// checked-in TS artifact drift, or pin drift aborts the build with a
// non-zero exit code (Stage 09E §5.2).
import { spawn } from 'node:child_process';
import { stat } from 'node:fs/promises';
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
  'pricing/index.html', 'build/client.js', 'build/styles.css'
]) {
  const output = await stat(resolve(staticRoot, relativePath));
  if (!output.isFile() || output.size === 0) {
    throw new Error(`build: invalid Worker asset dist-static/${relativePath}`);
  }
}
console.log('build OK: dist-static is ready');
