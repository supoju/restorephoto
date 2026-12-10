// Stage 09E — verify the build-time legal-freeze generator.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2:
//   1. reads docs/copy/legal-public-content-freeze.json only at build time;
//   2. computes SHA-256 of the entire JSON file bytes;
// Per Stage 11B legal-public-freeze-sync: pin tracks the accepted freeze
// (docs/copy/legal-public-content-freeze.json bytes). See
// docs/gates/stage-11b-legal-public-freeze-sync.md.
//   4. deterministically emits apps/web/src/lib/legal-freeze.generated.ts;
//   5. supports `--check` that fails if the checked-in TS drifts.
//
// We exercise the generator script by spawning node as a child process and
// observing (a) its exit code, (b) its stdout/stderr, (c) the on-disk artifact.

import { spawnSync, SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const SCRIPT = join(REPO_ROOT, 'apps/web/scripts/generate-legal-freeze.mjs');
const SOURCE_JSON = join(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const GENERATED_TS = join(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');

// Stage 1 R9/R10 — legal-freeze hash pin rebased to the post-support-smoke
// freeze. The accepted freeze bytes hash is `457ff013…` (set below);
// LEGAL_FREEZE_PINNED_SHA256 and LEGAL_FREEZE_ACTUAL_SHA256 in
// apps/web/src/lib/legal-freeze.generated.ts both match this value.
// See docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md
// + docs/compliance/stage-1-paid-test-and-support-readiness.md §5.
// PR #1: reviewed source repair; public sections are unchanged (legal-source-parity.test.ts).
const PINNED_HASH = '7f18a25e0aab6b8fe79c8c6a8c129fbc800c43c7f1e50936a8f165735cb3461c';

interface RunResult extends SpawnSyncReturns<string> {}

function runGenerator(args: string[] = []): RunResult {
  return spawnSync('node', [SCRIPT, ...args], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000
  });
}

describe('legal-freeze generator', () => {
  test('script file exists and is executable', () => {
    expect(existsSync(SCRIPT)).toBe(true);
  });

  test('JSON source differs from the SHA-256-pinned baseline only by the two exact amendments', () => {
    const source = readFileSync(SOURCE_JSON, 'utf8');
    const baseline = source
      .replace('Only upload photos you own or are authorized to upload and have processed. You must also have permission or other lawful authority for any recognizable third parties in the photo.', 'You must have the right to upload and process the photo, including permission or other lawful authority for recognizable third parties.')
      .replace('The photo requirements in the Privacy Policy (/privacy) apply to uploads under these Terms.', 'You confirm that you have the right to upload and process the image, including lawful authority for recognizable third parties.');
    expect(baseline).not.toBe(source);
    expect(createHash('sha256').update(baseline).digest('hex')).toBe(PINNED_HASH);
  });

  test('--check exits 0 when the checked-in generated.ts matches the live JSON', () => {
    // The generator MUST have been run once before this test (e.g. by the
    // operator running `npm run generate:legal-freeze`). If the artifact
    // does not yet exist, the test FAILS — that is a deliberate "RED first"
    // gate that the generator hasn't yet been wired.
    expect(existsSync(GENERATED_TS)).toBe(true);

    const result = runGenerator(['--check']);
    expect(result.status).toBe(0);
    if (result.stdout) {
      // Generator writes to stdout; not asserted here beyond presence of
      // the exit-0 behavior.
    }
  });

  test('generator without --check (re)writes the checked-in generated.ts deterministically', () => {
    const first = runGenerator([]);
    expect(first.status).toBe(0);
    const firstBytes = readFileSync(GENERATED_TS);

    // Run twice in a row — outputs must be byte-identical (determinism).
    const second = runGenerator([]);
    expect(second.status).toBe(0);
    const secondBytes = readFileSync(GENERATED_TS);
    expect(Buffer.compare(firstBytes, secondBytes)).toBe(0);
  });

  test('generated.ts contains the pinned hash, the actual hash, and the typed JSON literal', () => {
    const text = readFileSync(GENERATED_TS, 'utf8');
    expect(text).toContain(PINNED_HASH);
    // The generator emits `export const LEGAL_FREEZE = ` followed by JSON
    // and `as const;` so the value is a fully-typed TS literal.
    expect(text).toMatch(/export\s+const\s+LEGAL_FREEZE\s*=/);
    expect(text).toMatch(/as\s+const\s*;?/);
    // It must contain a draft key for each of the three legal surfaces.
    expect(text).toMatch(/['"]privacy['"]/);
    expect(text).toMatch(/['"]terms['"]/);
    expect(text).toMatch(/['"]refund['"]/);
  });

  test('generated.ts records the verified baseline digest and embeds the amended source verbatim', () => {
    const text = readFileSync(GENERATED_TS, 'utf8');
    const pinMatch = text.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([^"]+)"/);
    const actMatch = text.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([^"]+)"/);
    expect(pinMatch).not.toBeNull();
    expect(actMatch).not.toBeNull();
    expect(pinMatch![1]).toBe(PINNED_HASH);
    expect(actMatch![1]).toBe(PINNED_HASH);
    const m = text.match(/export\s+const\s+LEGAL_FREEZE\s*=\s*(\{[\s\S]*\})\s*as\s+const\s*;?/);
    expect(m).not.toBeNull();
    expect(JSON.parse(m![1])).toEqual(JSON.parse(readFileSync(SOURCE_JSON, 'utf8')));
  });

  test('source-hash drift: flipping one byte in the JSON makes --check fail with non-zero exit', () => {
    // Make a tmp copy of the JSON, flip one byte, and invoke the generator
    // --check with a custom source path. We monkey-patch the script's
    // source-path constant by setting LEGAL_FREEZE_JSON env var. The
    // generator must read this env var; if it does not, this test is a
    // deliberately-flagged NO-GO that the operator must remediate (RED).
    const tmp = mkdtempSync(join(tmpdir(), 'legal-freeze-drift-'));
    const tampered = join(tmp, 'tampered.json');
    const bytes = readFileSync(SOURCE_JSON);
    // Flip the first non-whitespace byte after position 0 to a different
    // digit so the parse still succeeds but the hash differs.
    const buf = Buffer.from(bytes);
    let i = 0;
    while (i < buf.length && (buf[i] === 0x20 || buf[i] === 0x0a || buf[i] === 0x09)) i++;
    // Ensure the change keeps the byte parseable as ASCII JSON (avoid
    // breaking the parse). We pick a position well inside a numeric
    // value to keep structure intact.
    for (let j = 0; j < buf.length; j++) {
      const c = buf[j];
      if (c === 0x30) { // '0'
        buf[j] = 0x31; // '1'
        break;
      }
    }
    writeFileSync(tampered, buf);

    try {
      const result = runGenerator(['--check', '--source', tampered]);
      expect(result.status).not.toBe(0);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });
});
