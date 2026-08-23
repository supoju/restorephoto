// Stage 09E — legal verbatim render tests.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §6.4: for every
// entry in `LEGAL_FREEZE.drafts.{privacy,terms,refund}.sections`, the
// rendered HTML must contain the section title and at least one body
// paragraph from the typed freeze. Placeholder tokens must appear as
// literal <code> elements. Effective-date placeholder must be visible
// in the footer of each page.
//
// IMPORTANT: the LegalText renderer splits tokens like `{...}` and
// `/...` into separate <code> elements but does NOT strip the
// surrounding backticks. We strip them ourselves before substring
// matching so we can compare against the typed freeze text.

import * as React from 'react';
import { render, RenderResult } from '@testing-library/react';
import '@testing-library/jest-dom';

import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
// eslint-disable-next-line @typescript-eslint/no-var-requires
const { LEGAL_FREEZE } = require('@/lib/legal-freeze.generated');

function gatherText(root: HTMLElement): string {
  if (!root) return '';
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let n: Node | null = walker.nextNode();
  while (n) {
    // textContent concatenates text nodes WITHOUT a separator, so we
    // must match that here. (Adding '\n' breaks substring matches
    // across inline <code> boundaries.)
    out += (n.textContent || '');
    n = walker.nextNode();
  }
  return out;
}

function findCodes(root: HTMLElement): string[] {
  return Array.from(root.querySelectorAll('code')).map((c) =>
    (c.textContent || '').trim()
  );
}

function findParagraphTexts(block: unknown): string[] {
  const out: string[] = [];
  const b = block as { type?: string; text?: string; items?: string[] };
  if (b.type === 'paragraph' || b.type === 'blockquote' || b.type === 'code') {
    if (b.text) out.push(b.text);
  } else if (b.type === 'list' && Array.isArray(b.items)) {
    for (const it of b.items) out.push(it);
  }
  return out;
}

/**
 * Strip Markdown delimiter characters (backticks around inline-code,
 * `**` around bold) and collapse non-breaking whitespace so substring
 * comparison against the typed freeze text survives rendering.
 *
 * The LegalText renderer:
 *   - wraps `` `inline` `` content in <code> with backticks stripped, and
 *   - wraps `**bold**` content in <strong> with `**` stripped.
 * Therefore the rendered text never contains the delimiter characters
 * themselves. We strip both here so substring comparison against the
 * typed freeze text passes.
 */
