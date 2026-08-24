// Stage 09E — legal / about verbatim rendering of the typed freeze.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §3.3 + §5.3-§5.5,
// Privacy / Terms / Refund render the typed JSON freeze verbatim. The
// LegalText helper renders Markdown `` ` `` backtick markers as semantic
// <code> elements (backticks stripped, inner text wrapped) and renders
// `{...}` placeholders + `/path` segments as <code> for visual
// distinction. No replacement values are ever injected; placeholders
// stay literal pending Owner freeze per site-copy-freeze.md §2 and
// claims-and-forbidden-language.md §5.
//
// This test supersedes the Stage 08A-R2 "no raw backticks" assertion
// (R3 §3.3 supersedes R2 §3.4/§3.5). The Stage 08A-R2 test was correct
// for the R2 simplification-table period; R3 binds the visible body to
// the typed freeze, which DOES use Markdown backticks around required
// processor disclosures (`job_id`, `generation_succeeded`, `OpenAI
// omni-moderation-latest`, etc.). The R3 rule is therefore:
//   - Zero raw backtick characters in the rendered HTML textContent.
//   - Each backtick-wrapped identifier is rendered as a single <code>
//     element with the identifier as its inner text (verbatim from the
//     freeze).
//   - Each `{...}` placeholder token from the freeze is rendered as a
//     literal <code> element (or as the inner text of a backtick-
//     wrapped <code>); no replacement values are ever injected.
//
// This test is intentionally narrower than `legal-verbatim.test.tsx`:
// it pins the renderer-level invariants (zero raw backticks, no <code>
// nesting, every freeze placeholder appears in code form on at least
// one legal surface) so a future regression in the LegalText helper is
// caught at the component layer. The end-to-end verbatim coverage
// lives in `legal-verbatim.test.tsx`.

import * as React from 'react';
import { render } from '@testing-library/react';
import '@testing-library/jest-dom';

import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { AboutPage } from '@/pages/About';
import { ContactPage } from '@/pages/Contact';
import { LEGAL_FREEZE } from '@/lib/legal-freeze-trust';

// Required in-product paths the freeze references via inline-code.
// These come from the typed freeze (Privacy §5 / §13, Terms §3 / §16,
// Refund §11).
const REQUIRED_PATHS_IN_FREEZE = ['/contact'];

interface DraftFreeze {
  effective_date_placeholder: string;
  sections: Array<{ id: string; title: string; blocks: unknown[] }>;
}

function gatherText(root: HTMLElement): string {
  if (!root) return '';
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let n: Node | null = walker.nextNode();
  while (n) {
    out += (n.textContent || '') + '\n';
    n = walker.nextNode();
  }
  return out;
}

function findCodeContents(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('code')).map((c) =>
    (c.textContent || '').trim()
  );
}

