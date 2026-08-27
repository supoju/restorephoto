#!/usr/bin/env node
// Stage 09E — build-time legal-freeze generator (Path A in §5.2).
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2 + §6.2:
//
//   - reads docs/copy/legal-public-content-freeze.json only at build time;
//   - computes SHA-256 of the entire JSON file bytes;
//   - requires the pinned whole-JSON hash 0a90edb3...3891
//     (Stage 11B legal-public-freeze-sync accepted freeze;
//     see docs/gates/stage-11b-legal-public-freeze-sync.md);
//   - deterministically emits apps/web/src/lib/legal-freeze.generated.ts
//     containing the typed JSON literal + the actual/pinned hashes;
//   - supports --check that re-computes the expected bytes and fails if
//     the checked-in TS differs; --check MUST NOT rewrite the artifact.
//
// Environment overrides (only for the source-hash drift regression test):
//   - LEGAL_FREEZE_SOURCE_PATH overrides the source JSON path.
//   - LEGAL_FREEZE_OUTPUT_PATH overrides the generated TS path.

import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, isAbsolute } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Repo root = apps/web/scripts/ → apps/web/ → repo root.
const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const DEFAULT_SOURCE = resolve(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const DEFAULT_OUTPUT = resolve(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');

// Stage 11B legal-public-freeze-sync: accepted freeze SHA-256
// (docs/copy/legal-public-content-freeze.json bytes). The pin MUST equal
// the live JSON file-bytes hash; generator fails closed on any drift.
//
// Stage 12B-R3-R3 (Owner decision sync finalization): pin rebased to the
// re-baselined freeze after the Owner decided the single public contact
// mailbox is `support@restorephoto.org` only. The previously exposed
// `privacy@`, `legal@`, `billing@` aliases and the per-mailbox
// `placeholder until wired + smoke-tested` disclaimer are REMOVED from
// the legal surface; the remaining "Email routing is NOT yet active;
// the form on /contact is the active route today; we do NOT claim any
// @restorephoto.org mailbox is operational until Owner records an
// inbound-delivery smoke test for that address" wording is the only
// contact disclaimer that survives. The freeze was rebuilt from the
// corrected drafts via `docs/copy/scripts/build_legal_public_freeze.py`
// (privacy + terms + refund) — owner_placeholders_in_public_body is
// the empty list and effective_date_placeholders are all `2026-08-25`.
// See docs/compliance/stage-12b-r3-owner-decision-sync.md.
const PINNED_HASH = 'd1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01';
// Stable JSON serializer: walks the parsed value and emits canonical bytes
// with deterministic key ordering and no whitespace. This makes the TS file
// deterministic across runs and across machines (no PYTHONHASHSEED-style
// nondeterminism from set/dict insertion order).
function stableStringify(value) {
  if (value === null || typeof value !== 'object') return JSON.stringify(value);
  if (Array.isArray(value)) {
    return '[' + value.map((v) => stableStringify(v)).join(',') + ']';
  }
  const obj = value;
  const keys = Object.keys(obj).sort();
  const parts = [];
  for (const k of keys) {
    parts.push(JSON.stringify(k) + ':' + stableStringify(obj[k]));
  }
  return '{' + parts.join(',') + '}';
}

function parseArgs(argv) {
  let check = false;
  let source = process.env.LEGAL_FREEZE_SOURCE_PATH || DEFAULT_SOURCE;
  let output = process.env.LEGAL_FREEZE_OUTPUT_PATH || DEFAULT_OUTPUT;
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--check') check = true;
    else if (a === '--source') {
      const next = argv[++i];
      if (next) source = isAbsolute(next) ? next : resolve(REPO_ROOT, next);
    } else if (a === '--output') {
      const next = argv[++i];
      if (next) output = isAbsolute(next) ? next : resolve(REPO_ROOT, next);
    }
  }
  return { check, source, output };
}

function buildArtifact(sourcePath) {
  if (!existsSync(sourcePath)) {
    console.error(`generator: source not found: ${sourcePath}`);
    process.exit(2);
  }
  const bytes = readFileSync(sourcePath);
  const actualHash = createHash('sha256').update(bytes).digest('hex');
  if (actualHash !== PINNED_HASH) {
    console.error(
      `generator: source-hash drift: actual=${actualHash} pinned=${PINNED_HASH}`
    );
    process.exit(3);
  }
  const parsed = JSON.parse(bytes.toString('utf8'));
  const jsonLiteral = stableStringify(parsed);

  // The TS artifact embeds the literal as a TS object literal, then re-
  // emits it as `as const` so consumers get fully-narrowed types. We use
  // double quotes for TS string values, escape embedded backticks /
  // backslashes, and produce a header with both hashes so a runtime
  // assertion can verify against the embedded actual hash.
  const tsLiteral = jsonLiteral; // The JSON literal is also a valid TS literal.
  const header = [
    '// Stage 09E — generated legal-freeze artifact.',
    '// Source: docs/copy/legal-public-content-freeze.json',
    '// Generator: apps/web/scripts/generate-legal-freeze.mjs',
    '// DO NOT EDIT BY HAND — re-run `npm run generate:legal-freeze` instead.',
    '',
    `export const LEGAL_FREEZE_PINNED_SHA256 = ${JSON.stringify(PINNED_HASH)};`,
    `export const LEGAL_FREEZE_ACTUAL_SHA256 = ${JSON.stringify(actualHash)};`,
    '',
    'export const LEGAL_FREEZE = ' + tsLiteral + ' as const;',
    ''
  ].join('\n');
  return { ts: header, actualHash, pinnedHash: PINNED_HASH, jsonLiteral };
}

function main() {
  const { check, source, output } = parseArgs(process.argv.slice(2));
  const { ts, actualHash, pinnedHash } = buildArtifact(source);

  if (check) {
    if (!existsSync(output)) {
      console.error(`generator --check: artifact missing at ${output}`);
      process.exit(4);
    }
    const existing = readFileSync(output, 'utf8');
    if (existing !== ts) {
      console.error(
        `generator --check: artifact drift at ${output}; run \`npm run generate:legal-freeze\``
      );
      process.exit(5);
    }
    console.log(
      `generator --check OK: source=${source} output=${output} actual=${actualHash} pinned=${pinnedHash}`
    );
    return;
  }

  writeFileSync(output, ts, 'utf8');
  console.log(
    `generator wrote ${output} (${ts.length} bytes) source=${source} actual=${actualHash} pinned=${pinnedHash}`
  );
}

main();
