import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const WEB = join(process.cwd());
const home = () => readFileSync(join(WEB, 'src/pages/Home.tsx'), 'utf8');
const css = () => readFileSync(join(WEB, 'src/styles/archival.css'), 'utf8');

describe('Home fold and image-performance contract', () => {
  test('places a visible primary jump CTA before the comparison/upload area', () => {
    const source = home();
    const heroIndex = source.indexOf('className="archival-hero growth-home-hero"');
    const ctaIndex = source.indexOf('data-primary-action="upload"');
    const uploadIndex = source.indexOf('id="restore-photo"');
    expect(heroIndex).toBeGreaterThanOrEqual(0);
    expect(ctaIndex).toBeGreaterThan(heroIndex);
    expect(uploadIndex).toBeGreaterThan(ctaIndex);
  });

  test('loads the true portrait input and output without fabricated degradation', () => {
    const source = readFileSync(join(WEB, 'src/lib/restoration-examples.ts'), 'utf8');
    expect(source).toContain("base:'/assets/hero-restore-v2/r9-'");
    expect(source).toContain('r9-before-960.webp');
    expect(source).toContain('r9-after-960.webp');
    expect(source).not.toContain('before-simulated-degraded');
    expect(source).not.toContain('<ArchivalHeroSlider');
  });

  test('keeps comparison media visually compact without shrinking the 44px slider handle', () => {
    const source = css();
    expect(source).toContain('grid-template-columns: minmax(0, 1fr) minmax(0, 1fr)');
    expect(source).toMatch(/\.photo-divider-handle\s*\{[^}]*width:\s*48px/s);
  });

  test('optimized critical WebP assets are materially smaller than their PNG fallbacks', () => {
    const assetDir = join(WEB, 'public/assets/hero-restore-v2');
    for (const [webp, png] of [
      ['r9-after-960.webp', 'after-fal-codeformer.png'],
      ['r9-before-960.webp', 'before-chatgpt-blurry.png'],
    ]) {
      expect(statSync(join(assetDir, webp)).size).toBeLessThan(statSync(join(assetDir, png)).size);
    }
  });
});
