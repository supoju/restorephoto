// Stage 09E — runtime trust gate for the generated legal-freeze artifact.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §5.2 + §6.2:
//   - `assertLegalFreezeTrusted(actual, expected)` throws
//     `LegalFreezeTrustError` on any drift between two SHA-256 strings;
//   - `LEGAL_FREEZE_SOURCE_HASH` equals the pinned whole-JSON SHA-256;
//   - `assertLegalFreezeEmbedded()` is the bound module-init check that
//     compares the embedded actual hash against the pinned hash.
//
// These tests cover the positive case (matching hashes pass), the negative
// case (one-byte drift throws with both hashes in the message), and the
// embedded-artifact check (calls assertLegalFreezeTrusted with the
// embedded actual/pinned values).

import {
  assertLegalFreezeTrusted,
  assertLegalFreezeEmbedded,
  LEGAL_FREEZE_SOURCE_HASH,
  LEGAL_FREEZE_RUNTIME_HASH,
  LegalFreezeTrustError
} from '@/lib/legal-freeze-trust';

// Stage 11B legal-public-freeze-sync: accepted freeze SHA-256
// (docs/copy/legal-public-content-freeze.json bytes). The pin MUST equal
// the live JSON file-bytes hash; generator fails closed on any drift.
// Stage 12B-R3 (2026-08-25) Owner-decision sync: the freeze source was
// re-baselined to resolve all 19 historical pending placeholders
// (`support@restorephoto.org`, `privacy@restorephoto.org`,
// `legal@restorephoto.org`, `billing@restorephoto.org`,
// `restorephoto.org`, `RestorePhoto`, `2026-08-25`, etc.). The new
// file-bytes SHA-256 is captured below; LEGAL_FREEZE_PINNED_SHA256 and
// LEGAL_FREEZE_ACTUAL_SHA256 in apps/web/src/lib/legal-freeze.generated.ts
// both match this value.
// See docs/gates/stage-11b-legal-public-freeze-sync.md + the Stage 12B-R3
// handoff in docs/compliance/.
const PINNED = 'd1cf9ec7fa90f7cb775d9bdac7f3623154738b15f6901cb758b795ab35ecce01';

describe('assertLegalFreezeTrusted', () => {
  test('passes when actual equals expected', () => {
    expect(() => assertLegalFreezeTrusted(PINNED, PINNED)).not.toThrow();
  });

  test('throws LegalFreezeTrustError when actual differs from expected', () => {
    const wrong = 'a'.repeat(64);
    let caught: unknown = null;
    try {
      assertLegalFreezeTrusted(wrong, PINNED);
    } catch (e) {
      caught = e;
    }
    expect(caught).toBeInstanceOf(LegalFreezeTrustError);
    const err = caught as LegalFreezeTrustError;
    expect(err.actual).toBe(wrong);
    expect(err.expected).toBe(PINNED);
    expect(err.message).toContain(wrong);
    expect(err.message).toContain(PINNED);
    expect(err.message).toContain('Legal-freeze whole-JSON SHA-256 mismatch');
    expect(err.name).toBe('LegalFreezeTrustError');
  });

  test('default expected = LEGAL_FREEZE_SOURCE_HASH (pinned value)', () => {
    expect(LEGAL_FREEZE_SOURCE_HASH).toBe(PINNED);
    expect(() => assertLegalFreezeTrusted(PINNED)).not.toThrow();
    expect(() => assertLegalFreezeTrusted('b'.repeat(64))).toThrow(
      LegalFreezeTrustError
    );
  });

  test('embedded runtime hash equals the pinned hash on this build', () => {
    // The generator emits the actual file-bytes hash AND the pinned hash
    // into the generated TS. Both must be equal here (otherwise the build
    // was supposed to fail).
    expect(LEGAL_FREEZE_RUNTIME_HASH).toBe(PINNED);
    expect(() => assertLegalFreezeEmbedded()).not.toThrow();
  });

  test('every Provider/Model identifier from §3.3 is present in the freeze', () => {
    // Required by claims-and-forbidden-language.md §2.1 + contract §3.3.
    // We assert by inspecting the imported LEGAL_FREEZE JSON literal at
    // module level (no filesystem).
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { LEGAL_FREEZE } = require('@/lib/legal-freeze.generated');
    const allText = JSON.stringify(LEGAL_FREEZE);
    for (const id of [
      'fal-ai/codeformer',
      'sczhou/CodeFormer',
      'OpenAI',
      'omni-moderation-latest',
      'Cloudflare'
    ]) {
      expect(allText).toContain(id);
    }
  });

  test('required limitation phrases present alongside provider/model identifiers', () => {
    const { LEGAL_FREEZE } = require('@/lib/legal-freeze.generated');
    const allText = JSON.stringify(LEGAL_FREEZE);
    // Per Stage 11B legal-public-freeze-sync: the current accepted freeze
    // carries the CodeFormer non-commercial LICENSE fact verbatim from
    // upstream (`sczhou/CodeFormer`) and the fal.ai first-party
    // `Commercial use` model label. The §3.3 + claims-and-forbidden-language.md
    // §2.1 binding limitations are expressed in the freeze as:
    //   - `non-commercial use only` (upstream LICENSE verbatim)
    //   - `Commercial use` (fal.ai first-party model label that does NOT
    //     substitute for the upstream LICENSE authority)
    //   - `image-supported` / `text-supported` (OpenAI moderation category split)
    //   - `does not flag` (image-vs-text category exclusion language)
    //   - `ChatGPT Plus` (free-of-charge / separate-from-ChatGPT-Plus
    //     boundary on the OpenAI moderation endpoint)
    // These are the freeze-level binding phrases; the internal compliance
    // posture vocabulary (e.g. `LICENSED_BLOCKED_DEFAULT` /
    // `owner_override_not_licensed`) lives in compliance-contract.md,
    // claims-and-forbidden-language.md, and
    // third-party-service-matrix.csv and is intentionally NOT published
    // on the public legal surface.
    expect(allText).toContain('non-commercial use only');
    expect(allText).toContain('Commercial use');
    expect(allText).toMatch(/image-supported\s*[^\n]*text-supported|does not flag/i);
    expect(allText).toContain('ChatGPT Plus');
  });
});
