import * as React from 'react';
import { render, screen, waitFor } from '@testing-library/react';
import { Header } from '@/components/Header';

test('Google sign-in entry is an explicit bootstrap action, not a bare OAuth link', () => {
  render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(signIn.tagName).toBe('BUTTON');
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

test('header keeps the account CTA readable beside explanatory copy', () => {
  const { container } = render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(container.querySelector('.site-account')).toBeTruthy();
  expect(signIn).toHaveClass('site-account-cta');
  expect(container.querySelector('.site-account-note')).toBeTruthy();
});
