'use client';

import { useEffect } from 'react';
import siteConfig from '../../../../lib/site-config.json';
import { gaConfigured, gaPageConfig, hasAnalyticsConsent } from '@/lib/analytics';
import { createPlausibleOptions, type PlausibleContext } from '@/lib/analytics-head';
import { analyticsTestMode } from '@/lib/photo-flow-analytics';

type AnalyticsTags = {
  ga4?: string;
  clarity?: string;
  gtm?: string;
  cloudflare?: string;
  plausible?: { src?: string; domain?: string };
};
type Command = (...args: unknown[]) => void;
type Clarity = Command & { q?: IArguments[] };
type Plausible = Command & {
  q?: IArguments[];
  init?: (options: ReturnType<typeof createPlausibleOptions>) => void;
  o?: ReturnType<typeof createPlausibleOptions>;
};
type AnalyticsWindow = Window & PlausibleContext & {
  dataLayer?: unknown[];
  gtag?: Command;
  clarity?: Clarity;
  plausible?: Plausible;
  __fprInstallClarity?: (load: () => void) => void;
};

export function SiteAnalytics() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production') return;
    const { ga4, clarity, gtm, cloudflare, plausible } = (siteConfig.analyticsTags as AnalyticsTags | undefined) ?? {};
    const browser = window as AnalyticsWindow;
    const loaded = (vendor: string) => Boolean(document.head.querySelector(`script[data-site-analytics="${vendor}"]`));
    const append = (vendor: string, src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.src = src;
      script.async = true;
      script.setAttribute('data-site-analytics', vendor);
      for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
      document.head.appendChild(script);
    };

    if (ga4 && !loaded('ga4')) {
      browser.dataLayer = browser.dataLayer || [];
      const gtag = browser.gtag = browser.gtag || function () { browser.dataLayer!.push(arguments); };
      Reflect.set(browser, `ga-disable-${ga4}`, !gaConfigured() || analyticsTestMode() === null || !hasAnalyticsConsent());
      gtag('consent', 'default', { analytics_storage: 'denied', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date());
      gtag('config', ga4, gaPageConfig());
      append('ga4', `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    if (clarity && !loaded('clarity')) {
      // The local controller checks consent and anonymous/public context before
      // invoking the loader, and continues to enforce recording stop signals.
      browser.__fprInstallClarity?.(() => {
        if (loaded('clarity')) return;
        const command = browser.clarity = browser.clarity || function () {
          (command.q = command.q || []).push(arguments);
        };
        command('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
        append('clarity', `https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
      });
    }

    if (gtm && !loaded('gtm')) {
      browser.dataLayer = browser.dataLayer || [];
      browser.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      append('gtm', `https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    if (cloudflare && !loaded('cloudflare')) {
      append('cloudflare', 'https://static.cloudflareinsights.com/beacon.min.js', {
        'data-cf-beacon': JSON.stringify({ token: cloudflare })
      });
    }

    if (plausible?.src && plausible.domain && !loaded('plausible')) {
      const command = browser.plausible = browser.plausible || function () {
        (command.q = command.q || []).push(arguments);
      };
      command.init = command.init || function (options) { command.o = options; };
      command.init(createPlausibleOptions(browser));
      append('plausible', plausible.src, { 'data-domain': plausible.domain });
    }
  }, []);

  return null;
}
