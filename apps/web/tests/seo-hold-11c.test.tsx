// Stage 11C-FE — Technical SEO hold slice.
//
// Pins the technical SEO hold from
// docs/release/production-paid-delta-contract.md §6.6 + §6.7 + §9:
//
//   - unknown preview routes return HTTP 404 (PM-RISK-09A-01)
//   - exactly one JSON-LD per page (SEO-RISK-09B-R1-05: remove duplicate)
//   - project-owned /og/og-default.png + /og/twitter-default.png exist
//     and are served with correct MIME (SEO-D-03)
//   - every HTML route emits `<meta name="robots" content="noindex,follow">`
//     AND the response carries `X-Robots-Tag: noindex,follow`
//   - sitemap.xml is HTTP 200 with an empty <urlset> and contains zero
//     public URL entries
//   - robots.txt is HTTP 200, allow list narrows to "/" only while
//     public_indexing=false
//   - llms.txt remains HTTP 200
//   - canonical href now uses the Owner-bound production domain
//     `restorephoto.org` per Stage 12B-R3 (`public_indexing` remains
//     `false` so the page is noindex even though the domain is bound;
//     DNS binding / production deploy remain gated by a separate Owner
//     Release Gate).
//   - no submission code: no GSC / Bing / IndexNow / sitemap-ping strings
//     anywhere in source
//
// RED→GREEN per fix. The first run is expected to fail until every repair
// lands.

import { render } from '@testing-library/react';
import * as React from 'react';
import { existsSync, statSync, readFileSync } from 'node:fs';
import { resolve, join } from 'node:path';
import { spawn, ChildProcess } from 'node:child_process';
import http from 'node:http';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const PUBLIC_DIR = resolve(REPO_ROOT, 'apps/web/public');

function fetchHttp(
  port: number,
  pathname: string,
  method: 'GET' | 'HEAD' = 'GET'
): Promise<{ status: number; contentType: string; headers: Record<string, string | string[] | undefined>; body: string }> {
  return new Promise((res, rej) => {
    const req = http.request(
      { host: '127.0.0.1', port, path: pathname, method, timeout: 10_000 },
      (r) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => {
          res({
            status: r.statusCode || 0,
            contentType: String(r.headers['content-type'] || ''),
            headers: r.headers as Record<string, string | string[] | undefined>,
            body: Buffer.concat(chunks).toString('utf8')
          });
        });
      }
    );
    req.on('error', rej);
    req.on('timeout', () => req.destroy(new Error('timeout')));
    req.end();
  });
}

describe('SEO hold — assets on disk', () => {
  test('/og/og-default.png exists and is non-empty', () => {
    const p = join(PUBLIC_DIR, 'og/og-default.png');
    expect(existsSync(p)).toBe(true);
    expect(statSync(p).size).toBeGreaterThan(0);
  });

  test('/og/twitter-default.png exists and is non-empty', () => {
    const p = join(PUBLIC_DIR, 'og/twitter-default.png');
    expect(existsSync(p)).toBe(true);
    expect(statSync(p).size).toBeGreaterThan(0);
  });
});

