import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { Header } from '@/components/Header';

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

test('header keeps the Google CTA uncluttered by internal account-linking policy copy', () => {
  const { container } = render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(container.querySelector('.site-account')).toBeTruthy();
  expect(signIn).toHaveClass('site-account-cta');
  expect(container.querySelector('.site-account-note')).toBeNull();
  expect(container.textContent).not.toContain('Google provider subject');
  expect(container.textContent).not.toContain('automatically merge accounts');
});
