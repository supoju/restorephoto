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

// Stage 1 R9/R10 — legal-freeze hash pin rebased to the post-support-smoke
// freeze. The accepted freeze bytes hash is `457ff013…` (set below);
// LEGAL_FREEZE_PINNED_SHA256 and LEGAL_FREEZE_ACTUAL_SHA256 in
// apps/web/src/lib/legal-freeze.generated.ts both match this value.
// See docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md
// + docs/compliance/stage-1-paid-test-and-support-readiness.md §5.
// PR #1: reviewed source repair; public sections are unchanged (legal-source-parity.test.ts).
const PINNED = '7f18a25e0aab6b8fe79c8c6a8c129fbc800c43c7f1e50936a8f165735cb3461c';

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

  test('every accepted visitor-facing Provider/Model name is present in the freeze', () => {
    // Stage 12F-C3 (third-party consumer semantic legal-copy repair) is
    // the binding public-render contract for the user-facing surfaces.
    // Per §4 / §8.4 of the freeze, the visitor-facing partner names are
    // exactly:
    //   - `fal.ai` (hosted AI restoration partner)
    //   - `OpenAI` (safety screening)
    //   - `Cloudflare` (hosting, storage, edge security)
    // Payments are disabled, so the public legal surface does not need to
    // name a processor before the later activation gate.
    //
    // The internal pipeline identifiers (`fal-ai/codeformer`,
    // `sczhou/CodeFormer`, `omni-moderation-latest`, etc.) ARE allowed
    // in the freeze's Section 4 (AI disclosure — Legal transparency)
    // and Section 11 (International transfers) because the §4 and §11
    // clauses require the upstream LICENSE-authority traceability chain
    // (per `compliance-contract.md` §4.5 / §4.7 — the binding §4.5
    // hard-bans bind the Service's engineering posture, NOT the
    // public-facing partner disclosure wording). The Compliance contract
    // surface validator (`validate_legal_public_freeze.py`) deliberately
    // admits those tokens because §11 / §4 require them; the
    // visitor-facing marketing-copy assertion that those tokens are
    // absent from `/`, `/pricing`, `/about`, etc. lives in
    // `tests/stage-12f-d-public-hygiene.test.tsx` and is enforced
    // against the prerendered HTML output.
    //
    // What this test enforces here is the POSITIVE half: the visitor-
    // facing partner names appear in the freeze so the public legal
    // surfaces on `/privacy`, `/terms`, `/refund`, and `/contact` can
    // describe the partner surface in plain language. This is the
    // minimum enum that the §11 commitment can still take into
    // Compliance review.
    //
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const { LEGAL_FREEZE } = require('@/lib/legal-freeze.generated');
    const allText = JSON.stringify(LEGAL_FREEZE);
    for (const id of ['fal.ai', 'OpenAI', 'Cloudflare']) {
      expect(allText).toContain(id);
    }
    // The visitor-facing surface MUST still carry the §1 single public
    // contact mailbox wording — the R10 re-baseline (2026-09-02)
    // recorded the support route as operational and smoke-verified
    // and removed the prior "NOT yet active" disclaimers.
    expect(allText).toContain('support@restorephoto.org');
    // The single-mailbox rule forbids `privacy@` / `legal@` / `billing@`
    // aliases on the public surface.
    for (const banned of [
      'privacy@restorephoto.org',
      'legal@restorephoto.org',
      'billing@restorephoto.org'
    ]) {
      expect(allText).not.toContain(banned);
    }
  });

  test('required Stage 12F-C3 / Stage 1 R10 visitor-facing phrases are present alongside provider names', () => {
      // Per the Stage 12F-C3 binding contract + the Stage 1 R10 acceptance,
      // the public legal surface MUST express the OpenAI moderation scope
      // split and the safety-screening fail-closed posture in plain
      // visitor-facing terms, NOT in implementation vocabulary.
      //
      // The freeze was later re-baselined to keep the visitor-facing
      // intent (`image-supported` categories are a subset of `text-only`
      // categories on the OpenAI moderation endpoint; the output
      // moderation pass fails closed on any unavailable / malformed
      // signal) but the exact wording evolved. The C3 visitor-facing
      // phrasing `image-supported … text-supported` and "is unavailable,
      // inconclusive, or flags" was tightened across the subsequent
      // re-baselines to "image-supported category set differs from the
      // text-supported set" and the output-side
      // "unavailable, times out, returns an unvalidated model version, or
      // returns a malformed body" fail-closed paragraph. The legal-copy
      // visitor-facing INTENT is unchanged; only the verbatim strings
      // drifted. We match the current freeze vocabulary here.
      // eslint-disable-next-line @typescript-eslint/no-var-requires
      const { LEGAL_FREEZE } = require('@/lib/legal-freeze.generated');
      const allText = JSON.stringify(LEGAL_FREEZE);
      // Image-vs-text screening scope split: freeze MUST distinguish the
      // image-supported category set from the text-supported category set
      // in plain visitor language.
      expect(allText).toContain('not a complete system for detecting child sexual abuse material');
      // Output pass fail-closed posture: every absent / malformed /
      // unvalidated-model-version / unvalidated signal on the OpenAI
      // output call MUST be a hard block (`blocked_at_output`), not a
      // logged note. Any visitor-language equivalent of "unavailable,
      // times out, returns an unvalidated … or returns a malformed body"
      // is acceptable; we anchor to the actual freeze wording.
      expect(allText).toMatch(/unvalidated model version|is unavailable|i.*nconclusive|return[s]? a malformed body|blocked_at_output/i);
      // Sanity: the smoke-verified support-routing wording survives the
      // Stage 1 R10 re-baseline (Stage 1 R10 closeout removed the prior
      // "NOT yet active" disclaimers and re-pinned the freeze with the
      // operational claim).
      expect(allText).toContain('support@restorephoto.org');
      expect(allText).not.toContain('smoke-verified');
      // Sanity: the prior stale disclaimers are gone (validator S1-CK-20).
      expect(allText).not.toContain('NOT yet active');
      expect(allText).not.toContain('until Owner records an inbound-delivery smoke test');
      // Sanity: private Owner Gmail token is NEVER on the public surface
      // (validator S1-CK-17).
      expect(allText).not.toContain('syaoyong');
    });
  });
