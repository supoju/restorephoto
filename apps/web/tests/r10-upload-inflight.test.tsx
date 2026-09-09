// Exercises retained in-flight paths with a test-only module replacement.
// Production commercial constant stays false; no prop/URL can reopen it.
import React from 'react';
import { jest } from '@jest/globals';
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import type { FetchLike } from '@/lib/api-client';
jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false, checkout_paused: false } }) }));
beforeEach(() => jest.useFakeTimers());
afterEach(() => { cleanup(); jest.useRealTimers(); });
async function start(fetcher: FetchLike) {
  render(<UploadTool apiFetcher={fetcher} />);
  fireEvent.change(screen.getByTestId('upload-input'), { target: { files: [new File(['synthetic'], 'test.png', { type: 'image/png' })] } });
  fireEvent.click(screen.getByTestId('upload-consent'));
  await act(async () => { fireEvent.submit(screen.getByTestId('upload-input').closest('form')!); });
}
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
test.each(['submit-network', 'missing-job', 'poll-network', 'poll-max'])('unknown %s never says failed or retries a new job', async mode => {
  const calls: string[] = [];
  await start(async url => {
    calls.push(String(url));
    if (String(url) === '/api/uploads') {
      if (mode === 'submit-network') throw Error('offline');
      return json(mode === 'missing-job' ? {} : { job_id: 'synthetic-job', poll_after_ms: 250 }, 202);
    }
    if (mode === 'poll-network') throw Error('lost');
    return json({ state: 'processing' });
  });
  await act(async () => { await jest.runAllTimersAsync(); });
  expect(screen.getByText(/We could not confirm the restoration's status/)).toBeInTheDocument();
  expect(screen.getByTestId('upload-tool')).not.toHaveTextContent(/You were not charged|Try another|The restoration failed/);
  expect(calls.filter(x => x === '/api/uploads')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /^Retry$|Try another/ })).toBeNull();
});
test('unknown status can recheck same job then download late success without new submit', async () => {
  let polls = 0;
  const calls: string[] = [];
  await start(async url => {
    const path = String(url); calls.push(path);
    if (path === '/api/uploads') return json({ job_id: 'synthetic-job', poll_after_ms: 250 }, 202);
    if (path.endsWith('/download')) return json({ url: '/synthetic-result.png', debit_outcome: 'zero' });
    if (++polls === 1) throw Error('offline');
    return json({ state: 'succeeded' });
  });
  await act(async () => { await jest.runAllTimersAsync(); });
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Check restoration status' })); await jest.runAllTimersAsync(); });
  expect(screen.getByText(/Save the result while it remains available/)).toBeInTheDocument();
  expect(screen.queryByRole('link', { name: /Compare before/ })).toBeNull();
  window.open = jest.fn();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Download result' })); });
  expect(screen.getByRole('link', { name: 'Open result' })).toHaveAttribute('href', '/synthetic-result.png');
  expect(calls.filter(x => x === '/api/uploads')).toHaveLength(1);
});

test.each(['network', 'expired', 'bad-url', 'missing-url'])('download %s preserves original job and does not offer generation', async mode => {
  const calls: string[] = [];
  window.open = jest.fn();
  await start(async url => {
    const path = String(url); calls.push(path);
    if (path === '/api/uploads') return json({ job_id: 'synthetic-job', poll_after_ms: 250 }, 202);
    if (path.endsWith('/download')) {
      if (mode === 'network') throw Error('offline');
      if (mode === 'expired') return json({ error_code: 'ASSET_EXPIRED', http_status: 410, retryable: false, user_message_key: 'error.asset_expired', debit_outcome: 'zero', request_id: 'synthetic' }, 410);
      return json(mode === 'bad-url' ? { url: 'javascript:alert(1)' } : {});
    }
    return json({ state: 'succeeded' });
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
    expect(calls.filter(x => x.endsWith('/download'))).toHaveLength(2);
  }
  expect(calls.filter(x => x === '/api/uploads')).toHaveLength(1);
  expect(screen.queryByRole('button', { name: /Restore|Try another|Retry this restoration/ })).toBeNull();
});
