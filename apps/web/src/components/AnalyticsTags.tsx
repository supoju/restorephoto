'use client';

import { useEffect } from 'react';
import siteConfig from '@/lib/site-config.json';
import { GA_CONSENT_KEY, gaConfigured, googleAnalyticsOptions, hasGoogleConsent } from '@/lib/analytics';
import { canLoadPlausible, installClarityConsent, plausibleOptions } from '@/lib/analytics-head';

type Queue = ((...args: unknown[]) => void) & { q?: IArguments[] };
type AnalyticsWindow = Window & {
  dataLayer?: unknown[];
  gtag?: (...args: unknown[]) => void;
  clarity?: Queue;
  plausible?: Queue & { init?: (options: ReturnType<typeof plausibleOptions>) => void; o?: ReturnType<typeof plausibleOptions> };
  __fprGaInitialized?: boolean;
};

type Vendor = 'ga4' | 'gtm' | 'clarity' | 'cloudflare' | 'plausible';

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
    const { ga4, gtm, clarity, cloudflare, plausible } = siteConfig.analyticsTags;
    const w = window as AnalyticsWindow;
    const loaded = (vendor: Vendor) => document.head.querySelector(`script[data-fpr-analytics="${vendor}"]`) !== null;
    const append = (vendor: Vendor, src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.dataset.fprAnalytics = vendor;
      script.async = true;
      script.src = src;
      for (const [key, value] of Object.entries(attrs)) script.setAttribute(key, value);
      document.head.appendChild(script);
    };

    if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl !== true) {
      if (cloudflare && !loaded('cloudflare')) {
        append('cloudflare', 'https://static.cloudflareinsights.com/beacon.min.js', {
          'data-cf-beacon': JSON.stringify({ token: cloudflare })
        });
      }
      if (plausible?.src && plausible.domain && !loaded('plausible') && canLoadPlausible()) {
        const queue: NonNullable<AnalyticsWindow['plausible']> = w.plausible ||= function () {
          (queue.q ||= []).push(arguments);
        };
        queue.init ||= options => { queue.o = options; };
        queue.init(plausibleOptions());
        append('plausible', plausible.src, { 'data-domain': plausible.domain });
      }
    }

    if (clarity) installClarityConsent(() => {
      if (loaded('clarity')) return;
      w.clarity = w.clarity || function () {
        (w.clarity!.q = w.clarity!.q || []).push(arguments);
      };
      w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      append('clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    });

    const consentState = (granted: boolean) => ({
      analytics_storage: granted ? 'granted' : 'denied',
      ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied'
    });
    const syncGoogle = () => {
      const useGa = Boolean(ga4 && gaConfigured());
      if (!useGa && !gtm) return;
      const granted = hasGoogleConsent();
      if (useGa) Reflect.set(window, `ga-disable-${ga4}`, !granted);
      if (!granted) {
        if (loaded('ga4') || loaded('gtm')) w.gtag?.('consent', 'update', consentState(false));
        return;
      }
      const addGa = useGa && !loaded('ga4');
      const addGtm = Boolean(gtm && !loaded('gtm'));
      w.dataLayer = w.dataLayer || [];
      if (addGa || addGtm) {
        w.gtag = function () { w.dataLayer!.push(arguments); };
        if (!loaded('ga4') && !loaded('gtm')) w.gtag('consent', 'default', consentState(false));
      }
      w.gtag?.('consent', 'update', consentState(true));
      if (addGa) {
        w.gtag!('js', new Date());
        w.gtag!('config', ga4, googleAnalyticsOptions());
        append('ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
        w.__fprGaInitialized = true;
        window.dispatchEvent(new Event('fpr:ga-tag-ready'));
      }
      if (addGtm) {
        w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
        append('gtm', `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
      }
    };
    const storage = (event: StorageEvent) => {
      if (event.key === GA_CONSENT_KEY || event.key === null) syncGoogle();
    };
    window.addEventListener('fpr:ga-consent', syncGoogle);
    window.addEventListener('storage', storage);
    syncGoogle();
    return () => {
      window.removeEventListener('fpr:ga-consent', syncGoogle);
      window.removeEventListener('storage', storage);
    };
  }, []);
  return null;
}
