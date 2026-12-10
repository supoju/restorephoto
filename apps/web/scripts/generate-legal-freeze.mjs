#!/usr/bin/env node
// Stage 09E — build-time legal-freeze generator (Path A in §5.2).
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2 + §6.2:
//
//   - reads docs/copy/legal-public-content-freeze.json only at build time;
//   - verifies the whole-JSON SHA-256 of the pinned baseline, either
//     directly or after reversing the two exact upload-rights amendments;
//   - always emits the copy with both amendments applied;
//   - deterministically emits apps/web/src/lib/legal-freeze.generated.ts
//     containing the typed JSON literal + the actual/pinned hashes;
//   - supports --check that re-computes the expected bytes and fails if
//     the checked-in TS differs; --check MUST NOT rewrite the artifact.
//
// Environment overrides (only for the source-hash drift regression test):
//   - LEGAL_FREEZE_SOURCE_PATH overrides the source JSON path.
//   - LEGAL_FREEZE_OUTPUT_PATH overrides the generated TS path.

import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, isAbsolute } from 'node:path';

const __dirname = dirname(fileURLToPath(import.meta.url));
// Repo root = apps/web/scripts/ → apps/web/ → repo root.
const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const SOURCE_REPO_PATH = 'docs/copy/legal-public-content-freeze.json';
const DEFAULT_SOURCE = resolve(REPO_ROOT, SOURCE_REPO_PATH);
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

// The release pin is the baseline digest plus these two exact substitutions.
// Source-provenance fields in the JSON still describe that pinned baseline.
// Undo only these substitutions, without reserializing the JSON, so any
// other byte change still fails the whole-file integrity gate.
const UPLOAD_RIGHTS_AMENDMENTS = [
  [
    'You must have the right to upload and process the photo, including permission or other lawful authority for recognizable third parties.',
    'Only upload photos you own or are authorized to upload and have processed. You must also have permission or other lawful authority for any recognizable third parties in the photo.'
  ],
  [
    'You confirm that you have the right to upload and process the image, including lawful authority for recognizable third parties.',
    'The photo requirements in the Privacy Policy (/privacy) apply to uploads under these Terms.'
  ]
];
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

// Source-only preview exports can lack both docs and the Git object store.
// Reconstruct a candidate from the checked-in literal without executing it.
// The artifact is not a trust root: buildArtifact must still recover bytes
// that match the independent baseline pin, and --check compares the entire TS.
function recoverSourceFromArtifact() {
  let artifact;
  try {
    artifact = readFileSync(DEFAULT_OUTPUT, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') return undefined;
    throw error;
  }
  const match = artifact.match(/^export const LEGAL_FREEZE = (\{[^\r\n]*\}) as const;$/m);
  if (!match) return undefined;

  // The TS literal sorts object keys; the source JSON uses builder order.
  const sourceKeyOrders = [
    ['schema_version', 'builder_identity', 'note', 'drafts', 'owner_placeholders_in_public_body', 'effective_date_placeholders', 'inputs_combined_sha256'],
    ['privacy', 'terms', 'refund'],
    ['source_path', 'source_sha256', 'sections', 'effective_date_placeholder', 'source_byte_count'],
    ['id', 'level', 'number', 'title', 'blocks'],
    ['type', 'text']
  ];
  const json = JSON.stringify(JSON.parse(match[1]), (_key, value) => {
    if (value === null || typeof value !== 'object' || Array.isArray(value)) return value;
    const keys = Object.keys(value);
    const order = sourceKeyOrders.find(candidate =>
      candidate.length === keys.length && candidate.every(key => Object.hasOwn(value, key))
    );
    return order ? Object.fromEntries(order.map(key => [key, value[key]])) : value;
  }, 2);
  return Buffer.from(`${json}\n`, 'utf8');
}

function readSource(sourcePath, check, outputPath) {
  try {
    return readFileSync(sourcePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }

  // A sparse deploy checkout may omit docs from the working tree while
  // retaining the committed blob. Only recover the default source in check
  // mode. Never substitute for a present file or an explicit test fixture.
  if (check && sourcePath === DEFAULT_SOURCE) {
    let bytes;
    try {
      bytes = execFileSync('git', ['cat-file', 'blob', `HEAD:${SOURCE_REPO_PATH}`], {
        cwd: REPO_ROOT,
        stdio: ['ignore', 'pipe', 'ignore'],
      });
    } catch {
      console.error(`generator: default source is also unavailable at HEAD:${SOURCE_REPO_PATH}`);
    }
    if (bytes !== undefined) {
      console.log(`generator: using committed source HEAD:${SOURCE_REPO_PATH}`);
      return bytes;
    }
    if (outputPath === DEFAULT_OUTPUT) {
      const candidate = recoverSourceFromArtifact();
      if (candidate !== undefined) {
        console.log('generator: checking source candidate reconstructed from the committed TS artifact');
        return candidate;
      }
    }
  }

  console.error(`generator: source not found: ${sourcePath}`);
  process.exit(2);
}

function replacePinnedText(bytes, from, to) {
  const needle = Buffer.from(from, 'utf8');
  const start = bytes.indexOf(needle);
  if (start === -1 || start !== bytes.lastIndexOf(needle)) {
    console.error('generator: source-hash drift: expected exactly one instance of each pinned upload-rights clause');
    process.exit(3);
  }
  return Buffer.concat([
    bytes.subarray(0, start),
    Buffer.from(to, 'utf8'),
    bytes.subarray(start + needle.length)
  ]);
}

function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex');
}

function buildArtifact(sourcePath, check, outputPath) {
  const source = readSource(sourcePath, check, outputPath);
  const sourceHash = sha256(source);
  let bytes = source;
  let actualHash = sourceHash;
  if (sourceHash === PINNED_HASH) {
    // A checkout can carry the original freeze. Apply the same two edits
    // after verifying its bytes so it cannot render the superseded wording.
    for (const [before, after] of UPLOAD_RIGHTS_AMENDMENTS) {
      bytes = replacePinnedText(bytes, before, after);
    }
  } else {
    let baseline = source;
    for (const [before, after] of UPLOAD_RIGHTS_AMENDMENTS) {
      baseline = replacePinnedText(baseline, after, before);
    }
    actualHash = sha256(baseline);
    if (actualHash !== PINNED_HASH) {
      console.error(
        `generator: source-hash drift: actual=${actualHash} pinned=${PINNED_HASH}`
      );
      process.exit(3);
    }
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
    '// Hashes and source-provenance fields identify the verified baseline before the pinned amendments.',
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
  const { ts, actualHash, pinnedHash } = buildArtifact(source, check, output);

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
