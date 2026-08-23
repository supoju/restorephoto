// Stage 10-R1 — Repair dishonest private-preview surfaces.
//
// Contract (see docs/implementation/frontend/stage-10-r1-honest-disabled-surfaces-evidence.md):
//   Pricing:
//     - no `href` anywhere in the rendered pricing page may contain `#subscribe-`
//     - the six paid CTA controls must be non-interactive HTML elements
//       (no <a>, must be buttons or spans, disabled / aria-disabled),
//       must keep the accepted visible CTA labels
//       ("Choose Starter" / "Choose Standard" / "Choose Family" /
//        "Save 17% with annual")
//     - a visible notice must appear on the pricing page saying
//       paid checkout is not enabled in this private preview
//     - the Free One-Time Trial card stays non-interactive ("Built-in")
//
//   Contact:
//     - a visible notice must say the form is not connected in the
//       private preview and no message will be sent
//     - form fields and submit must be non-actionable in this
//       private preview (no reachable path to the submitted/success
//       state)
//     - rendered Contact must NEVER display
//       "Thanks — we received your message."
//     - there must be no setTimeout / fake-network-success path
//
//   Negative contract (must NOT regress):
//     - Free One-Time Trial card still says "Built-in"
//     - Pricing plan names and prices unchanged
//     - Contact visible fields still rendered (name / email / topic /
//       message / confirm) so the surface is reviewable; they are just
//       non-actionable.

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

