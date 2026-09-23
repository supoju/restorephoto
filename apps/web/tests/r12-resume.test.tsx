import React from 'react';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { UploadTool } from '@/components/UploadTool';
import type { FetchLike } from '@/lib/api-client';

jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false, checkout_paused: false } }) }));

const job = { job_id: 'job-resume', state: 'queued', phase: 'waiting', mode: 'free', cancelable: true, retryable: false, result_available: false, poll_after_ms: 250, error_code: null } as const;
const quota = { credits: 150, free: { state: 'cooldown', available: false, identity_kind: 'google', next_eligible_at: 1_800_000_000, daily_state: 'daily_capacity_exhausted', daily_resets_at: 1_800_003_600, held_job_id: 'job-resume' }, balances_by_version: [{ catalog_version: 'r12_20260911', spendable: 150, pack_available: 150, subscription_available: 0 }], reconciliation_required: false } as const;
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } });

test('local provider fixture restores queue state, exposes the true daily/eligibility values, and cancels only a cancelable waiting job', async () => {
  const calls: string[] = [];
  const fetcher: FetchLike = async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json(quota);
    if (path === '/api/jobs') return json({ jobs: [job] });
    if (path === '/api/jobs/job-resume/cancel') return json({ ...job, state: 'canceled', phase: 'terminal', cancelable: false });
    if (path === '/api/jobs/job-resume') return json(job);
    return json({ jobs: [] });
  };
  render(<UploadTool apiFetcher={fetcher} />);
  expect(await screen.findByText('Your restorations')).toBeInTheDocument();
  expect(screen.getByText('Waiting to process')).toBeInTheDocument();
  expect(screen.getByText(/Next eligible:/)).toBeInTheDocument();
  expect(screen.getByText(/Today's 200 free results have been used/)).toBeInTheDocument();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Cancel waiting job' })); });
  expect(calls).toContain('/api/jobs/job-resume/cancel');
  expect(screen.getByText('Canceled')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cancel waiting job' })).toBeNull();
});

test('local provider fixture shows retry only when the server marks a released failure retryable', async () => {
  const retryable = { ...job, state: 'failed', phase: 'terminal', cancelable: false, retryable: true } as const;
  const calls: string[] = [];
  const fetcher: FetchLike = async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json({ ...quota, free: { ...quota.free, daily_state: 'available' } });
    if (path === '/api/jobs') return json({ jobs: [retryable] });
    if (path === '/api/jobs/job-resume/retry') return json(job, 202);
    if (path === '/api/jobs/job-resume') return json(job);
    return json({ jobs: [] });
  };
  render(<UploadTool apiFetcher={fetcher} />);
  expect(await screen.findByRole('button', { name: 'Try again' })).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cancel waiting job' })).toBeNull();
  await act(async () => { fireEvent.click(screen.getByRole('button', { name: 'Try again' })); });
  expect(calls).toContain('/api/jobs/job-resume/retry');
  expect(screen.getByText('Waiting to process')).toBeInTheDocument();
});

test('reconciliation is visible and never offers cancel or retry', async () => {
  const reconciling = { ...job, state: 'processing', phase: 'reconciling', cancelable: false, retryable: false, reconciliation_required: true } as const;
  const fetcher: FetchLike = async (url: RequestInfo | URL) => {
    const path = String(url);
    if (path === '/api/quota') return json(quota);
    if (path === '/api/jobs') return json({ jobs: [reconciling] });
    return json(reconciling);
  };
  render(<UploadTool apiFetcher={fetcher} />);
  expect(await screen.findByText('Result not confirmed — please do not submit it again.')).toBeInTheDocument();
  expect(screen.queryByRole('button', { name: 'Cancel waiting job' })).toBeNull();
  expect(screen.queryByRole('button', { name: 'Try again' })).toBeNull();
});

test('restoring an expired job offers reupload and never asks for an expired download again', async () => {
  const calls: string[] = [];
  const expired = { ...job, state: 'expired', phase: 'terminal', cancelable: false };
  const fetcher: FetchLike = async (url: RequestInfo | URL) => {
    const path = String(url); calls.push(path);
    if (path === '/api/quota') return json(quota);
    if (path === '/api/jobs') return json({ jobs: [expired] });
    throw new Error(`Unexpected request ${path}`);
  };
  render(<UploadTool apiFetcher={fetcher} />);
  await screen.findByText('Result expired');
  fireEvent.click(screen.getByRole('button', { name: 'Check restoration status' }));
  expect(screen.getByRole('link', { name: 'Upload another photo' })).toHaveAttribute('href', '/');
  expect(screen.queryByRole('button', { name: 'Request download again' })).toBeNull();
  expect(calls.some(path => path.endsWith('/download'))).toBe(false);
});

test('queue API failure offers a quiet status check; an explicit retry shows an actionable error', async () => {
  const fetcher: FetchLike = async (url: RequestInfo | URL) => {
    if (String(url) === '/api/quota') return json(quota);
    return json({ error: 'temporarily unavailable' }, 503);
  };
  render(<UploadTool apiFetcher={fetcher} />);
  const refresh = await screen.findByRole('button', { name: 'Refresh status' });
  expect(screen.queryByRole('alert')).toBeNull();
  await act(async () => { fireEvent.click(refresh); });
  expect(await screen.findByRole('alert')).toHaveTextContent('could not load your restoration queue');
});
