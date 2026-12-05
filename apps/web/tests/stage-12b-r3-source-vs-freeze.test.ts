// Stage 12B-R3 — fail-closed source-vs-freeze test.
//
// Per the task body, the Owner decision sync must be paired with a
// fail-closed regression test that flips to FAIL if the typed freeze
// artifact's SHA-256 drifts from the live source JSON, OR if a banned
// `{...}` / `pending-Owner-*` token re-appears in the source JSON.
//
// This complements the existing
// `apps/web/tests/legal-freeze-check-artifact-drift.test.ts` (which
// covers TS-artifact drift) and the existing
// `apps/web/tests/legal-freeze-generator.test.ts` (which covers
// source-JSON drift + pin rebase).
//
// We exercise three regression paths:
//   1. Source-JSON drift: append a banned `{Brand}` literal back into
//      the source JSON, run the generator with --check, expect a
//      non-zero exit and a "drift" marker (the pin rebase catches it).
//   2. Banned-token re-introduction: assert that the typed artifact's
//      `LEGAL_FREEZE.owner_placeholders_in_public_body` is the empty
//      list (the freeze builder records this field from the source).
//   3. SHA-256 determinism: build the freeze twice on identical input
//      bytes and assert byte-identical output (the builder is
//      deterministic per the source-of-truth pin contract).

import { spawnSync, SpawnSyncReturns } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  existsSync,
  readFileSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
  copyFileSync
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const SOURCE_JSON = join(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const GENERATED_TS = join(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');
const GENERATOR_MJS = join(REPO_ROOT, 'apps/web/scripts/generate-legal-freeze.mjs');

function runGenerator(
  args: string[],
  env: Record<string, string> = {},
  sourceOverride?: string,
  outputOverride?: string
): SpawnSyncReturns<string> {
  const fullArgs = [...args];
  if (sourceOverride) {
    fullArgs.push('--source', sourceOverride);
  }
  if (outputOverride) {
    fullArgs.push('--output', outputOverride);
  }
  return spawnSync('node', [GENERATOR_MJS, ...fullArgs], {
    cwd: REPO_ROOT,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    timeout: 60_000,
    env: { ...process.env, ...env }
  });
}

describe('Stage 12B-R3 — fail-closed source-vs-freeze regression', () => {
  test('generator + source JSON + typed TS exist on disk', () => {
    expect(existsSync(GENERATOR_MJS)).toBe(true);
    expect(existsSync(SOURCE_JSON)).toBe(true);
    expect(existsSync(GENERATED_TS)).toBe(true);
  });

  test('typed TS artifact SHA-256 matches the live source JSON SHA-256', () => {
    const jsonBytes = readFileSync(SOURCE_JSON);
    const actualHash = createHash('sha256').update(jsonBytes).digest('hex');
    const tsSrc = readFileSync(GENERATED_TS, 'utf8');
    const pinnedMatch = tsSrc.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([0-9a-f]+)"/);
    const actualMatch = tsSrc.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([0-9a-f]+)"/);
    expect(pinnedMatch).not.toBeNull();
    expect(actualMatch).not.toBeNull();
    expect(pinnedMatch![1]).toBe(actualHash);
    expect(actualMatch![1]).toBe(actualHash);
  });

  test('the typed artifact declares an empty owner_placeholders_in_public_body', () => {
    const tsSrc = readFileSync(GENERATED_TS, 'utf8');
    expect(tsSrc).toMatch(/owner_placeholders_in_public_body":\[\]/);
  });

  test('every draft effective_date_placeholder is the Owner-bound 2026-12-05', () => {
    const tsSrc = readFileSync(GENERATED_TS, 'utf8');
    const matches = tsSrc.match(/"effective_date_placeholder":"2026-12-05"/g) || [];
    expect(matches.length).toBe(3); // privacy + terms + refund
  });

  test('source-JSON drift → generator --check exits non-zero with a drift marker', () => {
    // Stage 12B-R3 mutation: copy the live JSON to a tmpdir, append a
    // banned `{Brand}` literal back into a Privacy §1 paragraph, run
    // the generator with --source pointed at the corrupted tmp copy,
    // and expect a non-zero exit. The pin rebase catches source drift.
    const tmp = mkdtempSync(join(tmpdir(), 'stage-12b-r3-source-drift-'));
    try {
      const tamperedSource = join(tmp, 'legal-public-content-freeze.json');
      copyFileSync(SOURCE_JSON, tamperedSource);
      const original = readFileSync(tamperedSource, 'utf8');
      // Append the banned token to the Privacy §1 paragraph text.
      const anchor = 'offers old-photo restoration and face enhancement';
      if (!original.includes(anchor)) {
        throw new Error('Anchor not found — source freeze drift');
      }
      const index = original.indexOf(anchor);
      const mutated =
        original.slice(0, index) +
        anchor +
        ' {Brand}-banner' +
        original.slice(index + anchor.length);
      expect(mutated).not.toBe(original);
      writeFileSync(tamperedSource, mutated, 'utf8');

      // Stage 12B-R3 expects the generator to detect the source-hash
      // drift (the pin rebase) AND exit non-zero. We point the output
      // at a tmpdir so we never modify the on-disk artifact.
      const tmpOutput = join(tmp, 'typed.ts');
      const result = runGenerator(
        ['--check'],
        {},
        tamperedSource,
        tmpOutput
      );
      expect(result.status).not.toBe(0);
      expect(result.stderr || result.stdout).toMatch(/drift|source-hash|missing/);
    } finally {
      rmSync(tmp, { recursive: true, force: true });
    }
  });

  test('the generator is byte-deterministic on identical input bytes', () => {
    // Two consecutive runs on the live JSON bytes MUST produce
    // byte-identical output. We write to two tmpdirs and compare.
    const tmp1 = mkdtempSync(join(tmpdir(), 'stage-12b-r3-det-a-'));
    const tmp2 = mkdtempSync(join(tmpdir(), 'stage-12b-r3-det-b-'));
    try {
      const out1 = join(tmp1, 'typed.ts');
      const out2 = join(tmp2, 'typed.ts');
      const r1 = runGenerator([], {}, SOURCE_JSON, out1);
      const r2 = runGenerator([], {}, SOURCE_JSON, out2);
      expect(r1.status).toBe(0);
      expect(r2.status).toBe(0);
      const a = readFileSync(out1, 'utf8');
      const b = readFileSync(out2, 'utf8');
      expect(a).toBe(b);
    } finally {
      rmSync(tmp1, { recursive: true, force: true });
      rmSync(tmp2, { recursive: true, force: true });
    }
  });
});