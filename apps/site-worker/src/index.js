// RestorePhoto site edge: the sole production indexing release layer.
// Static HTML remains noindex. Only the explicit string flag, canonical HTTPS
// origin, a registered public path, and a successful HTML response permit indexing.
// API forwarding takes precedence and preserves the original Request and every
// response field except X-Robots-Tag. No external proxy or CORS fallback.
// Canonical site redirects, dynamic robots/sitemap, and hard HTML 404s run before
// assets can expose stale SEO files, temporary aliases, or a SPA soft-404.

/**
 * Decide whether the request should be forwarded to the API Service Binding.
 *
 * Exact /api or /api/... — but NOT bare /apicake, /apidev, /apiary etc.
 */
export function isApiPath(pathname) {
  return pathname === '/api' || pathname.startsWith('/api/');
}

/**
 * Strip the inbound response's Content-Length so the runtime can re-derive
 * it for the proxied body. Without this, downstream middleware that
 * mutates the body would lie about the length.
 */
function withoutContentLength(headers) {
  const out = new Headers(headers);
  out.delete('content-length');
  return out;
}

function addHtmlSecurityHeaders(headers) {
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('X-Frame-Options', 'DENY');
  headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  return headers;
}

/**
 * Append X-Robots-Tag: noindex,follow to HTML responses and return a new
 * Response. Non-HTML responses pass through with their headers intact.
 *
 * Detection: Content-Type starts with "text/html" (case-insensitive). The
 * prerendered 404 page also carries text/html so this is safe.
 *
 * Existing X-Robots-Tag is replaced so a stale prerendered header cannot
 * override the staging hold.
 */
const PUBLIC_PATHS = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/examples/', '/guides/', '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/guides/how-to-scan-old-photos/', '/guides/how-to-restore-old-photos/', '/guides/restorephoto/', '/tools/crop-rotate-photo/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/'];
const HTML_PATHS = new Set([...PUBLIC_PATHS, '/auth/complete/']);
const ORIGIN = 'https://restorephoto.org';
const RESTORATION_GUIDE = '/guides/how-to-restore-old-photos/';

