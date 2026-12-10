#!/usr/bin/env node
// Build the client and server bundles, then emit the Worker static assets.
// Fail-closed on legal-freeze drift: runs `generate-legal-freeze.mjs
// --check` before client/server bundles so a source-JSON SHA-256 drift,
// checked-in TS artifact drift, or pin drift aborts the build with a
// non-zero exit code (Stage 09E §5.2).
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

// The production Worker opts in explicitly; esbuild optimization alone does not.
if (process.argv.includes('--production')) process.env.NEXT_PUBLIC_BUILD_ENV = 'production';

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
// Both site Worker configurations consume apps/web/dist-static. Produce it
// as part of the normal web build, without a separate deploy-runner command.
await run('prerender', 'node', ['./scripts/prerender.mjs']);
console.log('build OK');
