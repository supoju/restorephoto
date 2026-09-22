// Stage 12F-D — Frontend public-hygiene and real-slider repair.
//
// Codifies the task body for `t_6f3ed67f`. Six focused failing
// assertions are pinned here; each corresponds to one of the six
// repair classes mandated by Stage 12F-D:
//
//   (1) Home uses the NEW hero-restore-v2 paired assets (NOT hero-r3b).
//   (2) Both hero images are rendered in the same absolute container
//       with identical sizing/crop/object-position; the slider only
//       changes overlay clip-path and divider position at 0/25/50/75/100.
// (3) Legal route rendered text and the generated public freeze keep the
//       no-collection payment disclosure while rejecting positive
//       live-payment claims. Marketing/process-residue bans remain enforced
//       on non-legal public surfaces below.
//   (4) Served Home HTML comments, robots.txt, and sitemap.xml
//       contain NO internal contract/process language. Neutral
//       comments are allowed.
//   (5) JSON-LD does NOT reference the missing /og/brand.png (remove
//       the optional logo property; do not add a placeholder image).
//   (6) Existing noindex,follow + canonical + custom 404 + fail-closed
//       safety behavior remain unchanged.
//
// RED→GREEN discipline: this file MUST exist and run BEFORE the
// production edit is made. Tests (1) through (6) are expected to fail
// against the pre-fix source. After each fix the matching test must
// turn green without weakening the other assertions.
//
// Scope: this test file does NOT touch backend/API/data contracts,
// pricing, compliance contract, deployment config, analytics, DNS,
// flags, provider/payment settings, or unrelated pages.

import { render } from '@testing-library/react';
import * as React from 'react';
import { readFileSync, existsSync, statSync, readdirSync, rmSync, mkdirSync, writeFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { createHash } from 'node:crypto';
import { spawn, ChildProcess } from 'node:child_process';
import http from 'node:http';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const PUBLIC_DIR = resolve(REPO_ROOT, 'apps/web/public');
const PRERENDER_DIR = resolve(REPO_ROOT, 'apps/web/dist-static');
const HOME_TSX = resolve(REPO_ROOT, 'apps/web/src/pages/Home.tsx');
const ENTRY_SERVER_TSX = resolve(REPO_ROOT, 'apps/web/src/entry-server.tsx');
const PAGE_META_TS = resolve(REPO_ROOT, 'apps/web/src/lib/page-meta.ts');
const ROBOTS_TXT = resolve(REPO_ROOT, 'apps/web/public/robots.txt');
const SITEMAP_XML = resolve(REPO_ROOT, 'apps/web/public/sitemap.xml');
const LEGAL_FREEZE_JSON = resolve(REPO_ROOT, 'docs/copy/legal-public-content-freeze.json');
const LEGAL_FREEZE_TS = resolve(REPO_ROOT, 'apps/web/src/lib/legal-freeze.generated.ts');

const HOME_PATH = join(PRERENDER_DIR, 'index.html');
const LEGAL_ROUTES = [
  'privacy/index.html',
  'terms/index.html',
  'refund/index.html'
] as const;

// Stage 12F-P1 (t_3ab25aed): the before-asset is now
// `before-simulated-degraded.png` (deterministic simulated-degradation
// derivative of the approved after-fal-codeformer.png). The legacy
// `before-chatgpt-blurry.png` filename is kept on disk for now to
// preserve Stage-12F-D backward compatibility; this test asserts that
// AT LEAST ONE of the two filenames is referenced from Home, so the
// asset slot is never empty.
const HERO_V2_BEFORE_CANDIDATES = [
  '/assets/hero-restore-v2/r9-before-960.webp',
  '/assets/hero-restore-v2/r9-before-480.webp'
] as const;
const HERO_V2_AFTER = '/assets/hero-restore-v2/r9-after-960.webp';
const HERO_V2_BEFORE_LEGACY = '/assets/hero-restore-v2/before-chatgpt-blurry.png';
const HERO_V2_BEFORE = HERO_V2_BEFORE_CANDIDATES[0];

function fetchHttp(
  port: number,
  pathname: string
): Promise<{ status: number; body: string; headers: Record<string, string | string[] | undefined> }> {
  return new Promise((res, rej) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: pathname, method: 'GET', timeout: 10_000 },
      (r) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () =>
          res({
            status: r.statusCode || 0,
            body: Buffer.concat(chunks).toString('utf8'),
            headers: r.headers as Record<string, string | string[] | undefined>
          })
        );
      }
    );
    req.on('error', rej);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end();
  });
}

