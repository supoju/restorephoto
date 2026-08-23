// Stage 09E — regression test: assert the marketing copy-guards module does
// NOT export any legal-page substring scanner. Per R3 supersession in
// docs/copy/stage-09-unified-repair-copy-contract.md §3.3, the binding
// split is source/surface scoped at the runtime layer (legal surfaces
// governed by whole-artifact trust via assertLegalFreezeTrusted), NOT a
// second `BANNED_PHRASES_LEGAL` substring list with a `findBannedPhrasesLegal`
// helper. The naive legal substring scanner was RETIRED in R3 because it
// cannot honour negation context and cannot prove legal-text fidelity to
// the hash-pinned JSON freeze.
//
// If a future 苏笔 / 苏盾 cycle accidentally re-introduces either export,
// this test MUST fail the build.

import * as copyGuards from '@/lib/copy-guards';

describe('copy-guards no-legal regression (Stage 09E R3 supersession)', () => {
  test('does not export BANNED_PHRASES_LEGAL', () => {
    // The runtime surface of copy-guards.ts MUST remain the marketing
    // scanner only. The "BANNED_PHRASES_LEGAL" symbol is RETIRED per R3.
    expect((copyGuards as Record<string, unknown>).BANNED_PHRASES_LEGAL).toBeUndefined();
  });

  test('does not export findBannedPhrasesLegal', () => {
    // The companion helper is also RETIRED. Any re-introduction is a
    // regression that this test catches at CI time.
    expect(
      (copyGuards as Record<string, unknown>).findBannedPhrasesLegal
    ).toBeUndefined();
  });

  test('marketing surface still exports BANNED_PHRASES and findBannedPhrases', () => {
    // The marketing scanner is unchanged from Stage 05 / Stage 08A.
    expect((copyGuards as Record<string, unknown>).BANNED_PHRASES).toBeDefined();
    expect(typeof (copyGuards as Record<string, unknown>).findBannedPhrases).toBe('function');
  });

  test('source file does not mention BANNED_PHRASES_LEGAL or findBannedPhrasesLegal', () => {
    // Belt-and-braces: the source text itself must not contain either
    // symbol. (The test file names `copy-guards-no-legal.test.ts` and
    // the symbol literal in this regression test are exempt by name;
    // the source file under test must not name them.)
    const fs = require('node:fs');
    const path = require('node:path');
    const srcPath = path.join(__dirname, '..', 'src', 'lib', 'copy-guards.ts');
    const text = fs.readFileSync(srcPath, 'utf8');
    expect(text).not.toContain('BANNED_PHRASES_LEGAL');
    expect(text).not.toContain('findBannedPhrasesLegal');
  });
});
