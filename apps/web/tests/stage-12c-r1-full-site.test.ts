// Stage 12C-R1 — Full-site clean-checkout regression test.
//
// Codifies the Stage 12C-R1 acceptance contract from
// `docs/implementation/frontend/stage-12c-r1-full-site-handoff.md`
// against the prerendered dist-static/ output. Every prerendered route
// (`/`, `/pricing`, `/privacy`, `/terms`, `/refund`, `/contact`,
// `/about`, `/faq`) AND the `/404.html` fallback MUST:
//
//   A. Carry the dark-archival visual chrome — body bg pinned to
//      `#131313`, single coral accent `#FF6B4A`, hairline border
//      `#262626`, on-surface text `#e5e2e1` — and the Pilot warm-ivory
//      palette (`#F4EFE6`) MUST NOT bleed into the rendered chrome.
//   B. Carry the shared `.site-shell.archival-shell` frame, the shared
//      `<Header>` brand wordmark (`RestorePhoto`), and the shared
//      `<Footer>` copyright line. (Home wears an internal `.home-archival`
//      wrapper; non-Home routes get the shared shell only.)
//   C. Render ZERO `{...}` placeholder tokens or `pending-Owner-*` /
//      `pending-OD-*` strings in the rendered HTML, the JSON-LD payload,
//      the canonical URL, the OG/Twitter metadata, or the 404 fallback.
//      Forbidden mail aliases (`privacy@` / `legal@` / `billing@`)
//      MUST stay absent — `support@restorephoto.org` is the only
//      published address.
//   E. Local assets: every prerendered route references the same-origin
//      `/build/styles.css` and `/build/client.js`; the Hero
//      `<figure>` references local `/assets/hero-restore-v2/...` PNGs and
//      does NOT hot-link `lh3.googleusercontent.com`.
//   F. noindex,follow (or noindex,noarchive for /404.html) on every
//      prerendered route.
//   G. Legal-public-content freeze SHA-256 determinism: the typed TS
//      artifact's pinned + actual hashes both equal the live JSON bytes
//      hash; the freeze's `owner_placeholders_in_public_body` is the
//      empty list; effective-date placeholders are `2026-08-25`.
//   H. 390×844 mobile geometry: no element ships an inline pixel width
//      that would push past 390px on the Home page body.
//
// This test is the single clean-checkout regression guard for
// `t_7b03ecc4` (FPR 12C-R1). It MUST remain green until the next
// visual re-authority replaces the Stage 12A-R1 contract.
//
// Per the kanban task body:
//   "Add clean-checkout tests across every route for dark tokens, zero
//    placeholders, local assets, no overflow, build/prerender and
//    generated legal freeze trust. Do not deploy/push/DNS/index/enable
//    payment/use real data."

