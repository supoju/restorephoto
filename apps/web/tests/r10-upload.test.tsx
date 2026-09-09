import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import { validateUpload, MAX_BYTES_DEFAULT } from '@/lib/upload-validation';
import type { FetchLike } from '@/lib/api-client';
afterEach(cleanup);

test('20 MiB actual boundary, not old 8 MiB, and empty files rejected', () => {
  expect(MAX_BYTES_DEFAULT).toBe(20 * 1024 * 1024);
  for (const delta of [-1, 0, 1]) {
    const f = new File([new Uint8Array(20 * 1024 * 1024 + delta)], 'synthetic.png', { type: 'image/png' });
    expect(validateUpload(f).ok).toBe(delta <= 0);
  }
  expect(validateUpload(new File([], 'empty.png', { type: 'image/png' })).ok).toBe(false);
});
test.each([true, false, null, 'false'])('new submit remains closed with provider guard %s', async paused => {
  const calls: string[] = [];
  const fetcher: FetchLike = async url => { calls.push(String(url)); return new Response(JSON.stringify({ guard_version: 'r10-protective-v1', checkout_paused: true, provider_submit_paused: paused })); };
  render(<UploadTool apiFetcher={fetcher} />);
  await waitFor(() => expect(calls).toEqual(['/api/safety-status']));
  fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [new File(['synthetic'], 'test.png', { type: 'image/png' })] } });
  fireEvent.click(screen.getByTestId('upload-consent'));
  expect(screen.getByTestId('upload-cta')).toBeDisabled();
  fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
  expect(calls).toEqual(['/api/safety-status']);
  expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '/contact/');
  expect(screen.getByText(/16,777,216/)).toHaveTextContent('8,192');
  if (paused === true) await screen.findByText(/New restorations are temporarily/);
  else expect(screen.queryByText(/New restorations are temporarily/)).toBeNull();
});
