'use client';

import { useEffect } from 'react';
import { gaPageConfig, hasAnalyticsConsent, siteConfig } from '@/lib/analytics';

interface ClarityTag {
  (...args: unknown[]): void;
  q?: IArguments[];
}

let installed = false;

export function AnalyticsTags() {
  useEffect(() => {
    if (process.env.NEXT_PUBLIC_BUILD_ENV !== 'production' || installed) return;
    const tags = siteConfig.analyticsTags;
    if (!tags) return;
    installed = true;

    const browser = window as Window & {
      dataLayer?: unknown[];
      gtag?: (...args: unknown[]) => void;
      clarity?: ClarityTag;
    };
    const append = (src: string, attributes: Record<string, string> = {}) => {
      const script = document.createElement('script');
      script.async = true;
      script.src = src;
      for (const [name, value] of Object.entries(attributes)) script.setAttribute(name, value);
      document.head.appendChild(script);
    };

    const { ga4, clarity, gtm, cloudflare: token, plausible } = tags;
    if (ga4) {
      const dataLayer = (browser.dataLayer = browser.dataLayer || []);
      const gtag = (browser.gtag = function () { dataLayer.push(arguments); });
      gtag('consent', 'default', {
        analytics_storage: hasAnalyticsConsent() ? 'granted' : 'denied',
        ad_storage: 'denied',
        ad_user_data: 'denied',
        ad_personalization: 'denied',
      });
      gtag('js', new Date());
      // Keep the existing explicit page_view and sanitized page metadata.
      gtag('config', ga4, gaPageConfig());
      append(`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(ga4)}`);
    }

    if (clarity) {
      const tag = (browser.clarity = browser.clarity || function () {
        const queue = (tag.q = tag.q || []);
        queue.push(arguments);
      });
      document.body.setAttribute('data-clarity-mask', 'true');
      let stopped = false;
      let granted = false;
      const consent = (allow: boolean) => {
        browser.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: allow ? 'granted' : 'denied' });
      };
      const stop = () => {
        if (stopped) return;
        stopped = true;
        consent(false);
        browser.clarity?.('stop');
      };
      const sync = () => {
        if (stopped) return;
        if ((navigator as Navigator & { globalPrivacyControl?: boolean }).globalPrivacyControl === true) {
          stop();
          return;
        }
        let allow = false;
        try { allow = localStorage.getItem('restorephoto-clarity-consent-v2') === 'granted'; } catch {}
        if (granted && !allow) stop();
        else consent(allow);
        granted = allow;
      };
      sync();
      window.addEventListener('fpr:cookie-consent', sync);
      window.addEventListener('storage', (event) => {
        if (event.key === null || event.key === 'restorephoto-clarity-consent-v2') sync();
      });
      window.addEventListener('restorephoto:private-preview', stop);
      window.addEventListener('fpr:auth-changed', stop);
      document.addEventListener('change', (event) => {
        if (event.target instanceof Element && event.target.matches('input[type=file]')) stop();
      }, true);
      document.addEventListener('click', (event) => {
        const link = event.target instanceof Element ? event.target.closest('a') : null;
        if (link && (link.pathname.startsWith('/api/') || link.pathname.startsWith('/auth/'))) stop();
      }, true);
      append(`https://www.clarity.ms/tag/${encodeURIComponent(clarity)}`);
    }

    if (gtm) {
      browser.dataLayer = browser.dataLayer || [];
      browser.dataLayer.push({ 'gtm.start': Date.now(), event: 'gtm.js' });
      append(`https://www.googletagmanager.com/gtm.js?id=${encodeURIComponent(gtm)}`);
    }

    if (token) {
      append('https://static.cloudflareinsights.com/beacon.min.js', {
        'data-cf-beacon': JSON.stringify({ token }),
      });
    }

    if (plausible?.src && plausible.domain) {
      append(plausible.src, { 'data-domain': plausible.domain });
    }
  }, []);

  return null;
}
