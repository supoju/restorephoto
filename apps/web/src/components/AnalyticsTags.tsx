"use client";

import { useEffect } from 'react';
import type SiteConfig from '../../../../lib/site-config.json';
import { configurePlausible, installClarityConsent } from '@/lib/analytics-head';
import { GA_CONSENT_KEY, gaPageConfig, safePath } from '@/lib/analytics';

type Tags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};
type Clarity = ((...args: unknown[]) => void) & { q?: IArguments[] };
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: Clarity;
} & Record<`ga-disable-${string}`, boolean | undefined>;

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
    // Keep the settings out of isolated bundles by reading them after the build gate.
    const siteConfig = require('../../../../lib/site-config.json') as typeof SiteConfig;
    const configured: Tags | undefined = siteConfig.analyticsTags;
    // Public production fallback only. Never write back to site settings.
    const analyticsTags: Tags = { ...configured, gtm: configured?.gtm || 'GTM-5NXZC99N' };
    const { ga4, clarity, cloudflare, plausible } = analyticsTags;
    const w = window as AnalyticsWindow;
    const loaded = (vendor: keyof Tags, src: string) =>
      Boolean(document.head.querySelector(`script[data-site-analytics="${vendor}"]`)) ||
      Array.from(document.scripts).some(script => script.src === src);
    const create = (vendor: keyof Tags, src: string) => {
      const script = document.createElement("script");
      script.src = src;
      script.async = true;
      script.dataset.siteAnalytics = vendor;
      return script;
    };

    if (ga4) w.dataLayer = w.dataLayer || [];
    if (ga4) {
      const src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`;
      if (!loaded('ga4', src)) {
        const gtag = w.gtag = function () { w.dataLayer!.push(arguments); } as (...args: unknown[]) => void;
        w[`ga-disable-${ga4}`] = true;
        gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
        // Disable automatic page views: the shared event controller owns them.
        gtag('set', gaPageConfig());
        gtag('js', new Date());
        gtag('config', ga4);
        document.head.appendChild(create('ga4', src));
      }
    }

    if (clarity) {
      const src = `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`;
      if (!loaded('clarity', src)) {
        w.clarity = w.clarity || function () {
          const tracker = w.clarity!;
          (tracker.q = tracker.q || []).push(arguments);
        };
        // A loaded library is not permission to record private photo surfaces.
        document.body.setAttribute('data-clarity-mask', 'true');
        w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
        w.clarity('stop');
        document.head.appendChild(create('clarity', src));
        installClarityConsent(w, () => {
          w.clarity?.('start');
          w.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
        });
      }
    }

    const syncGtm = () => {
      if (!analyticsTags.gtm || !['restorephoto.org', 'www.restorephoto.org'].includes(location.hostname)) return;
      if (safePath() === '/404' || safePath().startsWith('/auth/')) return;
      if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) return;
      try {
        if (localStorage.getItem(GA_CONSENT_KEY) !== 'granted') return;
      } catch { return; }
      const src = `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(analyticsTags.gtm)}`;
      if (loaded('gtm', src)) return;
      (w.dataLayer ||= []).push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      document.head.appendChild(create('gtm', src));
    };
    const onStorage = (event: StorageEvent) => {
      if (event.key === GA_CONSENT_KEY || event.key === null) syncGtm();
    };
    syncGtm();
    window.addEventListener('fpr:ga-consent', syncGtm);
    window.addEventListener('storage', onStorage);

    if (cloudflare) {
      const src = 'https://static.cloudflareinsights.com/beacon.min.js';
      if (!loaded('cloudflare', src)) {
        const script = create('cloudflare', src);
        script.setAttribute('data-cf-beacon', JSON.stringify({ token: cloudflare }));
        document.head.appendChild(script);
      }
    }

    if (plausible?.src && plausible.domain && !loaded('plausible', plausible.src) && configurePlausible()) {
      const script = create('plausible', plausible.src);
      script.setAttribute('data-domain', plausible.domain);
      document.head.appendChild(script);
    }
    return () => {
      window.removeEventListener('fpr:ga-consent', syncGtm);
      window.removeEventListener('storage', onStorage);
    };
  }, []);
  return null;
}
