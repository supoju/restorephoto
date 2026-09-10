import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import { CATALOG_TIERS, FREE_PREVIEW } from '@/lib/pricing-copy';
import { PricingPage } from '@/pages/Pricing';

test('R11 preserves the four Worker plan keys, prices and credit grants', () => {
  expect(CATALOG_TIERS.map(({ slug, priceLabel, creditsLabel }) => ({ slug, priceLabel, creditsLabel }))).toEqual([
    { slug: 'pack_small', priceLabel: '$4.99 one-time', creditsLabel: '15 credits' },
    { slug: 'pack_family', priceLabel: '$14.99 one-time', creditsLabel: '75 credits' },
    { slug: 'sub_starter_monthly', priceLabel: '$7.99 per month', creditsLabel: '60 credits per paid billing period' },
    { slug: 'sub_standard_monthly', priceLabel: '$14.99 per month', creditsLabel: '250 credits per paid billing period' },
  ]);
  expect(FREE_PREVIEW.slug).toBe('free_one_time_trial');
});

test('R11 shows free plus two cards at a time and every visible CTA is support-only', () => {
  const { container } = render(<PricingPage />);
  expect(container.querySelector('[data-testid="tier-card-free_one_time_trial"]')).toHaveTextContent('Free preview');
  expect(container.querySelectorAll('.pricing-plan')).toHaveLength(2);
  expect(container.querySelectorAll('a.pricing-plan-cta[href="/contact/"]')).toHaveLength(2);
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
  expect(container.querySelectorAll('.pricing-plan')).toHaveLength(2);
  expect(container.querySelector('[data-slug="sub_standard_monthly"]')).not.toBeNull();
  expect(container.innerHTML).not.toMatch(/stripe\.com|checkout\.stripe\.com|\/api\/billing\/checkout/);
});