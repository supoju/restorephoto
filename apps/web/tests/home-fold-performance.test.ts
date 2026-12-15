import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const WEB = join(process.cwd());
const home = () => readFileSync(join(WEB, 'src/pages/Home.tsx'), 'utf8');
const css = () => readFileSync(join(WEB, 'src/styles/archival.css'), 'utf8');

describe('Home fold and image-performance contract', () => {
  test('places the shared picker directly before the priority comparison, ahead of costs', () => {
    const source = home();
    const heroIndex = source.indexOf('className="restoration-hero"');
    const uploadIndex = source.indexOf('id="restore-photo"');
    const pickerIndex = source.indexOf('<UploadTool');
    const galleryIndex = source.indexOf('data-block="before-after"');
    const comparisonIndex = source.indexOf('<PhotoComparison');
    expect(heroIndex).toBeGreaterThanOrEqual(0);
    expect(uploadIndex).toBeGreaterThan(heroIndex);
    expect(pickerIndex).toBeGreaterThan(uploadIndex);
    expect(galleryIndex).toBeGreaterThan(pickerIndex);
    expect(comparisonIndex).toBeGreaterThan(galleryIndex);
    expect(source.indexOf('<ToolCreditGuide')).toBeGreaterThan(comparisonIndex);
    expect(source.match(/<UploadTool\b/g)).toHaveLength(1);
    expect(source).toContain('pickerPlacement="hero"');
    expect(source).toContain('priority={index===0}');
    expect(source.slice(heroIndex,comparisonIndex)).not.toMatch(/<button|photo-eyebrow|archival-hero-subhead|restoration-workspace|keep your original|credits/i);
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
    expect(source).toMatch(/\.home-restoration \.restoration-gallery-grid \.archival-portrait-guide\s*\{[^}]*max-width:\s*560px/);
    expect(source).toMatch(/\.home-restoration \.restoration-gallery-grid\s*\{[^}]*grid-template-columns:\s*minmax\(0,1fr\)/);
    expect(source).toMatch(/\.photo-divider-handle\s*\{[^}]*touch-action:\s*none/);
    expect(source).toContain('.photo-divider-handle:focus-visible .photo-divider-grip');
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