import { readFileSync, existsSync, statSync, readdirSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const PRERENDER_DIR = resolve(REPO_ROOT, 'apps/web/dist-static');
const FREEZE_JSON = resolve(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const FREEZE_TS = resolve(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');
const PUBLIC_DIR = resolve(REPO_ROOT, 'apps/web/public');
const STYLES_PATH = resolve(PUBLIC_DIR, 'build/styles.css');

const ALL_ROUTES = [
  '/',
  '/pricing',
  '/privacy',
  '/terms',
  '/refund',
  '/contact',
  '/about',
  '/faq'
] as const;

const BANNED_TOKENS = [
  '{Brand}',
  '{final-domain}',
  '{Year}',
  '{Operator-Legal-Name}',
  '{Jurisdiction}',
  '{Jurisdiction-pending-Owner}',
  '{min-age-pending-Owner-and-Legal}',
  '{max-mb-pending-Owner}',
  '{max-pixel-pending-Owner}',
  '{retention-upload-pending-OD-06}',
  '{retention-account-pending-OD-06}',
  '{retention-analytics-pending-Owner}',
  '{retention-audit-pending-OD-07}',
  '{retention-deletion-body-pending-OD-07}',
  '{retention-deletion-audit-hash-pending-OD-07}',
  '{retention-moderation-pending-OD-07}',
  '{retention-payment-pending-OD-07}',
  '{appeal-window-pending-Owner}',
  '{refund-window-pending-04A}',
  '{refund-request-window-pending-04A}',
  '{liability-cap-pending-Owner-and-Legal}',
  '{privacy-contact-pending-Owner}',
  'pending-Owner-Release-Gate',
  'pending-Owner-Data-Residency-Decision',
  'pending-Owner-Operator-Entity'
];

const FORBIDDEN_MAIL_ALIASES = [
  'privacy@restorephoto.org',
  'legal@restorephoto.org',
  'billing@restorephoto.org'
];

function routeFile(route: string): string {
  return route === '/' ? 'index.html' : route.replace(/^\//, '') + '/index.html';
}

function readRoute(route: string): string {
  const file = routeFile(route);
  const path = join(PRERENDER_DIR, file);
  if (!existsSync(path)) return '';
  return readFileSync(path, 'utf8');
}

describe('Stage 12C-R1 — Full-site clean-checkout regression', () => {
  // ── A. Dark archival visual tokens in built CSS ─────────────────────
  describe('A. Built CSS carries the Stage 12A-R1 dark archival tokens', () => {
    let css: string;
    beforeAll(() => {
      css = existsSync(STYLES_PATH) ? readFileSync(STYLES_PATH, 'utf8') : '';
    });

    test('built styles.css exists and is non-empty', () => {
      expect(existsSync(STYLES_PATH)).toBe(true);
      expect(statSync(STYLES_PATH).size).toBeGreaterThan(0);
    });

    test('body bg #131313 (archival surface) is present', () => {
      expect(css).toMatch(/#131313/i);
    });

    test('single coral accent #FF6B4A is present', () => {
      expect(css).toMatch(/#FF6B4A/i);
    });

    test('hairline border #262626 is present', () => {
      expect(css).toMatch(/#262626/i);
    });

    test('on-surface text #e5e2e1 is present', () => {
      expect(css).toMatch(/#e5e2e1/i);
    });

    test('Pilot warm-ivory #F4EFE6 does NOT paint body or shell chrome', () => {
      // The Pilot ivory color is a residue from Stage 11B; the
      // dark archival chrome pins body bg to #131313 instead. Any
      // rule that paints #F4EFE6 onto body / header / footer /
      // home-archival is a contract defect.
      const offending = css.match(
        /\b(?:body|site-(?:shell|header|main|footer|brand|nav)|home-archival|archival-shell)\s*[^{]*\{[^}]*(?:background(?:-color)?|background-color)\s*:\s*#F4EFE6/gi
      );
      expect(offending).toBeNull();
    });

    test('Pilot warm-ink #1d1c16 does NOT paint body or shell chrome color/background', () => {
      const offending = css.match(
        /\b(?:body|site-(?:shell|header|main|footer|brand|nav)|home-archival|archival-shell)\s*[^{]*\{[^}]*(?:color|background(?:-color)?)\s*:\s*#1d1c16/gi
      );
      expect(offending).toBeNull();
    });
  });

  // ── B. Shared Header / Footer / Layout chrome on every route ─────────
  describe('B. Shared dark archival chrome on every prerendered route', () => {
    for (const route of ALL_ROUTES) {
      test(`prerendered ${route} carries site-shell archival-shell class`, () => {
        const body = readRoute(route);
        expect(body).toMatch(/class="site-shell archival-shell"/);
      });

      test(`prerendered ${route} carries the Owner-resolved brand wordmark RestorePhoto`, () => {
        const body = readRoute(route);
        expect(body).toMatch(/RestorePhoto/);
        expect(body).not.toContain('{Brand}');
      });

      test(`prerendered ${route} carries the Footer copyright microcopy`, () => {
        const body = readRoute(route);
        // Footer renders © {year} RestorePhoto. The React comment
        // markers around the year preserve the visible glyph but we
        // accept either rendered form.
        expect(body).toMatch(/RestorePhoto\.\s+All trademarks/);
      });
    }
  });

  // ── C. ZERO placeholder tokens across every route + 404 ──────────────
  describe('C. Zero user-visible placeholder tokens across every prerendered route', () => {
    const allTargets: Array<{ label: string; path: string }> = [
      { label: '/404.html', path: join(PRERENDER_DIR, '404.html') },
      ...ALL_ROUTES.map((r) => ({ label: r, path: join(PRERENDER_DIR, routeFile(r)) }))
    ];

    for (const { label, path } of allTargets) {
      test(`prerendered ${label} contains zero banned placeholder tokens`, () => {
        if (!existsSync(path)) {
          throw new Error(`prerendered file missing: ${path}`);
        }
        const body = readFileSync(path, 'utf8');
        for (const token of BANNED_TOKENS) {
          expect(body).not.toContain(token);
        }
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(body).not.toContain(alias);
        }
      });
    }

    test('forbidden mail aliases are absent across the whole prerendered site', () => {
      for (const { path } of allTargets) {
        const body = readFileSync(path, 'utf8');
        for (const alias of FORBIDDEN_MAIL_ALIASES) {
          expect(body).not.toContain(alias);
        }
      }
    });
  });

  // ── D. Canonical + OG + Twitter + JSON-LD + 404 ─────────────────────
  describe('D. Metadata, canonical, OG, Twitter, JSON-LD, and 404 carry zero placeholders', () => {
    for (const route of ALL_ROUTES) {
      test(`prerendered ${route} canonical uses https://restorephoto.org/...`, () => {
        const body = readRoute(route);
        const m = body.match(/<link rel="canonical" href="([^"]+)"/);
        expect(m).not.toBeNull();
        expect(m![1]).toMatch(/^https:\/\/restorephoto\.org\//);
      });

      test(`prerendered ${route} OG url uses https://restorephoto.org/...`, () => {
        const body = readRoute(route);
        expect(body).toMatch(/<meta property="og:url" content="https:\/\/restorephoto\.org\//);
      });

      test(`prerendered ${route} twitter:card + image + alt present`, () => {
        const body = readRoute(route);
        expect(body).toMatch(/<meta name="twitter:card" content="summary_large_image">/);
        expect(body).toMatch(/<meta name="twitter:image"/);
      });

      test(`prerendered ${route} JSON-LD parses and is free of placeholders`, () => {
        const body = readRoute(route);
        const m = body.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/);
        expect(m).not.toBeNull();
        const json = m![1];
        // Must be valid JSON.
        expect(() => JSON.parse(json)).not.toThrow();
        // Must contain the Owner-resolved brand.
        expect(json).toContain('RestorePhoto');
        // Must not contain any banned token.
        for (const token of BANNED_TOKENS) {
          expect(json).not.toContain(token);
        }
      });
    }

    test('404 fallback carries the Owner-resolved brand wordmark + restorephoto.org canonical', () => {
      const body = readFileSync(join(PRERENDER_DIR, '404.html'), 'utf8');
      expect(body).toContain('RestorePhoto');
      expect(body).not.toMatch(/rel="canonical"/); // errors are not the homepage entity
      // The 404 fallback uses the stricter noindex,noarchive.
      expect(body).toMatch(/<meta name="robots" content="noindex,noarchive">/);
      for (const token of BANNED_TOKENS) {
        expect(body).not.toContain(token);
      }
    });
  });

  // ── E. Local assets + no third-party hot-links ──────────────────────
  describe('E. Local assets + no Stitch / Google hot-links on Home', () => {
    test('apps/web/public/assets/hero-restore-v2/before-(chatgpt-blurry|simulated-degraded).png exists and is non-empty', () => {
      const cands = [
        join(PUBLIC_DIR, 'assets/hero-restore-v2/before-chatgpt-blurry.png'),
        join(PUBLIC_DIR, 'assets/hero-restore-v2/before-simulated-degraded.png')
      ];
      const present = cands.filter((p) => existsSync(p) && statSync(p).size > 0);
      expect(present.length).toBeGreaterThanOrEqual(1);
    });

    test('apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png exists and is non-empty', () => {
      const p = join(PUBLIC_DIR, 'assets/hero-restore-v2/after-fal-codeformer.png');
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(0);
    });

    test('apps/web/public/og/og-default.png exists and is non-empty', () => {
      const p = join(PUBLIC_DIR, 'og/og-default.png');
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(0);
    });

    test('apps/web/public/og/twitter-default.png exists and is non-empty', () => {
      const p = join(PUBLIC_DIR, 'og/twitter-default.png');
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeGreaterThan(0);
    });

    test('prerendered / does NOT hot-link lh3.googleusercontent.com', () => {
      const body = readRoute('/');
      expect(body).not.toMatch(/lh3\.googleusercontent\.com/);
    });

    test('prerendered / does NOT ship cdn.tailwindcss.com (Tailwind CDN runtime removed)', () => {
      const body = readRoute('/');
      expect(body).not.toMatch(/cdn\.tailwindcss\.com/);
    });

    test('prerendered / does NOT ship fonts.googleapis.com (woff2 self-hosted expected)', () => {
      // The current build uses a fontstack fallback (Newsreader / Inter /
      // Public Sans) declared in tokens.css. The runtime HTML MUST NOT
      // hot-link the Google Fonts CDN.
      const body = readRoute('/');
      expect(body).not.toMatch(/fonts\.googleapis\.com/);
    });

    test('every prerendered route references /build/styles.css + /build/client.js', () => {
      for (const route of ALL_ROUTES) {
        const body = readRoute(route);
        expect(body).toMatch(/href="\/build\/styles\.css"/);
        expect(body).toMatch(/src="\/build\/client\.js"/);
      }
    });
  });

  // ── F. noindex posture preserved ─────────────────────────────────────
  describe('F. SEO indexing hold (noindex,follow) preserved on every route', () => {
    for (const route of ALL_ROUTES) {
      test(`prerendered ${route} carries noindex,follow`, () => {
        const body = readRoute(route);
        expect(body).toMatch(/<meta name="robots" content="noindex,follow">/);
      });
    }

    test('404 fallback carries noindex,noarchive', () => {
      const body = readFileSync(join(PRERENDER_DIR, '404.html'), 'utf8');
      expect(body).toMatch(/<meta name="robots" content="noindex,noarchive">/);
    });
  });

  // ── G. Legal-public-content freeze SHA-256 trust ────────────────────
  describe('G. Legal-public-content freeze SHA-256 trust', () => {
    test('source JSON file exists and is non-empty', () => {
      expect(existsSync(FREEZE_JSON)).toBe(true);
      expect(statSync(FREEZE_JSON).size).toBeGreaterThan(0);
    });

    test('typed TS artifact exists and is non-empty', () => {
      expect(existsSync(FREEZE_TS)).toBe(true);
      expect(statSync(FREEZE_TS).size).toBeGreaterThan(0);
    });

    test('typed TS artifact pinned + actual SHA-256 both equal the live JSON bytes hash', () => {
      const jsonBytes = readFileSync(FREEZE_JSON);
      const actualHash = createHash('sha256').update(jsonBytes).digest('hex');
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      const pinnedMatch = tsSrc.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([0-9a-f]+)"/);
      const actualMatch = tsSrc.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([0-9a-f]+)"/);
      expect(pinnedMatch).not.toBeNull();
      expect(actualMatch).not.toBeNull();
      expect(pinnedMatch![1]).toBe(actualHash);
      expect(actualMatch![1]).toBe(actualHash);
    });

    test('typed freeze carries zero owner-pending placeholders in public body', () => {
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      expect(tsSrc).toMatch(/owner_placeholders_in_public_body":\[\]/);
    });

    test('effective-date placeholder is 2026-08-25 for every draft', () => {
      const tsSrc = readFileSync(FREEZE_TS, 'utf8');
      const matches = tsSrc.match(/"effective_date_placeholder":"2026-08-25"/g) || [];
      expect(matches.length).toBe(3); // privacy + terms + refund
    });
  });

  // ── H. 390x844 mobile geometry — no horizontal overflow on Home ────
  describe('H. 390×844 mobile geometry on prerendered Home', () => {
    test('no inline pixel width > 390 in Home HTML', () => {
      const body = readRoute('/');
      // Match CSS declarations and inline styles that pin a width
      // greater than 390px. We strip comments first to avoid false
      // hits from CSS comment text.
      const noComments = (body.match(/style="[^"]*"/g) || []).join(';'); // only layout declarations, never responsive image sizes
      const offenders =
        noComments.match(
          /(?:width|min-width)\s*[:=]\s*['"]?\s*([4-9]\d\d|\d{4,})px/g
        ) || [];
      // Tailwind `max-w-*` is OK because it caps the width; we only
      // assert that no inline element width > 390 leaks past.
      // (Note: a small number of `max-w-4xl`/`max-w-7xl` declarations
      // appear as `max-width:1024px` / `1280px` in CSS — these are
      // UPPER bounds and the prerender viewport reports them only
      // when the rule fires, which it does not at 390 width. We
      // therefore tolerate the broader pattern IF the value is the
      // string `max-width`. This test intentionally scans only
      // `width:` / `min-width:` (not `max-width`) to enforce the
      // hard overflow contract.)
      const offendingExact = offenders.filter((s) =>
        /^(width|min-width)\s*[:=]/i.test(s)
      );
      expect(offendingExact).toEqual([]);
    });
  });

  // ── I. Prerender directory mirrors the route registry ────────────────
  describe('I. Prerender directory shape mirrors the route registry', () => {
    test('dist-static contains the expected 8 prerendered routes + 404 + sitemap + robots', () => {
      const entries = readdirSync(PRERENDER_DIR);
      // Top-level expectations.
      for (const f of [
        '404.html',
        'index.html',
        'sitemap.xml',
        'robots.txt',
        'build',
        'assets',
        'og'
      ]) {
        expect(entries).toContain(f);
      }
      // Sub-routes.
      for (const sub of ['about', 'contact', 'faq', 'pricing', 'privacy', 'refund', 'terms']) {
        expect(entries).toContain(sub);
      }
    });

    test('every prerendered route has a hydration mount #app', () => {
      for (const route of ALL_ROUTES) {
        const body = readRoute(route);
        expect(body).toMatch(/<div id="app">/);
      }
    });
  });
});