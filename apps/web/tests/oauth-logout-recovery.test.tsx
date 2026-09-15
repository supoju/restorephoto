import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { Header } from '@/components/Header';
import { AuthCompletionPage } from '@/pages/AuthCompletion';

afterEach(() => jest.restoreAllMocks());
const emptyQuota=()=>new Response(JSON.stringify({balances_by_version:[],paid_plans:[]}));
const account = (authenticated = true) => new Response(JSON.stringify({ authenticated }));
function deferred() {
  let resolve!: (response: Response) => void;
  let reject!: (error: Error) => void;
  const promise = new Promise<Response>((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test('default fetcher reads once and ordinary parent rerender does not recheck account', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => account());
  const view = render(<AuthCompletionPage />);
  await screen.findByRole('button', { name: 'Sign out' });
  await act(async () => { view.rerender(<AuthCompletionPage />); });
  expect(fetcher.mock.calls.filter(([url])=>url==='/api/auth/account')).toHaveLength(1);
  expect(fetcher.mock.calls.filter(([url])=>url==='/api/quota')).toHaveLength(1);
  expect(fetcher).toHaveBeenCalledWith('/api/auth/account', expect.objectContaining({ cache: 'no-store' }));
});

test('in-flight account response cannot resurrect the page after logout succeeds', async () => {
  const stale = deferred();
  const initial = async () => account();
  const next = async (url: RequestInfo | URL) => url === '/api/auth/logout' ? new Response(null, { status: 204 }) : stale.promise;
  const view = render(<AuthCompletionPage apiFetcher={initial} />);
  await screen.findByRole('button', { name: 'Sign out' });
  view.rerender(<AuthCompletionPage apiFetcher={next} />);
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign-in is not active.' });
  await act(async () => { stale.resolve(account()); });
  expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
});

test('default path blocks repeated pending clicks, handles disconnect, and permits retry', async () => {
  const pending = deferred();
  let retry = false;
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') return retry ? new Response(null, { status: 204 }) : pending.promise;
    return account();
  });
  render(<AuthCompletionPage />);
  const button = await screen.findByRole('button', { name: 'Sign out' });
  fireEvent.click(button);
  expect(screen.getByRole('button', { name: 'Signing out…' })).toBeDisabled();
  fireEvent.click(button);
  fireEvent.click(button);
  expect(fetcher.mock.calls.filter(([url]) => url === '/api/auth/logout')).toHaveLength(1);
  await act(async () => { pending.reject(new TypeError('fixture disconnected')); });
  expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i);
  expect(screen.getByRole('heading', { name: 'You are signed in.' })).toBeInTheDocument();
  retry = true;
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign-in is not active.' });
  expect(screen.queryByRole('alert')).toBeNull();
});

test('late account read cannot remove verified UI after a failed logout', async () => {
  const stale = deferred();
  const initial = async () => account();
  const next = async (url: RequestInfo | URL) => url === '/api/auth/logout' ? new Response(null, { status: 503 }) : stale.promise;
  const view = render(<AuthCompletionPage apiFetcher={initial} />);
  await screen.findByRole('button', { name: 'Sign out' });
  view.rerender(<AuthCompletionPage apiFetcher={next} />);
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('alert');
  await act(async () => { stale.resolve(account(false)); });
  expect(screen.getByRole('heading', { name: 'You are signed in.' })).toBeInTheDocument();
  expect(screen.getByRole('button', { name: 'Sign out' })).toBeEnabled();
});

test('delayed 204 notifies Header only on success and stale Header reads cannot restore Account', async () => {
  const logout = deferred();
  const stale = deferred();
  let authenticated = true;
  let deferRead = false;
  const changed = jest.fn();
  window.addEventListener('fpr:auth-changed', changed);
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') return logout.promise;
    if (deferRead) { deferRead = false; return stale.promise; }
    return account(authenticated);
  });
  try {
    render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
    await screen.findByRole('link', { name: 'Account' });
    const button = await screen.findByRole('button', { name: 'Sign out' });
    deferRead = true;
    fireEvent(window, new Event('focus'));
    fireEvent.click(button);
    fireEvent.click(button);
    expect(fetcher.mock.calls.filter(([url]) => url === '/api/auth/logout')).toHaveLength(1);
    expect(changed).not.toHaveBeenCalled();
    expect(screen.getByRole('link', { name: 'Account' })).toBeInTheDocument();
    await act(async () => { authenticated = false; logout.resolve(new Response(null, { status: 204 })); });
    await screen.findByTestId('google-sign-in');
    await act(async () => { stale.resolve(account()); });
    expect(screen.queryByRole('link', { name: 'Account' })).toBeNull();
    expect(changed).toHaveBeenCalledTimes(1);
  } finally { window.removeEventListener('fpr:auth-changed', changed); }
});

// Deliberately no apiFetcher prop: exercise the production default path.
test.each([401, 403, 500, 503])('logout HTTP %s preserves verified UI and offers recovery, then 204 synchronizes Header', async (status) => {
  let authenticated = true;
  let fail = true;
  const changed = jest.fn();
  window.addEventListener('fpr:auth-changed', changed);
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') {
      if (fail) return new Response(null, { status });
      authenticated = false;
      return new Response(null, { status: 204 });
    }
    return account(authenticated);
  });
  try {
    render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
    await screen.findByRole('link', { name: 'Account' });
    fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(/try again/i);
    expect(screen.getByRole('heading', { name: 'You are signed in.' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Account' })).toBeInTheDocument();
    expect(authenticated).toBe(true);
    expect(changed).not.toHaveBeenCalled();
    expect(fetcher.mock.calls.filter(([url]) => url === '/api/auth/logout')).toHaveLength(1);
    fail = false;
    fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
    await screen.findByTestId('google-sign-in');
    expect(screen.queryByRole('button', { name: 'Sign out' })).toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(authenticated).toBe(false);
    expect(changed).toHaveBeenCalledTimes(1);
  } finally { window.removeEventListener('fpr:auth-changed', changed); }
});
