import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';
import { Header } from '@/components/Header';
import { FAQ_PRICING } from '@/lib/page-meta';
import type { FetchLike } from '@/lib/api-client';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');

function errorEnvelope(error_code: string): string {
  return JSON.stringify({
    error_code,
    http_status: error_code === 'AUTH_REQUIRED' ? 401 : 503,
    retryable: false,
    user_message_key: `error.${error_code.toLowerCase()}`,
    debit_outcome: 'not_applicable',
    request_id: `g3-${error_code.toLowerCase()}`
  });
}

describe('FPR G3 operational checkout UI', () => {
  test('all twelve R11 pricing FAQs stay single-sourced for visible copy and schema', () => {
    expect(FAQ_PRICING).toHaveLength(12);
    const { container } = render(<PricingPage />);
    const visible = Array.from(container.querySelectorAll('.faq-item')).map(item => ({
      name: item.querySelector('summary')?.textContent,
      answer: item.querySelector('.faq-a')?.textContent
    }));
    expect(visible).toEqual(FAQ_PRICING.map((q: typeof FAQ_PRICING[number]) => ({ name: q.name, answer: q.acceptedAnswer.text })));
  });
  test.each([true, false, null])('five support CTAs never POST even when guard flags are %s', async paused => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (input, init) => {
      calls.push({ input, init });
      return new Response(JSON.stringify({ guard_version: 'r10-protective-v1', checkout_paused: paused, provider_submit_paused: paused }), { status: 200 });
    };
    render(<PricingPage apiFetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveAttribute('data-guard-loaded', 'true'));
    const assertSupportLinks = () => {
      const links = screen.getAllByTestId(/^tier-cta-/);
      expect(links).toHaveLength(3);
      for (const link of links) {
        expect(link.tagName).toBe('A');
        expect(link).toHaveAttribute('href', '/contact/');
        link.addEventListener('click', event => event.preventDefault());
        fireEvent.click(link);
      }
    };
    assertSupportLinks();
    fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
    assertSupportLinks();
    expect(calls.map(call => [call.input, call.init?.method])).toEqual([['/api/safety-status', 'GET']]);
    expect(screen.getByRole('status')).toHaveTextContent(paused ? 'New purchases and restorations are temporarily paused.' : 'The prices and allowances below do not confirm that checkout or restoration is available right now');
  });
  test('shared client posts only the canonical plan with an Idempotency-Key', async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (input, init) => {
      calls.push({ input, init });
      return new Response(errorEnvelope('PAYMENT_DISABLED'), { status: 503 });
    };

    const { withSession } = await import('@/lib/api-client');
    const result = await withSession(fetcher, '/api/billing/checkout', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ plan: 'pack_small' })
    });
    expect(result.kind).toBe('error');
    expect(result.envelope?.error_code).toBe('PAYMENT_DISABLED');
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].input).toBe('/api/billing/checkout');
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.body).toBe(JSON.stringify({ plan: 'pack_small' }));
    const headers = new Headers(calls[0].init?.headers);
    expect(headers.get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    expect(result.status).toBe(503);
  });

  test.each([
    ['AUTH_REQUIRED', 'Please sign in before starting checkout.'],
    ['PAYMENT_PROVIDER_ERROR', 'The payment provider could not start checkout.'],
    ['PROVIDER_UNAVAILABLE', 'The payment service is unavailable right now.']
  ])('preserves %s as a structured client error, not a successful purchase', async (errorCode) => {
    const fetcher: FetchLike = async () => new Response(errorEnvelope(errorCode), { status: 503 });
    const { withSession } = await import('@/lib/api-client');
    const result = await withSession(fetcher, '/api/billing/checkout', { method: 'POST', body: JSON.stringify({ plan: 'pack_small' }) });
    expect(result.kind).toBe('error');
    expect(result.envelope?.error_code).toBe(errorCode);
    render(<PricingPage apiFetcher={fetcher} />);
    await waitFor(() => expect(screen.getByRole('status')).toHaveAttribute('data-guard-loaded', 'true'));
    expect(screen.getByRole('status')).toHaveTextContent('The prices and allowances below do not confirm that checkout or restoration is available right now');
    expect(document.body).not.toHaveTextContent('No payment was completed');
  });

  test('four-offer checkout UI has no client-controlled price, amount, credit, or Stripe Price ID field', () => {
    const source = readFileSync(resolve(REPO_ROOT, 'apps/web/src/pages/Pricing.tsx'), 'utf8');
    expect(source).not.toMatch(/withSession\(|\/api\/billing\/checkout/);
    expect(source).not.toMatch(/JSON\.stringify\(\{[^}]*?(?:price_id|priceId|amount|credits)/);
    const { container } = render(<PricingPage />);
    expect(container.querySelectorAll('a[data-testid^="tier-cta-"][href="/contact/"]')).toHaveLength(3);
    fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
    expect(container.querySelectorAll('a[data-testid^="tier-cta-"][href="/contact/"]')).toHaveLength(3);
    expect(container.querySelectorAll('button[data-testid^="tier-cta-"]')).toHaveLength(0);
    expect(container.querySelector('[data-slug="sub_starter_annual"]')).toBeNull();
  });

  test('Google UI presents one standard provider CTA without internal linking-policy copy', () => {
    const { container } = render(<Header currentPath="/" />);
    expect(screen.getByTestId('google-sign-in')).toHaveAccessibleName('Sign in with Google');
    expect(container.textContent).not.toMatch(/provider subject|automatically merge accounts|account merge/i);
  });

  test('Contact and serialized pricing FAQ use bounded checkout-request copy without retired unavailable-payment claims', () => {
    const { container } = render(<ContactPage />);
    const contactText = container.textContent || '';
    const pricingFaqJson = JSON.stringify(FAQ_PRICING);
    const retiredClaims = [
      'Payments are not currently enabled',
      'No checkout or payment link is available today',
      'planned and frozen catalog'
    ];

    expect(container.querySelector('a[href="/pricing/"]')).not.toBeNull();
    expect(contactText).toContain('payment reference, not card details');
    expect(pricingFaqJson).toContain('Returning to this page does not by itself confirm payment or credits');
    expect(pricingFaqJson).toContain('Leaving checkout does not prove that no payment was completed');
    expect(pricingFaqJson).toContain('Pausing new purchases does not stop existing renewals');
    expect(pricingFaqJson).not.toContain('Authenticated users can start live Stripe Checkout');
    for (const retiredClaim of retiredClaims) {
      expect(contactText).not.toContain(retiredClaim);
      expect(pricingFaqJson).not.toContain(retiredClaim);
    }
  });
});
