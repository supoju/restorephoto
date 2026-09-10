import React from 'react';
import { fireEvent, render, screen, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { PricingPage } from '@/pages/Pricing';
import { ContactPage } from '@/pages/Contact';
import { CookiesPage } from '@/pages/Cookies';
import { FAQ_PRICING, pricingMeta } from '@/lib/page-meta';

const residue = /generation_succeeded|job_id|FIFO|durable|idempoten|Owner G2|smoke-verified|MX\/DKIM|operator Gmail|prd-v7|Data Contract|documented safety controls|execution candidate/i;
afterEach(cleanup);

test.each([PrivacyPage, TermsPage, RefundPage, PricingPage, ContactPage, CookiesPage])('%p renders consumer copy without internal reports or nonexistent account controls', Page => {
  const {container} = render(<Page />);
  expect(container.textContent).not.toMatch(residue);
  expect(container.textContent).not.toMatch(/\/account\b|delete it via|refund automatically|refunded automatically/);
  expect(container.querySelectorAll('h1')).toHaveLength(1);
});

test('current offer catalog and debit semantics stay intact', () => {
  const {container} = render(<PricingPage />);
  const oneTimeText = container.textContent || '';
  expect(oneTimeText).not.toContain('$7.99');
  fireEvent.click(screen.getByRole('tab', { name: 'Monthly plans' }));
  const text = `${oneTimeText}${container.textContent || ''}`;
  for (const label of ['Small Pack', 'Family Pack', 'Starter Monthly', 'Standard Monthly', '$4.99', '$14.99', '$7.99', '15 credits', '75 credits', '60 credits', '250 credits', '5 credits', '365 days', 'paid billing period', 'do not roll over', 'Confirmed failures or safety rejections do not use paid credits.', 'A connection timeout does not confirm failure', 'Downloading the same available result again uses no extra credits.']) expect(text).toContain(label);
  expect(container.querySelectorAll('a.pricing-plan-cta[href="/contact/"]')).toHaveLength(2);
  expect(text).not.toMatch(/10 credits|20 credits|Download HD/);
  const faq = JSON.parse(pricingMeta().jsonLd)['@graph'].find((n: any) => n['@type'] === 'FAQPage');
  expect(faq.mainEntity).toEqual(FAQ_PRICING);
  expect(JSON.stringify(faq)).not.toMatch(residue);
});

test('all prerendered public pages and schema are free of internal language', () => {
  for (const route of ['', 'pricing/', 'about/', 'contact/', 'privacy/', 'terms/', 'refund/', 'cookies/', 'faq/']) {
    const html = readFileSync(resolve(__dirname, '../dist-static', route, 'index.html'), 'utf8');
    const doc = new DOMParser().parseFromString(html, 'text/html');
    expect(doc.body.textContent).not.toMatch(residue);
    expect(doc.querySelectorAll('h1')).toHaveLength(1);
    expect(doc.querySelector('link[rel=canonical]')?.getAttribute('href')).toBe('https://restorephoto.org' + (route ? '/' + route : '/'));
    for(const s of doc.querySelectorAll('script[type="application/ld+json"]')) {
      expect(()=>JSON.parse(s.textContent || '')).not.toThrow();
      expect(s.textContent).not.toMatch(residue);
    }
  }
});

test('active legal input sources are R9 files and hashes track their bytes', () => {
  const root = resolve(__dirname, '../../..');
  const freeze = JSON.parse(readFileSync(resolve(root, 'docs/copy/legal-public-content-freeze.json'), 'utf8'));
  for (const draft of Object.values(freeze.drafts) as any[]) {
    expect(draft.source_path).toMatch(/^docs\/copy\/r9-legal\//);
    expect(createHash('sha256').update(readFileSync(resolve(root, draft.source_path))).digest('hex')).toBe(draft.source_sha256);
  }
});
