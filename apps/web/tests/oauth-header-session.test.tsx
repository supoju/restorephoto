import * as React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { Header } from '@/components/Header';
import { AuthCompletionPage } from '@/pages/AuthCompletion';

afterEach(() => jest.restoreAllMocks());

test('returning to the original page shows Account only after the server confirms the session', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async () => new Response(JSON.stringify({ authenticated: true })));
  render(<Header currentPath="/pricing" />);
  expect(await screen.findByRole('link', { name: 'Account' })).toHaveAttribute('href', '/auth/complete/');
  expect(screen.queryByTestId('google-sign-in')).toBeNull();
  expect(fetcher).toHaveBeenCalledWith('/api/auth/account', expect.objectContaining({ credentials: 'include', cache: 'no-store' }));
  fetcher.mockImplementation(async () => new Response(JSON.stringify({ authenticated: false })));
  fireEvent(window, new Event('focus'));
  await waitFor(() => expect(screen.getByTestId('google-sign-in')).toBeInTheDocument());
});

test('an account-read network failure retains a usable sign-in button without bootstrapping a new session', async () => {
  const fetcher = jest.spyOn(globalThis, 'fetch').mockRejectedValue(new Error('offline'));
  render(<Header currentPath="/" />);
  await waitFor(() => expect(fetcher).toHaveBeenCalledTimes(1));
  expect(screen.getByTestId('google-sign-in')).toBeInTheDocument();
  expect(fetcher.mock.calls.every(([url]) => url === '/api/auth/account')).toBe(true);
});

test('signing out on the account page refreshes the header without requiring a reload', async () => {
  let signedIn = true;
  const fetcher = jest.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
    if (url === '/api/auth/logout') { signedIn = false; return new Response(null, { status: 204 }); }
    return new Response(JSON.stringify({ authenticated: signedIn }));
  });
  render(<><Header currentPath="/auth/complete" /><AuthCompletionPage apiFetcher={fetcher} /></>);
  await screen.findByRole('link', { name: 'Account' });
  fireEvent.click(await screen.findByRole('button', { name: 'Sign out' }));
  await screen.findByTestId('google-sign-in');
  expect(screen.queryByRole('link', { name: 'Account' })).toBeNull();
});
