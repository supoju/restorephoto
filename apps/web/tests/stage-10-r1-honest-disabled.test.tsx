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

import { render, screen, within } from '@testing-library/react';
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

  test('Free One-Time Trial card still says Built-in and is non-interactive', () => {
    const free = container.querySelector('.tier-card-free');
    expect(free).not.toBeNull();
    const builtIn = within(free as HTMLElement).getByText(/Built-in/i);
    expect(builtIn.tagName.toLowerCase()).not.toBe('a');
    expect(builtIn.getAttribute('aria-disabled')).toBe('true');
  });

  test('plan names and prices are preserved verbatim', () => {
    expect(text).toContain('Starter');
    expect(text).toContain('Standard');
    expect(text).toContain('Family');
    expect(text).toContain('$4.99 / mo');
    expect(text).toContain('$9.99 / mo');
    expect(text).toContain('$19.99 / mo');
    expect(text).toContain('$49.99 / year');
    expect(text).toContain('$99.99 / year');
    expect(text).toContain('$199.99 / year');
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