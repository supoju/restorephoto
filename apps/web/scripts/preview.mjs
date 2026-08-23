#!/usr/bin/env node
// Minimal SSR dev/preview server: inlines fresh client bundle, renders pages, serves assets and static files.
import http from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { dirname, resolve, extname, join } from 'node:path';
import { pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = resolve(__dirname, '..');
const distServerPath = resolve(root, 'dist/server.cjs');
const port = Number(process.env.PORT || 5173);

let render;
try {
  // The server bundle is built as CommonJS (build-server.mjs sets
  // format=cjs). We use createRequire to load it from the .mjs preview
  // server without dynamic-import restrictions.
  const { createRequire } = await import('node:module');
  const requireFromHere = createRequire(import.meta.url);
  render = requireFromHere(distServerPath).default;
} catch (e) {
  console.error('Failed to load dist/server.js. Run `npm run build:server` first.', e.message);
  process.exit(1);
}

const mime = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8'
};

const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);

    // Static assets in public/. The preview server root (this script's
    // resolved `root`) is apps/web/, so absolute URLs like /assets/x.png map
    // to root + 'public' + url.pathname, NOT root + 'apps/web/public' + …
      // (the previous prefix was wrong and made hero assets 404).
    //
    // Per Stage 09E SEO-RISK-09B-R1-01: we also serve the three SEO/ops
    // resources at the exact root paths `/robots.txt`, `/sitemap.xml`,
    // `/llms.txt`. The MIME map below maps each root path to the canonical
    // Content-Type the contract §4.4 specifies. Query strings on these
    // root paths are ignored (pathname-safe mapping) so e.g. requests
    // for `/sitemap.xml?foo=bar` are served the same bytes as `/sitemap.xml`.
    const STATIC_OPS_RESOURCES = {
      '/robots.txt': 'text/plain; charset=utf-8',
      '/sitemap.xml': 'application/xml; charset=utf-8',
      '/llms.txt': 'text/plain; charset=utf-8'
    };

    if (url.pathname.startsWith('/build/') || url.pathname.startsWith('/assets/') || url.pathname === '/client.js') {
      let assetPath;
      if (url.pathname === '/client.js') {
        assetPath = resolve(root, 'public/build/client.js');
      } else {
        assetPath = resolve(root, 'public' + url.pathname);
      }
      try {
        const buf = await readFile(assetPath);
        res.statusCode = 200;
        res.setHeader('Content-Type', mime[extname(assetPath)] || 'application/octet-stream');
        if (url.pathname.startsWith('/build/') || url.pathname === '/client.js') {
          res.setHeader('Cache-Control', 'no-store');
        }
        res.end(buf);
        return;
      } catch {
        res.statusCode = 404;
        res.end('Not Found');
        return;
      }
    }

    // Per §4.4: serve the three ops resources as 200 + correct MIME +
    // short cache-control. Pathname-safe mapping strips any query string.
    const opsMime = STATIC_OPS_RESOURCES[url.pathname];
    if (opsMime) {
      const opsPath = resolve(root, 'public' + url.pathname);
      try {
        const buf = await readFile(opsPath);
        res.statusCode = 200;
        res.setHeader('Content-Type', opsMime);
        res.setHeader('Cache-Control', 'public, max-age=300');
        res.end(buf);
        return;
      } catch {
        // Fall through to SSR rather than returning 404; defensive against
        // future file drift.
      }
    }

    // Coarse referrer-domain attribution (privacy-safe, never forced null)
    const refHeader = req.headers.referer || req.headers.referrer || '';
    let referrerChannel = 'direct';
    try {
      if (refHeader) {
        const refUrl = new URL(refHeader);
        const host = refUrl.hostname.toLowerCase();
        if (host.includes('google.')) referrerChannel = 'organic_search';
        else if (host.includes('bing.')) referrerChannel = 'organic_search';
        else if (host.includes('duckduckgo.') || host.includes('yahoo.') || host.includes('baidu.')) referrerChannel = 'organic_search';
        else if (host.includes('facebook.') || host.includes('twitter.') || host.includes('x.com') || host.includes('linkedin.') || host.includes('reddit.') || host.includes('t.co')) referrerChannel = 'social';
        else referrerChannel = 'referral';
      }
    } catch {}

    res.setHeader('Referrer-Channel', referrerChannel);

    const html = await render(url.pathname, { referrerChannel });
    res.statusCode = 200;
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader('Cache-Control', 'no-store');
    res.end(html);
  } catch (e) {
    console.error(e);
    res.statusCode = 500;
    res.end('Internal Server Error');
  }
});

server.listen(port, '127.0.0.1', () => {
  console.log(`Stage 08A preview server listening on http://127.0.0.1:${port}`);
});
