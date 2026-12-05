import * as React from 'react';
import { render } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { CATALOG_TIERS } from '@/lib/pricing-copy';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const LEGAL_DRAFTS = [
  'docs/copy/r9-legal/privacy-draft.md',
  'docs/copy/r9-legal/terms-draft.md',
  'docs/copy/r9-legal/refund-draft.md'
] as const;

const FOUR_OFFER_FACTS = [
  ['Small', '$2.99', '24 credits'],
  ['Family', '$5.99', '120 credits'],
  ['Archive', '$9.99', '240 credits'], ['Album', '$6.99', '64 credits']
] as const;

function visibleText(element: React.ReactElement): string {
  const { container, unmount } = render(element);
  const text = container.textContent || '';
  unmount();
  return text;
}

describe('FPR G3 operational legal and pricing contract', () => {
  test('public pricing has only the frozen paid offers and presents bounded checkout requests', () => {
    const text = visibleText(React.createElement(PricingPage));
    for (const facts of [['Small', '$2.99', '24 credits'], ['Family', '$5.99', '120 credits'], ['Archive', '$9.99', '240 credits'], ['Album', '$6.99', '64 credits']]) {
      for (const fact of facts) expect(CATALOG_TIERS.some((tier) => `${tier.name} ${tier.priceLabel} ${tier.photoCountLabel}`.includes(fact))).toBe(true);
    }
    for (const retired of ['Family Monthly', '$19.99 / mo', '$49.99', '$99.99', '$199.99', 'Save 17% with annual']) {
      expect(text).not.toContain(retired);
    }
    expect(text).not.toContain('Checkout and restoration are temporarily unavailable.');
    expect(text).not.toContain('Authenticated users can start live Stripe Checkout');
    expect(text).not.toMatch(/Test[- ]mode.*beta/i);
  });

  test('visitor-facing legal surfaces preserve support contact and bounded operational copy', () => {
    const surfaces = [
      { text: visibleText(React.createElement(PricingPage)), needsSupport: false },
      { text: visibleText(React.createElement(ContactPage)), needsSupport: true },
      { text: visibleText(React.createElement(PrivacyPage)), needsSupport: true },
      { text: visibleText(React.createElement(TermsPage)), needsSupport: true },
      { text: visibleText(React.createElement(RefundPage)), needsSupport: true }
    ];
    for (const { text, needsSupport } of surfaces) {
      if (needsSupport) expect(text).toContain('support@restorephoto.org');
      expect(text).not.toMatch(/Test[- ]mode/i);
      expect(text).not.toMatch(/checkout is always available|payment is guaranteed/i);
    }
  });

  test('legal drafts carry the frozen catalog and bounded Pack-expiry disclosure', () => {
    for (const relativePath of LEGAL_DRAFTS) {
      const text = readFileSync(resolve(REPO_ROOT, relativePath), 'utf8');
      expect(text).toContain('Prices are in USD.');
      for (const facts of FOUR_OFFER_FACTS) {
        for (const fact of facts) expect(text).toContain(fact);
      }
      expect(text).not.toMatch(/Test[- ]mode/i);
      expect(text).not.toContain('No checkout or payment link is available today');
    }

    const terms = readFileSync(resolve(REPO_ROOT, 'docs/copy/r9-legal/terms-draft.md'), 'utf8');
    expect(terms).toContain('12 calendar months from purchase');
    expect(terms).toContain('Monthly credits expire at the end of their billing period and do not roll over');expect(terms).toContain('cancel renewal at any time and keep access to the paid period until it ends');
    expect(terms).not.toContain('one per network address');
  });
});