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

const PINNED = '6bf105bbb605c3d5d3a5fd3bdab10a232626ad70f46d358a6b590ca6a8b89ee0';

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
    // Per §3.3 + claims-and-forbidden-language.md §2.1.
    expect(allText).toContain('non-commercial use only');
    expect(allText).toContain('LICENSED_BLOCKED_DEFAULT');
    expect(allText).toContain('free of charge');
    expect(allText).toMatch(/image-supported\s*[^\n]*text-supported|does not flag/i);
    expect(allText).toContain('ChatGPT Plus');
  });
});
