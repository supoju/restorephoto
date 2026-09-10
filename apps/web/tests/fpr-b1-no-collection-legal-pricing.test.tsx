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
  'docs/compliance/legal/privacy-draft.md',
  'docs/compliance/legal/terms-draft.md',
  'docs/compliance/legal/refund-draft.md'
] as const;

const FOUR_OFFER_FACTS = [
  ['Small Pack', '$4.99', '15 credits'],
  ['Family Pack', '$14.99', '75 credits'],
  ['Starter Monthly', '$7.99', '60 credits'],
  ['Standard Monthly', '$14.99', '250 credits']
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
    for (const facts of FOUR_OFFER_FACTS) {
      for (const fact of facts) expect(CATALOG_TIERS.some((tier) => `${tier.name} ${tier.priceLabel} ${tier.creditsLabel}`.includes(fact))).toBe(true);
    }
    for (const retired of ['Family Monthly', '$19.99 / mo', '$49.99', '$99.99', '$199.99', 'annual plan']) {
      expect(text).not.toContain(retired);
    }
    expect(text).toContain('The prices and allowances below do not confirm that checkout or restoration is available right now');
    expect(text).toContain('Contact support for help with a plan or restoration');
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
      expect(text).toMatch(/live catalog|frozen catalog/i);
      for (const facts of FOUR_OFFER_FACTS) {
        for (const fact of facts) expect(text).toContain(fact);
      }
      expect(text).not.toMatch(/Test[- ]mode/i);
      expect(text).not.toContain('No checkout or payment link is available today');
    }

    const terms = readFileSync(resolve(REPO_ROOT, 'docs/compliance/legal/terms-draft.md'), 'utf8');
    expect(terms).toContain('12 months after a successful grant');
    expect(terms).toContain('pre-expiry notice');
    expect(terms).toContain('Subscriptions are excluded');
  });
});
