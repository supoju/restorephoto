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
import { render } from '@testing-library/react';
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
      const block = container.querySelector('.block-notinscope');
      expect(block).not.toBeNull();
      const items = block!.querySelectorAll('li');
      expect(items.length).toBeGreaterThanOrEqual(2);
      first = (items[0].textContent || '').trim();
      second = (items[1].textContent || '').trim();
    });

    test('first bullet retains the frozen safety boundary verbatim', () => {
      expect(first).toBe(
        'The Service is best-effort restoration, not a forensic, ID, legal, or immigration tool.'
      );
    });

    test('second bullet states the frozen catalog ceiling without advertising retired tiers', () => {
      expect(second).toBe(
        'The largest monthly tier is Standard Monthly at 250 credits per 30 days.'
      );
    });

    test('bullets do NOT contain the old drift tokens', () => {
      expect(first).not.toContain('forensic-grade');
      expect(first).not.toContain('ID-grade');
      expect(second).not.toContain('No unconstrained plan');
    });
  });
});
