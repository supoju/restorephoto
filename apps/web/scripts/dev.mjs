#!/usr/bin/env node
// Dev server: build client on the fly, rebuild on change optional. Just compiles & runs preview.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');

function run(label, cmd, args) {
  return new Promise((resolveP, rejectP) => {
    const p = spawn(cmd, args, { cwd: root, stdio: 'inherit' });
    p.on('exit', c => c === 0 ? resolveP() : rejectP(new Error(`${label} exit ${c}`)));
  });
}

await run('build:client', 'node', ['./scripts/build-client.mjs']);
await run('build:server', 'node', ['./scripts/build-server.mjs']);
await run('preview', 'node', ['./scripts/preview.mjs']);
