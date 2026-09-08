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
  test('a paid CTA posts only the server-owned plan slug to the same-origin checkout path', async () => {
    const calls: Array<{ input: RequestInfo | URL; init?: RequestInit }> = [];
    const fetcher: FetchLike = async (input, init) => {
      calls.push({ input, init });
      return new Response(errorEnvelope('PAYMENT_DISABLED'), { status: 503 });
    };

    render(<PricingPage apiFetcher={fetcher} />);
    fireEvent.click(screen.getByRole('button', { name: /continue with small pack/i }));

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(calls[0].input).toBe('/api/billing/checkout');
    expect(calls[0].init?.method).toBe('POST');
    expect(calls[0].init?.body).toBe(JSON.stringify({ plan: 'pack_small' }));
    const headers = new Headers(calls[0].init?.headers);
    expect(headers.get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Payments are unavailable right now'));
  });

  test.each([
    ['AUTH_REQUIRED', 'Please sign in before starting checkout.'],
    ['PAYMENT_PROVIDER_ERROR', 'The payment provider could not start checkout.'],
    ['PROVIDER_UNAVAILABLE', 'The payment service is unavailable right now.']
  ])('renders %s as an honest checkout error', async (errorCode, message) => {
    const fetcher: FetchLike = async () => new Response(errorEnvelope(errorCode), { status: 503 });
    render(<PricingPage apiFetcher={fetcher} />);
    fireEvent.click(screen.getByRole('button', { name: /continue with small pack/i }));
    await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent(message));
  });

  test('four-offer checkout UI has no client-controlled price, amount, credit, or Stripe Price ID field', () => {
    const source = readFileSync(resolve(REPO_ROOT, 'apps/web/src/pages/Pricing.tsx'), 'utf8');
    expect(source).toContain('body: JSON.stringify({ plan })');
    expect(source).not.toMatch(/JSON\.stringify\(\{[^}]*?(?:price_id|priceId|amount|credits)/);
    const { container } = render(<PricingPage />);
    expect(container.querySelectorAll('button[data-testid^="tier-cta-"]')).toHaveLength(4);
    expect(container.querySelector('[data-slug="sub_starter_annual"]')).toBeNull();
  });

  test('Google UI says sign in and states provider-subject linking without an account-merge claim', () => {
    const { container } = render(<Header currentPath="/" />);
    expect(container.textContent).toContain('Sign in with Google');
    expect(container.textContent).toContain('Google provider subject');
    expect(container.textContent).toContain('not automatically merge accounts');
    expect(container.textContent).not.toMatch(/merge your accounts|account merge/i);
    expect(container.querySelector('[data-testid="google-sign-in"]')).not.toBeNull();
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

    expect(contactText).toContain('Authenticated users can start live Stripe Checkout');
    expect(contactText).toContain('Server availability is confirmed at request time');
    expect(contactText).toContain('checkout may fail or be unavailable');
    expect(pricingFaqJson).toContain('Authenticated users can start live Stripe Checkout');
    expect(pricingFaqJson).toContain('Server availability is confirmed at request time');
    expect(pricingFaqJson).toContain('checkout may fail or be unavailable');
    for (const retiredClaim of retiredClaims) {
      expect(contactText).not.toContain(retiredClaim);
      expect(pricingFaqJson).not.toContain(retiredClaim);
    }
  });
});
