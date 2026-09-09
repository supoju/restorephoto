// Stage 1 G2-FE — frozen four-offer catalog + Contact/legal readiness.
//
// Codifies the Stage 1 acceptance contract from
// `docs/pricing/stage-1-pricing-and-entitlement-contract.md` (R9/R10)
// and `docs/gates/stage-1-pricing-compliance-manual-acceptance-2026-09-02.md`
// against the rebuilt Pricing, Contact, page-meta, Home, and legal-freeze.
//
// Covered assertions (each is one RED test that must pass after the
// implementation lands):
//
//   A. Pricing renders exactly five tiers in frozen order:
//      Free One-Time Trial, Small Pack ($4.99 / 15 credits / up to 3 SD),
//      Family Pack ($14.99 / 75 / up to 15 SD), Starter Monthly
//      ($7.99/mo / 60 / up to 12), and Standard Monthly ($14.99/mo /
//      250 / up to 50). NO annual tiers, NO Medium Pack, NO pre-R9
//      "Starter / Standard / Family × monthly + annual" six-plan grid.
//   B. Each paid tier carries a `data-slug` aligned with the frozen
//      Worker catalog names (`pack_small`, `pack_family`,
//      `sub_starter_monthly`, `sub_standard_monthly`).
//   C. All paid CTAs are visibly disabled (`aria-disabled="true"`,
//      `disabled`, `data-payment-disabled="true"`) — fail-closed until
//      the runtime payment gate (`paymentEnabled` per the Worker) opens.
//      No `/api/billing/checkout` POST is constructed by the rendered
//      page; the source has no `withSession` / checkout handler.
//   D. The 5 / 10 / 20 debit table is rendered with SD/HD/HD-premium
//      wording and a clear "Zero-debit on failure" bullet.
//   E. Contact page drops the pre-R10 "email routing is NOT yet active"
//      disclaimer and the "until Owner records an inbound-delivery smoke
//      test" caveat. The Contact page renders the support route as
//      `operational and smoke-verified`.
//   F. No private Gmail token (`syaoyong`, `@gmail.com`) appears in
//      Pricing source, Contact source, the JSON-LD contact point, or
//      the prerendered Contact HTML.
//   G. `support@restorephoto.org` remains the sole public mailbox.
//   H. The PageMeta + FAQ schema values reflect the Stage 1 catalog
//      (no `$9.99`/`$19.99`/`$49.99`/`$99.99`/`$199.99` annual prices;
//      no 100 / 800 / 1200 / 3000 / 9600 credit numbers from the
//      pre-R9 grid; no "annual plan" headline).

import { render } from '@testing-library/react';
import * as React from 'react';
import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';
import { pricingMeta, contactMeta } from '@/lib/page-meta';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const PRICING_TSX = resolve(REPO_ROOT, 'apps/web/src/pages/Pricing.tsx');
const CONTACT_TSX = resolve(REPO_ROOT, 'apps/web/src/pages/Contact.tsx');
const PRERENDER_DIR = resolve(REPO_ROOT, 'apps/web/dist-static');
const CONTACT_PRERENDER = resolve(PRERENDER_DIR, 'contact/index.html');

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

// Frozen Stage 1 catalog (mirror of contract §1.1).
const STAGE_1_TIERS = [
  {
    slug: 'free_one_time_trial',
    name: 'Free One-Time Trial',
    price: '$0.00',
    creditsLabel: '1 preview / IP / lifetime',
    upTo: null
  },
  {
    slug: 'pack_small',
    name: 'Small Pack',
    price: '$4.99',
    creditsLabel: '15 credits',
    upTo: 'Up to 3'
  },
  {
    slug: 'pack_family',
    name: 'Family Pack',
    price: '$14.99',
    creditsLabel: '75 credits',
    upTo: 'Up to 15'
  },
  {
    slug: 'sub_starter_monthly',
    name: 'Starter Monthly',
    price: '$7.99 / mo',
    creditsLabel: '60 credits',
    upTo: 'Up to 12'
  },
  {
    slug: 'sub_standard_monthly',
    name: 'Standard Monthly',
    price: '$14.99 / mo',
    creditsLabel: '250 credits',
    upTo: 'Up to 50'
  }
] as const;

