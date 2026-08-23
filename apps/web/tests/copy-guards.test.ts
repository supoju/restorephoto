// Tests for src/lib/copy-guards.ts — Hard-banned phrases. Per claims-and-forbidden-language.md §1.

import { assertUserCopySafe, findBannedPhrases } from '@/lib/copy-guards';

const BANNED_PHRASES_SAMPLE = [
  '100% accurate',
  '100% free',
  '100% identity preserving',
  'perfect restoration',
  'forensic-grade',
  'forensic-level',
  'forensic',
  'military-grade',
  'government-grade',
  'guaranteed',
  'unlimited',
  'always free',
  'always works',
  'instant',
  'the only AI',
  'the best AI',
  'restore any photo',
  'unblur any photo',
  'regain your identity',
  'guaranteed identification',
  'passport-ready',
  'medical-grade',
  'clinical-grade',
  'no signup',
  'no data collected',
  'training-free',
  'weekly free preview',
  'free weekly preview',
  '1 per week',
  '1/week',
  'per week',
  'free weekly',
  'free refresh',
  'recurring refresh',
  'monthly free preview',
  'subscription-free refresh',
  'monthly refresh of free',
  'CodeFormer',
  'OpenAI'
];

describe('copy-guards', () => {
  test('every banned phrase from claims-and-forbidden-language.md §1 is detected', () => {
    for (const phrase of BANNED_PHRASES_SAMPLE) {
      const hits = findBannedPhrases('Hi, this is the body that contains the phrase ' + phrase + ' ok?');
      expect(hits).toContain(phrase);
    }
  });

  test('safe copy raises no ban', () => {
    const safe = 'designed to prioritize identity preservation. AI restoration may add plausible details not in the original.';
    expect(findBannedPhrases(safe)).toEqual([]);
  });

  test('safe copy passes assertUserCopySafe', () => {
    const safe = 'designed to prioritize identity preservation. AI restoration may add plausible details not in the original.';
    expect(() => assertUserCopySafe(safe)).not.toThrow();
  });

  test('banned phrase throws via assertUserCopySafe with a list of hits', () => {
    expect(() => assertUserCopySafe('perfect restoration!')).toThrow(/perfect restoration/);
  });

  test('weekly / monthly / recurring free preview language is banned', () => {
    expect(findBannedPhrases('Claim your free weekly preview')).toContain('free weekly preview');
    expect(findBannedPhrases('1 free preview per week')).toContain('per week');
    expect(findBannedPhrases('Monthly free preview available')).toContain('monthly free preview');
  });

  test('model vendor names are banned', () => {
    expect(findBannedPhrases('CodeFormer-powered restoration')).toContain('CodeFormer');
    expect(findBannedPhrases('OpenAI integration')).toContain('OpenAI');
  });

  test('the phrase "third-party model" is NOT banned (it is the canonical substitute)', () => {
    expect(findBannedPhrases('A third-party model performs restoration.')).toEqual([]);
  });
});
