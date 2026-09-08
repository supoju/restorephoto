// Shared site footer. Per docs/copy/site-copy-freeze.md §6 + §4.1 Block 13.
// Three columns: Product / Support / Legal. Safe-hat line. © microcopy.
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto` and `{Year}` to the
// Owner-bound copyright year `2026` (matching the §6 §4.1 Block 13
// footer microcopy). No literal `{Brand}` / `{Year}` placeholder
// remains on the public surface. See
// docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';

export interface FooterProps {
  /** Copyright year. Stage 12B-R3: pinned to 2026 (Owner freeze). */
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
            <li><a href="/cookies">Cookies</a></li>
          </ul>
        </div>
      </div>
      <p className="site-footer-safehat">{SAFE_HAT_FOOTER}</p>
      <p className="site-footer-microcopy">
        © {year} RestorePhoto. All trademarks belong to their owners.
      </p>
    </footer>
  );
}

export default Footer;