describe('Stage 10-R1 — Pricing disabled-checkout honesty', () => {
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
    // Belt-and-suspenders: also scan textContent for any drift
    expect(text).not.toMatch(/#subscribe-/);
  });

  test('six paid tier CTAs are buttons (not <a>) and disabled / aria-disabled', () => {
    const REQUIRED_LABELS = [
      'Choose Starter',
      'Choose Standard',
      'Choose Family',
      'Save 17% with annual' // 3x annual tiers
    ];
    const allButtons = Array.from(container.querySelectorAll('button'));
    const tierButtons = allButtons.filter((b) =>
      REQUIRED_LABELS.includes((b.textContent || '').trim())
    );
    // 3 monthly + 3 annual = 6 controls
    expect(tierButtons.length).toBe(6);
    for (const btn of tierButtons) {
      expect(btn.tagName.toLowerCase()).toBe('button');
      expect((btn as HTMLButtonElement).disabled).toBe(true);
      expect(btn.getAttribute('aria-disabled')).toBe('true');
      expect(btn.getAttribute('type')).toBe('button');
      // Must NOT be wrapped in an <a> that would still be clickable
      let parent = btn.parentElement;
      while (parent && parent !== container) {
        expect(parent.tagName.toLowerCase()).not.toBe('a');
        parent = parent.parentElement;
      }
    }
  });

  test('visible paid-checkout-disabled notice is present on the pricing page', () => {
    const notice = container.querySelector('[data-testid="pricing-checkout-notice"]');
    expect(notice).not.toBeNull();
    const noticeText = (notice!.textContent || '').toLowerCase();
    expect(noticeText).toMatch(/paid/);
    expect(noticeText).toMatch(/not\s+(enabled|connected|live|available)/);
    // Must be visible text, not title-only
    expect((notice!.textContent || '').trim().length).toBeGreaterThan(20);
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

describe('Stage 10-R1 — Contact disconnected-form honesty', () => {
  let container: HTMLElement;
  let text: string;

  beforeEach(() => {
    const rendered = render(React.createElement(ContactPage));
    container = rendered.container;
    text = gatherText(container);
  });

  test('visible disconnected-form notice says no message will be sent', () => {
    const notice = container.querySelector('[data-testid="contact-disconnected-notice"]');
    expect(notice).not.toBeNull();
    const noticeText = (notice!.textContent || '').toLowerCase();
    expect(noticeText).toMatch(/not\s+connected|not\s+wired|not\s+available/);
    expect(noticeText).toMatch(/not\s+(connected|available|live|enabled|wired)/);
    expect(noticeText).toMatch(/no\s+message|no\s+email|no\s+submission/);
  });

  test('Contact never renders "Thanks — we received your message."', () => {
    expect(text).not.toContain('Thanks — we received your message.');
    expect(container.querySelector('[data-testid="contact-thanks"]')).toBeNull();
  });

  test('Contact form fields are visible but disabled so submission is not reachable', () => {
    const email = screen.getByLabelText(/email/i) as HTMLInputElement;
    const message = screen.getByLabelText(/message \(required/i) as HTMLTextAreaElement;
    const name = screen.getByLabelText(/your name/i) as HTMLInputElement;
    expect(email.disabled).toBe(true);
    expect(message.disabled).toBe(true);
    expect(name.disabled).toBe(true);
    // Submit button exists but must be disabled (fieldset disabled cascades
    // to all descendants, including <button type="submit">).
    const submitBtn = container.querySelector(
      'form.contact-form button[type="submit"]'
    ) as HTMLButtonElement | null;
    expect(submitBtn).not.toBeNull();
    expect(submitBtn!.disabled).toBe(true);
    expect(submitBtn!.getAttribute('aria-disabled')).not.toBe('false');
  });

  test('Contact form is wrapped in a <fieldset disabled> or all controls disabled', () => {
    // The <fieldset disabled> wraps the whole form group; that cascades
    // the disabled state to every nested control, so submission is not
    // reachable in this private preview.
    const fieldset = container.querySelector('form.contact-form fieldset[disabled]');
    expect(fieldset).not.toBeNull();
    const form = container.querySelector('form.contact-form');
    const inside = form!.querySelectorAll<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement | HTMLButtonElement>(
      'input, textarea, select, button'
    );
    expect(inside.length).toBeGreaterThan(0);
    const allDisabled = Array.from(inside).every((el) => el.disabled === true);
    expect(allDisabled).toBe(true);
  });

  test('Contact has no reachable submitted-state code path', () => {
    // The fieldset-disabled cascade means no submit button inside the form
    // can be activated. The submit button has no own `disabled` attribute,
    // but it inherits `disabled === true` from the parent fieldset.
    const submitBtn = container.querySelector(
      'form.contact-form button[type="submit"]'
    ) as HTMLButtonElement | null;
    expect(submitBtn).not.toBeNull();
    expect(submitBtn!.disabled).toBe(true);
    // No "Thanks" node anywhere in the rendered tree.
    expect(container.querySelector('[data-testid="contact-thanks"]')).toBeNull();
  });

  test('Contact page text still surfaces topic + deletion context for review', () => {
    expect(text).toContain('Send a message');
    // Frozen contract bullets remain visible
    expect(text).toContain('Image attachments are disabled');
    expect(text).toContain('Refund');
  });
});

// Resolve project root from jest's rootDir (set to apps/web) — use async
// dynamic imports inside each test so we avoid `import.meta` and bare
// `require()` in an ESM context.
describe('Stage 10-R1 — Contact source-level honesty', () => {
  test('Contact source no longer contains a timer-based fake success path', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    // __dirname is injected by babel-preset-env for commonjs-ish jest runtime
    const here = __dirname;
    const src = await fs.readFile(path.resolve(here, '../src/pages/Contact.tsx'), 'utf8');
    expect(src).not.toMatch(/setTimeout\s*\(/);
    // Must not reference the submitted/fake-success SUBMIT_STATE branch
    expect(src).not.toMatch(/SUBMIT_STATE\.SUBMITTED/);
    // Must not import a fake "we received your message" string
    expect(src).not.toMatch(/Thanks\s+[—-]\s+we received your message/);
  });

  test('Pricing source has no remaining #subscribe- href strings', async () => {
    const fs = await import('node:fs/promises');
    const path = await import('node:path');
    const here = __dirname;
    const src = await fs.readFile(path.resolve(here, '../src/pages/Pricing.tsx'), 'utf8');
    expect(src).not.toMatch(/#subscribe-/);
    // No dead paid-CTA anchor tags
    expect(src).not.toMatch(/href\s*=\s*["'][^"']*#subscribe-/);
  });
});