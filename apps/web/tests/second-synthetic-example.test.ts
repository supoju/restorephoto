import { existsSync, statSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(__dirname, '..', '..', '..');
const homePath = resolve(repoRoot, 'apps/web/src/pages/Home.tsx');
const publicDir = resolve(repoRoot, 'apps/web/public/assets/examples/synthetic-cottage-v2');

describe('second synthetic restoration example', () => {
  test('ships matched before and after PNGs as a local public asset pair', () => {
    for (const filename of ['before.png', 'after.png']) {
      const path = resolve(publicDir, filename);
      expect(existsSync(path)).toBe(true);
      expect(statSync(path).size).toBeGreaterThan(0);
    }
  });

  test('renders the second example as an honest synthetic slider below the main comparison', () => {
    const source = readFileSync(homePath, 'utf8');
    expect(source).toContain('/assets/examples/synthetic-cottage-v2/before.png');
    expect(source).toContain('/assets/examples/synthetic-cottage-v2/after.png');
    expect(source).toContain('Second synthetic restoration example');
    expect(source).toContain('No customer photo was used');
  });
});
