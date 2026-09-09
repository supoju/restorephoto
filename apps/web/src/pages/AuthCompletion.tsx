import * as React from 'react';
import { FetchLike, withSession } from '@/lib/api-client';

export interface AuthCompletionPageProps {
  /** Test-only seam; production uses same-origin browser fetch. */
  apiFetcher?: FetchLike;
}

const browserFetcher: FetchLike = (input, init) => fetch(input, init);

export function AuthCompletionPage({ apiFetcher }: AuthCompletionPageProps = {}) {
  const [state, setState] = React.useState<'loading' | 'signed-in' | 'signed-out'>('loading');
  const [logoutPending, setLogoutPending] = React.useState(false);
  const [logoutError, setLogoutError] = React.useState(false);
  const logoutLock = React.useRef(false);
  const accountGeneration = React.useRef(0);
  const mounted = React.useRef(false);
  const fetcher = apiFetcher || browserFetcher;

  React.useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  React.useEffect(() => {
    if (logoutLock.current) return;
    let active = true;
    const generation = ++accountGeneration.current;
    withSession(fetcher, '/api/auth/account', { credentials: 'include', cache: 'no-store' }).then((result) => {
      if (!active || generation !== accountGeneration.current) return;
      setState(result.kind === 'ok' && Boolean((result.body as { authenticated?: boolean } | null)?.authenticated) ? 'signed-in' : 'signed-out');
    });
    return () => { active = false; };
  }, [fetcher]);

  const signOut = async () => {
    if (logoutLock.current) return;
    logoutLock.current = true;
    // Reads begun before this mutation cannot overwrite its result (or failure).
    ++accountGeneration.current;
    setLogoutPending(true);
    setLogoutError(false);
    try {
      const response = await fetcher('/api/auth/logout', { method: 'POST', credentials: 'include', cache: 'no-store' });
      if (!response.ok) throw new Error('logout not confirmed');
      if (mounted.current) setState('signed-out');
      window.dispatchEvent(new Event('fpr:auth-changed'));
    } catch {
      if (mounted.current) setLogoutError(true);
    } finally {
      logoutLock.current = false;
      if (mounted.current) setLogoutPending(false);
    }
  };

  return (
    <section className="auth-completion" aria-labelledby="auth-completion-title">
      <p className="page-kicker">Google sign-in</p>
      <h1 id="auth-completion-title">{state === 'signed-in' ? 'You are signed in.' : state === 'loading' ? 'Checking your sign-in…' : 'Sign-in is not active.'}</h1>
      <p role="status" aria-live="polite">
        {state === 'signed-in' ? 'Your session is ready. You can return home and continue restoring a photo.' : state === 'loading' ? 'Please wait while we verify your session.' : 'The sign-in session could not be verified. Return home to try again.'}
      </p>
      <div className="auth-completion-actions">
        {state === 'signed-in' && <button type="button" disabled={logoutPending} onClick={signOut}>{logoutPending ? 'Signing out…' : 'Sign out'}</button>}
        <a className="button-link" href="/">Return home</a>
      </div>
      {logoutError && <p role="alert">Sign out could not be confirmed. Please try again.</p>}
    </section>
  );
}

export default AuthCompletionPage;
