import siteConfig from '../../../lib/site-config.json' with { type: 'json' };

// RestorePhoto site edge: the sole production indexing release layer.
// Static HTML remains noindex. Only the explicit string flag, canonical HTTPS
// origin, registered public paths, and a successful HTML response permit indexing.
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
const UNBLUR_GUIDE = '/how-to-unblur-a-photo';
const AI_PHOTO_RESTORATION = '/ai-photo-restoration';
const PHOTO_QUALITY_ENHANCER = '/photo-quality-enhancer';
const PUBLIC_PATHS = ['/', '/pricing/', '/about/', '/contact/', '/privacy/', '/terms/', '/refund/', '/cookies/', '/faq/', '/examples/', '/guides/', UNBLUR_GUIDE, AI_PHOTO_RESTORATION, PHOTO_QUALITY_ENHANCER, '/restore-blurry-face-photo/', '/restore-old-family-photos/', '/guides/how-to-scan-old-photos/', '/guides/how-to-restore-old-photos/', '/guides/restorephoto/', '/tools/crop-rotate-photo/', '/restore-scratched-photos/', '/restore-faded-photos/', '/restore-old-wedding-photos/'];
const HTML_PATHS = new Set([...PUBLIC_PATHS, '/auth/complete/']);
const ORIGIN = 'https://restorephoto.org';
const PRODUCTION_HOSTS = new Set(['restorephoto.org', 'www.restorephoto.org']);

// Match the production Wrangler routes AND its explicit runtime flag. Never
// infer the environment from a binding's presence or forwarded request headers.
// A staging hold overrides a conflicting production flag. Staging has its own
// service binding and may forward only the explicitly gated event endpoint.
function canForwardToProduction(url, env) {
  return (url.protocol === 'https:' || url.protocol === 'http:')
    && PRODUCTION_HOSTS.has(url.host)
    && env.public_indexing === 'true'
    && env.staging_hold === undefined;
}

function canForwardStagingEvent(request, url, env) {
  // Exact staging site origin and both standalone Wrangler flags are required.
  // Never use request headers, an external URL or a production fallback.
  return request.method === 'POST'
    && url.pathname === '/api/_site/events'
    && url.origin === 'https://restorephoto-staging.syaoyong.workers.dev'
    && env.staging_hold === 'true'
    && env.public_indexing === 'false';
}

function publicIndexing(url, env) {
  return env.public_indexing === 'true' && env.staging_hold === undefined && url.origin === ORIGIN;
}

function analyticsSources(tags) {
  const scripts = [];
  const connections = [];
  const images = [];
  if (tags?.ga4 || tags?.gtm) {
    scripts.push('https://www.googletagmanager.com');
    const collectors = ['https://www.google-analytics.com', 'https://region1.google-analytics.com', 'https://analytics.google.com', 'https://region1.analytics.google.com'];
    connections.push('https://www.googletagmanager.com', ...collectors);
    images.push('https://www.googletagmanager.com', ...collectors);
  }
  if (tags?.clarity) {
    scripts.push('https://www.clarity.ms', 'https://scripts.clarity.ms');
    // Clarity selects a regional collector at runtime. Restrict its wildcard
    // to the vendor's collection domain, never executable script sources.
    connections.push('https://www.clarity.ms', 'https://c.clarity.ms', 'https://*.clarity.ms', 'https://c.bing.com');
    images.push('https://c.clarity.ms', 'https://*.clarity.ms', 'https://c.bing.com');
  }
  if (tags?.cloudflare) {
    scripts.push('https://static.cloudflareinsights.com');
    connections.push('https://cloudflareinsights.com');
  }
  if (tags?.plausible?.src && tags.plausible.domain) {
    try {
      const url = new URL(tags.plausible.src);
      if (url.protocol === 'https:' && !url.username && !url.password && /^[a-z0-9.-]+$/i.test(url.hostname)) {
        scripts.push(url.origin);
        connections.push(url.origin);
      }
    } catch { /* An invalid optional vendor URL must not break the site. */ }
  }
  return { 'script-src': scripts, 'script-src-elem': scripts, 'connect-src': connections, 'img-src': images };
}

// The production loader is static: its CSP must not depend on a settings API.
const ANALYTICS_SOURCES = analyticsSources({
  ...siteConfig.analyticsTags,
  gtm: siteConfig.analyticsTags?.gtm || 'GTM-5NXZC99N'
});
// Keep same-origin event delivery available even under an upstream
// connect-src 'none'. No additional third-party connection is implied.
ANALYTICS_SOURCES['connect-src'].unshift("'self'");

function productionCsp(policy) {
  // Each policy is enforced independently. Preserve existing sources, including
  // nonces and hashes, and inherit default-src when adding a missing directive.
  return policy.split(',').map(part => {
    const directives = part.split(';').map(value => value.trim()).filter(Boolean);
    const names = directives.map(value => value.split(/\s+/, 1)[0].toLowerCase());
    const defaults = directives[names.indexOf('default-src')]?.split(/\s+/).slice(1);
    for (const [name, additions] of Object.entries(ANALYTICS_SOURCES)) {
      if (!additions.length) continue;
      const index = names.indexOf(name);
      if (index < 0 && name === 'script-src-elem') continue;
      if (index < 0 && !defaults && part.trim()) continue;
      // Without an upstream policy, constrain only scripts and connections.
      // Keep the site's same-origin client, API and Turnstile available.
      if (index < 0 && !defaults && name === 'img-src') continue;
      const existing = index >= 0 ? directives[index].split(/\s+/).slice(1)
        : defaults ?? ["'self'", 'https://challenges.cloudflare.com'];
      const sources = new Set([...existing.filter(value => value.toLowerCase() !== "'none'"), ...additions]);
      const updated = `${name} ${[...sources].join(' ')}`;
      if (index >= 0) directives[index] = updated;
      else directives.push(updated);
    }
    return directives.join('; ');
  }).join(', ');
}