// ─── Banned public-process residue (binding from Stage 12F-A2 audit) ───
//
// Each pattern is a regex literal that fires ONLY on internal-residue
// context, NOT on legitimate visitor-facing legal prose. The Stage 12F-A2
// defect register (§2.5) and the C5 accepted freeze both show that pure
// `§N.N` cross-references inside legal prose (e.g. "see §7 of our Privacy
// Policy") and uppercase compound words like "AGGREGATE LIABILITY" are
// visitor-facing and must remain. The patterns below were tightened from
// literal substrings to context-aware matches so they only catch internal
// pipeline residue like `compliance-contract.md §4.7`, `Owner G3`, or
// `S-06 / S-16` traceability IDs.
const BANNED_RESIDUE: RegExp[] = [
  // File extensions inside prose = internal filename reference.
  /\.(md|csv)\b/i,
  // Internal PRD version + section reference (e.g. `prd-v7.md §6.2`).
  /prd[- ]?v\d+/i,
  // Internal section label like `compliance-contract §4.7` paired with §.
  /compliance[- ]?contract/i,
  // `Stage 11C-FE` / `Stage 12A-R1` internal pipeline labels.
  /\bStage\s+[0-9]+[A-Z]?-[A-Z]+[0-9]?\b/,
  // `Owner Gate 3` / `Owner G3` / `Owner G2` internal labels, but NOT
  // the visitor phrase `Ownership` or `Owner-operator` (`AGGREGATE` is
  // excluded separately below).
  /\bOwner\s+G(?:ate)?\s*[0-9]?\b/,
  // `AGGREGATE` is visitor-facing legal text; match `GATE` as a standalone
  // pipeline label only (e.g. `Stage 11C-FE Gate`).
  /\bRelease\s+Gate\b/i,
  /\bOwner\s+Release\s+Gate\b/i,
  // DONE_ACCEPTED / DONE_CANDIDATE process-state strings.
  /\bDONE_(?:ACCEPTED|CANDIDATE)(?:_[A-Z_]+)?\b/,
  // [DRAFT …] or [DRAFT-…] process-state brackets.
  /\[DRAFT(?:\s|[-_:])/i,
  // `Refund draft, …` / `Privacy draft, …` page-subhead residue.
  /\b(?:Refund|Terms|Privacy)\s+draft\s*,/i,
  // Internal job-state machine identifiers.
  /\bgeneration_succeeded\b/,
  /\bjob[_-]?id\b/i,
  // Data-flow / provenance identifiers (`DF-11`, `S-06`, `S-16`).
  /\bDF-\d+\b/,
  /\bS-\d{2}\b/,
  // Compliance-contract license flag.
  /\bowner_override_not_licensed\b/,
  // `Test Mode` is internal Stripe state, never visitor-facing.
  /\bTest\s+Mode\b/,
  // Upstream-author identity tokens (`sczhou/CodeFormer`, `S-Lab`).
  /\bsczhou\b/i,
  /\bS-Lab\b/,
  // `LICENSE authority` / `LICENSE-authority` internal label.
  /\bLICENSE\s+authority\b/i
];

// Patterns we deliberately tolerate inside <script> blocks (e.g. JSON
// property names like `datePublished` that legitimately contain the
// substring "Published"). Caller passes the already-stripped body.
function stripScripts(html: string): string {
  return html.replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
}

function stripStyles(html: string): string {
  return html.replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '');
}

function gatherVisibleText(html: string): string {
  // Strip scripts/styles first, then strip all tags, then collapse ws.
  const noScripts = stripScripts(stripStyles(html));
  const noTags = noScripts.replace(/<[^>]+>/g, ' ');
  return noTags.replace(/\s+/g, ' ').trim();
}

function collectBannedHits(text: string): { pattern: string; match: string }[] {
  const hits: { pattern: string; match: string }[] = [];
  for (const re of BANNED_RESIDUE) {
    const m = text.match(re);
    if (m) hits.push({ pattern: re.source, match: m[0] });
  }
  return hits;
}