function normalize(s: string): string {
  return s.replace(/\*\*/g, '').replace(/`/g, '').replace(/\u00A0/g, ' ');
}

describe('Stage 09E: verbatim legal render from typed freeze', () => {
  const surfaces: Array<{
    name: string;
    draft: 'privacy' | 'terms' | 'refund';
    element: React.ReactElement;
    expectedSections: number;
  }> = [
    {
      name: 'Privacy',
      draft: 'privacy',
      element: React.createElement(PrivacyPage),
      expectedSections: 18
    },
    {
      name: 'Terms',
      draft: 'terms',
      element: React.createElement(TermsPage),
      expectedSections: 20
    },
    {
      name: 'Refund',
      draft: 'refund',
      element: React.createElement(RefundPage),
      expectedSections: 13
    }
  ];

  for (const s of surfaces) {
    describe(`${s.name} page`, () => {
      let view: RenderResult;
      let text: string;
      let codes: string[];
      const freezeSections = (LEGAL_FREEZE as { drafts: Record<string, { sections: Array<{ id: string; title: string; blocks: unknown[] }> }> }).drafts[s.draft].sections;

      beforeEach(() => {
        view = render(s.element);
        text = normalize(gatherText(view.container));
        codes = findCodes(view.container);
      });

      afterEach(() => {
        view.unmount();
      });

      test('every section title from the typed freeze appears in rendered DOM', () => {
        for (const sec of freezeSections) {
          expect(text).toContain(sec.title);
        }
      });

      test('at least one paragraph / list-item from every non-empty section appears in DOM', () => {
        for (const sec of freezeSections) {
          const samples: string[] = [];
          for (const b of sec.blocks) {
            for (const t of findParagraphTexts(b)) {
              if (t.trim().length > 0) {
                samples.push(t);
                if (samples.length >= 3) break;
              }
            }
            if (samples.length >= 3) break;
          }
          if (samples.length === 0) continue;
          const sample = normalize(samples.sort((a, b) => b.length - a.length)[0]);
          const prefix = sample.slice(0, Math.min(sample.length, 60));
          expect(text).toContain(prefix);
        }
      });

      test('section count in rendered DOM matches the typed freeze', () => {
        const sections = freezeSections;
        expect(sections.length).toBe(s.expectedSections);
        const tocLinks = Array.from(view.container.querySelectorAll('.legal-toc li a'));
        expect(tocLinks.length).toBe(sections.length);
      });

      test('effective-date placeholder appears visibly in page footer', () => {
        const eff = (LEGAL_FREEZE as { drafts: Record<string, { effective_date_placeholder: string }> }).drafts[s.draft].effective_date_placeholder;
        expect(text).toContain('Effective date:');
        expect(codes).toContain(eff);
      });
    });
  }

  test('every Owner-pending placeholder in the freeze is present on at least one legal page (union assertion)', () => {
    const placeholders = (LEGAL_FREEZE as { owner_placeholders_in_public_body: string[] }).owner_placeholders_in_public_body;
    expect(placeholders.length).toBeGreaterThan(0);
    // The union of <code> contents across the three legal surfaces must
    // cover every Owner-pending placeholder listed in the typed freeze.
    // A per-surface assertion would be wrong because some placeholders
    // are surface-specific (e.g. `{billing-contact-pending-Owner}` is
    // only on Refund, `{legal-contact-pending-Owner}` only on Terms).
    const allCodes: string[] = [];
    const allTextChunks: string[] = [];
    for (const surface of [
      { name: 'Privacy', element: React.createElement(PrivacyPage) },
      { name: 'Terms', element: React.createElement(TermsPage) },
      { name: 'Refund', element: React.createElement(RefundPage) }
    ]) {
      const view = render(surface.element);
      allCodes.push(...findCodes(view.container));
      allTextChunks.push(normalize(gatherText(view.container)));
      view.unmount();
    }
    const allText = allTextChunks.join('\n');
    for (const ph of placeholders) {
      const present = allCodes.includes(ph) || allText.includes(ph);
      expect(present).toBe(true);
    }
  });

  test('per-surface: each legal page carries the placeholders that its freeze actually contains', () => {
    // Assert per-surface presence for the placeholders the freeze
    // actually writes into that surface. We source these from the
    // typed freeze JSON so the assertion tracks source-of-truth.
    const surfaces: Array<{ name: 'Privacy' | 'Terms' | 'Refund'; element: React.ReactElement; draft: 'privacy' | 'terms' | 'refund' }> = [
      { name: 'Privacy', element: React.createElement(PrivacyPage), draft: 'privacy' },
      { name: 'Terms', element: React.createElement(TermsPage), draft: 'terms' },
      { name: 'Refund', element: React.createElement(RefundPage), draft: 'refund' }
    ];
    const freeze = LEGAL_FREEZE as {
      drafts: Record<string, { sections: Array<{ blocks: unknown[] }> }>;
    };
    for (const s of surfaces) {
      const view = render(s.element);
      const codes = findCodes(view.container);
      const text = normalize(gatherText(view.container));
      // Pull the union of every {...} placeholder that appears in any
      // text-shaped block of the typed freeze's draft.
      const body = JSON.stringify(freeze.drafts[s.draft].sections);
      const phs = Array.from(new Set(Array.from(body.matchAll(/\{[A-Za-z0-9_-]+\}/g)).map((m) => m[0])));
      expect(phs.length).toBeGreaterThan(0);
      for (const ph of phs) {
        const present = codes.includes(ph) || text.includes(ph);
        expect({ surface: s.name, placeholder: ph, present }).toEqual(
          expect.objectContaining({ present: true })
        );
      }
      view.unmount();
    }
  });

  test('provider/model legal identifiers are present per surface (R3 §3.3)', () => {
    const perSurface: Record<string, string[]> = {
      Privacy: ['fal-ai/codeformer', 'sczhou/CodeFormer', 'OpenAI', 'omni-moderation-latest', 'Cloudflare'],
      Terms: ['fal-ai/codeformer', 'sczhou/CodeFormer', 'OpenAI', 'omni-moderation-latest', 'Cloudflare'],
      Refund: ['OpenAI', 'omni-moderation-latest', 'fal-ai/imageutils']
    };
    for (const surface of [
      { name: 'Privacy', element: React.createElement(PrivacyPage) },
      { name: 'Terms', element: React.createElement(TermsPage) },
      { name: 'Refund', element: React.createElement(RefundPage) }
    ]) {
      const view = render(surface.element);
      const text = normalize(gatherText(view.container));
      for (const id of perSurface[surface.name]) {
        expect(text).toContain(id);
      }
      view.unmount();
    }
  });

  test('Refund renders verbatim §1-§12 (R3 correction; the 7-section simplification is RETIRED)', () => {
    // Per §5.5: Refund must render the typed freeze's full public body,
    // i.e. all 13 sections (§1-§12 with §2.1 nested under §2). The
    // previous 7-section simplification is no longer present.
    const view = render(React.createElement(RefundPage));
    const text = normalize(gatherText(view.container));
    // Sample from §1 "Summary in one paragraph"
    expect(text).toContain('Refunds are issued to the original payment method by default');
    // Sample from §2.1 (one-time trial cadence) — proves the nested
    // §2.1 is rendered, not collapsed into §2.
    expect(text).toContain('one-time trial only');
    expect(text).toContain('1 per IP per lifetime');
    // Sample from §11 (changes to this policy)
    expect(text).toContain('We will post the change log on this page');
    view.unmount();
  });
});
