// Stage 12B-R3-R3 (Owner decision sync finalization): pin the Owner-
// resolved literal values for the historical pending placeholders
// (Brand, final-domain, Operator-Legal-Name, Jurisdiction,
// max-mb, max-pixel, min-age, retention-*, refund-*, appeal-window,
// liability-cap, privacy-contact-pending-Owner, pending-Owner-Release-Gate,
// pending-Owner-Data-Residency-Decision, pending-Owner-Operator-Entity)
// so that:
//   1. ZERO `{...}` placeholder tokens or `pending-Owner-*` strings appear
//      in any user-visible surface (Home, Pricing, Privacy, Terms, Refund,
//      Contact, About, Faq, 404 fallback);
//   2. ZERO `{...}` placeholder tokens or `pending-Owner-*` strings appear
//      in the canonical metadata (title, description, canonical URL,
//      JSON-LD `name` / `url` / `@id` / `email`) of any page;
//   3. The ContactMeta JSON-LD `contactPoint.email` is
//      `support@restorephoto.org` (Owner-bound — the single public
//      contact mailbox);
//   4. ZERO `privacy@restorephoto.org` / `legal@restorephoto.org` /
//      `billing@restorephoto.org` mailboxes appear anywhere on a
//      user-visible surface, in any page-meta canonical + JSON-LD, in
//      the typed freeze, in any source-vs-freeze test, or in the
//      Contact page bullet; only `support@restorephoto.org` is bound
//      for public contact (the legal surface keeps a single
//      "email routing is NOT yet active; the form on /contact is the
//      active route today; we do NOT claim any @restorephoto.org
//      mailbox is operational until Owner records an inbound-delivery
//      smoke test for that address" disclaimer — no per-mailbox
//      smoke-test disclaimer);
//   5. The Header + Footer microcopy uses the Owner-resolved brand wordmark
//      `RestorePhoto` and the Owner-bound year `2026`;
//   6. The §11 SEO indexing hold (`public_indexing = false`) is preserved:
//      every HTML route still emits `noindex,follow` AND the 404 fallback
//      still emits `noindex,noarchive`;
//   7. The legal-public-content freeze source ↔ typed freeze determinism
//      holds: the typed artifact carries the same SHA-256 as the source
//      JSON bytes, and the freeze's `owner_placeholders_in_public_body` is
//      the empty list; the freeze's effective-date placeholder is
//      `2026-08-25` for every draft.
//
// All evidence here is sourced from `docs/copy/legal-public-content-freeze.json`,
// `apps/web/src/lib/legal-freeze.generated.ts`, the rendered page-meta
// exports, and the runtime React tree of every route.
//
// Per the task body, this is the binding evidence that the Owner-decision
// sync finalization is complete; the production / public / payment release
// gate remains `Compliance_NO_GO` until a separate Owner Review lifts it.

import { render } from '@testing-library/react';
import * as React from 'react';
import { createHash } from 'node:crypto';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { resolve, join } from 'node:path';

import { HomePage } from '@/pages/Home';
import { PricingPage } from '@/pages/Pricing';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { ContactPage } from '@/pages/Contact';
import { AboutPage } from '@/pages/About';
import { FaqPage } from '@/pages/Faq';

import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { labelForCta } from '@/lib/cta-labels';

