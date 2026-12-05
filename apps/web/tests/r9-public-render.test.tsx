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

test('current offers and charging semantics stay intact without tabs or retired offers',()=>{
 const {container}=render(<PricingPage/>);const text=container.textContent||'';for(const label of ['Small','Album','Subscribe to Family','Subscribe to Archive','$2.99','$6.99','$5.99','$9.99','24 credits','64 credits','120 credits','240 credits','12 calendar months','Confirmed failed restorations do not use your allowance'])expect(text).toContain(label);
 expect(container.querySelectorAll('.pricing-simple-card')).toHaveLength(5);expect(text).not.toMatch(/Pro Monthly|Download HD|\$8\.99/);expect(JSON.parse(pricingMeta().jsonLd)['@graph'].find((n:any)=>n['@type']==='FAQPage').mainEntity).toEqual(FAQ_PRICING);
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