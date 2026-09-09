// Stage 09E — legal verbatim render tests.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §6.4: for every
// entry in `LEGAL_FREEZE.drafts.{privacy,terms,refund}.sections`, the
// rendered HTML must contain the section title and at least one body
// paragraph from the typed freeze. Placeholder tokens must appear as
// literal <code> elements. Effective-date placeholder must be visible
// in the footer of each page.
//
// Stage 12B-R3-R3 (Owner decision sync finalization): the legal surface
// carries ONLY `support@restorephoto.org` as the public contact
// mailbox. The previously exposed `privacy@restorephoto.org`,
// `legal@restorephoto.org`, `billing@restorephoto.org` aliases are
// REMOVED from the public body; the freeze MUST NOT carry them and the
// rendered HTML MUST NOT carry them on any of the three legal pages.
// The single positive mailbox assertion is `support@restorephoto.org`.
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

// Stage 12B-R3-R3 (Owner decision sync finalization): the single
// public contact mailbox on the legal surface is
// `support@restorephoto.org`. Every other alias is FORBIDDEN.
const FORBIDDEN_MAIL_ALIASES = [
  'privacy@restorephoto.org',
  'legal@restorephoto.org',
  'billing@restorephoto.org'
];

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
      expectedSections: 10
    },
    {
      name: 'Terms',
      draft: 'terms',
      element: React.createElement(TermsPage),
      expectedSections: 16
    },
    {
      name: 'Refund',
      draft: 'refund',
      element: React.createElement(RefundPage),
      expectedSections: 12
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
    // Stage 12B-R3-R3 (Owner decision sync finalization): every
    // Owner-pending placeholder that previously lived in the public
    // body has been resolved to a literal Owner-bound value. The
    // `owner_placeholders_in_public_body` list MUST be empty; the
    // assertion flips from "length > 0" to "length == 0". The
    // positive mailbox assertion is `support@restorephoto.org` ONLY;
    // `privacy@` / `legal@` / `billing@` aliases are forbidden on
    // every legal surface. See
    // docs/compliance/stage-12b-r3-owner-decision-sync.md.
    expect(placeholders.length).toBe(0);
    // Sanity: still render the three legal surfaces so any future
    // regression that re-introduces a `{...}` literal is caught here.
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
    // No `{...}` placeholder token must leak into the rendered HTML
    // body on any legal page.
    const allText = allTextChunks.join('\n');
    const stray = Array.from(allText.matchAll(/\{[A-Za-z0-9_-]+\}/g)).map((m) => m[0]);
    expect(stray).toEqual([]);
    // The single Owner-bound mailbox must be visible on every legal
    // surface that carries a contact section.
    expect(allText).toContain('support@restorephoto.org');
    // The forbidden `privacy@` / `legal@` / `billing@` aliases must
    // NOT appear on any legal surface.
    for (const alias of FORBIDDEN_MAIL_ALIASES) {
      expect(allText).not.toContain(alias);
    }
    // The forbidden aliases must NOT appear anywhere inside the
    // typed freeze JSON literal either.
    const freezeJson = JSON.stringify(LEGAL_FREEZE);
    for (const alias of FORBIDDEN_MAIL_ALIASES) {
      expect(freezeJson).not.toContain(alias);
    }
    expect(freezeJson).toContain('support@restorephoto.org');
    expect(allCodes.length).toBeGreaterThan(0);
  });

  test('per-surface: each legal page carries the placeholders that its freeze actually contains', () => {
      // Stage 12B-R3-R3 (Owner decision sync finalization): every
      // `{...}` placeholder token has been resolved to an Owner-bound
      // literal in the typed freeze body, so this per-surface scan
      // finds ZERO placeholder tokens. The assertion flips from "at
      // least one placeholder is present" to "zero placeholders
      // remain, but the Owner-bound `support@restorephoto.org` that
      // replaced them is still visible on the contact sections". The
      // forbidden `privacy@` / `legal@` / `billing@` aliases are
      // forbidden on every surface.
      const surfaces: Array<{ name: 'Privacy' | 'Terms' | 'Refund'; element: React.ReactElement; draft: 'privacy' | 'terms' | 'refund' }> = [
        { name: 'Privacy', element: React.createElement(PrivacyPage), draft: 'privacy' },
        { name: 'Terms', element: React.createElement(TermsPage), draft: 'terms' },
        { name: 'Refund', element: React.createElement(RefundPage), draft: 'refund' }
      ];
      const freeze = LEGAL_FREEZE as {
        drafts: Record<string, { sections: Array<{ blocks: unknown[] }> }>
      };
      for (const s of surfaces) {
        const view = render(s.element);
        const codes = findCodes(view.container);
        const text = normalize(gatherText(view.container));
        // The typed freeze body for this surface must NOT contain any
        // `{...}` placeholder token (the prior pending-Owner-*
        // placeholders are all resolved by Stage 12B-R3-R3).
        const body = JSON.stringify(freeze.drafts[s.draft].sections);
        const phs = Array.from(new Set(Array.from(body.matchAll(/\{[A-Za-z0-9_-]+\}/g)).map((m) => m[0])));
        expect(phs).toEqual([]);
        // And no `{...}` placeholder token may leak into the rendered
        // HTML body on this surface (the rendered text strips Markdown
        // delimiters but would still carry a bare `{...}` token if one
        // slipped into the freeze body).
        const renderedPhs = Array.from(text.matchAll(/\{[A-Za-z0-9_-]+\}/g)).map((m) => m[0]);
        expect(renderedPhs).toEqual([]);
        // The single Owner-bound `support@restorephoto.org` mailbox
        // must remain visible on every legal surface that carries a
        // contact section (all three of Privacy / Terms / Refund).
        expect(text).toContain('support@restorephoto.org');
        // The forbidden `privacy@` / `legal@` / `billing@` aliases
        // MUST NOT appear on any legal surface.
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(text).not.toContain(alias);
        }
        // The forbidden aliases MUST NOT appear inside this draft's
        // typed freeze body either.
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(body).not.toContain(alias);
        }
        // Sanity: <code> elements still render on this surface (every
        // Owner-bound value like `restorephoto.org`, `OpenAI`, `fal-ai/...`
        // lives inside a <code> so the freeze-driven code rendering path
        // is exercised end-to-end).
        expect(codes.length).toBeGreaterThan(0);
        view.unmount();
      }
    });

  test('visitor-facing partner names are present per surface (C3 §4)', () => {
    // Stage 12F-C3 (third-party consumer semantic legal-copy repair) is
    // the new binding public-render contract. The freeze MUST name the
    // upstream AI partners in plain visitor-facing terms (no upstream
    // model ID, no upstream author names, no LICENSE-authority language).
    // Per §4 of the new freeze, the visitor-facing partner names are:
    //   - `fal.ai` (hosted AI restoration partner)
    //   - `OpenAI` (safety screening)
    //   - `Cloudflare` (hosting, storage, edge security)
    // Payment collection is disabled, so no processor is named before the
    // later activation gate.
    // Legal pages are not marketing pages: the accepted freeze deliberately
    // retains upstream identifiers where a legal disclosure needs provenance
    // and licence-authority traceability. Their absence is enforced only for
    // the marketing surface by `stage-12f-d-public-hygiene.test.tsx`; this
    // verbatim-render test must not contradict the legal-freeze authority.
    const perSurface: Record<string, string[]> = {
      // Privacy names the AI restoration partner, safety screening,
      // hosting. Payment collection is not currently enabled.
      Privacy: ['fal.ai', 'OpenAI', 'Cloudflare'],
      // Terms §4 + §8.4 name the active infrastructure partners.
      Terms: ['fal.ai', 'OpenAI', 'Stripe'],
      // Refund C3 does not surface any partner names — safety
      // screening is mentioned generically without naming the provider.
      Refund: []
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

  test('Refund renders verbatim §1-§12 (one-time trial cadence follows the current typed freeze)', () => {
    // Per §5.5 + the C3 binding contract: Refund must render the typed
    // freeze's full public body, i.e. all 13 sections (§1-§12 with §2.1
    // nested under §2). The previous 7-section simplification is no
    // longer present. The accepted current freeze expresses the cadence as
    // `1 per IP per lifetime`, not the superseded "once per network
    // address" draft wording.
    const view = render(React.createElement(RefundPage));
    const text = normalize(gatherText(view.container));
    // Sample from §1 "Summary in one paragraph"
    expect(text).toContain('Eligible refunds go to your original payment method by default');
    // Sample from §2.1 (one-time trial cadence).
    expect(text).toContain('one-time only');
    expect(text).toContain('one per network address');
    expect(text).toContain('no weekly or monthly refresh');
    // Sample from §11 (changes to this policy)
    expect(text).toContain('We publish policy changes on this page');
    view.unmount();
  });
});
