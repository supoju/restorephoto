import React from 'react';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { PricingPage } from '@/pages/Pricing';
import { FAQ_PRICING, pricingMeta } from '@/lib/page-meta';

afterEach(cleanup);
const paused = { guard_version: 'r10-protective-v1', checkout_paused: true, provider_submit_paused: true };

test('R11 groups compact cards, keeps credit details shared, and uses roving keyboard tabs', async () => {
  const { container } = render(<PricingPage apiFetcher={async () => new Response(JSON.stringify(paused))} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Photo restoration pricing, at a glance');
  expect(screen.getByText('New purchases and restorations are temporarily paused.')).toBeInTheDocument();
  expect(container.querySelectorAll('.pricing-plan')).toHaveLength(2);
  expect(container.querySelector('[data-slug="pack_small"]')).toHaveTextContent('Up to 3 Standard restorations');
  expect(container.querySelector('[data-slug="pack_small"]')).not.toHaveTextContent('15 credits');
  expect(screen.getByText('How credits work')).toBeInTheDocument();
  expect(container.querySelector('.pricing-rules')).toHaveTextContent('15 credits');

  const monthly = screen.getByRole('tab', { name: 'Monthly plans' });
  const oneTime = screen.getByRole('tab', { name: 'One-time packs' });
  oneTime.focus();
  fireEvent.keyDown(oneTime, { key: 'ArrowRight' });
  await waitFor(() => expect(monthly).toHaveAttribute('aria-selected', 'true'));
  await waitFor(() => expect(document.activeElement).toBe(monthly));
  expect(monthly).toHaveAttribute('tabindex', '0');
  expect(oneTime).toHaveAttribute('tabindex', '-1');
  fireEvent.keyDown(monthly, { key: 'Home' });
  await waitFor(() => expect(document.activeElement).toBe(oneTime));
  expect(oneTime).toHaveAttribute('aria-selected', 'true');
  expect(container.querySelectorAll('.pricing-plan')).toHaveLength(2);
  fireEvent.keyDown(oneTime, { key: 'End' });
  await waitFor(() => expect(container.querySelector('[data-slug="sub_starter_monthly"]')).toHaveTextContent('Up to 12 Standard restorations per paid billing period'));
});

test('R11 compact stylesheet preserves visible 44px mobile targets and readable inactive controls', async () => {
  const fs = await import('node:fs/promises');
  const path = await import('node:path');
  const css = await fs.readFile(path.resolve(__dirname, '../public/assets/pricing-r10.css'), 'utf8');
  expect(css).toMatch(/\.pricing-free-entry span \{ color: #b8beb5; \}/);
  expect(css).toMatch(/\.pricing-group-tabs button \{[^}]*min-height: 44px[^}]*color: #f2f0e9/);
  const mobile = css.slice(css.indexOf('@media (max-width: 680px)'));
  for (const selector of ['.pricing-service-status .hero-cta', '.pricing-free-cta', '.pricing-group-tabs button', '.pricing-plan .hero-cta']) {
    expect(mobile).toMatch(new RegExp(`${selector.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[^}]*min-height: 44px`));
  }
});

test.each([[true, false, 'New purchases are temporarily paused.'], [false, true, 'New restorations are temporarily paused.'], [false, false, 'do not confirm that checkout or restoration is available right now']])('R11 preserves read-only service guard state %s/%s', async (checkout, restoration, expected) => {
  const { container } = render(<PricingPage apiFetcher={async () => new Response(JSON.stringify({ ...paused, checkout_paused: checkout, provider_submit_paused: restoration }))} />);
  await waitFor(() => expect(container.querySelector('[data-guard-loaded]')).toHaveAttribute('data-guard-loaded', 'true'));
  expect(screen.getByRole('status')).toHaveTextContent(expected);
  expect(container.querySelectorAll('a[href="/contact/"]')).not.toHaveLength(0);
  expect(container.querySelectorAll('a[href*="stripe"]')).toHaveLength(0);
});

test('R11 visible FAQ and FAQPage schema use the same source', () => {
  const { container } = render(<PricingPage />);
  expect(container.querySelectorAll('.faq-a')).toHaveLength(FAQ_PRICING.length);
  FAQ_PRICING.forEach((entry, index) => expect(container.querySelectorAll('.faq-a')[index]).toHaveTextContent(entry.acceptedAnswer.text));
  expect(JSON.parse(pricingMeta().jsonLd)['@graph'].find((node: any) => node['@type'] === 'FAQPage').mainEntity).toEqual(FAQ_PRICING);
});

test('R11 preserves confirmed-failure, unknown-timeout, historical-rights, and renewal semantics in the shared FAQ source', () => {
  const faq = JSON.stringify(FAQ_PRICING);
  for (const required of [
    'Confirmed failures or safety rejections do not use paid credits or the free preview.',
    'A connection timeout does not confirm failure. Wait for confirmation before starting again.',
    'Existing purchases keep their applicable terms and statutory rights.',
    'Pausing new purchases does not stop existing renewals.',
  ]) expect(faq).toContain(required);
});
