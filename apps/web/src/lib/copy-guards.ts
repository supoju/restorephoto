// Hard-banned phrase detection. Source of truth: docs/compliance/claims-and-forbidden-language.md §1.
// Anything in this list must never reach the user. Forbidden-language list wins over site-copy-freeze.md per §9.

export const BANNED_PHRASES: readonly string[] = [
  // Identity-preservation overclaims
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
  // Weekly/monthly free-preview reset language (binding-correction 05-R1)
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
  // Vendor names that must NEVER appear
  'CodeFormer',
  'OpenAI',
];

export function findBannedPhrases(text: string): string[] {
  if (!text) return [];
  const lower = text.toLowerCase();
  const hits: string[] = [];
  for (const phrase of BANNED_PHRASES) {
    if (lower.includes(phrase.toLowerCase())) {
      // Preserve canonical casing from the list so callers can show
      // matches in the original case the safety contract uses.
      hits.push(phrase);
    }
  }
  return hits;
}

export class BannedPhraseError extends Error {
  constructor(public hits: string[]) {
    super(`Banned phrases detected: ${hits.join(', ')}`);
    this.name = 'BannedPhraseError';
  }
}

export function assertUserCopySafe(text: string): void {
  const hits = findBannedPhrases(text);
  if (hits.length > 0) {
    throw new BannedPhraseError(hits);
  }
}