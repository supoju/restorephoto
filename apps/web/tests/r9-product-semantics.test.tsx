// R9 Owner reset supersedes historical design/copy repetition requirements.
import React from 'react';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import '@testing-library/jest-dom';
import { HomePage } from '@/pages/Home';
import { AboutPage } from '@/pages/About';
import { PrivacyPage } from '@/pages/Privacy';
import { Footer } from '@/components/Footer';
import { FAQ_HOME, homeMeta } from '@/lib/page-meta';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { createHash } from 'node:crypto';

afterEach(cleanup);

test('hero and gallery expose three truthful paired comparisons with in-image controls', () => {
  const { container } = render(<HomePage />);
  const input = container.querySelector('input[type=file]')!;
  const image = screen.getAllByRole('img', { name: /Before:/ })[0];
  expect(input.compareDocumentPosition(image) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(image).toHaveAttribute('src', '/assets/old-photo-western/garden-family/before-960.webp');
  expect(container.querySelector('figcaption')).toHaveTextContent('actual AI restoration of this input');
  expect(container.querySelector('figcaption')).toHaveTextContent('Not a customer photo');
  expect(container.querySelectorAll('img')).toHaveLength(6);
  expect(screen.getAllByRole('img', { name: /After:/ })[0]).toHaveAttribute('src', '/assets/old-photo-western/garden-family/after-960.webp');
  for(let i=0;i<5;i++) fireEvent.keyDown(screen.getAllByRole('slider')[0], {key:'ArrowRight'});
  expect(container.querySelector('.r9-comparison-after')).toHaveStyle({clipPath:'inset(0 0 0 75%)'});
  expect(container.innerHTML).not.toMatch(/cottage|before-simulated-degraded|identity-tiers|capability-preview/);
  expect(container.textContent).not.toMatch(/planned|coming after launch|Balanced|Creative/);
});

test('visible synthetic portrait has the ledger input hash, never the fabricated degradation', () => {
  const root = resolve(__dirname, '../../..');
  const ledger = JSON.parse(readFileSync(resolve(root, 'docs/design/hero-restore-v2-provenance.json'), 'utf8'));
  const bytes = readFileSync(resolve(root, ledger.before_normalized.path));
  expect(createHash('sha256').update(bytes).digest('hex')).toBe(ledger.before_normalized.sha256);
  expect(createHash('sha256').update(readFileSync(resolve(root, ledger.output.path))).digest('hex')).toBe(ledger.output.sha256);
});

test('rights notice is unique; selecting never uploads and the runtime guard remains fail-closed', () => {
  const originalFetch=globalThis.fetch;
  const fetcher=jest.fn((_url: RequestInfo | URL, _init?: RequestInit) => new Promise<Response>(()=>{}));
  globalThis.fetch=fetcher;
  try {
    const { container } = render(<HomePage />);
    expect(container.textContent?.match(/I confirm I have the right to upload and process this image\./g)).toHaveLength(1);
    expect(screen.queryByRole('checkbox')).toBeNull();
    const input=screen.getByLabelText('Photo file');
    expect(input).toHaveAttribute('hidden');
    fireEvent.change(input, { target: { files: [new File(['test fixture'], 'fictional.png', {type:'image/png'})] } });
    const submit=screen.getByRole('button', { name: 'Restore this photo' });
    expect(submit).toBeDisabled();
    expect(document.getElementById(submit.getAttribute('aria-describedby')!)).toHaveTextContent('I confirm I have the right to upload and process this image.');
    // The declaration is not a bypass for a missing runtime authorization.
    fireEvent.submit(input.closest('form')!);
    expect(fetcher.mock.calls.every(([url])=>!String(url).startsWith('/api/uploads'))).toBe(true);
    expect(screen.queryByText('Please try again shortly or contact support.')).toBeNull();
    expect(container.textContent).toMatch(/AI restoration may reconstruct missing details/);
    expect(container.textContent).not.toMatch(/Not for ID, legal, immigration, or forensic use/);
    expect(container.querySelector('.archival-hero-cta')).toHaveAttribute('type', 'button');
  } finally { globalThis.fetch=originalFetch; }
});

test('FAQ schema and visible answers are identical and do not advertise absent controls', () => {
  const { container } = render(<HomePage />);
  const schema = JSON.parse(homeMeta().jsonLd)['@graph'].find((n: any) => n['@type'] === 'FAQPage');
  expect(schema.mainEntity).toEqual(FAQ_HOME);
  for(const q of FAQ_HOME) expect(container.textContent).toContain(q.acceptedAnswer.text);
  expect(JSON.stringify(FAQ_HOME)).not.toMatch(/planned|different strength tier|outputs in the same color mode|No\. We do not use.*third-party/);
});

test('privacy distinguishes scheduled storage cleanup from third-party policy and account deletion', () => {
  const { container } = render(<PrivacyPage />);
  const text = container.textContent || '';
  expect(text).toContain('photo-access deadline 24 hours after the original upload is first accepted');
  expect(text).toContain('deletion can occur later');
  expect(text).toContain('do not promise that every provider excludes every training use');
  expect(text).not.toMatch(/every data category below is 24 hours|deletion is immediate on request|train our or any third party/);
});

test('About and crawler text use current five-offer facts; footer does not duplicate risk notice', () => {
  const { container } = render(<><AboutPage /><Footer /></>);
  expect(container.textContent).not.toContain('800 credits');
  expect(container.querySelector('[aria-labelledby="about-plans-h2"] a')).toHaveAttribute('href','/pricing/');
  expect(container.querySelector('.site-footer-safehat')).toBeNull();
  const llms = readFileSync(resolve(__dirname, '../public/llms.txt'), 'utf8');
  expect(llms).toContain('Monthly Family'); expect(llms).not.toContain('Pro Monthly');
  expect(llms).toContain('Small');
  expect(llms).not.toMatch(/Monthly plans start at \$4\.99|or any\s+third-party AI model/);
});