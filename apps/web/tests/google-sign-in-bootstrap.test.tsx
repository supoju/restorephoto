import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { Header } from '@/components/Header';

test('Google sign-in entry is a conventional labelled button, not a bare OAuth link', () => {
  render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(signIn.tagName).toBe('BUTTON');
  expect(signIn).toHaveAccessibleName('Continue with Google');
  expect(signIn).not.toHaveAttribute('href', '/api/auth/google/begin');
  expect(signIn).toHaveAttribute('aria-haspopup', 'dialog');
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

test('header keeps the Google CTA uncluttered by internal account-linking policy copy', () => {
  const { container } = render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(container.querySelector('.site-account')).toBeTruthy();
  expect(signIn).toHaveClass('site-account-cta');
  expect(container.querySelector('.site-account-note')).toBeNull();
  expect(container.textContent).not.toContain('Google provider subject');
  expect(container.textContent).not.toContain('automatically merge accounts');
});
