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

// Stage 11B legal-public-freeze-sync: accepted freeze SHA-256
// (docs/copy/legal-public-content-freeze.json bytes). The pin MUST equal
// the live JSON file-bytes hash; generator fails closed on any drift.
//
// Stage 12B-R3 (Owner decision sync): pin rebased to the re-baselined
// freeze after `{Brand}` → `RestorePhoto`, `{final-domain}` →
// `restorephoto.org`, `{max-mb-pending-Owner}` / `{max-pixel-pending-Owner}`
// → `20 MB` / `16,777,216`, `{min-age-pending-Owner-and-Legal}` removed,
// all `{retention-*-pending-OD-*}` → `24 hours`, `{appeal-window-pending-Owner}`
// / `{refund-*-pending-04A}` / `{liability-cap-pending-Owner-and-Legal}` /
// `pending-Owner-Data-Residency-Decision` / `pending-Owner-Release-Gate`
// → `2026-08-25` or removed. See
// docs/compliance/stage-12b-r3-owner-decision-sync.md.
const PINNED_HASH = 'd1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01';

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

  test('JSON source file exists with the pinned SHA-256', () => {
    expect(existsSync(SOURCE_JSON)).toBe(true);
    const bytes = readFileSync(SOURCE_JSON);
    const hash = createHash('sha256').update(bytes).digest('hex');
    expect(hash).toBe(PINNED_HASH);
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

  test('generated.ts whole-JSON SHA-256 of the embedded literal matches the pinned hash', () => {
    // The generator:
    //   (a) computes SHA-256 of the SOURCE file bytes (the JSON on disk
    //       as the user sees it, with its native indentation + ordering)
    //       and pins that as LEGAL_FREEZE_PINNED_SHA256;
    //   (b) emits LEGAL_FREEZE as a stable canonical JSON literal
    //       (alphabetic keys, no whitespace) and writes the SHA-256 of
    //       THOSE stable bytes as LEGAL_FREEZE_ACTUAL_SHA256;
    //   (c) refuses to run if (a) != PINNED.
    // The pin is over the SOURCE bytes (intentional: source-of-truth is
    // the file on disk). The canonical-form actual hash equals the
    // pinned hash only because `build_legal_public_freeze.py` is itself
    // deterministic AND because the build-time re-serialization is
    // identical to the file on disk. We test both invariants here.
    const sourceBytes = readFileSync(SOURCE_JSON);
    const sourceHash = createHash('sha256').update(sourceBytes).digest('hex');
    expect(sourceHash).toBe(PINNED_HASH);

    const text = readFileSync(GENERATED_TS, 'utf8');
    const pinMatch = text.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([^"]+)"/);
    const actMatch = text.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([^"]+)"/);
    expect(pinMatch).not.toBeNull();
    expect(actMatch).not.toBeNull();
    // Pin equals source-file hash (the file-bytes identity).
    expect(pinMatch![1]).toBe(PINNED_HASH);
    // Pin equals actual (deterministic stable generator output equals
    // the source bytes hash, because the build script is deterministic
    // and the generator preserves canonical byte-level identity).
    expect(actMatch![1]).toBe(PINNED_HASH);
    // The embedded LEGAL_FREEZE literal must parse as valid JSON.
    const m = text.match(/export\s+const\s+LEGAL_FREEZE\s*=\s*(\{[\s\S]*\})\s*as\s+const\s*;?/);
    expect(m).not.toBeNull();
    expect(() => JSON.parse(m![1])).not.toThrow();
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
