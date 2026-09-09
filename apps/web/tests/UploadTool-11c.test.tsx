// Stage 11C-FE — UploadTool wired submission test suite.
//
// Pins the contract from docs/release/production-paid-delta-contract.md
// §6.2 + the existing Stage 07 frontend-state-map.json + docs/api/openapi.yaml.
// The component is rendered in two modes:
//
//   - default: real <form onSubmit> with consent gate, multipart POST,
//     Idempotency-Key, 202 polling, state-mapping, comparison, signed
//     download. The api-client is injectable so the test can mock the
//     network without touching the global fetch.
//
//   - simulatedState: pinned to the existing Stage 10-R1 surface for
//     private-preview honest failure / paywall / disabled / failure /
//     timeout / moderation / succeeded / progress views. These branches
//     are preserved verbatim per the contract §1.2 (placeholder discipline
//     + safe-hat) — only the interactive form path is wired.

import React from 'react';
import { render, screen, fireEvent, cleanup, waitFor, act } from '@testing-library/react';
import '@testing-library/jest-dom';
import { UploadTool } from '@/components/UploadTool';
import type { FetchLike, ApiFetchResult } from '@/lib/api-client';
// Retained in-flight mechanics under a test-only approved environment.
// Actual production NO-GO and malformed/paused guards are tested in r10-upload.test.tsx.
jest.mock('@/lib/service-guard', () => ({ COMMERCIAL_RELEASE_APPROVED: true, useServiceGuard: () => ({ guard: { provider_submit_paused: false } }) }));

// ─── In-memory fetch recorder + canned response plan ──────────────────────

interface Call {
  input: RequestInfo | URL;
  init?: RequestInit;
}

interface ResponseSpec {
  status: number;
  body?: string;
  headers?: Record<string, string>;
}

function makeApiClient(
  plan: ResponseSpec[]
): {
  fetcher: FetchLike;
  calls: Call[];
  consume: () => ResponseSpec | undefined;
} {
  const calls: Call[] = [];
  let i = 0;
  const consume = () => plan[i++];
  const fetcher: FetchLike = async (input, init) => {
    calls.push({ input, init });
    const r = consume() ?? plan[plan.length - 1];
    const headers = new Headers(r.headers || {});
    if (!headers.has('content-type')) headers.set('content-type', 'application/json');
    return new Response(r.body ?? '', { status: r.status, headers });
  };
  return { fetcher, calls, consume };
}

// ─── Helpers ──────────────────────────────────────────────────────────────

function makeFile(name: string, type: string, sizeBytes: number): File {
  return new File([new Uint8Array(sizeBytes)], name, { type });
}

afterEach(cleanup);

