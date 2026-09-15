import * as React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
const { renderToString } = require('react-dom/server.node') as typeof import('react-dom/server');
import { Header } from '@/components/Header';
import { AuthCompletionPage } from '@/pages/AuthCompletion';

const emptyQuota=()=>new Response(JSON.stringify({balances_by_version:[],paid_plans:[]}));
const email = 'synthetic.long.account@example.test';
const name = '<img src=x onerror=alert(1)>';
const account = (person = name, address = email) => new Response(JSON.stringify({ authenticated: true, provider: 'google', identity: { email: address, email_verified: true, name: person } }));
afterEach(() => jest.restoreAllMocks());

test('verified name labels account link; account page shows full email as escaped text and clears on logout', async () => {
  let signedIn = true;
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') { signedIn = false; return new Response(null, { status: 204 }); }
    return signedIn ? account() : new Response(JSON.stringify({ authenticated: false }));
  });
  const view = render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
  expect(await screen.findByRole('link', { name })).toHaveAttribute('href', '/auth/complete/');
  expect(await screen.findByText(email)).toBeInTheDocument();
  expect(view.container.querySelector('img')).toBeNull();
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByTestId('google-sign-in');
  expect(screen.queryByText(email)).toBeNull();
  expect(screen.queryByText(name)).toBeNull();
});

test('blank name uses actual email, not an invented Google name', async () => {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => account('  '));
  render(<Header currentPath="/" />);
  expect(await screen.findByRole('link', { name: email })).toBeInTheDocument();
});

test('SSR renders no identity and never reads account', () => {
  const fetcher = jest.spyOn(globalThis, 'fetch');
  const html = renderToString(<><Header currentPath="/" /><AuthCompletionPage /></>);
  expect(html).not.toContain(email);
  expect(html).not.toContain(name);
  expect(fetcher).not.toHaveBeenCalled();
});

test('focus revalidation clears previous identity while pending, switches accounts, and 401 clears both views', async () => {
  const pending: Array<(response: Response) => void> = [];
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => account('Alice'));
  render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
  await screen.findByText(email);
  fetcher.mockImplementation((url) => url==='/api/quota'?Promise.resolve(emptyQuota()):new Promise<Response>((resolve) => pending.push(resolve)));
  fireEvent(window, new Event('focus'));
  expect(screen.queryByText(email)).toBeNull();
  expect(screen.queryByRole('link', { name: 'Alice' })).toBeNull();
  expect(pending).toHaveLength(2);
  await act(async () => pending.forEach((resolve) => resolve(account('Bob', 'bob@example.test'))));
  await screen.findByText('bob@example.test');
  expect(screen.getByRole('link', { name: 'Bob' })).toBeInTheDocument();
  fetcher.mockImplementation(async () => new Response('{}', { status: 401 }));
  fireEvent(window, new Event('pageshow'));
  await screen.findByRole('heading', { name: 'Sign-in is not active.' });
  await screen.findByTestId('google-sign-in');
  expect(screen.queryByText('bob@example.test')).toBeNull();
  expect(fetcher.mock.calls.every(([url]) => ['/api/auth/account','/api/quota'].includes(String(url)))).toBe(true);
});

test('out-of-order account refresh cannot overwrite newer identity', async () => {
  const pending: Array<(response: Response) => void> = [];
  jest.spyOn(globalThis, 'fetch').mockImplementation(() => new Promise<Response>((resolve) => pending.push(resolve)));
  render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
  fireEvent(window, new Event('focus'));
  expect(pending).toHaveLength(4);
  await act(async () => { pending[2](account('Bob', 'bob@example.test')); pending[3](account('Bob', 'bob@example.test')); });
  await screen.findByText('bob@example.test');
  await act(async () => { pending[0](account('Alice')); pending[1](account('Alice')); });
  expect(screen.queryByText(email)).toBeNull();
  expect(screen.getByRole('link', { name: 'Bob' })).toBeInTheDocument();
});

test.each([null, {}, { authenticated: false, identity: { email } }, { authenticated: true },
  { authenticated: true, provider: 'google', identity: { email, name, email_verified: false } },
  { authenticated: true, provider: 'google', identity: { email: 42, email_verified: true } }
])('missing or unverified identity is never rendered (%j)', async (body) => {
  jest.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify(body)));
  render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
  await screen.findByRole('heading', { name: body?.authenticated === true ? 'You are signed in.' : 'Sign-in is not active.' });
  expect(screen.queryByText(email)).toBeNull();
  expect(screen.queryByText(name)).toBeNull();
});

test('failed logout keeps verified identity and successful retry clears it even while header recheck hangs', async () => {
  let status = 503;
  let loggedOut = false;
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') { loggedOut = status === 204; return new Response(null, { status }); }
    return loggedOut ? new Promise<Response>(() => {}) : account('Alice');
  });
  render(<><Header currentPath="/auth/complete" /><AuthCompletionPage /></>);
  await screen.findByText(email);
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('alert');
  expect(screen.getByText(email)).toBeInTheDocument();
  expect(screen.getByRole('link', { name: 'Alice' })).toBeInTheDocument();
  status = 204;
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('heading', { name: 'Sign-in is not active.' });
  expect(screen.queryByText(email)).toBeNull();
  expect(screen.queryByText('Alice')).toBeNull();
});

test('failed logout during identity revalidation recovers with a new read, not the stale response', async () => {
  let resolveStale!: (response: Response) => void;
  let reads = 0;
  jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if(url==='/api/quota')return emptyQuota();
    if (url === '/api/auth/logout') return new Response(null, { status: 503 });
    reads++;
    if (reads === 2) return new Promise<Response>((resolve) => { resolveStale = resolve; });
    return reads === 1 ? account('Alice') : account('Bob', 'bob@example.test');
  });
  render(<AuthCompletionPage />);
  await screen.findByText(email);
  fireEvent(window, new Event('focus'));
  fireEvent.click(screen.getByRole('button', { name: 'Sign out' }));
  await screen.findByRole('alert');
  await screen.findByText('bob@example.test');
  await act(async () => resolveStale(account('Alice')));
  expect(screen.queryByText(email)).toBeNull();
});
