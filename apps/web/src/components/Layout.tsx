// Page-level layout shell. Wraps every page with the shared header + footer +
// a single JSON-LD slot for the page-specific schema.org graph. The
// `<html>` / `<head>` / `<body>` envelope is owned by the SSR entry-server so
// the layout stays purely presentational.

import * as React from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';
import { AnalyticsConsent } from '@/components/AnalyticsConsent';
import { AnalyticsTags } from '@/components/AnalyticsTags';
import { SiteEvents } from '@/components/SiteEvents';

export interface LayoutProps {
  /** Current path; passed to the header so it can mark active nav items. */
  currentPath: string;
  /** Page-specific content. Optional on the SSR side because we sometimes
   *  build the tree with children injected separately. */
  children?: React.ReactNode;
  /**
   * Page-specific JSON-LD. Accepted for compatibility with prior callers
   * but NOT rendered here — the canonical JSON-LD emission lives in
   * entry-server.tsx so exactly one script per page appears in <head>
   * (Stage 09E SEO-RISK-09B-R1-05).
   */
  jsonLd: string;
}

export function Layout({ currentPath, children }: LayoutProps) {
  return (
    <div className="site-shell archival-shell" data-current-path={currentPath}>
      <Header currentPath={currentPath} />
      <main id="main" className="site-main" role="main">
        {['/about','/faq','/privacy','/terms','/refund','/cookies','/contact'].includes(currentPath.replace(/\/$/,''))&&<div className="page-primary-action"><a className="growth-cta" data-primary-action="page-task" href={currentPath.startsWith('/contact')?'#contact-form-h2':'/#restore-photo'}>{currentPath.startsWith('/contact')?'Contact support':'Upload a photo to enhance'}</a></div>}
        {children}
      </main>
      <Footer />
      <AnalyticsTags />
      <AnalyticsConsent />
      <SiteEvents />
      {/*
        Per-page JSON-LD is emitted ONCE in the <head> by entry-server.tsx
        so crawlers see it without executing client JS. Emitting a second
        copy here would duplicate the schema (Stage 09E SEO-RISK-09B-R1-05).
        The Layout component therefore renders no JSON-LD itself; the
        single source of truth is the per-route <head> emission in
        entry-server.tsx.
      */}
    </div>
  );
}

export default Layout;