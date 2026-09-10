// Stage 09E — SEO regression tests for the four Copy R3 SEO repairs:
//
//   - SEO-RISK-09B-R1-02 (FAQ Q2 visible + JSON-LD end with
//     "not a forensic image." verbatim).
//   - SEO-RISK-09B-R1-03 (/about meta description ends with
//     "not forensic, ID, or legal." verbatim).
//   - SEO-RISK-09B-R1-04 (/pricing "What's not in scope" retains its
//     safety boundary while the paid-offer line follows the frozen Stage 1
//     catalog, not the retired R3 six-plan grid).

import { FAQ_HOME, aboutMeta } from '@/lib/page-meta';
import { fireEvent, render, screen } from '@testing-library/react';
import * as React from 'react';
import { PricingPage } from '@/pages/Pricing';
import { HomePage } from '@/pages/Home';

function gatherText(root: HTMLElement): string {
  if (!root) return '';
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let node = walker.nextNode();
  while (node) {
    out += (node.textContent || '') + '\n';
    node = walker.nextNode();
  }
  return out;
}

describe('Stage 09E: SEO R3 repairs', () => {
  describe('FAQ Q2 (SEO-RISK-09B-R1-02)', () => {
    test('FAQ_HOME Q2 acceptedAnswer.text ends with "not a forensic image."', () => {
      const q2 = FAQ_HOME[1];
      expect(q2.name).toBe('How does AI restore old faces?');
      expect(q2.acceptedAnswer.text).toMatch(/not a forensic image\.$/);
    });

    test('FAQ Q2 visible body on Home ends with "not a forensic image."', () => {
      const { container } = render(React.createElement(HomePage));
      const text = gatherText(container);
      expect(text).toMatch(/not a forensic image\./);
    });
  });

  describe('/about meta description (SEO-RISK-09B-R1-03)', () => {
    test('aboutMeta().description ends with "not forensic, ID, or legal."', () => {
      const meta = aboutMeta();
      expect(meta.description).toMatch(/not forensic, ID, or legal\.$/);
    });

    test('description does NOT contain "evidence-grade" or "ID-grade"', () => {
      const meta = aboutMeta();
      expect(meta.description).not.toContain('evidence-grade');
      expect(meta.description).not.toContain('ID-grade');
    });
  });

  describe('/pricing What is not in scope (SEO-RISK-09B-R1-04)', () => {
    let first: string;
    let second: string;
    beforeEach(() => {
      const { container } = render(React.createElement(PricingPage));
      const intro = container.querySelector('[data-testid="pricing-safehat"]');
      // R11 keeps only the active group in the DOM. The catalog-ceiling
      // assertion belongs to the monthly Standard card, so exercise the
      // actual tab interaction instead of assuming all four paid cards
      // render at once.
      fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
      const card = container.querySelector('[data-slug="sub_standard_monthly"]');
      const creditRules = container.querySelector('.pricing-rules');
      expect(intro).not.toBeNull();
      expect(card).not.toBeNull();
      expect(creditRules).not.toBeNull();
      first = (intro!.textContent || '').trim();
      // The compact card owns the paid-period photo limit; the shared
      // disclosure owns its credit grant, so the ceiling is intentionally
      // expressed across those two visible surfaces.
      second = `${card!.textContent || ''}\n${creditRules!.textContent || ''}`.trim();
    });

    test('first bullet retains the frozen safety boundary verbatim', () => {
      expect(first).toContain(
        'Not for ID, legal, immigration or forensic use.'
      );
    });

    test('second bullet states the frozen catalog ceiling without advertising retired tiers', () => {
      expect(second).toContain('250 credits per paid billing period');
      expect(second).toContain('Up to 50 Standard restorations per paid billing period');
    });

    test('bullets do NOT contain the old drift tokens', () => {
      expect(first).not.toContain('forensic-grade');
      expect(first).not.toContain('ID-grade');
      expect(second).not.toContain('No unconstrained plan');
    });
  });
});
