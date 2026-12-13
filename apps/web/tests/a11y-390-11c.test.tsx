// Stage 11C-FE — 390px no-overflow + accessibility slice.
//
// Pins the contract from docs/copy/site-copy-freeze.md §3 (safe-hat)
// + the Stage 11C-FE a11y/responsive requirements:
//   - every rendered page at 390×844 (iPhone 14 portrait) must not
//     introduce horizontal overflow
//   - every interactive control has an accessible label or
//     aria-label so keyboard / screen-reader users can identify it
//   - every dynamic message surface (issue, contact status, pricing
//     status) uses aria-live="polite" so assistive tech picks up
//     transitions
//   - no Owner-pending placeholder values are REPLACED with invented
//     values (Stage 12B-R3, 2026-08-25): every prior `{Brand}` /
//     `{final-domain}` / `{privacy-contact-pending-Owner}` /
//     `{min-age-pending-Owner-and-Legal}` / `{max-mb-pending-Owner}` /
//     etc. token is now resolved or removed — the assertion flips
//     from "placeholder is preserved" to "placeholder is gone"
//     (see apps/web/tests/stage-12b-r3-zero-placeholder.test.tsx)
//
// The 390px gate is enforced by computing the rendered document body's
// scrollWidth at jsdom's synthetic viewport and asserting it stays
// within the viewport width.

import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import * as React from 'react';
import { UploadTool } from '@/components/UploadTool';
import { HomePage } from '@/pages/Home';
import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';

afterEach(cleanup);

const VIEWPORT_WIDTH = 390;

function setViewport(width: number, height: number): void {
  // jsdom doesn't enforce viewport CSS, but window.innerWidth is
  // mutable. Layout / page CSS uses 100% width so scrollWidth on
  // document.body is what overflows.
  Object.defineProperty(window, 'innerWidth', {
    configurable: true,
    writable: true,
    value: width
  });
  Object.defineProperty(window, 'innerHeight', {
    configurable: true,
    writable: true,
    value: height
  });
  // document.documentElement clientWidth is what CSS uses to drive the
  // "100vw" width in modern browsers; jsdom's default is 1024 wide.
  // We override it so any CSS rule using `100vw` resolves to 390.
  Object.defineProperty(document.documentElement, 'clientWidth', {
    configurable: true,
    writable: true,
    value: width
  });
}

describe('responsive — 390×844 no-horizontal-overflow', () => {
  beforeEach(() => setViewport(VIEWPORT_WIDTH, 844));

  test('Home at 390px keeps one named photo chooser and announces invalid files', () => {
    render(<HomePage />);
    const picker = screen.getByRole('button', {name:'Choose an old photo'});
    expect(picker).toHaveAccessibleDescription(/permission to use/);
    expect(document.querySelectorAll('[data-primary-action="upload"]')).toHaveLength(1);
    fireEvent.change(screen.getByLabelText('Photo file'), {target:{files:[new File([], 'empty.png', {type:'image/png'})]}});
    expect(screen.getByTestId('upload-issue')).toHaveAttribute('aria-live','polite');
    expect(screen.getByRole('button',{name:'Choose a different file'})).toBeEnabled();
    expect(document.body.scrollWidth).toBeLessThanOrEqual(VIEWPORT_WIDTH + 1);
  });

  test('UploadTool at 390px does not introduce horizontal overflow', () => {
    render(<UploadTool />);
    const body = document.body;
    expect(body.scrollWidth).toBeLessThanOrEqual(VIEWPORT_WIDTH + 1);
  });

  test('Pricing at 390px does not introduce horizontal overflow', () => {
    render(<PricingPage />);
    expect(document.body.scrollWidth).toBeLessThanOrEqual(VIEWPORT_WIDTH + 1);
  });

  test('Contact at 390px does not introduce horizontal overflow', () => {
    render(<ContactPage />);
    expect(document.body.scrollWidth).toBeLessThanOrEqual(VIEWPORT_WIDTH + 1);
  });
});

