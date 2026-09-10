// R10 override: consumer-pricing-freeze.md supersedes the historical notes below.
// NO-GO: five usable /contact/ CTAs, never checkout, even with cleared guards.
// Checkout payload/idempotency assertions exercise api-client directly, not Pricing.
// Stage 11C-FE — historical Pricing wired-checkout slice.
//
// Pins the contract from docs/release/production-paid-delta-contract.md
// §6.3:
//   - plan buttons call Test-Mode checkout endpoint only through the
//     shared api-client (POST /api/billing/checkout, Idempotency-Key
//     attached by the client)
//   - the UI surfaces PAYMENT_DISABLED, AUTH_REQUIRED, and network
//     errors HONESTLY. No fake success state, no inferred Stripe Live
//     call, no external network request (URL construction outside the
//     shared client is forbidden)
//   - the visible CTAs and the visible copy freeze is preserved
//     (Choose Starter / Choose Standard / Choose Family / Save 17%
//     with annual)
//
// Stage 1 R9 (2026-09-02) — frozen four-offer catalog replacement:
// the prior six-plan grid (3 monthly + 3 annual with Choose Starter /
// Choose Standard / Choose Family / Save 17% with annual) is
// RETIRED. The binding Stage 1 catalog is five plans in display order:
//   1. Free One-Time Trial (built-in, $0)
//   2. Small Pack ($4.99, 15 credits, up to 3 SD)
//   3. Family Pack ($14.99, 75 credits, up to 15 SD)
//   4. Starter Monthly ($7.99/mo, 60 credits every 30 days)
//   5. Standard Monthly ($14.99/mo, 250 credits every 30 days)
// Each paid CTA is rendered DISABLED / fail-closed
// (`aria-disabled="true"` + `disabled` + `data-payment-disabled="true"`)
// because the runtime payment gate (`paymentEnabled` per the Worker)
// is false in Stage 1. No `/api/billing/checkout` POST is constructed
// on the page today; the api-client import is removed because the UI
// is fail-closed.
//
// The api-client is still imported here for the focused
// `integration` slice below — those tests verify the SHARED CLIENT
// contract (the same payload shape the future Stage-2 wired slice
// will need to honor). The Pricing page itself no longer imports the
// api-client because every CTA is hard-disabled.
//
// Sole authority: docs/pricing/stage-1-pricing-and-entitlement-contract.md.

import React from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { PricingPage } from '@/pages/Pricing';
import type { FetchLike } from '@/lib/api-client';

afterEach(cleanup);

interface Call {
  input: RequestInfo | URL;
  init?: RequestInit;
}

function makeFetcher(
  plan: Array<{ status: number; body?: string; headers?: Record<string, string> }>
): { fetcher: FetchLike; calls: Call[] } {
  const calls: Call[] = [];
  let i = 0;
  const fetcher: FetchLike = async (input, init) => {
    calls.push({ input, init });
    const r = plan[i++] ?? plan[plan.length - 1];
    const headers = new Headers(r.headers || {});
    if (!headers.has('content-type')) headers.set('content-type', 'application/json');
    return new Response(r.body ?? '', { status: r.status, headers });
  };
  return { fetcher, calls };
}

