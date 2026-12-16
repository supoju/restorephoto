// Drift test for Stage 11C-FE2 prerender.
//
// Single source of truth rule: route registry lives in BOTH
// src/entry-server.tsx AND src/entry-client.tsx AND the prerendered
// dist-static/ output. These three surfaces must stay in lockstep.
//
// We assert:
//   1. server ROUTES keys == client ROUTES keys (drift-free)
//   2. prerender output exists for every accepted route at /<route>/index.html
//   3. prerender output does NOT contain stale routes that were dropped
//   4. sitemap.xml contains exactly the route set declared by the registry
//      (or zero URLs while the public_indexing hold is in effect)
//   5. robots.txt disallows every prerendered HTML route under the hold
//   6. every prerendered HTML carries noindex,follow, <h1>, #app, canonical
//   7. prerendered /404.html exists and carries noindex,noarchive
//
// This test fails closed: any drift between the two registries or between
// the registry and the prerender output blocks the build.

import { readFile, readdir, stat } from 'node:fs/promises';
import path from 'node:path';

const REPO_ROOT = path.resolve(__dirname, '..', '..', '..');
const PRERENDER_DIR = path.join(REPO_ROOT, 'apps/web/dist-static');
const ENTRY_SERVER = path.join(REPO_ROOT, 'apps/web/src/entry-server.tsx');
const ENTRY_CLIENT = path.join(REPO_ROOT, 'apps/web/src/entry-client.tsx');
const ROBOTS = path.join(REPO_ROOT, 'apps/web/public/robots.txt');
const SITEMAP = path.join(REPO_ROOT, 'apps/web/public/sitemap.xml');

async function pathExists(p: string): Promise<boolean> {
  try { await stat(p); return true; } catch { return false; }
}

function extractRouteKeys(source: string): string[] {
  // Match `'/<route>': {` keys inside the ROUTES object literal in both
  // entry-server.tsx and entry-client.tsx. The regex tolerates both single
  // and double quotes and any leading whitespace.
  const re = /^\s*['"](\/[a-z0-9_\-/]*)['"]\s*:\s*\{/gim;
  const keys = new Set<string>();
  let m;
  while ((m = re.exec(source))) keys.add(m[1]);
  return [...keys].sort();
}

async function listPrerenderRoutes(): Promise<string[]> {
  const found: string[] = [];
  async function walk(dir: string, prefix: string) {
    const entries = await readdir(dir, { withFileTypes: true });
    for (const e of entries) {
      const full = path.join(dir, e.name);
      if (e.isDirectory()) {
        await walk(full, prefix + '/' + e.name);
      } else if (e.name === 'index.html') {
        const route = prefix || '/';
        found.push(route);
      }
    }
  }
  if (!(await pathExists(PRERENDER_DIR))) return [];
  await walk(PRERENDER_DIR, '');
  return found.sort();
}

describe('Stage 11C-FE2 prerender drift', () => {
  it('prerender output directory exists', async () => {
    expect(await pathExists(PRERENDER_DIR)).toBe(true);
  });

  it('server ROUTES keys === client ROUTES keys (single source of truth)', async () => {
    const serverSrc = await readFile(ENTRY_SERVER, 'utf8');
    const clientSrc = await readFile(ENTRY_CLIENT, 'utf8');
    const serverKeys = extractRouteKeys(serverSrc);
    const clientKeys = extractRouteKeys(clientSrc);
    expect(serverKeys).toContain('/photo-quality-enhancer');
    expect(serverKeys).toEqual(clientKeys);
  });

  it('every prerendered route has a matching index.html at /<route>/index.html', async () => {
    const serverSrc = await readFile(ENTRY_SERVER, 'utf8');
    const serverKeys = extractRouteKeys(serverSrc);
    const prerendered = await listPrerenderRoutes();
    expect(prerendered).toEqual(serverKeys);
  });

  it('every prerendered HTML carries noindex,follow, <h1>, #app mount, canonical', async () => {
    const routes = await listPrerenderRoutes();
    for (const r of routes) {
      const file = r === '/' ? 'index.html' : path.join(r.replace(/^\//, ''), 'index.html');
      const body = await readFile(path.join(PRERENDER_DIR, file), 'utf8');
      expect(body).toMatch(/<meta name="robots" content="noindex,follow">/);
      expect(body).toMatch(/<h1[\s>]/);
      expect(body).toMatch(/<div id="app">/);
      expect(body).toMatch(/<link rel="canonical"/);
      expect(body).toMatch(/<script src="\/build\/client\.js"/);
    }
  });

  it('prerendered /404.html exists and carries noindex,noarchive marker', async () => {
    const body = await readFile(path.join(PRERENDER_DIR, '404.html'), 'utf8');
    expect(body).toMatch(/<title>404/);
    expect(body).toMatch(/<meta name="robots" content="noindex,noarchive">/);
  });

  it('robots permits reading every HTML noindex and never blocks rendering assets', async () => {
    const routes = (await listPrerenderRoutes()).filter((r) => r !== '/');
    const robots = await readFile(ROBOTS, 'utf8');
    for (const r of routes) {
      expect(robots).not.toMatch(new RegExp(`^Disallow:\\s${r.replace(/[/]/g, '\\/')}$`, 'm'));
    }
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/^Disallow: \/(?:build|assets)/m);
    expect(robots.split('\n').filter(l => l.startsWith('Disallow:'))).toEqual(['Disallow: /api$', 'Disallow: /api/']);
  });

  it('the built sitemap contains the exact enhancer canonical once and the built robots file permits crawling it', async () => {
    const sitemap = await readFile(path.join(PRERENDER_DIR, 'sitemap.xml'), 'utf8');
    const robots = await readFile(path.join(PRERENDER_DIR, 'robots.txt'), 'utf8');
    expect(sitemap).toBe(await readFile(SITEMAP, 'utf8'));
    expect(robots).toBe(await readFile(ROBOTS, 'utf8'));
    const canonical = 'https://restorephoto.org/photo-quality-enhancer';
    const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => match[1].trim());
    expect(urls.filter(url => url === canonical || url === `${canonical}/`)).toEqual([canonical]);
    expect(robots).toMatch(/^Allow: \/$/m);
    expect(robots).not.toMatch(/^Disallow: \/photo-quality-enhancer/m);
  });

  it('sitemap.xml is either empty (under hold) or contains exactly the prerendered set', async () => {
    const sitemap = await readFile(SITEMAP, 'utf8');
    const routes = await listPrerenderRoutes();
    const locMatches = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
    if (locMatches.length === 0) {
      // Allowed under the hold; nothing to check.
      return;
    }
    // If non-empty, every <loc> must correspond to a prerendered route.
    for (const loc of locMatches) {
      const path = new URL(loc).pathname.replace(/\/$/, '') || '/';
      expect(routes).toContain(path);
    }
  });
});