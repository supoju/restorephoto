// Server-side entry. Bundled by esbuild to dist/server.js (CommonJS-free ESM).
// Exports a `render(pathname, ctx)` function that returns the full HTML
// document (with <html>, <head>, <body>) for the SSR preview server in
// scripts/preview.mjs.

import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/Home';
import { PricingPage } from '@/pages/Pricing';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { ContactPage } from '@/pages/Contact';
import { AboutPage } from '@/pages/About';
import { FaqPage } from '@/pages/Faq';
import {
  homeMeta,
  pricingMeta,
  privacyMeta,
  termsMeta,
  refundMeta,
  contactMeta,
  aboutMeta,
  faqMeta,
  PageMeta,
  absoluteUrl
} from '@/lib/page-meta';

interface RouteRender {
  meta: PageMeta;
  /** Render the page body as a React node. */
  body: () => React.ReactElement;
  /** robots meta value for <meta name="robots">. */
  robots: string;
}

const ROUTES: Record<string, RouteRender> = {
  // Stage 11C-FE technical SEO hold (contract §6.6): every HTML route
  // emits `noindex,follow` while `public_indexing=false`. The visible
  // copy, JSON-LD, and per-page schema are unchanged; only the
  // indexability flag is off. The same `X-Robots-Tag: noindex,follow`
  // header is added at the preview-server boundary so the signal is
  // redundant even if a downstream mirror strips meta tags.
  '/': {
    meta: homeMeta(),
    body: () => <HomePage />,
    robots: 'noindex,follow'
  },
  '/pricing': {
    meta: pricingMeta(),
    body: () => <PricingPage />,
    robots: 'noindex,follow'
  },
  '/privacy': {
    meta: privacyMeta(),
    body: () => <PrivacyPage />,
    robots: 'noindex,follow'
  },
  '/terms': {
    meta: termsMeta(),
    body: () => <TermsPage />,
    robots: 'noindex,follow'
  },
  '/refund': {
    meta: refundMeta(),
    body: () => <RefundPage />,
    robots: 'noindex,follow'
  },
  '/contact': {
    meta: contactMeta(),
    body: () => <ContactPage />,
    robots: 'noindex,follow'
  },
  '/about': {
    meta: aboutMeta(),
    body: () => <AboutPage />,
    robots: 'noindex,follow'
  },
  '/faq': {
    // /faq is a noindex stub today (per copy-freeze §4.8). Same FAQPage
    // schema is emitted but the page-level meta robots is noindex,follow.
    meta: faqMeta(),
    body: () => <FaqPage />,
    robots: 'noindex,follow'
  }
};

function normalizePath(p: string): string {
  // Strip trailing slash except for root; treat "/pricing/" same as "/pricing".
  if (p === '/' || p === '') return '/';
  if (p.length > 1 && p.endsWith('/')) return p.slice(0, -1);
  return p;
}

function escapeJsonLd(json: string): string {
  // Prevent breaking out of <script type="application/ld+json"> by escaping
  // any closing </script sequences inside JSON-LD strings.
  return json.replace(/<\/script/gi, '<\\/script');
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export interface RenderContext {
  /** Coarse referrer channel (organic_search / referral / social / direct).
   *  Used for analytics partitioning; not echoed back to the user. */
  referrerChannel?: string;
}

export default function render(pathname: string, ctx: RenderContext = {}): string {
  const normPath = normalizePath(pathname);
  const route = ROUTES[normPath];

  if (!route) {
    // Unknown route → 404. We render the home shell with a clear noindex
    // marker so it never leaks into the index. The preview server maps
    // unknown routes to a 404 status via Cache-Control / status header in
    // a separate layer.
    const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>404 – Page not found | {Brand}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,noarchive">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="canonical" href="https://{final-domain}/">
</head>
<body>
<main class="not-found">
<h1>Page not found</h1>
<p>We could not find that page. <a href="/">Return home</a>.</p>
</main>
</body>
</html>`;
    return html;
  }

  const { meta, body, robots } = route;
  const bodyHtml = renderToString(
    React.createElement(
      Layout,
      {
        currentPath: normPath,
        jsonLd: escapeJsonLd(meta.jsonLd)
      },
      body()
    )
  );

  // We render the JSON-LD a second time inside <head> so crawlers see it
  // without needing to execute client JS.
  const headJsonLd = escapeJsonLd(meta.jsonLd);

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${escapeAttr(meta.title)}</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="description" content="${escapeAttr(meta.description)}">
<meta name="robots" content="${escapeAttr(robots)}">
<meta name="referrer" content="strict-origin-when-cross-origin">
<meta property="og:title" content="${escapeAttr(meta.title)}">
<meta property="og:description" content="${escapeAttr(meta.description)}">
<meta property="og:type" content="website">
<meta property="og:url" content="${escapeAttr(meta.canonical)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${escapeAttr(meta.title)}">
<meta name="twitter:description" content="${escapeAttr(meta.description)}">
<link rel="canonical" href="${escapeAttr(meta.canonical)}">
<link rel="stylesheet" href="/build/styles.css">
<!--
  Project-owned Open Graph + Twitter card assets (contract §9 / SEO-D-03).
  These are local defaults; they are served same-origin from /og/... so
  the brand controls the asset surface until a final-domain canonical is
  activated by an Owner G3 decision. The URL embeds the {final-domain}
  placeholder; canonical_domain_enabled=false keeps the placeholder literal.
-->
<meta property="og:image" content="${escapeAttr(absoluteUrl('/og/og-default.png'))}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${escapeAttr(meta.h1)}">
<meta name="twitter:image" content="${escapeAttr(absoluteUrl('/og/twitter-default.png'))}">
<meta name="twitter:image:alt" content="${escapeAttr(meta.h1)}">
<script type="application/ld+json">${headJsonLd}</script>
</head>
<body data-referrer-channel="${escapeAttr(ctx.referrerChannel || 'direct')}">
<div id="app">${bodyHtml}</div>
<script src="/build/client.js" defer></script>
</body>
</html>`;
  return html;
}