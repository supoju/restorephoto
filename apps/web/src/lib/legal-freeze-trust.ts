// Stage 09E — runtime trust gate for the legal-freeze artifact.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2 + §6.2:
//   - `LEGAL_FREEZE_SOURCE_HASH` MUST equal the SHA-256 of the entire
//     `docs/copy/legal-public-content-freeze.json` bytes;
//   - `assertLegalFreezeTrusted(actual, expected)` compares two SHA-256
//     strings and throws `LegalFreezeTrustError` on any drift;
//   - the runtime modules MUST NOT import `node:fs` / `node:crypto` /
//     `docs/**` Markdown or absolute filesystem paths; they consume only
//     `legal-freeze.generated.ts`, which carries the embedded actual hash.
//
// The hash check is a runtime-safe, allocation-free string compare. The
// runtime values come from the generated artifact; nothing here touches
// the filesystem.

import {
  LEGAL_FREEZE,
  LEGAL_FREEZE_ACTUAL_SHA256,
  LEGAL_FREEZE_PINNED_SHA256
} from './legal-freeze.generated';

export {
  LEGAL_FREEZE,
  LEGAL_FREEZE_ACTUAL_SHA256,
  LEGAL_FREEZE_PINNED_SHA256
};

export const LEGAL_FREEZE_SOURCE_HASH: string = LEGAL_FREEZE_PINNED_SHA256;
export const LEGAL_FREEZE_RUNTIME_HASH: string = LEGAL_FREEZE_ACTUAL_SHA256;

export class LegalFreezeTrustError extends Error {
  public readonly actual: string;
  public readonly expected: string;
  constructor(actual: string, expected: string) {
    super(
      `Legal-freeze whole-JSON SHA-256 mismatch: actual=${actual} expected=${expected}. ` +
        'The typed freeze drifted from the Compliance-approved JSON freeze. ' +
        "Re-run `npm run generate:legal-freeze` (or `build_legal_public_freeze.py`) " +
        'and re-pin LEGAL_FREEZE_SOURCE_HASH, or revert the on-disk ' +
        'docs/copy/legal-public-content-freeze.json.'
    );
    this.name = 'LegalFreezeTrustError';
    this.actual = actual;
    this.expected = expected;
  }
}

/**
 * Assert that two SHA-256 hashes match. A mismatch throws
 * `LegalFreezeTrustError` carrying both the actual and expected values.
 * This is the binding app-local whole-artifact trust gate from §6.2.
 *
 * @param actualWholeJsonSha256 SHA-256 of the live JSON bytes.
 * @param expectedWholeJsonSha256 SHA-256 the artifact was pinned to.
 */
export function assertLegalFreezeTrusted(
  actualWholeJsonSha256: string,
  expectedWholeJsonSha256: string = LEGAL_FREEZE_SOURCE_HASH
): void {
  if (actualWholeJsonSha256 !== expectedWholeJsonSha256) {
    throw new LegalFreezeTrustError(
      actualWholeJsonSha256,
      expectedWholeJsonSha256
    );
  }
}

/**
 * Verify the embedded runtime hash equals the pinned hash. Called at
 * module init of Privacy, Terms, and Refund pages. Fails closed on any
 * drift via `LegalFreezeTrustError`.
 */
export function assertLegalFreezeEmbedded(): void {
  assertLegalFreezeTrusted(LEGAL_FREEZE_RUNTIME_HASH, LEGAL_FREEZE_SOURCE_HASH);
}
