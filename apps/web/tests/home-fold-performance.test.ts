import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const WEB = join(process.cwd());
const home = () => readFileSync(join(WEB, 'src/pages/Home.tsx'), 'utf8');
const css = () => readFileSync(join(WEB, 'src/styles/archival.css'), 'utf8');

describe('Home fold and image-performance contract', () => {
  test('places a visible primary jump CTA before the comparison/upload area', () => {
    const source = home();
    const heroIndex = source.indexOf('className="archival-hero"');
    const ctaIndex = source.indexOf('href="#restore-photo"');
    const uploadIndex = source.indexOf('id="restore-photo"');
    expect(heroIndex).toBeGreaterThanOrEqual(0);
    expect(ctaIndex).toBeGreaterThan(heroIndex);
    expect(uploadIndex).toBeGreaterThan(ctaIndex);
  });

  test('uses a compact WebP source for the critical hero image and defers non-critical sliders', () => {
    const source = home();
    expect(source).toContain('after-fal-codeformer-960.webp');
    expect(source).toContain('before-simulated-degraded-960.webp');
    expect(source).toContain('loading={priority ? \'eager\' : \'lazy\'}');
    expect(source).toContain('<ArchivalHeroSlider priority />');
  });

  test('keeps comparison media visually compact without shrinking the 44px slider handle', () => {
    const source = css();
    expect(source).toMatch(/\.home-archival \.archival-ba\s*\{[^}]*max-width:\s*720px/s);
    expect(source).toMatch(/\.home-archival \.archival-ba-handle\s*\{[^}]*width:\s*44px[^}]*height:\s*44px/s);
  });

  test('optimized critical WebP assets are materially smaller than their PNG fallbacks', () => {
    const assetDir = join(WEB, 'public/assets/hero-restore-v2');
    for (const [webp, png] of [
      ['after-fal-codeformer-960.webp', 'after-fal-codeformer.png'],
      ['before-simulated-degraded-960.webp', 'before-simulated-degraded.png'],
    ]) {
      expect(statSync(join(assetDir, webp)).size).toBeLessThan(statSync(join(assetDir, png)).size);
    }
  });
});