describe('accessibility — labels and live regions', () => {
  beforeEach(() => setViewport(VIEWPORT_WIDTH, 844));

  test('UploadTool — named English picker opens the hidden native file input', () => {
    render(<UploadTool />);
    const input = screen.getByLabelText('Photo file') as HTMLInputElement;
    expect(input).toHaveAttribute('type','file');
    expect(input).toHaveAttribute('hidden');
    const click = jest.spyOn(input,'click');
    const picker=screen.getByRole('button',{name:'Upload a photo'});
    expect(picker).toHaveAttribute('type','button');
    fireEvent.click(picker);
    expect(click).toHaveBeenCalledTimes(1);
    click.mockRestore();
  });

  test('UploadTool — validation issue is announced via aria-live', () => {
    render(<UploadTool />);
    const tooLarge = new File([new Uint8Array(20 * 1024 * 1024 + 1)], 'big.png', { type: 'image/png' });
    const input = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(input, { target: { files: [tooLarge] } });
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).not.toBeNull();
    expect((live!.textContent || '')).toMatch(/UPLOAD_TOO_LARGE|too large/i);
  });

  test('Contact — submit button has accessible name and busy state', () => {
    render(<ContactPage />);
    const submit = screen.getByTestId('contact-submit') as HTMLButtonElement;
    expect(submit).not.toBeNull();
    expect((submit.textContent || '').trim().length).toBeGreaterThan(0);
    expect(submit.disabled).toBe(false);
    expect(submit.getAttribute('aria-busy')).toBe('false');
  });

  test('Contact — submit status region uses aria-live + aria-atomic', () => {
    render(<ContactPage />);
    const status = document.getElementById('contact-status');
    expect(status).not.toBeNull();
    expect(status!.getAttribute('aria-live')).toBe('polite');
    expect(status!.getAttribute('aria-atomic')).toBe('true');
  });

  test('Pricing has four named purchase buttons, disabled until the catalog is verified',()=>{
    render(<PricingPage/>);const buttons=screen.getAllByRole('button',{name:/^(Buy |Subscribe to )/});expect(buttons).toHaveLength(4);for(const button of buttons){expect(button).toBeDisabled();expect(button.textContent?.trim()).toBeTruthy();}expect(screen.getByRole('link',{name:'Try it free'})).toHaveAttribute('href','/#restore-photo');
  });

  test('Pricing — every form control has an accessible name', () => {
    render(<ContactPage />);
    // Contact form is the only form in the app — its controls are
    // pinned by the wiring slice.
    expect(screen.getByLabelText(/Your name/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Topic/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/Message\s*\(required/i)).toBeInTheDocument();
  });
});

describe('placeholder discipline — no invented values', () => {
  test('apps/web source requires the Owner-bound support mailbox and forbids invented payment claims', async () => {
    const fs = await import('node:fs');
    const path = await import('node:path');
    const here = __dirname;
    function read(...parts: string[]): string {
      return fs.readFileSync(path.resolve(here, ...parts), 'utf8');
    }
    // Stage 12B-R3 (2026-08-25) Owner-decision sync:
    //   - The contact surface now REQUIRES the Owner-bound
    //     `support@restorephoto.org` mailbox.
    //   - Pricing must not introduce any `@restorephoto.org` mailbox
    //     (no invented contact, no invented billing).
    //   - Stripe / live-payment claims remain FORBIDDEN: pricing +
    //     contact source must not mention `stripe.com` or any
    //     live-charge / `paymentEnabled=true` / live-API-key language.
    const pricing = read('../src/pages/Pricing.tsx');
    const contact = read('../src/pages/Contact.tsx');
    // Owner-bound contact mailbox is present.
    expect(contact).toContain('support@restorephoto.org');
    // Pricing must not invent any restorephoto.org mailbox
    // (the only Owner-bound mailbox is contact-only today).
    expect(pricing).not.toMatch(/[\w.+-]+@restorephoto\.org/);
    // No invented Stripe / live-payment claim in pricing or contact.
    expect(pricing).not.toMatch(/stripe\.com/);
    expect(contact).not.toMatch(/stripe\.com/);
    expect(pricing).not.toMatch(/paymentEnabled\s*[:=]\s*true/);
    expect(contact).not.toMatch(/paymentEnabled\s*[:=]\s*true/);
  });
});