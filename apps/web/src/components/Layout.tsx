// Page-level layout shell. Wraps every page with the shared header + footer +
// a single JSON-LD slot for the page-specific schema.org graph. The
// `<html>` / `<head>` / `<body>` envelope is owned by the SSR entry-server so
// the layout stays purely presentational.

import * as React from 'react';
import { Header } from '@/components/Header';
import { Footer } from '@/components/Footer';

export interface LayoutProps {
  /** Current path; passed to the header so it can mark active nav items. */
  currentPath: string;
  /** Page-specific content. Optional on the SSR side because we sometimes
   *  build the tree with children injected separately. */
  children?: React.ReactNode;
  /** JSON-LD graph for this page (stringified JSON). */
  jsonLd: string;
}

export function Layout({ currentPath, children, jsonLd }: LayoutProps) {
  return (
    <div className="site-shell" data-current-path={currentPath}>
      <Header currentPath={currentPath} />
      <main id="main" className="site-main" role="main">
        {children}
      </main>
      <Footer />
      {/* Schema.org JSON-LD — emitted once per page, post-footer so the
          crawler reaches it without scrolling past the hero. */}
      <script
        type="application/ld+json"
        className="site-jsonld"
        dangerouslySetInnerHTML={{ __html: jsonLd }}
      />
    </div>
  );
}

export default Layout;