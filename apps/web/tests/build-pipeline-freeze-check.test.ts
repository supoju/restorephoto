// Stage 09E — verify the npm build pipeline runs `generate-legal-freeze.mjs
// --check` BEFORE the client/server bundles so the build fails closed
// on legal-freeze drift (Stage 09E §5.2 contract requirement).
//
// We test this by inspecting the build.mjs source text: the build script
// must invoke `generate-legal-freeze.mjs` with `--check` before
// `build-client.mjs` and `build-server.mjs`. This is a static check
// against the build.mjs script because running the full build is
// expensive (the package-lock install + esbuild takes >60s) and the
// ordering invariant is exactly what the contract requires.

import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const BUILD_SCRIPT = resolve(REPO_ROOT, 'apps/web/scripts/build.mjs');

describe('build.mjs runs generate-legal-freeze --check first', () => {
  test('build script file exists', () => {
    expect(existsSync(BUILD_SCRIPT)).toBe(true);
  });

  test('build script invokes generate-legal-freeze.mjs --check', () => {
    const text = readFileSync(BUILD_SCRIPT, 'utf8');
    expect(text).toMatch(/generate-legal-freeze\.mjs/);
    expect(text).toMatch(/--check/);
  });

  test('--check invocation appears BEFORE build-client + build-server', () => {
    // The contract requires --check to abort the build before any
    // client/server bundle is produced. We assert by line ordering.
    const text = readFileSync(BUILD_SCRIPT, 'utf8');
    const idxCheck = text.indexOf('--check');
    const idxClient = text.indexOf('build-client');
    const idxServer = text.indexOf('build-server');
    expect(idxCheck).toBeGreaterThan(-1);
    expect(idxClient).toBeGreaterThan(-1);
    expect(idxServer).toBeGreaterThan(-1);
    expect(idxCheck).toBeLessThan(idxClient);
    expect(idxCheck).toBeLessThan(idxServer);
  });

  test('package.json verify script chains generate:legal-freeze:check before build', () => {
    const pkg = JSON.parse(
      readFileSync(resolve(REPO_ROOT, 'apps/web/package.json'), 'utf8')
    );
    const verify = String(pkg.scripts?.verify || '');
    expect(verify).toMatch(/generate:legal-freeze:check/);
    const idxCheck = verify.indexOf('generate:legal-freeze:check');
    const idxBuild = verify.indexOf('npm run build');
    expect(idxCheck).toBeLessThan(idxBuild);
  });
});