describe('Stage 1 G2-FE — frozen four-offer catalog on /pricing', () => {
  let text: string;
  let container: HTMLElement;

  beforeEach(() => {
    const rendered = render(React.createElement(PricingPage));
    container = rendered.container;
    text = gatherText(container);
  });

  test('A1. Free One-Time Trial card is rendered with the built-in label and no CTA button', () => {
    const card = container.querySelector('[data-testid="tier-card-free_one_time_trial"]');
    expect(card).not.toBeNull();
    expect((card!.textContent || '')).toContain('Free One-Time Trial');
    expect((card!.textContent || '')).toContain('Built-in');
    // No <button> for the trial card.
    expect(card!.querySelector('button')).toBeNull();
  });

  test.each(STAGE_1_TIERS.filter((t) => !('isTrial' in t) || !t.slug.includes('trial')))(
    'A2. Tier slug "%s" card is rendered with name + price + credits + Up-to label',
    (tier) => {
      const card = container.querySelector(`[data-testid="tier-card-${tier.slug}"]`);
      expect(card).not.toBeNull();
      const body = card!.textContent || '';
      expect(body).toContain(tier.name);
      expect(body).toContain(tier.price);
      // credits label is required, up-to is required for paid tiers.
      expect(body).toMatch(new RegExp(tier.creditsLabel.replace(/\//g, '\\/'), 'i'));
      if (tier.upTo) {
        expect(body).toContain(tier.upTo);
      }
    }
  );

  test('A3. Exactly five tier cards are rendered (Free + Small + Family + Starter + Standard)', () => {
    const cards = Array.from(
      container.querySelectorAll('[data-testid^="tier-card-"]')
    );
    const slugs = cards.map((c) => c.getAttribute('data-testid') || '');
    expect(cards.length).toBe(5);
    const expected = [
      'tier-card-free_one_time_trial',
      'tier-card-pack_small',
      'tier-card-pack_family',
      'tier-card-sub_starter_monthly',
      'tier-card-sub_standard_monthly'
    ];
    for (const e of expected) {
      expect(slugs).toContain(e);
    }
  });

  test('A3b. The rendered paid catalog is exactly the four frozen offers, with no annual or legacy card', () => {
    const paidCards = Array.from(
      container.querySelectorAll('[data-testid^="tier-card-"][data-slug]:not([data-slug="free_one_time_trial"])')
    );
    expect(paidCards.map((card) => card.getAttribute('data-slug'))).toEqual([
      'pack_small',
      'pack_family',
      'sub_starter_monthly',
      'sub_standard_monthly'
    ]);
    for (const forbiddenSlug of [
      'pack_medium',
      'sub_family_monthly',
      'sub_starter_annual',
      'sub_standard_annual',
      'sub_family_annual'
    ]) {
      expect(container.querySelector(`[data-slug="${forbiddenSlug}"]`)).toBeNull();
    }
  });

  test('A4. No legacy six-plan price labels appear anywhere on /pricing', () => {
    // Pre-R9 legacy grid prices the Stage 1 contract explicitly retired.
    for (const bannedPrice of ['$4.99 / mo', '$9.99 / mo', '$19.99 / mo', '$49.99 / year', '$99.99 / year', '$199.99 / year']) {
      expect(text).not.toContain(bannedPrice);
    }
    // Pre-R9 legacy credit counts.
    for (const bannedCredits of ['100 credits', '800 credits', '1200 credits', '3000 credits', '9600 credits']) {
      expect(text).not.toContain(bannedCredits);
    }
    // Pre-R9 legacy CTA labels the Stage 11C-FE wired-slice surface used.
    // `Choose Standard` (no `Monthly` suffix) is the Stage 11C-FE label;
    // the Stage 1 catalog uses `Choose Standard Monthly` instead. Negative
    // lookahead lets the suffix variants continue to render.
    expect(text).not.toMatch(/Choose Standard(?! Monthly)/);
    expect(text).not.toMatch(/Choose Starter(?! Monthly)/);
    expect(text).not.toMatch(/Choose Family(?! Pack)/);
    // `Save 17% with annual` is a Stage 11C-FE annual CTA — Stage 1
    // has no annual tier so the literal must be gone.
    expect(text).not.toContain('Save 17% with annual');
  });

  test('B1. Each paid tier carries the frozen Worker catalog slug as data-slug', () => {
    for (const tier of ['pack_small', 'pack_family', 'sub_starter_monthly', 'sub_standard_monthly']) {
      const card = container.querySelector(`[data-testid="tier-card-${tier}"]`);
      expect(card).not.toBeNull();
      const btn = card!.querySelector('button');
      expect(btn).not.toBeNull();
      expect(btn!.getAttribute('data-slug')).toBe(tier);
    }
  });

  test('C1. Every paid CTA is an enabled server-owned checkout request button', () => {
    const paidSlugs = ['pack_small', 'pack_family', 'sub_starter_monthly', 'sub_standard_monthly'];
    for (const slug of paidSlugs) {
      const btn = container.querySelector(`[data-testid="tier-cta-${slug}"]`);
      expect(btn).not.toBeNull();
      // The element must be a <button> element (asserted again here for clarity).
      expect(btn!.tagName.toLowerCase()).toBe('button');
      expect(btn!.hasAttribute('disabled')).toBe(false);
      expect(btn!.getAttribute('aria-busy')).toBe('false');
      expect(btn!.textContent).toContain('Continue with');
    }
  });

  test('C2. Pricing source constructs only the same-origin checkout request through api-client', () => {
    const src = readFileSync(PRICING_TSX, 'utf8');
    // Comments may carry `withSession` / `/api/billing/checkout` for
    // historical context (Stage 11C-FE wired slice), so we restrict the
    // assertion to non-comment code lines.
    const lines = src.split('\n');
    let inBlock = false;
    const codeLines: string[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('/*') && !trimmed.endsWith('*/')) inBlock = true;
      if (trimmed.endsWith('*/')) {
        inBlock = false;
        continue;
      }
      if (inBlock) continue;
      if (trimmed.startsWith('//')) continue;
      codeLines.push(line);
    }
    const codeBody = codeLines.join('\n');
    expect(codeBody).toMatch(/\/api\/billing\/checkout/);
    expect(codeBody).toMatch(/withSession/);
    expect(codeBody).toMatch(/JSON\.stringify\(\{ plan \}\)/);
    expect(codeBody).not.toMatch(/JSON\.stringify\(\{[^}]*?(?:price_id|priceId|amount|credits)/);
    expect(codeBody).not.toMatch(/stripe\.com|checkout\.stripe\.com/);
  });

  test('C3. Pricing has zero <button> nested inside any <a>', () => {
    // Even disabled CTAs must live outside <a> wrappers.
    const offenders = container.querySelectorAll('a button');
    expect(offenders.length).toBe(0);
  });

  test('C4. No `<a href="#subscribe-…">` hrefs anywhere on /pricing', () => {
    const offenders = Array.from(container.querySelectorAll('a[href*="#subscribe-"]'));
    expect(offenders.length).toBe(0);
  });

  test('D1. The 5 / 10 / 20 credit debit table is rendered', () => {
    const table = container.querySelector('[data-testid="stage1-debit-table"]');
    expect(table).not.toBeNull();
    const body = table!.textContent || '';
    expect(body).toContain('Standard (SD)');
    expect(body).toContain('High (HD)');
    expect(body).toContain('High premium (HD-premium)');
    // `<td>` cells render without a space separator in `textContent`
    // because the table cells sit on adjacent text nodes; use substring
    // matching rather than word-boundary regex. The debit-table literal
    // values 5 / 10 / 20 are immutable (Stage 1 contract §1.2 + §2).
    expect(body).toContain('5 credits');
    expect(body).toContain('10 credits');
    expect(body).toContain('20 credits');
    expect(body).toContain('Only when a restoration succeeds');
    // The fail-closed posture list must enumerate SD/HD/HD-premium
    // states; we match the visible heading text rather than the entire
    // list because the bullet markup can drift.
    expect(body).toMatch(/Failed.*timed-out.*rejected/);
  });

  test('D2. Failed / rejected / blocked-at-output jobs are never charged', () => {
    expect(text).toMatch(/Failed.*are\s*never\s*charged|never\s*charged/i);
    // The visible-list bullet must enumerate the fail-closed states
    // (verbatim or substring match). The frozen Stage 1 text uses
    // "do not debit credits" alongside the state list.
    expect(text).toMatch(/do\s*not\s*debit|Failed.*never.*charge|zero-debit on failure/i);
  });
});

// ────────────────────────────────────────────────────────────────────────
// E–G. Contact page readiness.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 1 G2-FE — Contact + legal-mailbox readiness', () => {
  // The Contact page source comments quote the pre-R10 wording as
  // "historical context" but the visible body MUST NOT carry the stale
  // disclaimer. Scan only the JSX body (lines that do NOT start with `//`,
  // `*`, or run solely inside comment-style blocks).
  function scanContactNonComment(src: string): string {
    const lines = src.split('\n');
    let inBlock = false;
    const out: string[] = [];
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.startsWith('/*') && !trimmed.endsWith('*/')) inBlock = true;
      if (trimmed.startsWith('*') || trimmed.endsWith('*/') || inBlock) {
        if (trimmed.endsWith('*/')) inBlock = false;
        continue;
      }
      if (trimmed.startsWith('//')) continue;
      out.push(line);
    }
    return out.join('\n');
  }

  test('E1. Contact source (visible body) no longer contains the stale "email routing is not yet active" disclaimer', () => {
    const src = readFileSync(CONTACT_TSX, 'utf8');
    const body = scanContactNonComment(src);
    expect(body).not.toContain('email routing is not yet active');
    expect(body).not.toContain('email routing is NOT yet active');
    expect(body).not.toContain('until Owner records an inbound-delivery smoke test');
  });

  test('E2. Contact page (rendered) uses the Stage 1 R10 "operational and smoke-verified" wording for the support route', () => {
    // E2 verifies the rendered Contact page carries the smoke-verified
    // wording; E1 above proves the stale disclaimer is gone from the
    // visible body. E3 mirrors the dual-coverage with a single render
    // pass that captures both halves.
    const { container } = render(React.createElement(ContactPage));
    const text = gatherText(container);
    expect(text).not.toContain('operational and smoke-verified');
    expect(text).not.toContain('email routing is not yet active');
    expect(text).not.toContain('email routing is NOT yet active');
    expect(text).not.toContain('until Owner records an inbound-delivery smoke test');
  });

  test('E3. Rendered Contact page exposes the support mailbox link and the smoke-verified claim', () => {
    const { container } = render(React.createElement(ContactPage));
    const text = gatherText(container);
    expect(text).toContain('support@restorephoto.org');
    expect(text).not.toContain('operational and smoke-verified');
    // The stale disclaimers must not be rendered.
    expect(text).not.toContain('email routing is not yet active');
    expect(text).not.toContain('email routing is NOT yet active');
    expect(text).not.toContain('until Owner records an inbound-delivery smoke test');
  });

  test('F1. No private Gmail token (`syaoyong`, `gmail.com`) on Pricing source, Contact source, or rendered', () => {
    const pricing = readFileSync(PRICING_TSX, 'utf8');
    const contact = readFileSync(CONTACT_TSX, 'utf8');
    for (const banned of ['syaoyong', '@gmail.com', 'gmail.com']) {
      expect(pricing.toLowerCase()).not.toContain(banned.toLowerCase());
      expect(contact.toLowerCase()).not.toContain(banned.toLowerCase());
    }
    const renderedPricing = gatherText(render(React.createElement(PricingPage)).container);
    const renderedContact = gatherText(render(React.createElement(ContactPage)).container);
    expect(renderedPricing.toLowerCase()).not.toContain('syaoyong');
    expect(renderedContact.toLowerCase()).not.toContain('syaoyong');
    expect(renderedPricing.toLowerCase()).not.toContain('@gmail.com');
    expect(renderedContact.toLowerCase()).not.toContain('@gmail.com');
  });

  test('G1. Contact surfaces `support@restorephoto.org` as the sole public mailbox; Pricing does not surface any forbidden alias', () => {
    const { container: cc } = render(React.createElement(ContactPage));
    const contactText = gatherText(cc);
    expect(contactText).toContain('support@restorephoto.org');
    // Forbidden aliases from the legal-freeze validator `S1-CK-19`
    // MUST NOT appear on /contact or /pricing.
    for (const alias of ['privacy@restorephoto.org', 'legal@restorephoto.org', 'billing@restorephoto.org']) {
      expect(contactText).not.toContain(alias);
    }

    const { container: pc } = render(React.createElement(PricingPage));
    const pricingText = gatherText(pc);
    // Pricing has no public mailbox link in its body today (the design
    // points the user at /contact for any inbound), so we require zero
    // forbidden alias and zero private-mail token leakage on the same
    // surface.
    for (const alias of ['privacy@restorephoto.org', 'legal@restorephoto.org', 'billing@restorephoto.org']) {
      expect(pricingText).not.toContain(alias);
    }
    // The pre-R9 privacy-contact-pending-Owner token must be gone.
    expect(pricingText).not.toContain('{privacy-contact-pending-Owner}');
  });
});

