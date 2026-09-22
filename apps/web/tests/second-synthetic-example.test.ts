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

  test('R9 removes the non-face garden example from the public page', () => {
    const source = readFileSync(homePath, 'utf8') + readFileSync(resolve(repoRoot, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    expect(source).not.toContain('/assets/examples/synthetic-cottage-v2/');
    expect(source).not.toContain('Second synthetic restoration example');
    expect(source).toContain('AI-generated sample portrait · actual restoration output.');
  });
});
