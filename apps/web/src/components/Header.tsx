// Shared site header. Per docs/copy/site-copy-freeze.md §6.
// Header (left to right):  RestorePhoto · Home · Pricing · About
// Google sign-in starts only through the same-origin authorization route.
//
// Stage 12B-R3: `{Brand}` resolved to `RestorePhoto` per Owner decision
// (binding wordmark). No literal `{Brand}` placeholder remains on the
// public surface. See docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';

export interface HeaderProps {
  /** Current path (for marking active nav item). */
  currentPath: string;
}

type TurnstileWidget = { render: (element: HTMLElement, options: { sitekey: string; callback: (token: string) => void; 'expired-callback': () => void; 'error-callback': () => void }) => string | number; reset: (id?: string | number) => void };
declare global { interface Window { turnstile?: TurnstileWidget; } }

function isActive(currentPath: string, target: string): boolean {
  if (target === '/') return currentPath === '/' || currentPath === '';
  return currentPath === target || currentPath.startsWith(target + '/');
}

export function Header({ currentPath }: HeaderProps) {
  const [open, setOpen] = React.useState(false);
  const [status, setStatus] = React.useState<'idle' | 'loading' | 'error'>('idle');
  const [message, setMessage] = React.useState('');
  const widgetRef = React.useRef<HTMLDivElement>(null);
  const widgetId = React.useRef<string | number>();

  React.useEffect(() => {
    if (!open || !widgetRef.current) return;
    let cancelled = false;
    setStatus('loading');
    fetch('/api/auth/google/bootstrap-config', { credentials: 'include' })
      .then(async (response) => {
        if (!response.ok) throw new Error('verification_unavailable');
        const config = await response.json() as { turnstile_site_key?: string };
        if (!config.turnstile_site_key) throw new Error('verification_unavailable');
        if (!window.turnstile) {
          await new Promise<void>((resolve, reject) => {
            const script = document.querySelector('script[data-turnstile-api]') || document.createElement('script');
            script.setAttribute('data-turnstile-api', 'true');
            script.setAttribute('src', 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit');
            script.addEventListener('load', () => resolve(), { once: true });
            script.addEventListener('error', () => reject(new Error('verification_unavailable')), { once: true });
            if (!script.parentNode) document.head.appendChild(script);
          });
        }
        if (!cancelled && widgetRef.current && window.turnstile) {
          widgetId.current = window.turnstile.render(widgetRef.current, {
            sitekey: config.turnstile_site_key,
            callback: async (token) => {
              setStatus('loading'); setMessage('Starting Google sign-in…');
              const response = await fetch('/api/session/start', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ 'cf-turnstile-token': token }) });
              if (response.ok) window.location.assign('/api/auth/google/begin');
              else { setStatus('error'); setMessage('Verification was not accepted. Please try again.'); }
            },
            'expired-callback': () => { setStatus('error'); setMessage('Verification expired. Please try again.'); },
            'error-callback': () => { setStatus('error'); setMessage('Verification is unavailable. Please try again later.'); }
          });
          setStatus('idle'); setMessage('Complete the verification to continue.');
        }
      })
      .catch(() => { if (!cancelled) { setStatus('error'); setMessage('Verification is unavailable. Please try again later.'); } });
    return () => { cancelled = true; if (widgetId.current && window.turnstile) window.turnstile.reset(widgetId.current); widgetId.current = undefined; };
  }, [open]);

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
        <div className="site-account">
          <button type="button" className="site-nav-link site-account-cta" data-testid="google-sign-in" aria-haspopup="dialog" onClick={() => { setOpen(true); setMessage(''); }}>
            Sign in with Google
          </button>
          <p className="site-account-note">
            Google sign-in links the Google provider subject to this RestorePhoto
            session; we do not automatically merge accounts.
          </p>
        </div>
      </div>
      {open && <div className="auth-dialog-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setOpen(false); }}>
        <section className="auth-dialog" role="dialog" aria-modal="true" aria-labelledby="google-sign-in-title">
          <h2 id="google-sign-in-title">Verify before Google sign-in</h2>
          <p>Complete the security check to start Google sign-in. No Google credentials are entered here.</p>
          <div ref={widgetRef} aria-label="Cloudflare security verification" />
          <p role="status" aria-live="polite">{status === 'loading' ? 'Loading… ' : ''}{message}</p>
          <button type="button" onClick={() => setOpen(false)}>Cancel</button>
        </section>
      </div>}
    </header>
  );
}

export default Header;