"use client";

import { useEffect } from 'react';
import type siteConfig from '../../../../lib/site-config.json';
import { gaPageConfig } from '@/lib/analytics';
import { configurePlausible, installClarityConsent } from '@/lib/analytics-head';

type AnalyticsTagsConfig = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src: string; domain: string };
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
    // Keep the owner settings out of the preview bundle, not just out of the DOM.
    const tags: AnalyticsTagsConfig | undefined = (require('../../../../lib/site-config.json') as typeof siteConfig).analyticsTags;
    if (!tags) return;
    const { ga4, clarity, gtm, cloudflare: token, plausible } = tags;
    const w = window as AnalyticsWindow;

    const loaded = (vendor: keyof AnalyticsTagsConfig) =>
      document.head.querySelector(`script[data-site-analytics="${vendor}"]`);
    const append = (vendor: keyof AnalyticsTagsConfig, src: string, attrs: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      script.dataset.siteAnalytics = vendor;
      for (const [name, value] of Object.entries(attrs)) script.setAttribute(name, value);
      document.head.appendChild(script);
    };

    if (ga4 && !loaded('ga4')) {
      w.dataLayer = w.dataLayer || [];
      const dataLayer = w.dataLayer;
      const gtag = w.gtag = function () { dataLayer.push(arguments); };
      w[`ga-disable-${ga4}`] = true;
      gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date());
      gtag('config', ga4, gaPageConfig());
      append('ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    if (clarity) {
      installClarityConsent(w, () => {
        if (loaded('clarity')) return;
        const clarityStub: Clarity = function () {
          (clarityStub.q = clarityStub.q || []).push(arguments);
        };
        w.clarity = w.clarity || clarityStub;
        w.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
        append('clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
      });
    }

    if (gtm && !loaded('gtm')) {
      w.dataLayer = w.dataLayer || [];
      w.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      append('gtm', `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    if (token && !loaded('cloudflare')) {
      append('cloudflare', 'https://static.cloudflareinsights.com/beacon.min.js', {
        'data-cf-beacon': JSON.stringify({ token }),
      });
    }

    if (plausible?.src && plausible.domain && !loaded('plausible') && configurePlausible()) {
      append('plausible', plausible.src, { 'data-domain': plausible.domain });
    }
  }, []);

  return null;
}