// Only trusted constant directives are injected; parse HTML with the edge runtime,
// never regex-replace HTML (which could corrupt script strings or verification).
function htmlRobots(response, directive, production = false) {
  const headers = addHtmlSecurityHeaders(withoutContentLength(response.headers));
  // Never let an upstream asset error outlive a corrected deployment.
  // Successful pages retain the normal Static Assets revalidation policy.
  if (response.status >= 400) {
    headers.set('Cache-Control', 'no-store');
    headers.delete('CDN-Cache-Control');
    headers.delete('Cloudflare-CDN-Cache-Control');
    headers.delete('Expires');
  }
  if (production) {
    const policy = productionCsp(headers.get('Content-Security-Policy') || '');
    if (policy) headers.set('Content-Security-Policy', policy);
  }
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
      if (production && element.getAttribute('http-equiv')?.trim().toLowerCase() === 'content-security-policy') {
        const policy = element.getAttribute('content');
        if (policy) element.setAttribute('content', productionCsp(policy));
      }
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

    // 1. Gate every API route before accessing the binding, redirecting or
    //    serving assets. Never fall back to a network URL or static HTML.
    //    Authorized requests retain their original method, headers and body.
    if (isApiPath(path)) {
      const authorized = canForwardToProduction(url, env) || canForwardStagingEvent(request, url, env);
      if (!authorized || typeof env.API?.fetch !== 'function') {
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
    if (PRODUCTION_HOSTS.has(url.hostname)) {
      target.protocol = 'https:';
      target.host = 'restorephoto.org';
    }
    for (const route of HTML_PATHS) {
      const directory = route.endsWith('/') ? route : `${route}/`;
      if (path === `${directory}index.html` || path === directory || path === directory.slice(0, -1)) target.pathname = route;
    }
    // Resolve both search aliases alongside host normalization in a single redirect.
    if (path === '/photo-enhancer' || path === '/photo-enhancer/') {
      target.pathname = PHOTO_QUALITY_ENHANCER;
    }
    if (target.href !== url.href) {
      const location = target.origin === url.origin ? target.pathname + target.search : target.href;
      // Redirect aliases are intentionally excluded in favor of their canonical
      // destination. Do not attach noindex: it creates a conflicting signal and
      // makes Search Console classify a healthy alias as a noindex defect.
      return new Response(null, { status: 308, headers: { Location: location } });
    }

    // Ops are generated here, never read from potentially stale static files.
    if (path === '/robots.txt' || path === '/sitemap.xml') {
      const index = publicIndexing(url, env);
      const sitemap = path === '/sitemap.xml';
      const body = sitemap
        ? `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${index ? PUBLIC_PATHS.map(p => `<url><loc>${ORIGIN}${p}</loc></url>`).join('') : ''}</urlset>`
        : `# HTML noindex directives remain crawlable; public rendering assets are allowed.\nUser-agent: *\nAllow: /\nDisallow: /api$\nDisallow: /api/\n${index ? `Sitemap: ${ORIGIN}/sitemap.xml\n` : ''}`;
      return new Response(request.method === 'HEAD' ? null : body, { headers: {
        'Content-Type': sitemap ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8',
        'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff'
      } });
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
    // Slashless HTML canonicals still use prerendered directory indexes.
    // Resolve them internally to avoid an ASSETS redirect.
    let assetRequest = request;
    if (HTML_PATHS.has(path) && !path.endsWith('/')) {
      const assetUrl = new URL(url);
      assetUrl.pathname = `${path}/`;
      assetRequest = new Request(assetUrl, request);
    }
    let assetResponse = await env.ASSETS.fetch(assetRequest);
    // Prerender writes <route>/index.html. Prefer Wrangler's directory lookup,
    // but allow an exact-file lookup if the binding misses that directory.
    // Never probe unknown paths, substitute the home page, or follow an alias
    // redirect back to the public canonical URL.
    if (assetResponse.status === 404 && path !== '/' && HTML_PATHS.has(path)
      && (request.method === 'GET' || request.method === 'HEAD')) {
      const indexUrl = new URL(assetRequest.url);
      indexUrl.pathname += 'index.html';
      const indexRequest = new Request(indexUrl, assetRequest);
      const indexResponse = await env.ASSETS.fetch(new Request(indexRequest, { redirect: 'manual' }));
      if (indexResponse.status === 200 && !indexResponse.redirected
        && (indexResponse.headers.get('content-type') || '').toLowerCase().startsWith('text/html')) {
        assetResponse = indexResponse;
      }
    }

    const requestAccept = (request.headers.get('accept') || '').toLowerCase();
    const wantsHtml = requestAccept.includes('text/html') || requestAccept === '*/*' || requestAccept === '';
    const isHtml = (assetResponse.headers.get('content-type') || '').toLowerCase().startsWith('text/html');
    if ((assetResponse.status === 404 && (HTML_PATHS.has(path) || wantsHtml || isHtml)) || (isHtml && !HTML_PATHS.has(path))) return notFound();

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
    return htmlRobots(finalResponse, index ? 'index,follow' : 'noindex,follow', index);
  }
};

// (helpers above are already exported individually)
