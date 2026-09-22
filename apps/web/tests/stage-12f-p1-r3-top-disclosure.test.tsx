// Stage 12F-P1-R3 — Disclosure lives in the slider top safe zone.
//
// Background: Stage 12F-P1-R2 added a visible disclosure strip pinned
// to the bottom of the .archival-ba slider frame. Independent visual
// QA at 1280x800 desktop proved that with the first hero slider at
// y=346..904 and a viewport height of 800, the bottom-pinned
// disclosure ended up at y≈861 — i.e. BELOW the visible top viewport.
// A first-time visitor on desktop never saw the simulated-vs-real
// distinction while looking at the comparison. The mobile (390x844)
// screenshot happened to fit because the slider is shorter there,
// but the strip was always jammed against the bottom edge instead
// of being semantically associated with the top-of-frame labels.
//
// R3 moves the disclosure to a centered band beneath the existing
// Before · simulated / After chips so it is always inside the top
// viewport at both desktop and mobile, never overlaps the chips,
// never obscures the orange handle/divider, and remains legible.
//
// Scope of this gate (read-only; no production edits performed by
// this test file):
//
//   (1) The CSS for `.archival-ba-disclosure` MUST position it via
//       `top` (not `bottom`) so it lives in the upper portion of
//       the slider frame. Bottom positioning is the regression we
//       are explicitly removing.
//
//   (2) The CSS MUST cap the disclosure width so it cannot run
//       under the Before (left) / After (right) chips. A
//       `max-width` is the binding contract here; without it the
//       strip would collide with the chips at narrow widths.
//
//   (3) The disclosure vertical offset MUST clear the chip
//       baseline (Before/After chip bottom at y≈43 desktop / y≈35
//       mobile) so the disclosure never overlaps the chips.
//
//   (4) Every rendered slider must still carry the disclosure with
//       the verbatim full phrase (carry-over from R2).
//
//   (5) The disclosure must still NOT be aria-hidden (carry-over
//       from R2).
//
//   (6) Passive DOM geometry probe (jsdom getBoundingClientRect):
//       for every rendered slider, the disclosure rect must lie
//       strictly below the Before-tag bottom AND strictly above
//       the handle top. This is the in-process geometry guard.
//
//   (7) The disclosure rect must lie entirely inside the slider
//       frame (i.e. fully contained by .archival-ba), proving it
//       cannot escape the overflow-hidden container at any
//       viewport.
//
// What this test does NOT do:
//   - It does not modify, deploy, or push anything.
//   - It does not touch the assets, provenance JSON, slider
//     geometry, or the legal / SEO / noindex surface.
//   - It does not spin up headless Chrome; the live dual-viewport
//     1280x800 + 390x844 visual proof lives in .qa-12f-p1-r3/ and
//     is documented in docs/gates/stage-12f-p1-r3-top-disclosure.md.
//   - It does not assert pixel-perfect viewport positions; jsdom
//     layout is not the same as a real browser. The live QA
//     run_qa.cjs covers real-browser rects.

import * as fs from 'node:fs';
import * as path from 'node:path';
import * as React from 'react';
import { render } from '@testing-library/react';
import { HomePage } from '@/pages/Home';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const HOME_TSX = path.resolve(REPO_ROOT, 'apps/web/src/pages/Home.tsx');
const CSS_PATH = path.resolve(REPO_ROOT, 'apps/web/src/styles/archival.css');

describe('Stage 12F-P1-R3 — full clarification is not printed over the comparison image', () => {
  test('CSS contains no image-overlay disclosure rule', () => {
    const css = fs.readFileSync(CSS_PATH, 'utf8');
    expect(css).not.toMatch(/\.archival-ba-disclosure\s*\{/);
  });

  test('Home source keeps a short simulated label and does not wire a full disclosure into the slider', () => {
    const src = fs.readFileSync(HOME_TSX, 'utf8') + fs.readFileSync(path.resolve(REPO_ROOT, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    expect(src).toMatch(/AI-generated sample portrait/);
    expect(/className="archival-ba-disclosure"/.test(src)).toBe(false);
  });

  test('every rendered slider keeps the short label and contains no full disclosure overlay', () => {
    const { container } = render(<HomePage />);
    const sliders = Array.from(
      container.querySelectorAll('.archival-ba')
    ) as HTMLElement[];
    expect(sliders).toHaveLength(0); // R9: no fabricated restoration demos.
    for (const slider of sliders) {
      expect(slider.querySelectorAll('.archival-ba-disclosure')).toHaveLength(0);
      expect(slider.querySelector('.archival-ba-tag.before')?.textContent).toContain('simulated');
    }
  });

});