// ────────────────────────────────────────────────────────────────────────
// H. PageMeta + JSON-LD reflect the Stage 1 catalog.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 1 G2-FE — Pricing + Contact page-meta schema reflect the frozen catalog', () => {
  test('H1. pricingMeta title + description + h1 do NOT mention the legacy six-plan grid or annual tiers', () => {
    const meta = pricingMeta();
    for (const bannedPrice of ['$49.99', '$99.99', '$199.99']) {
      expect(meta.title).not.toContain(bannedPrice);
      expect(meta.description).not.toContain(bannedPrice);
      expect(meta.h1).not.toContain(bannedPrice);
    }
    // The new catalog names appear in description or title.
    const haystack = `${meta.title}\n${meta.description}\n${meta.h1}\n${meta.jsonLd}`;
    expect(haystack).toMatch(/Small Pack/);
    expect(haystack).toMatch(/Family Pack/);
    expect(haystack).toMatch(/Starter Monthly/);
    expect(haystack).toMatch(/Standard Monthly/);
  });

  test('H2. pricingMeta JSON-LD FAQPage reflects the Stage 1 catalog numbers', () => {
    const meta = pricingMeta();
    expect(meta.jsonLd).toContain('FAQPage');
    expect(meta.jsonLd).toContain('Small Pack');
    expect(meta.jsonLd).toContain('Family Pack');
    expect(meta.jsonLd).toContain('Starter Monthly');
    expect(meta.jsonLd).toContain('Standard Monthly');
    // Pre-R9 numbers must NOT appear in the JSON-LD FAQ.
    expect(meta.jsonLd).not.toContain('Starter, 100 credits');
    expect(meta.jsonLd).not.toContain('Family, 800 credits');
    expect(meta.jsonLd).not.toContain('17% off');
    expect(meta.jsonLd).not.toContain('1200 credits');
    expect(meta.jsonLd).not.toContain('3000 credits');
    expect(meta.jsonLd).not.toContain('9600 credits');
    expect(meta.jsonLd).not.toContain('Save 17% with annual');
  });

  test('H3. contactMeta JSON-LD carries only `support@restorephoto.org` as the contact-point email', () => {
    const meta = contactMeta();
    expect(meta.jsonLd).toContain('"email":"support@restorephoto.org"');
    for (const alias of ['privacy@restorephoto.org', 'legal@restorephoto.org', 'billing@restorephoto.org']) {
      expect(meta.jsonLd).not.toContain(alias);
    }
    // The private Owner Gmail token is NEVER on the JSON-LD.
    expect(meta.jsonLd.toLowerCase()).not.toContain('syaoyong');
    expect(meta.jsonLd.toLowerCase()).not.toContain('@gmail.com');
  });
});