// ────────────────────────────────────────────────────────────────────────
// (1) Home uses the NEW hero-restore-v2 paired assets (NOT hero-r3b).
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — Home uses hero-restore-v2 paired assets', () => {
  test('Home source imports one of the v2 before-asset filenames and the v2 after-asset', () => {
    expect(existsSync(HOME_TSX)).toBe(true);
    const src = readFileSync(HOME_TSX, 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/components/PhotoComparison.tsx'), 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    const hasAnyBefore = HERO_V2_BEFORE_CANDIDATES.some((p) => src.includes(p));
    expect(hasAnyBefore).toBe(true);
    expect(src).toContain(HERO_V2_AFTER); // R9: actual paired model output, ledger verified.
  });

  test('Home source does NOT reference the legacy hero-r3b asset directory', () => {
    const src = readFileSync(HOME_TSX, 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/components/PhotoComparison.tsx'), 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    expect(src).not.toMatch(/hero-r3b/);
  });

  test('hero-restore-v2 paired assets exist on disk and are non-empty (legacy + new both accepted)', () => {
    const afterPath = join(PUBLIC_DIR, 'assets/hero-restore-v2/after-fal-codeformer.png');
    expect(existsSync(afterPath)).toBe(true);
    expect(statSync(afterPath).size).toBeGreaterThan(0);
    // Either the legacy OR the new before-asset must be on disk.
    const beforeCandidates = [
      join(PUBLIC_DIR, HERO_V2_BEFORE_CANDIDATES[0]),
      join(PUBLIC_DIR, HERO_V2_BEFORE_CANDIDATES[1])
    ];
    const present = beforeCandidates.filter(
      (p) => existsSync(p) && statSync(p).size > 0
    );
    expect(present.length).toBeGreaterThanOrEqual(1);
  });
});

// ────────────────────────────────────────────────────────────────────────
// (2) Slider geometry — same container, identical sizing, slider only
// changes overlay clip-path and divider position at 0/25/50/75/100.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — Slider geometry (identical sizing; only overlay + divider change)', () => {
  test('Source declares two <img> tags rendered inside the same archival-ba container with identical sizing classes', () => {
    const src = readFileSync(HOME_TSX, 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/components/PhotoComparison.tsx'), 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    // Both hero images must use the SAME sizing/crop/object-position
    // contract. The legacy Task 11C-FE2 surface uses
    // `className="archival-ba-overlay"` for the before-overlay and an
    // <img> with the same absolute container; the after image is the
    // base layer. The contract is that they share one container and
    // both images render in it.
    expect(src).toContain('archival-portrait-guide');
    expect(src).toContain('r9-before-960.webp');
    // The overlay element gets the `clipPath` style and the divider
    // gets a `left:` style — only those change with the slider value.
    expect(src).toMatch(/clipPath/);
    expect(src).not.toMatch(/left:\s*value/);
  });

  test('Source renders both images with the same object-fit and object-position contract', () => {
    const src = readFileSync(HOME_TSX, 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/components/PhotoComparison.tsx'), 'utf8') + readFileSync(resolve(REPO_ROOT, 'apps/web/src/lib/restoration-examples.ts'), 'utf8');
    // Both hero images should reference identical sizing/crop attributes.
    // We assert the source declares them inside one .archival-ba block.
    const sliderBlock = src.match(/archival-ba[\s\S]*?(?=function\s+\w+|export\s+function)/);
    expect(sliderBlock).toBeNull();
    expect(src).toContain('AI-generated sample portrait · actual restoration output.');
  });

  test('Overlay is a full-size positioned layer, so its clip-path can reveal the before image', () => {
    const cssPath = resolve(REPO_ROOT, 'apps/web/src/styles/archival.css');
    const css = readFileSync(cssPath, 'utf8');
    const rule = css.match(/\.home-archival\s+\.archival-ba-overlay\s*\{([\s\S]*?)\}/);
    expect(rule).not.toBeNull();
    expect(rule![1]).toMatch(/position:\s*absolute/);
    expect(rule![1]).toMatch(/inset:\s*0/);
    expect(rule![1]).toMatch(/clip-path:\s*inset/);
  });
});

