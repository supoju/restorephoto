// Server-side entry. Bundled by esbuild to dist/server.js (CommonJS-free ESM).
// Exports a `render(pathname, ctx)` function that returns the full HTML
// document (with <html>, <head>, <body>) for the SSR preview server in
// scripts/preview.mjs.
//
// Stage 12B-R3 (Owner decision sync, 2026-08-25):
//   - The 404 fallback template literal is now bound to `RestorePhoto`
//     and `restorephoto.org` (no `{Brand}` / `{final-domain}` literal
//     remains on the public 404 surface).
//   - The canonical URL layer in page-meta.ts now emits
//     `https://restorephoto.org/...` literally per Owner G3 sign-off.
//   - The §11 SEO indexing hold (`public_indexing = false`) keeps the
//     noindex flag in place; DNS binding / production deploy remain
//     gated by a separate Owner Release Gate.
//   See docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';
import { renderToString } from 'react-dom/server';
import { Layout } from '@/components/Layout';
import { HomePage } from '@/pages/Home';
import { GrowthPage } from '@/pages/Growth';
import { RestorePhotoGuide } from '@/pages/RestorePhotoGuide';
import { HowToUnblurPhoto } from '@/pages/HowToUnblurPhoto';
import { AiPhotoRestoration } from '@/pages/AiPhotoRestoration';
import { PhotoQualityEnhancerPage } from '@/pages/PhotoQualityEnhancer';
import { ScenarioPage } from '@/pages/Scenario';
import { scenarioMeta } from '@/lib/scenario-content';
import { growthMeta } from '@/lib/growth-content';
import { PricingPage } from '@/pages/Pricing';
import { PrivacyPage } from '@/pages/Privacy';
import { TermsPage } from '@/pages/Terms';
import { RefundPage } from '@/pages/Refund';
import { ContactPage } from '@/pages/Contact';
import { AboutPage } from '@/pages/About';
import { FaqPage } from '@/pages/Faq';
import { CookiesPage } from '@/pages/Cookies';
import { AuthCompletionPage } from '@/pages/AuthCompletion';
import { PhotoPreparationPage } from '@/pages/PhotoPreparation';
import {
  homeMeta,
  restorePhotoGuideMeta,
  howToUnblurPhotoMeta,
  aiPhotoRestorationMeta,
  photoQualityEnhancerMeta,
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
  '/restore-scratched-photos': { meta: scenarioMeta('/restore-scratched-photos'), body: () => <ScenarioPage path="/restore-scratched-photos" />, robots: 'noindex,follow' },
  '/restore-faded-photos': { meta: scenarioMeta('/restore-faded-photos'), body: () => <ScenarioPage path="/restore-faded-photos" />, robots: 'noindex,follow' },
  '/restore-old-wedding-photos': { meta: scenarioMeta('/restore-old-wedding-photos'), body: () => <ScenarioPage path="/restore-old-wedding-photos" />, robots: 'noindex,follow' },
  '/guides/how-to-restore-old-photos': { meta: growthMeta('/guides/how-to-restore-old-photos'), body: () => <GrowthPage path="/guides/how-to-restore-old-photos" />, robots: 'noindex,follow' },
  '/examples': { meta: growthMeta('/examples'), body: () => <GrowthPage path="/examples" />, robots: 'noindex,follow' },
  '/guides': { meta: growthMeta('/guides'), body: () => <GrowthPage path="/guides" />, robots: 'noindex,follow' },
  '/guides/restorephoto': { meta: restorePhotoGuideMeta(), body: () => <RestorePhotoGuide />, robots: 'noindex,follow' },
  '/how-to-unblur-a-photo': { meta: howToUnblurPhotoMeta(), body: () => <HowToUnblurPhoto />, robots: 'noindex,follow' },
  '/ai-photo-restoration': { meta: aiPhotoRestorationMeta(), body: () => <AiPhotoRestoration />, robots: 'noindex,follow' },
  '/photo-quality-enhancer': { meta: photoQualityEnhancerMeta(), body: () => <PhotoQualityEnhancerPage />, robots: 'noindex,follow' },
  '/restore-blurry-face-photo': { meta: growthMeta('/restore-blurry-face-photo'), body: () => <GrowthPage path="/restore-blurry-face-photo" />, robots: 'noindex,follow' },
  '/restore-old-family-photos': { meta: growthMeta('/restore-old-family-photos'), body: () => <GrowthPage path="/restore-old-family-photos" />, robots: 'noindex,follow' },
  '/guides/how-to-scan-old-photos': { meta: growthMeta('/guides/how-to-scan-old-photos'), body: () => <GrowthPage path="/guides/how-to-scan-old-photos" />, robots: 'noindex,follow' },
  '/tools/crop-rotate-photo': { meta: {title:'Crop and Rotate Photos Online — Local Browser Tool | RestorePhoto',description:'Crop and rotate JPG, PNG, and WebP photos locally in your browser, then export a new copy.',canonical:absoluteUrl('/tools/crop-rotate-photo/'),h1:'Crop and Rotate Photos in Your Browser',jsonLd:JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',name:'Crop and Rotate Photos',applicationCategory:'MultimediaApplication',isAccessibleForFree:true,operatingSystem:'Any',url:'https://restorephoto.org/tools/crop-rotate-photo/'})},body:()=> <PhotoPreparationPage/>,robots:'noindex,follow'},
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
  },
  '/cookies': {
    meta: { title: 'Cookie Policy | RestorePhoto', description: 'How RestorePhoto uses essential session cookies and provider services.', canonical: absoluteUrl('/cookies'), h1: 'Cookie Policy', jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Cookie Policy', url: absoluteUrl('/cookies') }) },
    body: () => <CookiesPage />,
    robots: 'noindex,follow'
  },
  '/auth/complete': {
    meta: { title: 'Sign-in complete | RestorePhoto', description: 'RestorePhoto Google sign-in completion.', canonical: absoluteUrl('/auth/complete'), h1: 'Sign-in complete', jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Sign-in complete', url: absoluteUrl('/auth/complete') }) },
    body: () => <AuthCompletionPage />,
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
<title>404 – Page not found | RestorePhoto</title>
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex,noarchive">
<meta name="referrer" content="strict-origin-when-cross-origin">
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<link rel="stylesheet" href="/build/styles.css">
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
<title>${escapeAttr(meta.title)}</title>${normPath === '/' ? '\n<meta name="msvalidate.01" content="E949742E2E6C7EE23FE08B193E8B05B8" />' : ''}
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
<link rel="icon" type="image/x-icon" href="/favicon.ico">
<link rel="stylesheet" href="/build/styles.css">
<!-- Default Open Graph + Twitter card defaults are served same-origin. -->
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
