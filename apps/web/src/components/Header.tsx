// Shared site header. Per docs/copy/site-copy-freeze.md §6.
// Header (left to right):  RestorePhoto · Home · Pricing · About
// Google sign-in starts only through the same-origin authorization route.
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto` per Owner decision
// (binding wordmark). No literal `{Brand}` placeholder remains on the
// public surface. See docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';
import {startSignup,confirmLogin} from '@/lib/analytics';
import { AccountRestorations } from '@/components/AccountRestorations';
import { accountIdentity, AccountIdentity } from '@/lib/account-identity';

export interface HeaderProps {
  /** Current path (for marking active nav item). */
  currentPath: string;
}


function isActive(currentPath: string, target: string): boolean {
  if (target === '/') return currentPath === '/' || currentPath === '';
  return currentPath === target || currentPath.startsWith(target + '/');
}

export function Header({ currentPath }: HeaderProps) {
  const [authenticated, setAuthenticated] = React.useState(false);
  const [identity, setIdentity] = React.useState<AccountIdentity | null>(null);
  React.useEffect(() => {
    let active = true;
    let generation = 0;
    const refresh = async () => {
      const current = ++generation;
      // Do not display a previous account while revalidating a restored tab.
      setIdentity(null);
      try {
        const response = await fetch('/api/auth/account', { credentials: 'include', cache: 'no-store' });
        const account = response.ok ? await response.json() : null;
        if (active && current === generation) {
          confirmLogin(account?.authenticated === true);
          setAuthenticated(account?.authenticated === true);
          setIdentity(accountIdentity(account));
        }
      } catch {
        if (active && current === generation) { setAuthenticated(false); setIdentity(null); }
      }
    };
    void refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('fpr:auth-changed', refresh);
    return () => {
      active = false;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('fpr:auth-changed', refresh);
    };
  }, []);
  return (
    <header className="site-header" role="banner">
      <div className="site-header-inner">
        <a href="/" className="site-brand" aria-label="Home">
          <span className="site-brand-mark" aria-hidden="true">RestorePhoto</span>
          <span className="site-brand-wordmark">Face Photo Restorer</span>
        </a>
        <nav className="site-nav" aria-label="Primary">
          <ul className="site-nav-list">
            <li>
              <a
                href="/"
                className={`site-nav-link${isActive(currentPath, '/') ? ' is-active' : ''}`}
                aria-current={isActive(currentPath, '/') ? 'page' : undefined}
              >
                Home
              </a>
            </li>
            <li>
              <a
                href="/pricing/"
                className={`site-nav-link${isActive(currentPath, '/pricing') ? ' is-active' : ''}`}
                aria-current={isActive(currentPath, '/pricing') ? 'page' : undefined}
              >
                Pricing
              </a>
            </li>
            <li>
              <a
                href="/about/"
                className={`site-nav-link${isActive(currentPath, '/about') ? ' is-active' : ''}`}
                aria-current={isActive(currentPath, '/about') ? 'page' : undefined}
              >
                About
              </a>
            </li>
            <li><a href="/examples/" className={`site-nav-link${isActive(currentPath, '/examples') ? ' is-active' : ''}`} aria-current={isActive(currentPath, '/examples') ? 'page' : undefined}>Examples</a></li>
            <li><a href="/guides/" className={`site-nav-link${isActive(currentPath, '/guides') ? ' is-active' : ''}`} aria-current={isActive(currentPath, '/guides') ? 'page' : undefined}>Guides</a></li>
          </ul>
        </nav>
        <div className="site-account">
          {authenticated ? <a className="site-account-cta site-account-identity" href="/auth/complete/"><span>{identity?.name || identity?.email || 'Account'}</span></a> : (
          <button type="button" className="site-account-cta" data-testid="google-sign-in" onClick={() => {startSignup('header');window.location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(`${window.location.pathname}${window.location.search}${window.location.hash}`)}`);}}>
            <svg className="google-mark" aria-hidden="true" viewBox="0 0 24 24"><path fill="#4285F4" d="M21.35 12.23c0-.71-.06-1.39-.18-2.05H12v3.88h5.24a4.48 4.48 0 0 1-1.94 2.94v2.52h3.15c1.84-1.7 2.9-4.2 2.9-7.29Z"/><path fill="#34A853" d="M12 21.75c2.63 0 4.84-.87 6.45-2.35L15.3 16.9c-.87.58-1.98.92-3.3.92-2.54 0-4.7-1.72-5.47-4.03H3.28v2.6A9.75 9.75 0 0 0 12 21.75Z"/><path fill="#FBBC05" d="M6.53 13.79A5.87 5.87 0 0 1 6.23 12c0-.62.11-1.21.3-1.79v-2.6H3.28A9.75 9.75 0 0 0 2.25 12c0 1.57.38 3.06 1.03 4.39l3.25-2.6Z"/><path fill="#EA4335" d="M12 6.18c1.43 0 2.71.49 3.72 1.46l2.79-2.79C16.83 3.28 14.63 2.25 12 2.25a9.75 9.75 0 0 0-8.72 5.36l3.25 2.6C7.3 7.9 9.46 6.18 12 6.18Z"/></svg>
            Sign in with Google
          </button>
          )}
          {authenticated && <AccountRestorations authenticated compact/>}
        </div>
      </div>

    </header>
  );
}

export default Header;