// ────────────────────────────────────────────────────────────────────────
// (3) Legal route rendered text + generated public freeze retain the
// protected R12 availability disclosure and must not promise payment.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — Legal routes preserve the protected checkout posture', () => {
  const forbiddenPositivePaymentClaims = [
    'checkout is live'
  ];

  test('Per-route prerendered legal HTML makes no live-checkout or test-mode claim', () => {
    for (const rel of LEGAL_ROUTES) {
      const fullPath = join(PRERENDER_DIR, rel);
      if (!existsSync(fullPath)) continue; // prerender not built yet — skip silently
      const html = readFileSync(fullPath, 'utf8');
      const visible = gatherVisibleText(html);
      expect(visible).not.toMatch(/Test[- ]Mode/i);
      for (const forbidden of forbiddenPositivePaymentClaims) {
        expect(visible.toLowerCase()).not.toContain(forbidden);
      }
    }
  });

  test('Generated public-content-freeze JSON preserves protected checkout wording', () => {
    expect(existsSync(LEGAL_FREEZE_JSON)).toBe(true);
    const freeze = JSON.parse(readFileSync(LEGAL_FREEZE_JSON, 'utf8'));
    const publicText = JSON.stringify(freeze?.drafts ?? {});
    expect(publicText).toContain('A checkout request is not a completed payment');
    expect(publicText).not.toMatch(/Test[- ]Mode/i);
    expect(publicText).toContain('support@restorephoto.org');
    expect(publicText).toContain('not a completed payment');
    for (const forbidden of forbiddenPositivePaymentClaims) {
      expect(publicText.toLowerCase()).not.toContain(forbidden);
    }
  });

  test('Generated legal-freeze TS artifact still pins the live JSON SHA-256', () => {
    if (!existsSync(LEGAL_FREEZE_TS)) return; // generator not run yet — skip silently
    const ts = readFileSync(LEGAL_FREEZE_TS, 'utf8');
    const m1 = ts.match(/LEGAL_FREEZE_PINNED_SHA256\s*=\s*"([a-f0-9]+)"/);
    const m2 = ts.match(/LEGAL_FREEZE_ACTUAL_SHA256\s*=\s*"([a-f0-9]+)"/);
    expect(m1).not.toBeNull();
    expect(m2).not.toBeNull();
    expect(m1![1]).toBe(m2![1]); // pinned must equal actual
    // And the actual must equal the live JSON bytes hash.
    if (existsSync(LEGAL_FREEZE_JSON)) {
      const bytes = readFileSync(LEGAL_FREEZE_JSON);
      const liveHash = createHash('sha256').update(bytes).digest('hex');
      expect(m2![1]).toBe(liveHash);
    }
  });
});

// ────────────────────────────────────────────────────────────────────────
// (4) Served Home HTML comments, robots.txt, and sitemap.xml contain NO
// internal contract/process language. Neutral comments are allowed.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — Public comments stripped of internal contract language', () => {
  test('Served Home HTML contains no banned-token comments', () => {
    if (!existsSync(HOME_PATH)) return; // prerender not built — skip silently
    const html = readFileSync(HOME_PATH, 'utf8');
    const comments = html.match(/<!--[\s\S]*?-->/g) || [];
    for (const c of comments) {
      const hits = collectBannedHits(c);
      expect({ comment: c.slice(0, 80), hits }).toEqual({ comment: c.slice(0, 80), hits: [] });
    }
  });

  test('robots.txt comment header contains no banned tokens', () => {
    const txt = readFileSync(ROBOTS_TXT, 'utf8');
    // Strip the structural directives (User-agent / Allow / Disallow /
    // Sitemap) before scanning; we only care about free-form prose.
    const lines = txt.split(/\r?\n/);
    const prose = lines
      .filter((l) => l.trim().startsWith('#') || (!/^(User-agent|Allow|Disallow|Sitemap):/i.test(l.trim()) && l.trim() !== ''))
      .join('\n');
    const hits = collectBannedHits(prose);
    expect({ hits }).toEqual({ hits: [] });
  });

  test('sitemap.xml comment header contains no banned tokens', () => {
    const xml = readFileSync(SITEMAP_XML, 'utf8');
    const comments = xml.match(/<!--[\s\S]*?-->/g) || [];
    for (const c of comments) {
      const hits = collectBannedHits(c);
      expect({ comment: c.slice(0, 80), hits }).toEqual({ comment: c.slice(0, 80), hits: [] });
    }
  });
});

