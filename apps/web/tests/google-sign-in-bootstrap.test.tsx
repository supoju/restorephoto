import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { Header } from '@/components/Header';
import { HOME_PHOTO_RETURN } from '@/lib/pending-photo';

test('Google sign-in is a direct, standard OAuth button with no human-verification modal', () => {
  render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(signIn.tagName).toBe('BUTTON');
  expect(signIn).toHaveAccessibleName('Sign in with Google');
  expect(signIn).not.toHaveAttribute('href', '/api/auth/google/begin');
  expect(signIn).not.toHaveAttribute('aria-haspopup');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(signIn.getAttribute('onClick')).toBeNull();
});

test('completion page presents generic signed-in success and safe actions without identity leakage', async () => {
  const { AuthCompletionPage } = await import('@/pages/AuthCompletion');
  const fetcher = jest.fn().mockResolvedValue(new Response(JSON.stringify({ authenticated: true, provider: 'google', identity: { email: 'private@example.com', name: 'Private' } }), { status: 200 }));
  render(<AuthCompletionPage apiFetcher={fetcher} />);
  await waitFor(() => expect(screen.getByRole('status')).toHaveTextContent('Your session is ready.'));
  expect(screen.getByRole('link', { name: /return home/i })).toHaveAttribute('href', '/');
  expect(screen.getByRole('button', { name: /sign out/i })).toBeInTheDocument();
  expect(document.body.textContent).not.toContain('private@example.com');
  expect(document.body.textContent).not.toContain('Private');
});

test('completion returns a pending photo to the fixed home workspace without exposing its ticket', async () => {
  const { AuthCompletionPage } = await import('@/pages/AuthCompletion');
  const slot = 'restorephoto:pending-photo:v1';
  sessionStorage.setItem(slot, JSON.stringify({ id: 'private-browser-ticket', expiresAt: Date.now() + 60_000 }));
  const fetcher = jest.fn(async (input: RequestInfo | URL) => new Response(JSON.stringify(String(input) === '/api/auth/account'
    ? { authenticated: true, provider: 'google' } : { balances_by_version: [], paid_plans: [] })));
  try {
    render(<AuthCompletionPage apiFetcher={fetcher} />);
    const link = await screen.findByRole('link', { name: /return to photo workspace/i });
    expect(link).toHaveAttribute('href', HOME_PHOTO_RETURN);
    expect(link).toHaveAttribute('href', '/#restore-photo');
    expect(document.body.innerHTML).not.toContain('private-browser-ticket');
    expect(fetcher.mock.calls.some(([url]) => String(url).startsWith('/api/uploads'))).toBe(false);
    expect(sessionStorage.getItem(slot)).not.toBeNull();
  } finally { sessionStorage.removeItem(slot); }
});

test('header keeps the Google CTA uncluttered by internal account-linking policy copy', () => {
  const { container } = render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(container.querySelector('.site-account')).toBeTruthy();
  expect(signIn).toHaveClass('site-account-cta');
  expect(container.querySelector('.site-account-note')).toBeNull();
  expect(container.textContent).not.toContain('Google provider subject');
  expect(container.textContent).not.toContain('automatically merge accounts');
});
