// Stage 09E — preview server static-ops-resources test.
//
// Per docs/copy/stage-09-unified-repair-copy-contract.md §4.4 + the SEO
// recheck P0 SEO-RISK-09B-R1-01: the dev preview server MUST serve
// `/robots.txt`, `/sitemap.xml`, and `/llms.txt` as 200 + correct MIME.
// We spin up the preview.mjs on a temp port, hit each resource over
// real HTTP, and assert status, MIME, and a non-empty body. We also
// check query-string requests are pathname-mapped to the same body.

import { spawn, spawnSync, ChildProcess } from 'node:child_process';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import http from 'node:http';

const REPO_ROOT = resolve(__dirname, '..', '..', '..');
const PREVIEW = resolve(REPO_ROOT, 'apps/web/scripts/preview.mjs');
const DIST_SERVER = resolve(REPO_ROOT, 'apps/web/dist/server.cjs');

function pickPort(): number {
  // Use a port that is highly unlikely to collide with anything else.
  // We bind to 0 via a tiny probe so the OS picks a free ephemeral port.
  return new Promise<number>((res, rej) => {
    const probe = http.createServer(() => {});
    probe.listen(0, '127.0.0.1', () => {
      const addr = probe.address();
      if (addr && typeof addr === 'object') {
        const p = addr.port;
        probe.close(() => res(p));
      } else {
        probe.close(() => rej(new Error('no port')));
      }
    });
  }) as unknown as number;
}

async function pickPortAsync(): Promise<number> {
  return await new Promise<number>((res, rej) => {
    const probe = http.createServer(() => {});
    probe.listen(0, '127.0.0.1', () => {
      const addr = probe.address();
      if (addr && typeof addr === 'object') {
        const p = addr.port;
        probe.close(() => res(p));
      } else {
        probe.close(() => rej(new Error('no port')));
      }
    });
  });
}

function fetchHttp(
  port: number,
  pathname: string
): Promise<{ status: number; contentType: string; body: string }> {
  return new Promise((res, rej) => {
    const req = http.get(
      { host: '127.0.0.1', port, path: pathname, timeout: 10_000 },
      (r) => {
        const chunks: Buffer[] = [];
        r.on('data', (c: Buffer) => chunks.push(c));
        r.on('end', () => {
          const buf = Buffer.concat(chunks);
          res({
            status: r.statusCode || 0,
            contentType: String(r.headers['content-type'] || ''),
            body: buf.toString('utf8')
          });
        });
      }
    );
    req.on('error', rej);
    req.on('timeout', () => req.destroy(new Error('timeout')));
  });
}

describe('analytics release boundary', () => {
  const cwd = resolve(REPO_ROOT, 'apps/web');
  function resolveConfig(buildEnv: string, extra: Record<string,string> = {}, check = '') {
    const env = { ...process.env, NEXT_PUBLIC_BUILD_ENV: buildEnv };
    delete env.GA4_MEASUREMENT_ID;
    delete env.GA4_ENHANCED_MEASUREMENT_DISABLED;
    return spawnSync(process.execPath, ['--input-type=module', '-e',
      `import {buildEnv,validateProductionAnalytics} from './scripts/analytics-release-config.mjs';${check}console.log(buildEnv);`],
      {cwd,env:{...env,...extra},encoding:'utf8'});
  }

  test('preview resolves without production credentials and ignores legacy release values',()=>{
    expect(resolveConfig('preview').status).toBe(0);
    const preview=resolveConfig('preview',{GA4_MEASUREMENT_ID:'G-CONFLICT',GA4_ENHANCED_MEASUREMENT_DISABLED:'false'});
    expect(preview.status).toBe(0);
    expect(preview.stdout.trim()).toBe('preview');
  });

  test('production rejects missing settings and conflicting release values',()=>{
    expect(resolveConfig('production').status).toBe(0);
    const missing=resolveConfig('production',{},'validateProductionAnalytics({});');
    expect(missing.status).not.toBe(0);
    expect(missing.stderr).toContain('Invalid or incomplete production analytics settings');
    const conflict=resolveConfig('production',{GA4_MEASUREMENT_ID:'G-CONFLICT'});
    expect(conflict.status).not.toBe(0);
    expect(conflict.stderr).toContain('Conflicting production GA4');
    const unsafe=resolveConfig('production',{GA4_ENHANCED_MEASUREMENT_DISABLED:'false'});
    expect(unsafe.status).not.toBe(0);
    expect(unsafe.stderr).toContain('enhanced measurement must be disabled');
  });

  test('the full web build emits a hydratable homepage without injected tracker scripts',()=>{
    const html=readFileSync(resolve(cwd,'dist-static/index.html'),'utf8');
    expect(html).toContain('<div id="app">');
    expect(html).toContain('<script src="/build/client.js" defer></script>');
    expect(html).not.toMatch(/<script\b[^>]*(?:data-site-analytics|googletagmanager\.com|google-analytics\.com|clarity\.ms|cloudflareinsights\.com|plausible\.shipsolo\.io)/i);
    if(process.env.NEXT_PUBLIC_BUILD_ENV!=='production') {
      const client=readFileSync(resolve(cwd,'dist-static/build/client.js'),'utf8');
      const settings=JSON.parse(readFileSync(resolve(REPO_ROOT,'lib/site-config.json'),'utf8')).analyticsTags;
      for(const value of [settings.ga4,settings.clarity,settings.cloudflare,settings.gtm,settings.plausible.src]) {
        if(value)expect(client).not.toContain(value);
      }
    }
  });
});