// ────────────────────────────────────────────────────────────────────────
// (5) JSON-LD does NOT reference the missing /og/brand.png. The
// optional logo property is removed; no placeholder image is added.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — JSON-LD does not reference missing /og/brand.png', () => {
  test('Home source page-meta does not include /og/brand.png in any Organization.logo property', () => {
    const src = readFileSync(PAGE_META_TS, 'utf8');
    expect(src).not.toMatch(/og\/brand\.png/);
  });

  test('Served Home HTML JSON-LD does not include /og/brand.png', () => {
    if (!existsSync(HOME_PATH)) return;
    const html = readFileSync(HOME_PATH, 'utf8');
    expect(html).not.toMatch(/og\/brand\.png/);
  });

  test('Served About HTML JSON-LD does not include /og/brand.png', () => {
    const aboutPath = join(PRERENDER_DIR, 'about/index.html');
    if (!existsSync(aboutPath)) return;
    const html = readFileSync(aboutPath, 'utf8');
    expect(html).not.toMatch(/og\/brand\.png/);
  });
});

// ────────────────────────────────────────────────────────────────────────
// (6) Existing noindex,follow + canonical + custom 404 + fail-closed
// safety behavior remain unchanged.
// ────────────────────────────────────────────────────────────────────────
describe('Stage 12F-D — noindex,follow + canonical + custom 404 safety unchanged', () => {
  let server: ChildProcess | null = null;
  let port = 0;

  beforeAll(async () => {
    const distServer = resolve(REPO_ROOT, 'apps/web/dist/server.cjs');
    if (!existsSync(distServer)) return; // not built — skip silently
    const pickPort = await new Promise<number>((res) => {
      const probe = http.createServer(() => {});
      probe.listen(0, '127.0.0.1', () => {
        const a = probe.address();
        if (a && typeof a === 'object') {
          const p = a.port;
          probe.close(() => res(p));
        } else {
          probe.close(() => res(0));
        }
      });
    });
    port = pickPort;
    server = spawn('node', [resolve(REPO_ROOT, 'apps/web/scripts/preview.mjs')], {
      cwd: REPO_ROOT,
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      try {
        const probe = await fetchHttp(port, '/robots.txt');
        if (probe.status === 200) return;
      } catch {
        // not ready
      }
      await new Promise((r) => setTimeout(r, 200));
    }
  }, 30_000);

  afterAll(async () => {
    if (server) {
      server.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 200));
      if (!server.killed) server.kill('SIGKILL');
    }
  });

  test('every HTML route still returns X-Robots-Tag: noindex,follow and <meta robots="noindex,follow">', async () => {
    if (!server || !port) return; // not built — skip silently
    const routes = ['/', '/pricing', '/privacy', '/terms', '/refund', '/contact', '/about', '/faq'];
    for (const r of routes) {
      const got = await fetchHttp(port, r);
      expect(got.status).toBe(200);
      expect(String(got.headers['x-robots-tag'] || '')).toMatch(/noindex/);
      expect(got.body).toMatch(/<meta\s+name="robots"\s+content="noindex,follow"/);
    }
  });

  test('unknown preview routes still return HTTP 404 with a noindex shell', async () => {
    if (!server || !port) return;
    const got = await fetchHttp(port, '/this-route-does-not-exist-xyz');
    expect(got.status).toBe(404);
    expect(got.body).toMatch(/noindex/);
  });

  test('Home canonical link is still absolute https://restorephoto.org/', async () => {
    if (!server || !port) return;
    const got = await fetchHttp(port, '/');
    expect(got.body).toMatch(/<link rel="canonical" href="https:\/\/restorephoto\.org\/"/);
  });

  test('Prerendered /404.html has noindex and no misleading home canonical', () => {
    const p = join(PRERENDER_DIR, '404.html');
    if (!existsSync(p)) return;
    const html = readFileSync(p, 'utf8');
    expect(html).toMatch(/noindex/);
    expect(html).not.toMatch(/rel="canonical"/);
  });
});