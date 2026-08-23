// Shared site footer. Per docs/copy/site-copy-freeze.md §6 + §4.1 Block 13.
// Three columns: Product / Support / Legal. Safe-hat line. © microcopy.

import * as React from 'react';

export interface FooterProps {
  /** Optional year; defaults to 2026 (kept explicit per copy-freeze §6). */
  year?: number;
}

const SAFE_HAT_FOOTER =
  'Designed to prioritize identity. AI may add plausible details not in the original.';

export function Footer({ year = 2026 }: FooterProps) {
  return (
    <footer className="site-footer" role="contentinfo">
      <div className="site-footer-columns">
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Product</h3>
          <ul>
            <li><a href="/">Home</a></li>
            <li><a href="/pricing">Pricing</a></li>
            <li><a href="/about">About</a></li>
          </ul>
        </div>
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Support</h3>
          <ul>
            {/* /faq is noindex stub today; not linked from public surface */}
            <li><a href="/contact">Contact</a></li>
          </ul>
        </div>
        <div className="site-footer-col">
          <h3 className="site-footer-heading">Legal</h3>
          <ul>
            <li><a href="/privacy">Privacy</a></li>
            <li><a href="/terms">Terms</a></li>
            <li><a href="/refund">Refund</a></li>
          </ul>
        </div>
      </div>
      <p className="site-footer-safehat">{SAFE_HAT_FOOTER}</p>
      <p className="site-footer-microcopy">
        © {year} {'{Brand}'}. All trademarks belong to their owners.
      </p>
    </footer>
  );
}

export default Footer;