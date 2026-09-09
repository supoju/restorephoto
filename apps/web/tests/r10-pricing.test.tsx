import React from 'react';
import { render, screen, cleanup, waitFor } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { PricingPage } from '@/pages/Pricing';
import { FAQ_PRICING, pricingMeta } from '@/lib/page-meta';

afterEach(cleanup);
const guard = { guard_version: 'r10-protective-v1', checkout_paused: true, provider_submit_paused: true, existing_requests: 'read_only_reconcile', maintenance_started_at: null, automatic_renewals_changed: false };
test.each([[true, true], [true, false], [false, true], [false, false]])('independent maintenance %s/%s never reopens sales', async (checkout, submit) => {
  const calls: string[] = [];
  const { container } = render(<PricingPage apiFetcher={async (url, init) => {
    calls.push(String(url));
    expect(init?.credentials).toBe('omit');
    expect(init?.cache).toBe('no-store');
    return new Response(JSON.stringify({ ...guard, checkout_paused: checkout, provider_submit_paused: submit }));
  }} />);
  await waitFor(() => expect(calls).toEqual(['/api/safety-status']));
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(!!screen.queryByText(/New purchases are temporarily/)).toBe(checkout);
  expect(!!screen.queryByText(/New restorations are temporarily/)).toBe(submit);
  expect(screen.queryByRole('button', { name: /Continue with/ })).toBeNull();
  expect(container.textContent).not.toMatch(/This maintenance does not change/);
});
test.each([{}, { ...guard, guard_version: 'future' }, { ...guard, checkout_paused: 'true' }, { ...guard, provider_submit_paused: null }])('malformed protection stays unknown', async body => {
  const { container } = render(<PricingPage apiFetcher={async () => new Response(JSON.stringify(body))} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  await waitFor(() => expect(screen.getByText(/Contact support for help with purchases/)).toBeInTheDocument());
  expect(screen.queryByText(/New purchases are temporarily/)).toBeNull();
  expect(screen.queryByText(/New restorations are temporarily/)).toBeNull();
});
test.each(['success', 'cancel'])('checkout return %s is not payment confirmation', async value => {
  window.history.replaceState({}, '', '/pricing/?checkout=' + value);
  const { container } = render(<PricingPage apiFetcher={async () => { throw Error('offline'); }} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(screen.getByTestId('checkout-status')).toHaveTextContent(value === 'success' ? 'cannot yet confirm your payment or credits' : 'If you are unsure whether a payment completed');
  window.history.replaceState({}, '', '/');
});
const freeze = readFileSync('../../docs/copy/r10-consumer-pricing-freeze.md', 'utf8');
test.each(['http-error', 'invalid-json', 'network-error'])('status %s cannot assert maintenance or reopen sales', async mode => {
  const { container } = render(<PricingPage apiFetcher={async () => {
    if (mode === 'network-error') throw Error('offline');
    if (mode === 'invalid-json') return new Response('not json');
    return new Response(JSON.stringify(guard), { status: 503 });
  }} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(screen.getByText(/Contact support for help with purchases/)).toBeInTheDocument();
  expect(screen.queryByText(/New purchases are temporarily/)).toBeNull();
  expect(screen.queryByText(/New restorations are temporarily/)).toBeNull();
  expect(container.querySelectorAll('.pricing-plan-cta[href="/contact/"]')).toHaveLength(5);
});
test('renders all five complete frozen cards, contact CTAs and all twelve identical FAQ answers', async () => {
  const { container } = render(<PricingPage apiFetcher={async () => { throw Error('offline'); }} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Photo restoration plans, explained');
  const sections = freeze.split(/### 3\.\d /).slice(1, 6);
  const cards = container.querySelectorAll('article[data-slug]');
  expect(cards).toHaveLength(5);
  sections.forEach((section, i) => {
    const paragraphs = section.split('\n').filter(line => line.startsWith('> ')).map(line => line.slice(2).replace(/\*\*/g, ''));
    for (const text of paragraphs) expect(cards[i]).toHaveTextContent(text);
    expect(cards[i].querySelector('a[href="/contact/"]')).not.toBeNull();
  });
  const questions = [...freeze.matchAll(/### Q\d+\. (.*)\n> (.*)/g)];
  expect(FAQ_PRICING).toHaveLength(12);
  questions.forEach(([_, name, text], i) => {
    expect(FAQ_PRICING[i]).toEqual({ '@type': 'Question', name, acceptedAnswer: { '@type': 'Answer', text } });
    expect(container.querySelectorAll('.faq-a')[i]).toHaveTextContent(text);
  });
  expect(JSON.parse(pricingMeta().jsonLd)['@graph'].find((node: any) => node['@type'] === 'FAQPage').mainEntity).toEqual(FAQ_PRICING);
  expect(container.textContent).not.toMatch(/watermark|1024|30 days|12 months|\/ IP \/|Compare before/);
  expect(screen.queryByRole('button', { name: /Continue with/ })).toBeNull();
});