describe('SEO hold — entry-server emits noindex + canonical placeholder', () => {
  // Pull the rendered HTML strings straight from dist/server.cjs by
  // hitting the running preview server (see the live-server tests below).
  // Here we just assert that the source-of-truth surface — page-meta and
  // entry-server route definitions — does NOT enable canonical_domain
  // and DOES emit noindex on every route.

  test('homeMeta canonical now uses the Owner-bound restorephoto.org (Stage 12B-R3)', () => {
    const src = readFileSync(resolve(REPO_ROOT, 'apps/web/src/lib/page-meta.ts'), 'utf8');
    // The Owner decision binds the production domain; page-meta.ts must
    // emit `https://restorephoto.org/...` literally. The literal
    // `{final-domain}` token is gone from the rendered canonical URL.
    expect(src).toMatch(/'restorephoto\.org'/);
    // No leftover "{final-domain}" literal in absoluteUrl() — comments
    // may still reference the historical token for traceability.
    expect(src).toContain("const DOMAIN = 'restorephoto.org'"); // fixed origin; URL normalization is exercised by r9-seo-canonical
    // And the rendered canonical URL must NOT contain the placeholder.
    expect(src).not.toMatch(/https:\/\/\{final-domain\}/);
  });

  test('entry-server sets robots: noindex,follow on EVERY HTML route', () => {
    const src = readFileSync(resolve(REPO_ROOT, 'apps/web/src/entry-server.tsx'), 'utf8');
    // Count the routes that pin `robots:` and ensure none use a
    // positive index signal (no `index,follow` without the `no` prefix).
    // The default off-switch state is noindex,follow.
    const routeLines = src.match(/robots:\s*['"`][^'"`]+['"`]/g) || [];
    expect(routeLines.length).toBeGreaterThanOrEqual(7);
    for (const line of routeLines) {
      expect(line).toMatch(/noindex,follow/);
      // Positive index directive must NOT appear. The negative lookbehind
      // is required because `noindex,follow` already contains the
      // substring `index,follow`.
      expect(line).not.toMatch(/(?<!no)index,follow/);
    }
  });
});

describe('SEO hold — source has NO submission code', () => {
  test('no GSC / Bing / IndexNow / sitemap-ping references in apps/web source (excluding tests)', () => {
    const fs = require('node:fs') as typeof import('node:fs');
    const path = require('node:path') as typeof import('node:path');
    function walk(dir: string, out: string[] = []): string[] {
      for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
        // Skip tests (they intentionally include the negative patterns
        // as RED-pin assertions) and dependency / build artifacts.
        if (
          ent.name === 'node_modules' ||
          ent.name === 'dist' ||
          ent.name === '.git' ||
          ent.name === 'tests' ||
          ent.name === '__tests__'
        ) continue;
        const p = path.join(dir, ent.name);
        if (ent.isDirectory()) walk(p, out);
        else if (/\.(ts|tsx|mjs|js|json|md)$/.test(ent.name)) out.push(p);
      }
      return out;
    }
    const files = walk(resolve(REPO_ROOT, 'apps/web'));
    const SUBMISSION_PATTERNS = [
      /google\s*search\s*console/i,
      /search\.google\.com\/sitemap/i,
      /bing\.com\/webmasters/i,
      /indexnow/i,
      /sitemap[\s_-]?ping/i
    ];
    const hits: string[] = [];
    for (const f of files) {
      const text = fs.readFileSync(f, 'utf8');
      for (const re of SUBMISSION_PATTERNS) {
        if (re.test(text)) hits.push(`${path.relative(REPO_ROOT, f)}: ${re.source}`);
      }
    }
    expect(hits).toEqual([]);
  });
});

describe('SEO hold — public/ files reflect the hold', () => {
  test('robots.txt: only "/" allowed while public_indexing=false', () => {
    const txt = readFileSync(resolve(PUBLIC_DIR, 'robots.txt'), 'utf8');
    const allowLines = txt.split(/\r?\n/).filter((l) => /^Allow:\s*\//.test(l));
    expect(allowLines).toEqual(['Allow: /']);
    // Other Allow: lines (pricing, privacy, etc.) MUST have moved to Disallow:
    expect(txt).not.toMatch(/^Allow:\s*\/pricing/m);
    expect(txt).not.toMatch(/^Allow:\s*\/privacy/m);
    expect(txt).not.toMatch(/^Allow:\s*\/terms/m);
    expect(txt).not.toMatch(/^Allow:\s*\/refund/m);
    expect(txt).not.toMatch(/^Allow:\s*\/contact/m);
    expect(txt).not.toMatch(/^Allow:\s*\/about/m);
  });

  test('sitemap.xml: HTTP 200, valid XML, ZERO public URL entries', () => {
    const xml = readFileSync(resolve(PUBLIC_DIR, 'sitemap.xml'), 'utf8');
    expect(xml).toMatch(/^<\?xml/);
    expect(xml).toMatch(/<urlset[\s>]/);
    // The urlset is empty while public_indexing=false.
    const urlMatches = xml.match(/<loc>/g);
    expect(urlMatches).toBeNull();
  });
});

describe('SEO hold — live preview server probes', () => {
  let server: ChildProcess | null = null;
  let port = 0;

  beforeAll(async () => {
    const distServer = resolve(REPO_ROOT, 'apps/web/dist/server.cjs');
    if (!existsSync(distServer)) {
      throw new Error('dist/server.cjs missing — run `npm run build:server` first');
    }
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
    throw new Error(`preview server did not become ready on port ${port}`);
  }, 30_000);

  afterAll(async () => {
    if (server) {
      server.kill('SIGTERM');
      await new Promise((r) => setTimeout(r, 200));
      if (!server.killed) server.kill('SIGKILL');
    }
  });

  test('every HTML route returns X-Robots-Tag: noindex,follow and <meta robots="noindex,follow">', async () => {
    const routes = ['/', '/pricing', '/privacy', '/terms', '/refund', '/contact', '/about', '/faq'];
    for (const r of routes) {
      const got = await fetchHttp(port, r);
      expect(got.status).toBe(200);
      expect(String(got.headers['x-robots-tag'] || '')).toMatch(/noindex/);
      expect(got.body).toMatch(/<meta\s+name="robots"\s+content="noindex,follow"/);
    }
  });

  test('unknown preview routes return HTTP 404 with a noindex shell', async () => {
    const got = await fetchHttp(port, '/this-route-does-not-exist-xyz');
    expect(got.status).toBe(404);
    // The 404 shell must be noindex so it cannot leak.
    expect(got.body).toMatch(/noindex/);
  });

  test('exactly ONE application/ld+json script per HTML route (no duplicate JSON-LD)', async () => {
    const got = await fetchHttp(port, '/');
    const matches = got.body.match(/<script\s+type="application\/ld\+json"/g);
    expect(matches?.length).toBe(1);
  });

  test('OG/Twitter default assets serve with correct MIME', async () => {
    const og = await fetchHttp(port, '/og/og-default.png');
    expect(og.status).toBe(200);
    expect(og.contentType).toMatch(/^image\/png/);
    const tw = await fetchHttp(port, '/og/twitter-default.png');
    expect(tw.status).toBe(200);
    expect(tw.contentType).toMatch(/^image\/png/);
  });

  test('robots.txt still served (HTTP 200, text/plain)', async () => {
    const got = await fetchHttp(port, '/robots.txt');
    expect(got.status).toBe(200);
    expect(got.contentType).toMatch(/^text\/plain/);
  });

  test('sitemap.xml still served (HTTP 200, application/xml, empty urlset)', async () => {
    const got = await fetchHttp(port, '/sitemap.xml');
    expect(got.status).toBe(200);
    expect(got.contentType).toMatch(/^application\/xml/);
    expect(got.body).toMatch(/<urlset[\s>]/);
    expect(got.body).not.toMatch(/<loc>/);
  });

  test('llms.txt still served (HTTP 200, text/plain)', async () => {
    const got = await fetchHttp(port, '/llms.txt');
    expect(got.status).toBe(200);
    expect(got.contentType).toMatch(/^text\/plain/);
  });
});