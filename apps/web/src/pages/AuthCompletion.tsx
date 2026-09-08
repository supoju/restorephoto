import * as React from 'react';
import { FetchLike, withSession } from '@/lib/api-client';

export interface AuthCompletionPageProps {
  /** Test-only seam; production uses same-origin browser fetch. */
  apiFetcher?: FetchLike;
}

export function AuthCompletionPage({ apiFetcher }: AuthCompletionPageProps = {}) {
  const [state, setState] = React.useState<'loading' | 'signed-in' | 'signed-out'>('loading');
  const fetcher = apiFetcher || ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));

  React.useEffect(() => {
    let active = true;
    withSession(fetcher, '/api/auth/account', { credentials: 'include' }).then((result) => {
      if (!active) return;
      setState(result.kind === 'ok' && Boolean((result.body as { authenticated?: boolean } | null)?.authenticated) ? 'signed-in' : 'signed-out');
    });
    return () => { active = false; };
  }, [fetcher]);

  const signOut = async () => {
    await fetcher('/api/auth/logout', { method: 'POST', credentials: 'include' });
    setState('signed-out');
  };

  return (
    <section className="auth-completion" aria-labelledby="auth-completion-title">
      <p className="page-kicker">Google sign-in</p>
      <h1 id="auth-completion-title">{state === 'signed-in' ? 'You are signed in.' : state === 'loading' ? 'Checking your sign-in…' : 'Sign-in is not active.'}</h1>
      <p role="status" aria-live="polite">
        {state === 'signed-in' ? 'Your session is ready. You can return home and continue restoring a photo.' : state === 'loading' ? 'Please wait while we verify your session.' : 'The sign-in session could not be verified. Return home to try again.'}
      </p>
      <div className="auth-completion-actions">
        {state === 'signed-in' && <button type="button" onClick={signOut}>Sign out</button>}
        <a className="button-link" href="/">Return home</a>
      </div>
    </section>
  );
}

export default AuthCompletionPage;