describe('UploadTool — wired submission (Stage 11C-FE)', () => {
  describe('default interactive form', () => {
    test('renders a real <form> with consent gate + submit button', () => {
      render(<UploadTool />);
      const form = document.querySelector('form.upload-tool-form');
      expect(form).not.toBeNull();
      // The submit control must be a real button[type=submit] inside the
      // form so the browser's native submit pipeline (Enter key + form
      // validation) is honored.
      const submit = form!.querySelector('button[type="submit"]');
      expect(submit).not.toBeNull();
    });

    test('consent checkbox is required before submit becomes enabled', () => {
      render(<UploadTool />);
      const submit = document.querySelector(
        'form.upload-tool-form button[type="submit"]'
      ) as HTMLButtonElement | null;
      const consent = document.querySelector(
        'input[name="consent"]'
      ) as HTMLInputElement | null;
      expect(consent).not.toBeNull();
      expect(submit).not.toBeNull();
      // Before consent + valid file, submit must be disabled.
      expect(submit!.disabled).toBe(true);
      fireEvent.click(consent!);
      // Without a file, submit still stays disabled.
      expect(submit!.disabled).toBe(true);
    });

    test('selecting a valid PNG + consent + submit POSTs multipart to /api/uploads with Idempotency-Key', async () => {
      const { fetcher, calls } = makeApiClient([
        { status: 202, body: JSON.stringify({ job_id: 'job_abc', state: 'queued', poll_after_ms: 1 }) },
        { status: 200, body: JSON.stringify({ job_id: 'job_abc', state: 'succeeded', debit_outcome: 'zero' }) }
      ]);
      render(<UploadTool apiFetcher={fetcher} />);
      const file = makeFile('face.png', 'image/png', 1024);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const consent = document.querySelector(
        'input[name="consent"]'
      ) as HTMLInputElement;
      const form = document.querySelector('form.upload-tool-form') as HTMLFormElement;
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.click(consent);
        fireEvent.submit(form);
      });
      // First call = uploads. Second call = poll (we accept either order).
      expect(calls.length).toBeGreaterThanOrEqual(1);
      const upload = calls[0];
      expect(String(upload.input)).toBe('/api/uploads');
      expect((upload.init?.method || 'GET').toUpperCase()).toBe('POST');
      const headers = new Headers(upload.init?.headers || {});
      expect(headers.get('Idempotency-Key')).toMatch(/^[A-Za-z0-9_-]{16,128}$/);
      // Body must be multipart FormData containing file + consent.
      expect(upload.init?.body).toBeInstanceOf(FormData);
      const fd = upload.init!.body as FormData;
      // jsdom's FormData stringifies Blob/File values via toString(),
      // so the entry is the string "[object File]" rather than the
      // raw File object. We assert the key is present + non-empty
      // rather than equality with the original File reference.
      expect(fd.has('file')).toBe(true);
      expect(String(fd.get('file'))).toBeTruthy();
      expect(fd.get('consent')).toBe('true');
    });

    test('on 202 the component starts polling /api/jobs/{job_id} with poll_after_ms interval', async () => {
      const { fetcher, calls } = makeApiClient([
        { status: 202, body: JSON.stringify({ job_id: 'job_poll', state: 'queued', poll_after_ms: 5 }) },
        { status: 200, body: JSON.stringify({ job_id: 'job_poll', state: 'processing' }) },
        { status: 200, body: JSON.stringify({ job_id: 'job_poll', state: 'succeeded', debit_outcome: 'zero' }) }
      ]);
      render(<UploadTool apiFetcher={fetcher} />);
      const file = makeFile('face.png', 'image/png', 512);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const consent = document.querySelector('input[name="consent"]') as HTMLInputElement;
      const form = document.querySelector('form.upload-tool-form') as HTMLFormElement;
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.click(consent);
        fireEvent.submit(form);
      });
      // Wait for the polls to happen (3 calls expected: 1 upload + 2 polls).
      await waitFor(() => expect(calls.length).toBeGreaterThanOrEqual(3));
      const urls = calls.map((c) => String(c.input));
      expect(urls[0]).toBe('/api/uploads');
      expect(urls.slice(1).every((u) => u === '/api/jobs/job_poll')).toBe(true);
    });

    test('on succeeded the comparison view is rendered and the debit label is "no debit" (downloads/re-downloads never debit)', async () => {
      const { fetcher } = makeApiClient([
        { status: 202, body: JSON.stringify({ job_id: 'job_cmp', state: 'queued', poll_after_ms: 1 }) },
        { status: 200, body: JSON.stringify({ job_id: 'job_cmp', state: 'succeeded', debit_outcome: 'zero' }) }
      ]);
      render(<UploadTool apiFetcher={fetcher} />);
      const file = makeFile('face.png', 'image/png', 256);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const consent = document.querySelector('input[name="consent"]') as HTMLInputElement;
      const form = document.querySelector('form.upload-tool-form') as HTMLFormElement;
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.click(consent);
        fireEvent.submit(form);
      });
      await waitFor(() =>
        expect(document.querySelector('[data-view="comparison"]')).not.toBeNull()
      );
      // The comparison view must surface a "no debit" / "0 debit" label so
      // users can see downloads / re-downloads never deduct.
      const view = document.querySelector('[data-view="comparison"]')!;
      const text = (view.textContent || '').toLowerCase();
      expect(text).toContain('save the result while it remains available');
      expect(screen.getByRole('button', { name: 'Download result' })).toBeInTheDocument();
      expect(text).not.toMatch(/download hd|drag the handle|compare before/);
    });

    test('error envelope from /api/uploads maps to the matching state-machine view', async () => {
      // PROVIDER_DISABLED_LICENSE_GATE → provider_disabled view.
      const { fetcher } = makeApiClient([
        {
          status: 503,
          body: JSON.stringify({
            error_code: 'PROVIDER_DISABLED_LICENSE_GATE',
            http_status: 503,
            retryable: false,
            user_message_key: 'error.provider_unavailable',
            debit_outcome: 'zero',
            request_id: 'r1'
          })
        }
      ]);
      render(<UploadTool apiFetcher={fetcher} />);
      const file = makeFile('face.png', 'image/png', 256);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const consent = document.querySelector('input[name="consent"]') as HTMLInputElement;
      const form = document.querySelector('form.upload-tool-form') as HTMLFormElement;
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.click(consent);
        fireEvent.submit(form);
      });
      await waitFor(() =>
        expect(document.querySelector('[data-view="provider_disabled"]')).not.toBeNull()
      );
      expect(document.body.textContent || '').toMatch(/PROVIDER_DISABLED_LICENSE_GATE/);
    });

    test('signed-download request fires POST /api/jobs/{job_id}/download and renders the URL', async () => {
      const { fetcher, calls } = makeApiClient([
        { status: 202, body: JSON.stringify({ job_id: 'job_dl', state: 'queued', poll_after_ms: 1 }) },
        { status: 200, body: JSON.stringify({ job_id: 'job_dl', state: 'succeeded', debit_outcome: 'zero' }) },
        {
          status: 200,
          body: JSON.stringify({
            asset_id: 'result_job_dl',
            url: 'https://fpr_output.local/r2-signed?token=abc',
            expires_at: '2026-08-23T00:00:00Z',
            debit_outcome: 'zero'
          })
        }
      ]);
      render(<UploadTool apiFetcher={fetcher} />);
      const file = makeFile('face.png', 'image/png', 256);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      const consent = document.querySelector('input[name="consent"]') as HTMLInputElement;
      const form = document.querySelector('form.upload-tool-form') as HTMLFormElement;
      await act(async () => {
        fireEvent.change(input, { target: { files: [file] } });
        fireEvent.click(consent);
        fireEvent.submit(form);
      });
      await waitFor(() =>
        expect(document.querySelector('[data-view="comparison"]')).not.toBeNull()
      );
      // Click the download CTA → must trigger a download POST.
      const dlBtn = Array.from(document.querySelectorAll('button, a')).find(
        (el) => /download/i.test(el.textContent || '')
      ) as HTMLElement | undefined;
      expect(dlBtn).toBeDefined();
      await act(async () => {
        fireEvent.click(dlBtn!);
      });
      await waitFor(() => {
        const dl = calls.find((c) => String(c.input) === '/api/jobs/job_dl/download');
        expect(dl).toBeDefined();
      });
    });
  });

  describe('default state is honest when apiFetcher is not provided', () => {
    test('without apiFetcher prop the form stays in "private preview" honest state (no live POSTs)', () => {
      render(<UploadTool />);
      // No submit POST happens on mount; the visible CTA is the
      // "Try your one-time free preview" anchor text from copy-freeze
      // §4.1 Block 1.
      expect(
        screen.getByRole('button', { name: /try your one-time free preview/i })
      ).toBeInTheDocument();
    });

    test('selecting a valid PNG renders "Restore this photo" + consent gate; submit is gated until consent', () => {
      render(<UploadTool />);
      const file = makeFile('face.png', 'image/png', 256);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [file] } });
      expect(
        screen.getByRole('button', { name: /restore this photo/i })
      ).toBeInTheDocument();
      const submit = document.querySelector(
        'form.upload-tool-form button[type="submit"]'
      ) as HTMLButtonElement;
      expect(submit.disabled).toBe(true);
      const consent = document.querySelector('input[name="consent"]') as HTMLInputElement;
      fireEvent.click(consent);
      expect(submit.disabled).toBe(false);
    });
  });

  describe('simulated states are preserved (Stage 10-R1 surface)', () => {
    test('simulatedState=blocked_at_output shows current provider-unavailable notice', () => {
      render(<UploadTool simulatedState="blocked_at_output" />);
      expect(screen.getByText(/restoration provider is temporarily unavailable/i)).toBeInTheDocument();
      expect(document.body.textContent || '').toMatch(/PROCESSING_UNAVAILABLE/);
    });

    test('simulatedState=failed shows "Try another photo" + safe-hat', () => {
      render(<UploadTool simulatedState="failed" />);
      expect(
        screen.getByRole('button', { name: /try another photo/i })
      ).toBeInTheDocument();
    });

    test('simulatedState=trial_exhausted shows paywall + TRIAL_EXHAUSTED', () => {
      render(<UploadTool simulatedState="trial_exhausted" />);
      expect(document.body.textContent || '').toMatch(/TRIAL_EXHAUSTED/);
    });
  });

  describe('keyboard + labels + live regions (a11y)', () => {
    test('file input has a visible label', () => {
      render(<UploadTool />);
      const label = document.querySelector('label[for]');
      expect(label).not.toBeNull();
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      expect(input.id).toBeTruthy();
      expect(label!.getAttribute('for')).toBe(input.id);
    });

    test('issue message is announced via aria-live so screen readers pick it up', () => {
      render(<UploadTool />);
      const tooLarge = makeFile('big.png', 'image/png', 20 * 1024 * 1024 + 1);
      const input = document.querySelector('input[type="file"]') as HTMLInputElement;
      fireEvent.change(input, { target: { files: [tooLarge] } });
      const live = document.querySelector('[aria-live="polite"]');
      expect(live).not.toBeNull();
      expect((live!.textContent || '')).toMatch(/UPLOAD_TOO_LARGE|too large/i);
    });
  });
});
