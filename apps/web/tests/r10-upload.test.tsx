import React from 'react';
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import { validateUpload, MAX_BYTES_DEFAULT } from '@/lib/upload-validation';
import type { FetchLike } from '@/lib/api-client';
afterEach(cleanup);

test('initial homepage upload state does not show a generic retry error before any upload attempt', () => {
  const pendingFetcher: FetchLike = async () => new Promise<Response>(() => {});
  render(<UploadTool apiFetcher={pendingFetcher} />);
  expect(screen.queryByText('Please try again shortly or contact support.')).toBeNull();
});
test('initial background status failure does not show an upload error', async () => {
  const fetcher: FetchLike = async () => new Response('unavailable', { status: 503 });
  render(<UploadTool apiFetcher={fetcher} />);
  await waitFor(() => expect(screen.getByTestId('upload-tool')).toHaveAttribute('data-view', 'upload'));
  expect(screen.queryByRole('alert')).toBeNull();
  expect(screen.queryByText('Please try again shortly or contact support.')).toBeNull();
});

test('20 MB processing-compatible boundary and empty files rejected', () => {
  expect(MAX_BYTES_DEFAULT).toBe(20_000_000);
  for (const delta of [-1, 0, 1]) {
    const f = new File([new Uint8Array(20_000_000 + delta)], 'synthetic.png', { type: 'image/png' });
    expect(validateUpload(f).ok).toBe(delta <= 0);
  }
  expect(validateUpload(new File([], 'empty.png', { type: 'image/png' })).ok).toBe(false);
});
test.each([true, false, null, 'false'])('owner-authorized runtime guard governs new submit: %s', async paused => {
  const calls: string[] = [];
  const fetcher: FetchLike = async url => { calls.push(String(url)); return new Response(JSON.stringify({ guard_version: 'r10-protective-v1', checkout_paused: true, provider_submit_paused: paused })); };
  render(<UploadTool apiFetcher={fetcher} />);
  await waitFor(() => expect(calls).toContain('/api/safety-status'));
  fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [new File(['synthetic'], 'test.png', { type: 'image/png' })] } });
  expect(screen.getByRole('button', { name: 'Check photo' })).toBeEnabled();
  if (paused === false) {
    expect(screen.getByTestId('upload-cta')).not.toBeDisabled();
    expect(calls).not.toContain('/api/uploads/prepare');
    return;
  }
  expect(screen.getByTestId('upload-cta')).toBeDisabled();
  fireEvent.submit(screen.getByTestId('upload-input').closest('form')!);
  expect(calls).not.toContain('/api/uploads/prepare');
  expect(calls).not.toContain('/api/uploads');
  expect(screen.getByText('JPG, PNG or WebP · Max 20 MB')).toBeInTheDocument();
  expect(screen.queryByText(/16,777,216|8,192|processing adapter/)).toBeNull();
  if (paused === true) {
    expect(screen.getByRole('link', { name: 'Contact support' })).toHaveAttribute('href', '/contact/');
    expect(screen.getByRole('status').textContent).toMatch(/temporarily paused/);
  } else {
    expect(screen.queryByText('Please try again shortly or contact support.')).toBeNull();
  }
});
