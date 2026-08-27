// Site Worker for RestorePhoto staging.
//
// Architecture (Stage 11C-FE2):
//   - bind ASSETS (Workers Static Assets) — deterministic prerendered HTML, client
//     JS/CSS, robots/sitemap/llms, project-owned OG assets
//   - bind API (Service Binding -> restorephoto-staging-api) — exact same-origin
//     /api/* forwarding, no external URL/CORS fallback
//
// Contract:
//   - /api and /api/* → forwarded byte-exact to env.API.fetch(request)
//     with the original method, headers, and body (incl. cookies).
//   - All other requests → served from env.ASSETS.fetch(request).
//   - HTML responses get X-Robots-Tag: noindex,follow appended (staging hold).
//   - JS/CSS/image responses preserve their static Content-Type untouched.
//   - Unknown HTML route → returns 404 with the prerendered /404.html body
//     and X-Robots-Tag: noindex,noarchive.
//   - Not an open proxy. Only exact /api(/.*)? targets reach the binding.
//
// Non-goals: rewrite routes, transform bodies, add CORS fallback, log bodies,
// or serve anything beyond the configured ASSETS binding.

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
          { status: 503, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } }
        );
      }
      return env.API.fetch(request);
    }

    // 2. Static assets (HTML, CSS, JS, images, ops resources).
    if (!env.ASSETS || typeof env.ASSETS.fetch !== 'function') {
      return new Response('Static asset binding missing', { status: 500, headers: { 'content-type': 'text/plain; charset=utf-8' } });
    }
    const assetResponse = await env.ASSETS.fetch(request);

    // 3. Unknown route → ASSETS returns 404. For HTML requests, swap to the
    //    prerendered /404.html body so users get the same offline page.
    const requestAccept = (request.headers.get('accept') || '').toLowerCase();
    const wantsHtml = requestAccept.includes('text/html') || requestAccept === '*/*' || requestAccept === '';
    if (assetResponse.status === 404 && wantsHtml) {
      const notFoundReq = new Request(new URL('/404.html', url));
      const notFoundAsset = await env.ASSETS.fetch(notFoundReq);
      if (notFoundAsset.status === 200) {
        return buildNotFoundResponse(notFoundAsset);
      }
      // 404.html itself missing — fall through with original 404.
    }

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

    // 5. Always tag HTML responses with X-Robots-Tag: noindex,follow (staging
    //    hold). Non-HTML responses pass through unchanged.
    return addNoindexHeader(finalResponse);
  }
};

// (helpers above are already exported individually)