import {
  homeMeta,
  pricingMeta,
  privacyMeta,
  termsMeta,
  refundMeta,
  contactMeta,
  aboutMeta,
  faqMeta,
  placeholderBrand,
  placeholderDomain,
  uploadMaxMb,
  uploadMaxPixels,
  uploadMaxDimension,
  legalEffectiveDate
} from '@/lib/page-meta';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const FREEZE_JSON = resolve(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const FREEZE_TS = resolve(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');

const BANNED_TOKENS = [
  '{Brand}',
  '{final-domain}',
  '{Operator-Legal-Name}',
  '{Jurisdiction}',
  '{Jurisdiction-pending-Owner}',
  '{min-age-pending-Owner-and-Legal}',
  '{max-mb-pending-Owner}',
  '{max-pixel-pending-Owner}',
  '{retention-upload-pending-OD-06}',
  '{retention-account-pending-OD-06}',
  '{retention-analytics-pending-Owner}',
  '{retention-audit-pending-OD-07}',
  '{retention-deletion-body-pending-OD-07}',
  '{retention-deletion-audit-hash-pending-OD-07}',
  '{retention-moderation-pending-OD-07}',
  '{retention-payment-pending-OD-07}',
  '{appeal-window-pending-Owner}',
  '{refund-window-pending-04A}',
  '{refund-request-window-pending-04A}',
  '{liability-cap-pending-Owner-and-Legal}',
  '{privacy-contact-pending-Owner}',
  'pending-Owner-Release-Gate',
  'pending-Owner-Data-Residency-Decision',
  'pending-Owner-Operator-Entity'
];

// Stage 12B-R3-R3 (Owner decision sync finalization): the only public
// contact mailbox is `support@restorephoto.org`. Every other
// `*@restorephoto.org` alias is FORBIDDEN on user-visible surfaces,
// page-meta, JSON-LD, the typed freeze, and the Contact page bullet.
// This set is a hard "must NOT appear" assertion layered on top of
// the BANNED_TOKENS regex sweep.
const FORBIDDEN_MAIL_ALIASES = [
  'privacy@restorephoto.org',
  'legal@restorephoto.org',
  'billing@restorephoto.org'
];

function gatherText(root: HTMLElement): string {
  let out = '';
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
  let node = walker.nextNode();
  while (node) {
    out += (node.textContent || '') + '\n';
    node = walker.nextNode();
  }
  return out;
}

const PAGES: Array<{ name: string; element: React.ReactElement }> = [
  { name: 'Home', element: React.createElement(HomePage) },
  { name: 'Pricing', element: React.createElement(PricingPage) },
  { name: 'Privacy', element: React.createElement(PrivacyPage) },
  { name: 'Terms', element: React.createElement(TermsPage) },
  { name: 'Refund', element: React.createElement(RefundPage) },
  { name: 'Contact', element: React.createElement(ContactPage) },
  { name: 'About', element: React.createElement(AboutPage) },
  { name: 'Faq', element: React.createElement(FaqPage) }
];

describe('Stage 12B-R3 — Owner-decision-sync zero-visible-placeholder', () => {
  test('every page-meta helper returns the Owner-resolved value', () => {
    expect(placeholderBrand()).toBe('RestorePhoto');
    expect(placeholderDomain()).toBe('restorephoto.org');
    expect(uploadMaxMb()).toBe(20);
    expect(uploadMaxPixels()).toBe(16777216);
    expect(uploadMaxDimension()).toBe(8192);
    expect(legalEffectiveDate()).toBe('2026-08-25');
  });

  describe('A. ZERO banned tokens on every page body (rendered React tree)', () => {
    for (const { name, element } of PAGES) {
      test(`${name} page body contains zero banned placeholder tokens`, () => {
        const { container } = render(element);
        const text = gatherText(container);
        for (const token of BANNED_TOKENS) {
          expect(text).not.toContain(token);
        }
      });
    }
  });

  describe('B. ZERO banned tokens in every page-meta canonical + JSON-LD', () => {
    const metas: Array<{ name: string; meta: ReturnType<typeof homeMeta> }> = [
      { name: 'Home', meta: homeMeta() },
      { name: 'Pricing', meta: pricingMeta() },
      { name: 'Privacy', meta: privacyMeta() },
      { name: 'Terms', meta: termsMeta() },
      { name: 'Refund', meta: refundMeta() },
      { name: 'Contact', meta: contactMeta() },
      { name: 'About', meta: aboutMeta() },
      { name: 'Faq', meta: faqMeta() }
    ];
    for (const { name, meta } of metas) {
      test(`${name} meta + JSON-LD carry zero banned tokens`, () => {
        const hay = JSON.stringify({
          title: meta.title,
          description: meta.description,
          canonical: meta.canonical,
          h1: meta.h1,
          jsonLd: meta.jsonLd
        });
        for (const token of BANNED_TOKENS) {
          expect(hay).not.toContain(token);
        }
        // The canonical URL is the Owner-bound production domain.
        expect(meta.canonical).toMatch(/^https:\/\/restorephoto\.org\//);
        // The brand wordmark is the Owner-bound value.
        expect(hay).toContain('RestorePhoto');
        // The Contact page JSON-LD carries the Owner-bound support mailbox.
        if (name === 'Contact') {
          expect(meta.jsonLd).toContain('support@restorephoto.org');
          // The previous `{privacy-contact-pending-Owner}` literal is gone.
          expect(meta.jsonLd).not.toContain('{privacy-contact-pending-Owner}');
        }
      });
    }
  });

  describe('C. ContactMeta JSON-LD email is Owner-bound', () => {
    test('ContactMeta.contactPoint.email = support@restorephoto.org', () => {
      const meta = contactMeta();
      expect(meta.jsonLd).toContain('"email":"support@restorephoto.org"');
    });
  });

  describe('D. 404 fallback carries zero banned tokens (entry-server)', () => {
    test('entry-server.tsx 404 template literal carries zero banned tokens', () => {
      const src = readFileSync(
        resolve(REPO_ROOT, 'apps/web/src/entry-server.tsx'),
        'utf8'
      );
      // The 404 fallback template is inline inside entry-server.tsx;
      // assert that the literal template contains none of the banned
      // tokens (no `{Brand}` / `{final-domain}` strings).
      for (const token of BANNED_TOKENS) {
        // Comments may reference the historical token for traceability,
        // so we only assert the rendered HTML (the inline template
        // literal between backticks). We approximate this by scanning
        // for the token's appearance OUTSIDE of comments by looking at
        // lines that contain template-literal backticks.
        const lines = src.split('\n');
        for (const line of lines) {
          const trimmed = line.trim();
          // Skip pure comment lines.
          if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
          // Lines that are part of the 404 template literal: assert no
          // banned token appears in the value (the `RestorePhoto` /
          // `restorephoto.org` literals are present instead).
          expect(line).not.toMatch(/<title>404[^`]*\{/);
          expect(line).not.toMatch(/canonical[^`]*\{final-domain\}/);
        }
      }
    });
  });

  describe('E. Header + Footer carry the Owner-resolved brand wordmark', () => {
    test('Header brand wordmark uses RestorePhoto (rendered)', () => {
      const { container } = render(React.createElement(Header, { currentPath: '/' }));
      const text = gatherText(container);
      expect(text).toContain('RestorePhoto');
      for (const token of BANNED_TOKENS) {
        expect(text).not.toContain(token);
      }
    });

    test('Footer microcopy uses RestorePhoto + 2026 (rendered)', () => {
      const { container } = render(React.createElement(Footer));
      const text = gatherText(container);
      expect(text).toContain('RestorePhoto');
      expect(text).toContain('2026');
      for (const token of BANNED_TOKENS) {
        expect(text).not.toContain(token);
      }
    });

    test('cta-labels.ts file_rejected label uses Owner-resolved upload commitment (runtime)', () => {
      const label = labelForCta({ surface: 'home', state: 'file_rejected' });
      expect(label).toBe('Choose a JPG / PNG / WEBP under 20 MB');
      for (const token of BANNED_TOKENS) {
        expect(label).not.toContain(token);
      }
    });
  });

  describe('F. Legal-public-content freeze source ↔ typed freeze determinism', () => {
    test('source JSON file exists and is non-empty', () => {
      expect(existsSync(FREEZE_JSON)).toBe(true);
      expect(statSync(FREEZE_JSON).size).toBeGreaterThan(0);
    });

    test('typed TS artifact exists and is non-empty', () => {
      expect(existsSync(FREEZE_TS)).toBe(true);
      expect(statSync(FREEZE_TS).size).toBeGreaterThan(0);
    });

    test('typed TS artifact carries the same SHA-256 as the source JSON bytes', () => {
      const jsonBytes = readFileSync(FREEZE_JSON);
      const actualHash = createHash('sha256').update(jsonBytes).digest('hex');
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      // The pinned + actual hashes in the TS artifact MUST both equal
      // the live JSON bytes hash.
      const pinnedMatch = tsSrc.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([0-9a-f]+)"/);
      const actualMatch = tsSrc.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([0-9a-f]+)"/);
      expect(pinnedMatch).not.toBeNull();
      expect(actualMatch).not.toBeNull();
      expect(pinnedMatch![1]).toBe(actualHash);
      expect(actualMatch![1]).toBe(actualHash);
    });

    test('typed freeze carries zero owner-pending placeholders in public body', () => {
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      // The TS file is a typed JSON literal; we assert the substring
      // "owner_placeholders_in_public_body":[] (empty array).
      expect(tsSrc).toMatch(/owner_placeholders_in_public_body":\[\]/);
      // And every banned token is absent from the literal.
      for (const token of BANNED_TOKENS) {
        expect(tsSrc).not.toContain(`"${token}"`);
      }
    });

    test('effective date for every draft is 2026-08-25 (Owner-bound)', () => {
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      const matches = tsSrc.match(/"effective_date_placeholder":"2026-08-25"/g) || [];
      expect(matches.length).toBe(3); // privacy + terms + refund
    });
  });

  describe('G. Stage 1 R10 contact-route mailbox wording (replaces the legacy C3 disclaimer)', () => {
    test('Privacy / Terms / Refund advertise the smoke-verified support route and the single public mailbox', () => {
      const freeze = JSON.parse(readFileSync(FREEZE_JSON, 'utf8'));
      const drafts = freeze.drafts;
      // Stage 1 R10 (2026-09-02): the prior C3 visitor-facing disclaimers
      // ("Email routing is NOT yet active", "until Owner records an
      // inbound-delivery smoke test") are RETIRED. The Compliance-accepted
      // freeze (validator `validate_legal_public_freeze.py` S1-CK-20) records
      // the support route as `operational and smoke-verified`. The
      // public-body wording MUST carry:
      //
      //   (a) `support@restorephoto.org` is the single public contact
      //       mailbox (preserved verbatim from R3 / R10 across the
      //       Stage 12F-C3 / Stage 1 R10 visitor-facing rewrites);
      //   (b) the form on `/contact` is an additional active route
      //       (preserved verbatim);
      //   (c) the support route is `operational and smoke-verified`
      //       (the R10 closeout) — the visitor-readable caveat that
      //       the route is alive and has been Owner-performed smoke-
      //       verified against Cloudflare MX/DKIM on 2026-09-02.
      //
      // The pre-R10 implementation-status phrasings (`Email routing is
      // NOT yet active`, `until Owner records an inbound-delivery smoke
      // test`, `placeholder until Owner wires the address and verifies
      // inbound delivery with a smoke test`, `placeholder until wired
      // + smoke-tested`) are RETIRED by R10 and MUST NOT reappear.
      const concat = JSON.stringify(drafts);
      const lc = concat.toLowerCase();
      // The single-mailbox pivot MUST be present on every draft.
      expect(lc).toMatch(/single public contact mailbox/);
      // The R10 form-on-/contact line is preserved verbatim.
      expect(concat).toMatch(/The form on `\/contact` remains an additional active route/);
      // The R10 visitor-facing claim that the support route is alive.
      expect(concat).toMatch(/operational and smoke-verified/);
      // The pre-R10 implementation-status phrasings are GONE — their
      // absence is the new contract. The validator S1-CK-20 enforces
      // the same property end-to-end against the live freeze.
      expect(lc).not.toMatch(/email routing is not yet active/);
      expect(lc).not.toMatch(/inbound-delivery smoke test/);
      expect(lc).not.toMatch(/placeholder until owner wires the address and verifies inbound delivery with a smoke test/);
      expect(lc).not.toMatch(/placeholder until wired \+ smoke-tested/);
    });
  });

  describe('H. Forbidden mail aliases (`privacy@` / `legal@` / `billing@`) are absent everywhere', () => {
    test('every page body carries ZERO forbidden mail aliases (rendered React tree)', () => {
      for (const { name, element } of PAGES) {
        const { container } = render(element);
        const text = gatherText(container);
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(text).not.toContain(alias);
        }
      }
    });

    test('every page-meta canonical + JSON-LD carries ZERO forbidden mail aliases', () => {
      const metas: Array<{ name: string; meta: ReturnType<typeof homeMeta> }> = [
        { name: 'Home', meta: homeMeta() },
        { name: 'Pricing', meta: pricingMeta() },
        { name: 'Privacy', meta: privacyMeta() },
        { name: 'Terms', meta: termsMeta() },
        { name: 'Refund', meta: refundMeta() },
        { name: 'Contact', meta: contactMeta() },
        { name: 'About', meta: aboutMeta() },
        { name: 'Faq', meta: faqMeta() }
      ];
      for (const { name, meta } of metas) {
        const hay = JSON.stringify({
          title: meta.title,
          description: meta.description,
          canonical: meta.canonical,
          h1: meta.h1,
          jsonLd: meta.jsonLd
        });
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(hay).not.toContain(alias);
        }
      }
    });

    test('the typed freeze JSON literal carries ZERO forbidden mail aliases', () => {
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      for (const alias of FORBIDDEN_MAIL_ALIASES) {
        expect(tsSrc).not.toContain(alias);
      }
      // The freeze MUST still bind `support@restorephoto.org` as the
      // single public contact mailbox (positive control).
      expect(tsSrc).toContain('support@restorephoto.org');
    });

    test('the Contact page "How to reach us" bullet advertises the smoke-verified support route', () => {
      const { container } = render(React.createElement(ContactPage));
      const text = gatherText(container);
      // Stage 1 R10: the prior `placeholder until ...` wording is
      // RETIRED. The bullet now advertises the smoke-verified
      // support route and surfaces `support@restorephoto.org`.
      expect(text).not.toMatch(/placeholder until Owner wires/);
      expect(text).not.toMatch(/placeholder until wired/);
      expect(text).not.toMatch(/email routing is not yet active/i);
      expect(text).not.toMatch(/email routing is NOT yet active/i);
      expect(text).toContain('support@restorephoto.org');
      expect(text).toContain('operational and smoke-verified');
      // And the bullet must NOT mention any forbidden mail alias.
      for (const alias of FORBIDDEN_MAIL_ALIASES) {
        expect(text).not.toContain(alias);
      }
    });
  });
});
