// Stage 10-R1 — Repair dishonest private-preview surfaces (preserved slice).
//
// Stage 10-R1 acceptance pinned three honesty invariants at the time of
// R1 signoff. They remain valid as regression guards; the new wired
// slice (Stage 11C-FE) is documented separately in
// tests/pricing-11c.test.tsx and tests/contact-11c.test.tsx.
//
//   Pricing (negative-regression guards — the wired UI lives in
//   pricing-11c.test.tsx and is the source of truth for current state):
//     - no `href` anywhere in the rendered pricing page may contain `#subscribe-`
//     - the Free One-Time Trial card stays non-interactive ("Built-in")
//     - plan names and prices unchanged
//     - no <button> nested inside any <a> on /pricing
//
//   Contact (negative-regression guards — the wired /api/contact slice
//   lives in contact-11c.test.tsx):
//     - the page never renders "Thanks — we received your message."
//     - form fields and submit must not have any reachable submitted
//       state outside the wired slice
//
//   Negative contract (must NOT regress):
//     - Pricing plan names and prices preserved verbatim
//     - Contact visible fields still rendered for review (name / email
//       / topic / message / confirm) so the surface stays reviewable
//       even though it is wired in Stage 11C-FE

import { fireEvent, render, screen, within } from '@testing-library/react';
import * as React from 'react';
import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';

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

describe('Stage 10-R1 — Pricing preserved honesty guards', () => {
  let container: HTMLElement;
  let text: string;

  beforeEach(() => {
    const rendered = render(React.createElement(PricingPage));
    container = rendered.container;
    text = gatherText(container);
  });

  test('rendered Pricing contains no #subscribe- hash href', () => {
    const anchors = container.querySelectorAll('a[href*="#subscribe-"]');
    expect(anchors.length).toBe(0);
    expect(text).not.toMatch(/#subscribe-/);
  });

  test('Free preview entry stays informational with a working support link', () => {
    const free = container.querySelector('[data-testid="tier-card-free_one_time_trial"]');
    expect(free).not.toBeNull();
    const support = within(free as HTMLElement).getByRole('link', { name: 'Ask about your free preview' });
    expect(support).toHaveAttribute('href', '/contact/');
    expect(free!.querySelector('button')).toBeNull();
  });

  test('plan names and prices are preserved verbatim (Stage 1 catalog)', () => {
    // R11 keeps the free entry compact and renders two paid cards per
    // active group. Exercise the real switcher before combining visible
    // copy for the frozen-catalog assertion.
    expect(text).toContain('Free preview');
    expect(text).toContain('Small Pack');
    expect(text).toContain('Family Pack');
    fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
    text = `${text}\n${gatherText(container)}`;
    expect(text).toContain('Starter Monthly');
    expect(text).toContain('Standard Monthly');
    // Stage 1 frozen prices (subscriptions only — packs are one-time).
    expect(text).toContain('$4.99'); // Small Pack
    expect(text).toContain('$14.99'); // Family Pack + Standard Monthly
    expect(text).toContain('$7.99 per month'); // Starter Monthly
    // Pre-R9 legacy prices MUST NOT appear anywhere on /pricing.
    for (const banned of ['$4.99 / mo', '$9.99 / mo', '$19.99 / mo', '$49.99 / year', '$99.99 / year', '$199.99 / year']) {
      expect(text).not.toContain(banned);
    }
    // Pre-R9 legacy CTA labels MUST NOT appear anywhere on /pricing
    // (the bare `Choose Starter` / `Choose Standard` / `Choose Family`
    //  are RETIRED — the Stage 1 catalog uses the `Monthly` / `Pack`
    //  suffix variants). Negative lookahead lets the suffix variants
    // `Choose Starter Monthly` / `Choose Standard Monthly` /
    //  `Choose Family Pack` continue to render.
    expect(text).not.toMatch(/Choose Starter(?! Monthly)/);
    expect(text).not.toMatch(/Choose Standard(?! Monthly)/);
    expect(text).not.toMatch(/Choose Family(?! Pack)/);
    expect(text).not.toContain('Save 17% with annual');
  });

  test('no honest-disable drift: no <button> inside any <a> on /pricing', () => {
    const nested = container.querySelectorAll('a button');
    expect(nested.length).toBe(0);
  });
});

describe('Stage 10-R1 — Contact preserved honesty guards', () => {
  test('Contact page never renders "Thanks — we received your message."', () => {
    const { container } = render(React.createElement(ContactPage));
    const text = gatherText(container);
    expect(text).not.toContain('Thanks — we received your message.');
    expect(container.querySelector('[data-testid="contact-thanks"]')).toBeNull();
  });

  test('Contact page still surfaces topic + deletion context for review', () => {
    const { container } = render(React.createElement(ContactPage));
    const text = gatherText(container);
    expect(text).toContain('Send a message');
    expect(text).toContain('Image attachments are disabled');
    expect(text).toContain('Refund');
  });
});

// Source-level regression guards. These complement the rendered-tree
// tests above so a regression in either source OR rendered output fails
// the same suite.

describe('Stage 10-R1 — Contact/Pricing source-level honesty', () => {
  test('Contact source has no timer-based fake success path', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const here = __dirname;
    const src = await fs.readFile(path.resolve(here, '../src/pages/Contact.tsx'), 'utf8');
    expect(src).not.toMatch(/setTimeout\s*\(/);
    expect(src).not.toMatch(/SUBMIT_STATE\.SUBMITTED/);
  });

  test('Pricing source has no #subscribe- href strings', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const here = __dirname;
    const src = await fs.readFile(path.resolve(here, '../src/pages/Pricing.tsx'), 'utf8');
    expect(src).not.toMatch(/#subscribe-/);
    expect(src).not.toMatch(/href\s*=\s*["'][^"']*#subscribe-/);
  });
});