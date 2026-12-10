#!/usr/bin/env node
// Stage 09E — build-time legal-freeze generator (Path A in §5.2).
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2 + §6.2:
//
//   - reads docs/copy/legal-public-content-freeze.json only at build time;
//   - verifies SHA-256 of the entire approved JSON byte sequence, allowing
//     only checkout line-ending conversion or an omitted final newline;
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
// Stage 12F-C2: zero-exemption copy is now the accepted freeze; the
// Stage 11B pin is rebased to the new JSON bytes hash produced by
// `python3 docs/copy/scripts/build_legal_public_freeze.py`. See
// docs/copy/stage-12f-consumer-legal-copy-repair.md.
// Stage 12B-R3 (2026-08-25) Owner-decision sync: the freeze source was
// re-baselined to resolve the contact-mailbox Owner decision (single
// public contact mailbox = `support@restorephoto.org`). The accepted
// freeze bytes hash is `457ff013…`; LEGAL_FREEZE_PINNED_SHA256 and
// LEGAL_FREEZE_ACTUAL_SHA256 in apps/web/src/lib/legal-freeze.generated.ts
// both match this value. See docs/compliance/stage-12b-r3-owner-decision-sync.md.
// Stage 12F-C2/C3 (zero-exemption consumer semantic legal-copy repair):
// the public-body content was further reduced to visitor-facing partner
// names only (`fal.ai`, `OpenAI`, `Cloudflare`, `Stripe`); internal
// pipeline identifiers (`fal-ai/codeformer`, `sczhou/CodeFormer`,
// `omni-moderation-latest`, `sczhou`, `S-Lab`, `Test Mode`,
// `generation_succeeded`, `DONE_ACCEPTED`, `monthly-subscription-pricing-gate`,
// `owner_override_not_licensed`, `compliance-contract`,
// `claims-and-forbidden-language`, `LICENSE authority`) are NOT on the
// public legal surface. See docs/copy/stage-12f-consumer-legal-copy-repair.md.
// Stage 1 R10 (2026-09-02 — support-mail smoke closeout): the freeze was
// rebuilt to record the support-route as operational and smoke-verified
// across Privacy §1 / §14, Terms §16, Refund §12, Cookie-Analytics §10;
// the prior "Email routing is NOT yet active" / "until Owner records an
// inbound-delivery smoke test" disclaimers are REMOVED. The Wyoming
// governing-law line was inserted into Terms §14 to replace the prior
// operator-defaults wording. The freeze bytes hash rebases to `457ff013…`
// — see docs/compliance/stage-1-paid-test-and-support-readiness.md §5 / §6.
// R9 Owner-authorized factual correction; hash drift checks remain fail-closed.
// R12 accepted legal-section merge, rebuilt from the reviewed r9-legal sources.
// PR #1 source-provenance repair: public sections match direct production HTTP;
// R9 Markdown and derived metadata rebuilt without changing public policy text.
const PINNED_HASH = '7f18a25e0aab6b8fe79c8c6a8c129fbc800c43c7f1e50936a8f165735cb3461c';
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

// A checkout or snapshot exporter can change line endings without changing
// legal content. Recover only those byte differences, and still require the
// result to match the independently pinned hash or generated artifact exactly.
function* checkoutByteCandidates(bytes) {
  yield bytes;
  // Latin-1 round-trips every byte; UTF-8 decoding here could hide corruption.
  const text = bytes.toString('latin1');
  const lf = text.replace(/\r\n/g, '\n');
  if (lf !== text) yield Buffer.from(lf, 'latin1');
  if (!lf.endsWith('\n')) yield Buffer.from(lf + '\n', 'latin1');
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function buildArtifact(sourcePath) {
  if (!existsSync(sourcePath)) {
    console.error(`generator: source not found: ${sourcePath}`);
    process.exit(2);
  }
  const raw = readFileSync(sourcePath);
  let verifiedBytes;
  let actualHash;
  for (const candidate of checkoutByteCandidates(raw)) {
    const hash = sha256(candidate);
    if (hash === PINNED_HASH) {
      verifiedBytes = candidate;
      actualHash = hash;
      break;
    }
  }
  if (!verifiedBytes) {
    console.error(
      `generator: source-hash drift: actual=${sha256(raw)} pinned=${PINNED_HASH} source=${sourcePath}`
    );
    process.exit(3);
  }
  const parsed = JSON.parse(verifiedBytes.toString('utf8'));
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
    const existing = readFileSync(output);
    const expected = Buffer.from(ts, 'utf8');
    if (![...checkoutByteCandidates(existing)].some(candidate => candidate.equals(expected))) {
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