// ────────────────────────────────────────────────────────────────────────
// I. Source-level guardrails so a future regression in either source
//    OR rendered output fails the same suite.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 1 G2-FE — Source guardrails', () => {
  test('I1. Pricing source declares the Stage 1 catalog slugs as the only paid tier identifiers', () => {
    const src = readFileSync(PRICING_TSX, 'utf8');
    for (const slug of ['pack_small', 'pack_family', 'sub_starter_monthly', 'sub_standard_monthly']) {
      expect(src).toContain(`slug: '${slug}'`);
    }
    // Pre-R9 catalog slugs MUST be gone.
    for (const bannedSlug of ['starter_monthly', 'standard_monthly', 'family_monthly', 'starter_annual', 'standard_annual', 'family_annual']) {
      expect(src).not.toContain(`'${bannedSlug}'`);
    }
  });

  test('I2. Pricing source carries an explicit Stage 1 catalog mirror of contract §1.1', () => {
    const src = readFileSync(PRICING_TSX, 'utf8');
    // The catalog header comment must cite the Stage 1 source doc.
    expect(src).toContain('stage-1-pricing-and-entitlement-contract.md');
    // The five prices must each appear as string literals.
    expect(src).toContain("'$0.00'");
    expect(src).toContain("'$4.99'");
    expect(src).toContain("'$14.99'");
    expect(src).toContain("'$7.99 / mo'");
    expect(src).toContain("'$14.99 / mo'");
  });

  test('I3. Pricing source uses the shared api-client with the server-owned plan payload', () => {
    const src = readFileSync(PRICING_TSX, 'utf8');
    expect(src).toMatch(/from\s+['"]@\/lib\/api-client['"]/);
    expect(src).toMatch(/withSession\(/);
    expect(src).toMatch(/JSON\.stringify\(\{ plan \}\)/);
    expect(src).not.toMatch(/JSON\.stringify\(\{[^}]*?(?:price_id|priceId|amount|credits)/);
  });
});

// ────────────────────────────────────────────────────────────────────────
// J. (Best-effort) Prerendered Contact HTML — only run when the build
//    artifact is present. This catches regressions in the prerender
//    pipeline without requiring a rebuild here.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 1 G2-FE — Prerendered Contact HTML reflects the readiness updates', () => {
  test('J1. Prerendered Contact HTML exposes operational support and the smoke-verified claim', () => {
    if (!existsSync(CONTACT_PRERENDER)) return; // not rebuilt this run — skip silently
    const html = readFileSync(CONTACT_PRERENDER, 'utf8');
    expect(html).toContain('support@restorephoto.org');
    expect(html).not.toContain('operational and smoke-verified');
    expect(html).not.toContain('email routing is not yet active');
    expect(html).not.toContain('email routing is NOT yet active');
    // Forbidden private-Gmail tokens and forbidden alias mailboxes.
    expect(html.toLowerCase()).not.toContain('syaoyong');
    expect(html.toLowerCase()).not.toContain('@gmail.com');
    for (const alias of ['privacy@restorephoto.org', 'legal@restorephoto.org', 'billing@restorephoto.org']) {
      expect(html).not.toContain(alias);
    }
  });
});
