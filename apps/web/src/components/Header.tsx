// Shared site header. Per docs/copy/site-copy-freeze.md §6.
// Header (left to right):  RestorePhoto · Home · Pricing · About
// Right side: no Sign in / Account CTA in unauthenticated state (per copy-freeze §6 note).
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto` per Owner decision
// (binding wordmark). No literal `{Brand}` placeholder remains on the
// public surface. See docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';

export interface HeaderProps {
  /** Current path (for marking active nav item). */
  currentPath: string;
}

function isActive(currentPath: string, target: string): boolean {
  if (target === '/') return currentPath === '/' || currentPath === '';
  return currentPath === target || currentPath.startsWith(target + '/');
}

export function Header({ currentPath }: HeaderProps) {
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
                href="/pricing"
                className={`site-nav-link${isActive(currentPath, '/pricing') ? ' is-active' : ''}`}
                aria-current={isActive(currentPath, '/pricing') ? 'page' : undefined}
              >
                Pricing
              </a>
            </li>
            <li>
              <a
                href="/about"
                className={`site-nav-link${isActive(currentPath, '/about') ? ' is-active' : ''}`}
                aria-current={isActive(currentPath, '/about') ? 'page' : undefined}
              >
                About
              </a>
            </li>
          </ul>
        </nav>
      </div>
    </header>
  );
}

export default Header;