describe('preview server ops resources (SEO-RISK-09B-R1-01)', () => {
  let server: ChildProcess | null = null;
  let port = 0;

  beforeAll(async () => {
    if (!existsSync(PREVIEW)) throw new Error('preview.mjs missing');
    if (!existsSync(DIST_SERVER)) {
      throw new Error('dist/server.cjs missing — run `npm run build:server` first');
    }
    port = await pickPortAsync();
    server = spawn('node', [PREVIEW], {
      cwd: REPO_ROOT,
      env: { ...process.env, PORT: String(port) },
      stdio: ['ignore', 'pipe', 'pipe']
    });
    // Wait until the server responds to a probe — at most 15 seconds.
    const deadline = Date.now() + 15_000;
    while (Date.now() < deadline) {
      try {
        const probe = await fetchHttp(port, '/robots.txt');
        if (probe.status === 200) return;
      } catch {
        // not ready yet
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

  test('GET / serves the homepage without executable analytics tags', async () => {
    const r = await fetchHttp(port, '/');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/html/);
    expect(r.body).toContain('<div id="app">');
    expect(r.body).not.toMatch(/<script\b[^>]*(?:data-site-analytics|googletagmanager\.com|google-analytics\.com|clarity\.ms|cloudflareinsights\.com|plausible\.shipsolo\.io)/i);
  });

  test('GET /robots.txt -> 200 + text/plain; non-empty body', async () => {
    const r = await fetchHttp(port, '/robots.txt');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/plain/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('GET /robots.txt?cache=bust -> 200 + text/plain (pathname-safe mapping)', async () => {
    const r = await fetchHttp(port, '/robots.txt?cache=bust');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/plain/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('GET /sitemap.xml -> 200 + application/xml; non-empty body', async () => {
    const r = await fetchHttp(port, '/sitemap.xml');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^application\/xml/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('GET /sitemap.xml?cache=bust -> 200 + application/xml (pathname-safe mapping)', async () => {
    const r = await fetchHttp(port, '/sitemap.xml?cache=bust');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^application\/xml/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('GET /llms.txt -> 200 + text/plain; non-empty body', async () => {
    const r = await fetchHttp(port, '/llms.txt');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/plain/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('GET /llms.txt?cache=bust -> 200 + text/plain (pathname-safe mapping)', async () => {
    const r = await fetchHttp(port, '/llms.txt?cache=bust');
    expect(r.status).toBe(200);
    expect(r.contentType).toMatch(/^text\/plain/);
    expect(r.body.length).toBeGreaterThan(0);
  });

  test('Cache-Control header is set on ops resources (5 min)', async () => {
    // We don't have a separate API for headers, so we issue a HEAD-equivalent
    // GET and check via a custom socket-level probe.
    const r = await new Promise<{ 'cache-control': string | undefined }>((res, rej) => {
      const req = http.get(
        { host: '127.0.0.1', port, path: '/robots.txt', method: 'GET' },
        (resp) => {
          resp.resume();
          resp.on('end', () => res({ 'cache-control': resp.headers['cache-control'] }));
        }
      );
      req.on('error', rej);
    });
    expect(r['cache-control']).toBeDefined();
    expect(r['cache-control']).toMatch(/max-age=300/);
  });
});
