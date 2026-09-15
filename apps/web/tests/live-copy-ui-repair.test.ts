import fs from 'node:fs';
import path from 'node:path';

describe('R6 live copy and UI repair regressions', () => {
  const root = path.resolve(__dirname, '../../..');
  const read = (...parts: string[]) => fs.readFileSync(path.join(root, ...parts), 'utf8');

  test('served legal freeze states current payment and processing behavior', () => {
    const freeze = read('docs/copy/legal-public-content-freeze.json');
    const parsed = JSON.parse(freeze) as { drafts: Record<string, { sections: Array<{ blocks: Array<{ text?: string; items?: string[] }> }> }> };
    const publicText = Object.values(parsed.drafts)
      .flatMap((draft) => draft.sections)
      .flatMap((section) => section.blocks)
      .flatMap((block) => [block.text || '', ...(block.items || [])])
      .join('\n');
    expect(publicText).not.toContain('Checkout and restoration are temporarily unavailable while service protections are active');
    expect(publicText).toContain('valid for 12 calendar months from purchase');
    expect(publicText).toContain('proportional refund based on the amount actually paid for that purchase');
    expect(publicText).not.toMatch(/\[DRAFT|GO-LIVE|paid path is not live/i);
    expect(publicText).not.toMatch(/stage-\d|S-\d+|DF-\d+|compliance-contract\.md|data-flow-inventory\.csv|third-party-service-matrix\.csv/);
  });

  test('public UI does not advertise unavailable payment or pending model licensing', () => {
    const pricing = read('apps/web/src/pages/Pricing.tsx');
    const upload = read('apps/web/src/components/UploadTool.tsx');
    const meta = read('apps/web/src/lib/page-meta.ts');
    const combined = `${pricing}\n${upload}\n${meta}`;
    expect(pricing).toContain('usePurchaseAvailability');
    expect(combined).not.toContain('Authenticated users can start live Stripe Checkout');
    expect(read('apps/web/src/lib/pricing-copy.ts')).not.toContain('Checkout and restoration are temporarily unavailable.');
    expect(combined).not.toMatch(/Payment options are not currently available/i);
    expect(upload).toContain('Provider unavailable. The restoration provider is temporarily unavailable;');
  });

  test('mobile shell and legal links have explicit compact hit-area rules', () => {
    const css = read('apps/web/src/styles/app.css');
    expect(css).toContain('min-height: 44px');
    expect(css).toContain('.site-account-note { display: none; }');
    expect(css).toContain('.legal-toc a');
    expect(read('apps/web/src/styles/archival.css')).toContain('max-width: 100%');
  });
});