describe('Stage 09E: legal / about verbatim rendering of the typed freeze', () => {
  const privacyDraft = (LEGAL_FREEZE as { drafts: Record<string, DraftFreeze> })
    .drafts.privacy;
  const termsDraft = (LEGAL_FREEZE as { drafts: Record<string, DraftFreeze> })
    .drafts.terms;
  const refundDraft = (LEGAL_FREEZE as { drafts: Record<string, DraftFreeze> })
    .drafts.refund;

  // Per-surface placeholder expectations derived from the typed freeze.
  // Privacy + Terms carry the operator-identity placeholders that are
  // still present in the Stage 11B accepted freeze; Refund carries no
  // freeze placeholders; About + Contact are not bound to the freeze but
  // still use the shared LegalText helper for any literal `{...}` /
  // `/path` tokens. The Contact page hard-codes `{privacy-contact-
  // pending-Owner}` as a literal (independent of the freeze) per
  // `apps/web/src/pages/Contact.tsx`. The Privacy page's freeze-derived
  // operator-identity placeholders are `{Operator-Legal-Name}` and
  // `{Jurisdiction}`; `{privacy-contact-pending-Owner}` is NOT a freeze
  // placeholder in the Stage 11B accepted freeze (see Privacy §1 body
  // and §14 contact row in `docs/copy/legal-public-content-freeze.json`).
  const PRIVACY_PLACEHOLDERS = ['{Operator-Legal-Name}', '{Jurisdiction}'];
  const TERMS_PLACEHOLDERS = ['{Operator-Legal-Name}'];
  const REFUND_PLACEHOLDERS: string[] = [];

  const pages: Array<{
    name: string;
    element: React.ReactElement;
    placeholders: string[];
    effectiveDate: string;
  }> = [
    {
      name: 'Privacy',
      element: React.createElement(PrivacyPage),
      placeholders: PRIVACY_PLACEHOLDERS,
      effectiveDate: privacyDraft.effective_date_placeholder
    },
    {
      name: 'Terms',
      element: React.createElement(TermsPage),
      placeholders: TERMS_PLACEHOLDERS,
      effectiveDate: termsDraft.effective_date_placeholder
    },
    {
      name: 'Refund',
      element: React.createElement(RefundPage),
      placeholders: REFUND_PLACEHOLDERS,
      effectiveDate: refundDraft.effective_date_placeholder
    },
    {
      name: 'About',
      element: React.createElement(AboutPage),
      placeholders: ['{Operator-Legal-Name}', '{Jurisdiction}'],
      effectiveDate: ''
    },
    {
      name: 'Contact',
      element: React.createElement(ContactPage),
      placeholders: ['{privacy-contact-pending-Owner}'],
      effectiveDate: ''
    }
  ];

  for (const { name, element, placeholders, effectiveDate } of pages) {
    describe(`${name} page`, () => {
      let container: HTMLElement;
      let text: string;
      let codes: string[];

      beforeEach(() => {
        const view = render(element);
        container = view.container;
        text = gatherText(container);
        codes = findCodeContents(container);
      });

      test('rendered text contains zero raw backtick characters', () => {
        // Markdown `` ` `` markers around identifiers are consumed by the
        // LegalText helper and rendered as <code>; the rendered HTML
        // textContent must never carry a raw backtick character.
        const backtickCount = (text.match(/`/g) || []).length;
        expect(backtickCount).toBe(0);
      });

      test('no DOM element carries a backtick in its textContent', () => {
        // Belt-and-braces: every element's textContent is backtick-free.
        const all = Array.from(container.querySelectorAll('*'));
        for (const el of all) {
          expect(el.textContent || '').not.toMatch(/`/);
        }
      });

      test('every freeze-mandated placeholder appears as a <code> element (or inner text of a backtick-wrapped <code>)', () => {
        for (const ph of placeholders) {
          // Either as a literal <code> element (the simpler freeze
          // markers like `{Operator-Legal-Name}`, `{Jurisdiction}`) OR
          // as the inner text of a backtick-wrapped <code> (R3 verbatim
          // rendering of `{placeholder}` source). Both render with the
          // placeholder as the code inner text; either is acceptable.
          expect(codes).toContain(ph);
        }
      });

      test('effective-date placeholder appears visibly in the legal-page footer', () => {
        if (!effectiveDate) return; // About + Contact do not have one.
        // The per-draft effective_date_placeholder is rendered as a
        // <code> in the page footer; the body text contains the literal
        // "Effective date:" label.
        expect(text).toContain('Effective date:');
        expect(codes).toContain(effectiveDate);
      });

      test('legal code elements are not nested inside raw <pre> or fenced blocks', () => {
        const fences = container.querySelectorAll('pre, code code');
        expect(fences.length).toBe(0);
      });
    });
  }

  test('global: union of <code> contents across legal pages covers every owner-pending placeholder in the freeze', () => {
    const allCodes: string[] = [];
    for (const { element } of pages) {
      const view = render(element);
      allCodes.push(...findCodeContents(view.container));
      view.unmount();
    }
    const ownerPlaceholders = (LEGAL_FREEZE as { owner_placeholders_in_public_body: string[] })
      .owner_placeholders_in_public_body;
    expect(ownerPlaceholders.length).toBeGreaterThan(0);
    for (const ph of ownerPlaceholders) {
      // Every owner-pending placeholder MUST be reachable in the
      // rendered HTML of the legal surfaces (visible either as a
      // literal <code> or as the inner text of a backtick-wrapped
      // <code>). The R3 verbatim path renders them all; the test
      // catches any accidental drop or simplification.
      expect(allCodes).toContain(ph);
    }
    // /contact is referenced on Privacy + Terms + Refund; assert via
    // union of <code> contents.
    for (const p of REQUIRED_PATHS_IN_FREEZE) {
      expect(allCodes).toContain(p);
    }
  });
});
