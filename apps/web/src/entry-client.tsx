// Client-side entry. Hydrates the SSR-rendered tree produced by
// entry-server.tsx. We import the page modules here so the bundler keeps
// them in the bundle for hydration; the actual interactive behaviors
// (BeforeAfterSlider pointer handling, UploadTool file selection, Contact
// form submission) come from the same React components used on the server.

import * as React from 'react';
import { hydrateRoot, createRoot } from 'react-dom/client';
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
  faqMeta
} from '@/lib/page-meta';

interface RouteDef {
  body: () => React.ReactElement;
  jsonLd: string;
}

function normalizePath(p: string): string {
  if (p === '/' || p === '') return '/';
  if (p.length > 1 && p.endsWith('/')) return p.slice(0, -1);
  return p;
}

const ROUTES: Record<string, RouteDef> = {
  '/restore-scratched-photos': { body: () => <ScenarioPage path="/restore-scratched-photos" />, jsonLd: scenarioMeta('/restore-scratched-photos').jsonLd },
  '/restore-faded-photos': { body: () => <ScenarioPage path="/restore-faded-photos" />, jsonLd: scenarioMeta('/restore-faded-photos').jsonLd },
  '/restore-old-wedding-photos': { body: () => <ScenarioPage path="/restore-old-wedding-photos" />, jsonLd: scenarioMeta('/restore-old-wedding-photos').jsonLd },
  '/guides/how-to-restore-old-photos': { body: () => <GrowthPage path="/guides/how-to-restore-old-photos" />, jsonLd: growthMeta('/guides/how-to-restore-old-photos').jsonLd },
  '/examples': { body: () => <GrowthPage path="/examples" />, jsonLd: growthMeta('/examples').jsonLd },
  '/guides': { body: () => <GrowthPage path="/guides" />, jsonLd: growthMeta('/guides').jsonLd },
  '/guides/restorephoto': { body: () => <RestorePhotoGuide />, jsonLd: restorePhotoGuideMeta().jsonLd },
  '/how-to-unblur-a-photo': { body: () => <HowToUnblurPhoto />, jsonLd: howToUnblurPhotoMeta().jsonLd },
  '/ai-photo-restoration': { body: () => <AiPhotoRestoration />, jsonLd: aiPhotoRestorationMeta().jsonLd },
  '/photo-quality-enhancer': { body: () => <PhotoQualityEnhancerPage />, jsonLd: photoQualityEnhancerMeta().jsonLd },
  '/restore-blurry-face-photo': { body: () => <GrowthPage path="/restore-blurry-face-photo" />, jsonLd: growthMeta('/restore-blurry-face-photo').jsonLd },
  '/restore-old-family-photos': { body: () => <GrowthPage path="/restore-old-family-photos" />, jsonLd: growthMeta('/restore-old-family-photos').jsonLd },
  '/guides/how-to-scan-old-photos': { body: () => <GrowthPage path="/guides/how-to-scan-old-photos" />, jsonLd: growthMeta('/guides/how-to-scan-old-photos').jsonLd },
  '/tools/crop-rotate-photo': { body: () => <PhotoPreparationPage />, jsonLd: JSON.stringify({'@context':'https://schema.org','@type':'WebApplication',name:'Crop and Rotate Photos',applicationCategory:'MultimediaApplication',isAccessibleForFree:true,operatingSystem:'Any',url:'https://restorephoto.org/tools/crop-rotate-photo/'}) },
  '/': { body: () => <HomePage />, jsonLd: homeMeta().jsonLd },
  '/pricing': { body: () => <PricingPage />, jsonLd: pricingMeta().jsonLd },
  '/privacy': { body: () => <PrivacyPage />, jsonLd: privacyMeta().jsonLd },
  '/terms': { body: () => <TermsPage />, jsonLd: termsMeta().jsonLd },
  '/refund': { body: () => <RefundPage />, jsonLd: refundMeta().jsonLd },
  '/contact': { body: () => <ContactPage />, jsonLd: contactMeta().jsonLd },
  '/about': { body: () => <AboutPage />, jsonLd: aboutMeta().jsonLd },
  '/faq': { body: () => <FaqPage />, jsonLd: faqMeta().jsonLd },
  '/cookies': { body: () => <CookiesPage />, jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Cookie Policy', url: 'https://restorephoto.org/cookies/' }) },
  '/auth/complete': { body: () => <AuthCompletionPage />, jsonLd: JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebPage', name: 'Sign-in complete', url: 'https://restorephoto.org/auth/complete/' }) }
};

function boot(): void {
  const mount = document.getElementById('app');
  if (!mount) return;
  const path = normalizePath(window.location.pathname);
  const route = ROUTES[path];
  if (!route) {
    // The server already returned a 404 page; nothing to hydrate.
    return;
  }
  const tree = React.createElement(
    Layout,
    {
      currentPath: path,
      jsonLd: route.jsonLd
    },
    route.body()
  );
  try {
    hydrateRoot(mount, tree);
  } catch (e) {
    // Fall back to createRoot if hydration fails (e.g. SSR markup drifted).
    // This is a defensive fallback; under normal flow hydration succeeds.
    console.error('Hydration failed; falling back to createRoot:', e);
    const root = createRoot(mount);
    root.render(tree);
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