// Prerender supplies the committed guide revision date. Passing no date
// produces the empty response used when indexing is disabled.
export function renderSitemap(guideLastModified) {
  const entries = guideLastModified ? PUBLIC_PATHS.map(path => {
    const lastmod = path === RESTORATION_GUIDE ? `<lastmod>${guideLastModified}</lastmod>` : '';
    return `<url><loc>${ORIGIN}${path}</loc>${lastmod}</url>`;
  }).join('') : '';
  return `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;
}
function publicIndexing(url, env) {
  return env.public_indexing === 'true' && url.origin === ORIGIN;
}

// Only trusted constant directives are injected; parse HTML with the edge runtime,
// never regex-replace HTML (which could corrupt script strings or verification).
function htmlRobots(response, directive) {
  const headers = addHtmlSecurityHeaders(withoutContentLength(response.headers));
  // No runtime parser means no production release. Static HTML is always noindex.
  if (typeof HTMLRewriter === 'undefined' && directive === 'index,follow') directive = 'noindex,follow';
  headers.set('X-Robots-Tag', directive);
  headers.delete('etag');
  const out = new Response(response.body, { status: response.status, statusText: response.statusText, headers });
  if (typeof HTMLRewriter === 'undefined' || !response.body) return out;
  return new HTMLRewriter()
    .on('head meta', { element(element) {
      const name = (element.getAttribute('name') || '').toLowerCase();
      if (['robots', 'googlebot', 'bingbot'].includes(name)) element.remove();
    } })
    .on('head link', { element(element) {
      if (directive === 'noindex,noarchive' && (element.getAttribute('rel') || '').toLowerCase() === 'canonical') element.remove();
    } })
    .on('head', { element(element) {
      element.append(`<meta name="robots" content="${directive}">`, { html: true });
    } })
    .transform(out);
}

export function addNoindexHeader(response) {
  const ct = response.headers.get('content-type') || '';
  if (!ct.toLowerCase().startsWith('text/html')) return response;
  const headers = addHtmlSecurityHeaders(withoutContentLength(response.headers));
  headers.set('X-Robots-Tag', 'noindex,follow');
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers
  });
}

/**
 * Replace an inbound static asset's Content-Type with the asset's prerendered
 * MIME so a misconfigured upstream Content-Type cannot shadow the canonical
 * .js/.css/.png MIME under nosniff.
 *
 * For unknown extensions we leave the inbound Content-Type as-is — the
 * prerendered asset is authoritative.
 */
export function mapAssetMime(pathname) {
  if (pathname.endsWith('.js') || pathname.endsWith('.mjs')) return 'text/javascript; charset=utf-8';
  if (pathname.endsWith('.css')) return 'text/css; charset=utf-8';
  if (pathname.endsWith('.html')) return 'text/html; charset=utf-8';
  if (pathname.endsWith('.json')) return 'application/json; charset=utf-8';
  if (pathname.endsWith('.svg')) return 'image/svg+xml';
  if (pathname.endsWith('.png')) return 'image/png';
  if (pathname.endsWith('.jpg') || pathname.endsWith('.jpeg')) return 'image/jpeg';
  if (pathname.endsWith('.webp')) return 'image/webp';
  if (pathname.endsWith('.txt')) return 'text/plain; charset=utf-8';
  if (pathname.endsWith('.xml')) return 'application/xml; charset=utf-8';
  // Stage 12C-R2 (P1-4): the project-owned favicon. Every rendered document
  // links /favicon.ico, so the asset must come back with an icon MIME under
  // nosniff instead of falling through to the upstream Content-Type.
  if (pathname.endsWith('.ico')) return 'image/x-icon';
  return null;
}

/**
 * Render the 404 page using the prerendered /404.html bytes. Wraps the
 * static body with an explicit 404 status and the staging noindex header.
 */
export function buildNotFoundResponse(notFoundAssetResponse) {
  const headers = addHtmlSecurityHeaders(withoutContentLength(notFoundAssetResponse.headers));
  headers.set('Content-Type', 'text/html; charset=utf-8');
  headers.set('X-Robots-Tag', 'noindex,noarchive');
  headers.set('Cache-Control', 'no-store');
  headers.delete('location');
  return new Response(notFoundAssetResponse.body, {
    status: 404,
    statusText: 'Not Found',
    headers
  });
}

/**
 * Cloudflare Worker entry. Exported as default so wrangler picks it up.
 */
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const path = url.pathname;

    // 1. Exact /api and /api/* → Service Binding. No external URL, no CORS,
    //    no body rewrite, no header filter — the binding sees the original
    //    Request and streams the response back.
    if (isApiPath(path)) {
      if (!env.API || typeof env.API.fetch !== 'function') {
        return new Response(
          JSON.stringify({ error: { code: 'API_BINDING_UNAVAILABLE', message: 'Service binding is not configured' } }),
          { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'X-Robots-Tag': 'noindex' } }
        );
      }
      const response = await env.API.fetch(request);
      const headers = new Headers(response.headers);
      headers.set('X-Robots-Tag', 'noindex');
      return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
    }

    // Redirect only site traffic, never API/OAuth business requests. Exact hosts
    // avoid turning arbitrary preview/attacker hosts into production aliases.
    const target = new URL(url);
    if (['restorephoto.org', 'www.restorephoto.org'].includes(url.hostname)) {
      target.protocol = 'https:';
      target.host = 'restorephoto.org';
    }
    for (const route of HTML_PATHS) {
      if (path === `${route}index.html` || (route !== '/' && path === route.slice(0, -1))) target.pathname = route;
    }
    if (target.href !== url.href) {
      const location = target.origin === url.origin ? target.pathname + target.search : target.href;
      // Redirect aliases are intentionally excluded in favor of their canonical
      // destination. Do not attach noindex: it creates a conflicting signal and
      // makes Search Console classify a healthy alias as a noindex defect.
      return new Response(null, { status: 308, headers: { Location: location } });
    }

    // Gate the generated sitemap before exposing the prerendered URL set.
    if (path === '/robots.txt' || path === '/sitemap.xml') {
      const index = publicIndexing(url, env);
      const sitemap = path === '/sitemap.xml';
      const head = request.method === 'HEAD';
      const headers = {
        'Content-Type': sitemap ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
      };
      if (sitemap && index) {
        const asset = await env.ASSETS?.fetch(new Request(new URL('/sitemap.xml', url), { method: head ? 'HEAD' : 'GET' }));
        if (asset?.status !== 200 || !/^(?:application|text)\/xml(?:\s*;|$)/i.test(asset.headers.get('content-type') || '')) {
          return new Response(head ? null : renderSitemap(), { status: 503, headers });
        }
        return new Response(head ? null : asset.body, { headers });
      }
      const body = sitemap ? renderSitemap()
        : `# HTML noindex directives remain crawlable; public rendering assets are allowed.\nUser-agent: *\nAllow: /\nDisallow: /api$\nDisallow: /api/\n${index ? `Sitemap: ${ORIGIN}/sitemap.xml\n` : ''}`;
      return new Response(head ? null : body, { headers });
    }

    // 2. Static assets (HTML, CSS, JS, images, ops resources).
    if (!env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return new Response('Static asset binding missing', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    const notFound = async () => {
      const template = await env.ASSETS.fetch(new Request(new URL('/404.html', url)));
      // Static Assets may redirect /404.html to /404. Never expose that soft-404
      // or follow arbitrary Location values; use a safe offline fallback instead.
      const source = template.status === 200 && (template.headers.get('content-type') || '').toLowerCase().startsWith('text/html')
        ? template
        : new Response('<!doctype html><html lang="en"><head><title>Page not found</title><meta name="robots" content="noindex,noarchive"></head><body><h1>Page not found</h1><a href="/">Home</a></body></html>');
      const response = htmlRobots(buildNotFoundResponse(source), 'noindex,noarchive');
      return request.method === 'HEAD' ? new Response(null, response) : response;
    };
    if (['/404', '/404.html', '/404/'].includes(path)) return notFound();
    const assetResponse = await env.ASSETS.fetch(request);

    const requestAccept = (request.headers.get('accept') || '').toLowerCase();
    const wantsHtml = requestAccept.includes('text/html') || requestAccept === '*/*' || requestAccept === '';
    const isHtml = (assetResponse.headers.get('content-type') || '').toLowerCase().startsWith('text/html');
    if ((assetResponse.status === 404 && (wantsHtml || isHtml)) || (isHtml && !HTML_PATHS.has(path))) return notFound();

    // 4. For known asset extensions, force the canonical asset MIME so a
    //    misconfigured upstream Content-Type cannot shadow the nosniff gate.
    //    Only rewrite when we have a known mapping; otherwise preserve the
    //    asset's header (e.g. for prerendered /index.html with no extension).
    const mapped = mapAssetMime(path);
    let finalResponse = assetResponse;
    if (mapped) {
      const headers = withoutContentLength(assetResponse.headers);
      headers.set('Content-Type', mapped);
      finalResponse = new Response(assetResponse.body, {
        status: assetResponse.status,
        statusText: assetResponse.statusText,
        headers
      });
    }

    // 5. Synchronize head + HTTP robots under the same failclosed policy.
    // Non-HTML resources retain the existing MIME/cache/security behavior.
    if (!(finalResponse.headers.get('content-type') || '').toLowerCase().startsWith('text/html')) return finalResponse;
    const index = publicIndexing(url, env) && PUBLIC_PATHS.includes(path) && finalResponse.status === 200;
    return htmlRobots(finalResponse, index ? 'index,follow' : 'noindex,follow');
  }
};

// (helpers above are already exported individually)
