// R12 retained in-flight protections, migrated from the legacy multipart
// submission contract to prepare -> explicit confirm.
import React from 'react';
import { jest } from '@jest/globals';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import type { FetchLike } from '@/lib/api-client';

jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false, checkout_paused: false } }) }));
beforeEach(() => jest.useFakeTimers());
afterEach(() => { cleanup(); jest.useRealTimers(); });

const quote = { quote_id: 'quote-synthetic', quote_version: 1, catalog_version: 'r12_20260911', spec_version: 'r12_pixels_v1', mode: 'free', processing: { width: 512, height: 256 }, expected_output: { width: 1024, height: 512 }, cost_credits: 0, standard_equivalent: 0, resized: false, resize_consent: false, expires_at: 2000, retention_deadline_at: 87400 } as const;
const queuedJob = { job_id: 'synthetic-job', state: 'queued', phase: 'waiting', mode: 'free', cancelable: true, retryable: false, result_available: false, poll_after_ms: 250, error_code: null } as const;
const succeededJob = { ...queuedJob, state: 'succeeded', phase: 'complete', cancelable: false, result_available: true } as const;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

async function startAndConfirm(fetcher: FetchLike) {
  render(<UploadTool apiFetcher={fetcher} />);
  fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [new File(['synthetic'], 'test.png', { type: 'image/png' })] } });
  fireEvent.click(screen.getByTestId('upload-consent'));
  await act(async () => { fireEvent.submit(screen.getByTestId('upload-input').closest('form')!); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Confirm restoration' })); });
}

test('a network failure while confirming never creates a second job or presents a false failure', async () => {
  const calls: string[] = [];
  await startAndConfirm(async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json({free:{state:'available',available:true},balances_by_version:[]});
    if (path === '/api/uploads/prepare') return json(quote, 201);
    if (path === '/api/uploads') throw Error('offline');
    return json({ jobs: [] });
  });
  expect(screen.getByText(/We could not confirm the restoration's status/)).toBeInTheDocument();
  expect(calls.filter((path) => path === '/api/uploads')).toHaveLength(1);
  expect(screen.getByTestId('upload-tool')).not.toHaveTextContent(/You were not charged|Try another|did not complete/);
  expect(screen.queryByRole('button', { name: /Try again|Try another/ })).toBeNull();
});

test('an unknown job can be rechecked and later downloaded without a new confirm', async () => {
  const calls: string[] = [];
  let polls = 0;
  await startAndConfirm(async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json({free:{state:'available',available:true},balances_by_version:[]});
    if (path === '/api/uploads/prepare') return json(quote, 201);
    if (path === '/api/uploads') return json(queuedJob, 202);
    if (path.endsWith('/download')) return json({ url: '/synthetic-result.png', debit_outcome: 'zero' });
    if (path === '/api/jobs/synthetic-job') return ++polls === 1 ? Promise.reject(Error('offline')) : json(succeededJob);
    return json({ jobs: [] });
  });
  await act(async () => { await jest.runAllTimersAsync(); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Check restoration status' })); await jest.runAllTimersAsync(); });
  expect(screen.getByText(/Save the result while it remains available/)).toBeInTheDocument();
  window.open = jest.fn() as unknown as typeof window.open;
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Download result' })); });
  expect(screen.getByRole('link', { name: 'Open result' })).toHaveAttribute('href', '/synthetic-result.png');
  expect(calls.filter((path) => path === '/api/uploads')).toHaveLength(1);
});

test.each(['network', 'expired', 'bad-url', 'missing-url'])('download %s preserves the original confirmed job and offers no new generation', async (mode) => {
  const calls: string[] = [];
  window.open = jest.fn() as unknown as typeof window.open;
  await startAndConfirm(async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json({free:{state:'available',available:true},balances_by_version:[]});
    if (path === '/api/uploads/prepare') return json(quote, 201);
    if (path === '/api/uploads') return json(queuedJob, 202);
    if (path === '/api/jobs/synthetic-job') return json(succeededJob);
    if (path.endsWith('/download')) {
      if (mode === 'network') throw Error('offline');
      if (mode === 'expired') return json({ error_code: 'ASSET_EXPIRED', http_status: 410, retryable: false, user_message_key: 'error.asset_expired', debit_outcome: 'zero', request_id: 'synthetic' }, 410);
      return json(mode === 'bad-url' ? { url: 'javascript:alert(1)' } : {});
    }
    return json({ jobs: [] });
  });
  await act(async () => { await jest.runAllTimersAsync(); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Download result' })); });
  expect(window.open).not.toHaveBeenCalled();
  if (mode === 'expired') {
    expect(screen.getByText(/This result is no longer available for download/)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Request download again' })).toBeNull();
  } else {
    expect(screen.getByText(/We could not open the download/)).toBeInTheDocument();
    await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Request download again' })); });
    // One automatic preview grant plus the two explicit download gestures.
    expect(calls.filter((path) => path.endsWith('/download'))).toHaveLength(3);
  }
  expect(calls.filter((path) => path === '/api/uploads')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /Restore|Try another|Try again/ })).toBeNull();
});