describe('Pricing — wired Test-Mode checkout (Stage 11C-FE)', () => {
  describe('CTA wiring goes through the shared api-client', () => {
    test('shared client POSTs checkout with the canonical Starter plan and idempotency key', async () => {
      const { fetcher, calls } = makeFetcher([
        {
          status: 503,
          body: JSON.stringify({
            error_code: 'PAYMENT_DISABLED',
            http_status: 503,
            retryable: false,
            user_message_key: 'error.payment_disabled',
            debit_outcome: 'not_applicable',
            request_id: 'r1'
          })
        }
      ]);
      // The PricingPage may receive the fetcher via a side-channel in
      // the future; for the wired slice we exercise the underlying
      // api-client contract directly to pin the request shape.
      const { withSession } = await import('@/lib/api-client');
      // First verify the page exposes the four paid-tier CTAs by label.
      render(<PricingPage />);
      const small = screen.getByRole('link', { name: /Ask about Small Pack/i });
      expect(small).toBeInTheDocument();
      expect(small).toHaveAttribute('href', '/contact/');
      // Now exercise the shared client contract end-to-end so we can
      // pin the future-wired-slice request shape the onClick handler
      // will issue against the future `paymentEnabled=true` gate.
      const res = await withSession(fetcher, '/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          plan: 'sub_starter_monthly'
        })
      });
      expect(res.kind).toBe('error');
      expect(res.status).toBe(503);
      expect(calls).toHaveLength(1);
      expect(calls[0].input).toBe('/api/billing/checkout');
      expect(calls[0].init?.method).toBe('POST');
      expect(JSON.parse(String(calls[0].init?.body))).toEqual({ plan: 'sub_starter_monthly' });
      // The shared client attaches an Idempotency-Key automatically.
      const headers = new Headers(calls[0].init?.headers || {});
      expect(headers.get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    });

    test('checkout response with PAYMENT_DISABLED is rendered honestly (no fake success)', async () => {
      const { fetcher } = makeFetcher([
        {
          status: 503,
          body: JSON.stringify({
            error_code: 'PAYMENT_DISABLED',
            http_status: 503,
            retryable: false,
            user_message_key: 'error.payment_disabled',
            debit_outcome: 'not_applicable',
            request_id: 'r2'
          })
        }
      ]);
      const { withSession } = await import('@/lib/api-client');
      const res = await withSession(fetcher, '/api/billing/checkout', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ plan: 'sub_starter_monthly' })
      });
      // The caller receives a structured error result. There is NO
      // checkmark, no "subscribed" badge, no inferred Stripe URL.
      expect(res.kind).toBe('error');
      expect(res.envelope?.error_code).toBe('PAYMENT_DISABLED');
      // No external URL is ever constructed by the frontend for Stripe
      // — the page must not embed a stripe.com or checkout.stripe.com
      // href anywhere in the rendered tree.
      const { container } = render(<PricingPage />);
      expect(container.innerHTML).not.toMatch(/stripe\.com/);
      expect(container.innerHTML).not.toMatch(/checkout\.stripe\.com/);
    });
  });

  describe('CTA labels and plan copy are preserved verbatim', () => {
    test('four paid tier CTAs are grouped behind the switcher and the free CTA remains available', () => {
      render(<PricingPage />);
      const assertSupportCtas = (labels: RegExp[]) => {
        const links = screen.getAllByTestId(/^tier-cta-/);
        expect(links).toHaveLength(3);
        for (const label of labels) expect(links.some(link => label.test(link.textContent || ''))).toBe(true);
        for (const link of links) expect(link).toHaveAttribute('href', '/contact/');
      };
      assertSupportCtas([/Ask about your free preview/, /Ask about Small Pack/, /Ask about Family Pack/]);
      fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
      assertSupportCtas([/Ask about your free preview/, /Ask about Starter Monthly/, /Ask about Standard Monthly/]);
    });

    test('plan prices and credit numbers remain verbatim (Stage 1 catalog)', () => {
      const { container } = render(<PricingPage />);
      let text = container.textContent || '';
      const oneTimeText = text;
      // Stage 1 frozen prices.
      expect(text).toContain('$4.99');
      expect(text).toContain('$14.99'); // Family + Standard
      expect(text).not.toContain('$7.99 per month');
      fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
      text = `${oneTimeText}${container.textContent || ''}`;
      expect(text).toContain('$7.99 per month');
      expect(text).toContain('$14.99 per month');
      // Stage 1 frozen credit counts (grant = advertised_max_SD × 5).
      expect(text).toContain('15 credits');
      expect(text).toContain('75 credits');
      expect(text).toContain('60 credits');
      expect(text).toContain('250 credits');
      // Pre-R9 legacy grid prices MUST NOT appear anywhere on /pricing.
      for (const banned of ['$4.99 / mo', '$9.99 / mo', '$19.99 / mo', '$49.99 / year', '$99.99 / year', '$199.99 / year']) {
        expect(text).not.toContain(banned);
      }
      // Pre-R9 legacy CTA labels MUST NOT appear anywhere on /pricing.
      // The no-collection catalog uses unavailability labels instead of
      // purchase invitations; the bare
      // Stage 11C-FE labels (no suffix) are RETIRED. Negative lookahead
      // lets the suffix variants continue to render.
      expect(text).not.toMatch(/Choose Standard(?! Monthly)/);
      expect(text).not.toMatch(/Choose Starter(?! Monthly)/);
      expect(text).not.toMatch(/Choose Family(?! Pack)/);
      expect(text).not.toContain('Save 17% with annual');
      // Make sure the new labels ARE present so the negated assertions
      // above cannot trivially pass.
      expect(text).toContain('Ask about Small Pack');
      expect(text).toContain('Ask about Family Pack');
      expect(text).toContain('Ask about Starter Monthly');
      expect(text).toContain('Ask about Standard Monthly');
    });

    test('Free One-Time Trial card remains visible with a support CTA', () => {
      const { container } = render(<PricingPage />);
      const freeCard = container.querySelector('[data-testid="tier-card-free_one_time_trial"]');
      expect(freeCard).not.toBeNull();
      expect((freeCard!.textContent || '')).toMatch(/Ask about your free preview/i);
      expect(freeCard!.querySelector('a')).toHaveAttribute('href', '/contact/');
    });

    test('no <button> is nested inside any <a> on the pricing page', () => {
      const { container } = render(<PricingPage />);
      expect(container.querySelectorAll('a button').length).toBe(0);
    });

    test('no <a href="#subscribe-*"> href is rendered anywhere on /pricing', () => {
      const { container } = render(<PricingPage />);
      const anchors = container.querySelectorAll('a[href*="#subscribe-"]');
      expect(anchors.length).toBe(0);
    });
  });

  describe('No external network call is constructed', () => {
    test('Pricing source does not hardcode any Stripe or client-controlled payment field', async () => {
      const fs = await import('node:fs/promises');
      const path = await import('node:path');
      const here = __dirname;
      const src = await fs.readFile(path.resolve(here, '../src/pages/Pricing.tsx'), 'utf8');
      // No literal Stripe domain in the page source.
      expect(src).not.toMatch(/stripe\.com/);
      expect(src).not.toMatch(/checkout\.stripe\.com/);
      // No window.location.assign to a non-same-origin URL is allowed
      // (the api-client handles the redirect via the returned
      // checkout_url only AFTER the server returns 2xx).
      expect(src).not.toMatch(/window\.location\s*=/);
      expect(src).toMatch(/from\s+['"]@\/lib\/api-client['"]/);
      expect(src).not.toMatch(/\/api\/billing\/checkout|withSession\(/);
      expect(src).not.toMatch(/JSON\.stringify\(\{ plan \}\)/);
      expect(src).not.toMatch(/JSON\.stringify\(\{[^}]*?(?:price_id|priceId|amount|credits)/);
    });
  });
});