import * as React from 'react';
import { AccountRestorations } from '@/components/AccountRestorations';
import { FetchLike } from '@/lib/api-client';
import { accountIdentity, AccountIdentity } from '@/lib/account-identity';
import { HOME_PHOTO_RETURN, pendingPhotoTicket, sweepPendingPhotos } from '@/lib/pending-photo';

export interface AuthCompletionPageProps {
  /** Test-only seam; production uses same-origin browser fetch. */
  apiFetcher?: FetchLike;
}

const browserFetcher: FetchLike = (input, init) => fetch(input, init);

export function AuthCompletionPage({ apiFetcher }: AuthCompletionPageProps = {}) {
  const [state, setState] = React.useState<'loading' | 'signed-in' | 'signed-out'>('loading');
  const [hasPhotoHandoff, setHasPhotoHandoff] = React.useState(false);
  const [logoutPending, setLogoutPending] = React.useState(false);
  const [logoutError, setLogoutError] = React.useState(false);
  const [identity, setIdentity] = React.useState<AccountIdentity | null>(null);
  const logoutLock = React.useRef(false);
  const accountGeneration = React.useRef(0);
  const mounted = React.useRef(false);
  const refreshAccount = React.useRef<(() => Promise<void>) | null>(null);
  const lastReadHadIdentity = React.useRef(false);
  const fetcher = apiFetcher || browserFetcher;

  React.useEffect(() => {
    mounted.current = true;
    try {
      const ticket = pendingPhotoTicket();
      setHasPhotoHandoff(!!ticket);
      if (ticket) void sweepPendingPhotos();
    } catch { /* A storage failure must not break account access. */ }
    return () => { mounted.current = false; };
  }, []);

  React.useEffect(() => {
    let active = true;
    const refresh = async () => {
      if (logoutLock.current) return;
      const generation = ++accountGeneration.current;
      setIdentity(null);
      try {
        // An identity read must not bootstrap an anonymous session on 401.
        const response = await fetcher('/api/auth/account', { credentials: 'include', cache: 'no-store' });
        const account = response.ok ? await response.json() : null;
        if (!active || generation !== accountGeneration.current) return;
        setState(account?.authenticated === true ? 'signed-in' : 'signed-out');
        const nextIdentity = accountIdentity(account);
        lastReadHadIdentity.current = nextIdentity !== null;
        setIdentity(nextIdentity);
      } catch {
        if (active && generation === accountGeneration.current) { lastReadHadIdentity.current = false; setState('signed-out'); setIdentity(null); }
      }
    };
    refreshAccount.current = refresh;
    refresh();
    window.addEventListener('focus', refresh);
    window.addEventListener('pageshow', refresh);
    window.addEventListener('fpr:auth-changed', refresh);
    return () => {
      active = false;
      refreshAccount.current = null;
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pageshow', refresh);
      window.removeEventListener('fpr:auth-changed', refresh);
    };
  }, [fetcher]);

  const signOut = async () => {
    if (logoutLock.current) return;
    logoutLock.current = true;
    // Reads begun before this mutation cannot overwrite its result (or failure).
    ++accountGeneration.current;
    setLogoutPending(true);
    setLogoutError(false);
    let refreshAfterFailure = false;
    try {
      const response = await fetcher('/api/auth/logout', { method: 'POST', credentials: 'include', cache: 'no-store' });
      if (!response.ok) throw new Error('logout not confirmed');
      if (mounted.current) { setState('signed-out'); setIdentity(null); }
      window.dispatchEvent(new Event('fpr:auth-changed'));
    } catch {
      if (mounted.current) setLogoutError(true);
      refreshAfterFailure = identity === null && lastReadHadIdentity.current;
    } finally {
      logoutLock.current = false;
      if (mounted.current) {
        setLogoutPending(false);
        if (refreshAfterFailure) void refreshAccount.current?.();
      }
    }
  };

  return (
    <section className="auth-completion" aria-labelledby="auth-completion-title">
      <p className="page-kicker">Google sign-in</p>
      <h1 id="auth-completion-title">{state === 'signed-in' ? 'You are signed in.' : state === 'loading' ? 'Checking your sign-in…' : 'Sign-in is not active.'}</h1>
      <p role="status" aria-live="polite">
        {state === 'signed-in' ? 'Your session is ready. You can return home and continue restoring a photo.' : state === 'loading' ? 'Please wait while we verify your session.' : 'The sign-in session could not be verified. Return home to try again.'}
      </p>
      {state === 'signed-in' && identity && <div className="auth-account-identity">
        {identity.name && <p>{identity.name}</p>}
        <p><span>Signed in as </span><strong>{identity.email}</strong></p>
      </div>}
      {state === 'signed-in' && <AccountRestorations authenticated apiFetcher={apiFetcher}/> }
      <div className="auth-completion-actions">
        {state === 'signed-in' && <button type="button" disabled={logoutPending} onClick={signOut}>{logoutPending ? 'Signing out…' : 'Sign out'}</button>}
        <a className="button-link" href={hasPhotoHandoff ? HOME_PHOTO_RETURN : '/'}>{hasPhotoHandoff ? 'Return to photo workspace' : 'Return home'}</a>
      </div>
      {logoutError && <p role="alert">Sign out could not be confirmed. Please try again.</p>}
    </section>
  );
}

export default AuthCompletionPage;
