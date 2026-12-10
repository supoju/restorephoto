'use client';

import { useEffect } from 'react';
import { configureClarityConsent, configurePlausible, getSiteConfig } from '@/lib/analytics-head';
import { gaPageSettings } from '@/lib/analytics';

type Clarity = ((...args: unknown[]) => void) & { q?: IArguments[] };
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: Clarity;
};

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
    const siteConfig = getSiteConfig();
    const { ga4, clarity, gtm, cloudflare, plausible } = siteConfig.analyticsTags ?? {};
    const w = window as AnalyticsWindow;
    const append = (vendor: string, src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.async = true;
      script.setAttribute('src', src);
      script.dataset.shipsiteAnalytics = vendor;
      for (const [key, value] of Object.entries(attributes)) script.setAttribute(key, value);
      document.head.appendChild(script);
    };
    const loaded = (vendor: string) => document.head.querySelector(`script[data-shipsite-analytics="${vendor}"]`);

    if (ga4 && !loaded('ga4')) {
      const dataLayer = (w.dataLayer = w.dataLayer || []);
      const gtag = (w.gtag = function () { dataLayer.push(arguments); });
      gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date());
      gtag('set', gaPageSettings());
      gtag('config', ga4);
      append('ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }
    if (clarity && !loaded('clarity')) {
      const tag: Clarity = (w.clarity = w.clarity || function () { (tag.q = tag.q || []).push(arguments); });
      configureClarityConsent((...args) => w.clarity?.(...args));
      append('clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }
    if (gtm && !loaded('gtm')) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      append('gtm', `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }
    if (cloudflare && !loaded('cloudflare')) {
      append('cloudflare', 'https://static.cloudflareinsights.com/beacon.min.js', { 'data-cf-beacon': JSON.stringify({ token: cloudflare }) });
    }
    if (plausible?.src && plausible.domain && !loaded('plausible')) {
      configurePlausible();
      append('plausible', plausible.src, { 'data-domain': plausible.domain });
    }
  }, []);
  return null;
}
