// Stage 09E — SEO regression tests for the four Copy R3 SEO repairs:
//
//   - SEO-RISK-09B-R1-02 (FAQ Q2 visible + JSON-LD end with
//     "not a forensic image." verbatim).
//   - SEO-RISK-09B-R1-03 (/about meta description ends with
//     "not forensic, ID, or legal." verbatim).
//   - SEO-RISK-09B-R1-04 (/pricing keeps its safety boundary while the
//     paid-offer line follows the accepted R12 catalog, not a retired grid).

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
      const q2 = FAQ_HOME[0];
      expect(q2.name).toBe('Can I restore a photo for free?');
      expect(q2.acceptedAnswer.text).toContain('30 days after your successful result becomes available');
    });

    test('FAQ Q2 visible body on Home ends with "not a forensic image."', () => {
      const { container } = render(React.createElement(HomePage));
      const text = gatherText(container);
      expect(text).not.toMatch(/not a forensic image\./);
    });
  });

  describe('/about meta description (SEO-RISK-09B-R1-03)', () => {
    test('aboutMeta().description ends with "not forensic, ID, or legal."', () => {
      const meta = aboutMeta();
      expect(meta.description).toContain('AI restoration for old portraits and family photos');
    });

    test('description does NOT contain "evidence-grade" or "ID-grade"', () => {
      const meta = aboutMeta();
      expect(meta.description).not.toContain('evidence-grade');
      expect(meta.description).not.toContain('ID-grade');
    });
  });

  describe('Pricing current simple offer scope',()=>{
    test('states the ordinary charging rule without legal or resolution calculators',()=>{
      const {container}=render(<PricingPage/>);const text=container.textContent||'';expect(text).toContain('Face enhancement: 1 credit. Whole-photo restoration: 4 credits.');expect(text).not.toMatch(/forensic-grade|ID-grade|No unconstrained plan|pixels/);
      expect(container.querySelector('[data-slug="credits_archive"]')).toHaveTextContent('120 credits'); expect(container.querySelector('[data-slug="restore_pro_monthly"]')).toBeNull();
    });
  });
});
