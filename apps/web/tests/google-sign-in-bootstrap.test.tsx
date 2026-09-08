import * as React from 'react';
import { render, screen } from '@testing-library/react';
import { Header } from '@/components/Header';

test('Google sign-in entry is an explicit bootstrap action, not a bare OAuth link', () => {
  render(<Header currentPath="/" />);
  const signIn = screen.getByTestId('google-sign-in');
  expect(signIn.tagName).toBe('BUTTON');
  expect(signIn).not.toHaveAttribute('href', '/api/auth/google/begin');
  expect(signIn).toHaveAttribute('aria-haspopup', 'dialog');
});
