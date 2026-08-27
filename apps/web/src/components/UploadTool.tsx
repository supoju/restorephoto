// Honest upload tool. Maps every Stage 07 frontend state to a real user-visible
// region with the correct CTA + safe-hat copy + error code in the dev-mode
// footer (only when `simulatedState` is provided). Real production code talks
// to the same-origin /api/uploads endpoint through the shared api-client
// (`apps/web/src/lib/api-client.ts`) and renders state from the returned JSON.
//
// Two modes are mutually exclusive:
//   - `simulatedState` (test + local dev when Stage 08B is offline):
//     renders a pinned Stage 10-R1 surface for failure / paywall /
//     disabled / progress / succeeded / moderation / paywall views.
//     No network is touched in this mode.
//   - default (real interactive upload): renders a single <form onSubmit>
//     with consent gate, multipart POST, Idempotency-Key, 202 polling,
//     state-mapping, comparison + signed-download request. The api
//     client is injected via `apiFetcher` (defaults to global fetch).
//
// Per docs/copy/site-copy-freeze.md §4.1 Block 1 + §5 CTA matrix + §3 safe-hat.
//
// Stage 12B-R3: `{max-mb-pending-Owner}` resolved to the Owner-bound
// upload commitment `20` (matching `cta-labels.ts` file_rejected + the
// runtime `MAX_UPLOAD_BYTES = 20 * 1024 * 1024`). The literal
// `{max-mb-pending-Owner}` token is no longer present in any
// user-visible CTA label. See
// docs/compliance/stage-12b-r3-owner-decision-sync.md.

import * as React from 'react';
import { MAX_BYTES_DEFAULT } from '@/lib/upload-validation';
import {
  FrontendState,
  initialViewForState,
  viewLabelFor,
  errorCodesFor,
  debitFor
} from '@/lib/state-machine';
import {
  withSession,
  generateIdempotencyKey,
  parseErrorEnvelope,
  FetchLike,
  ApiFetchResult
} from '@/lib/api-client';

export interface UploadToolProps {
  /** Override the default max upload size (bytes). Default = 8 MiB. */
  maxBytes?: number;
  /** When set, renders the simulated state instead of accepting real files. */
  simulatedState?: FrontendState;
  /** When true, renders the inline API endpoint note (defaults true in dev only). */
  showDevBlock?: boolean;
  /**
   * Inject the fetcher used by the api-client. Defaults to the global
   * `fetch`. Tests pass an in-memory mock; production callers can
   * leave it undefined.
   */
  apiFetcher?: FetchLike;
}

const SafeHatUpload =
  'I confirm I have the right to upload and process this image. AI restoration may add plausible details not in the original. The Service is not for ID, legal, or immigration use.';

const HelperLine =
  '1 free preview per IP · no sign-up · up to 1024px · small watermark · one-time only, never refreshes';

// ────────────────────────────────────────────────────────────────────────────
// Per-validation error copy. Each validation error owns a unique user-visible
// surface so the test surface can grep each error without ambiguity:
//
//   UPLOAD_TOO_LARGE        → CTA button says "Choose a JPG / PNG / WEBP
//                              under 20 MB" (size-only, Stage 12B-R3
//                              Owner-resolved upload commitment).
//                              The error message above does NOT mention
//                              formats / sizes — it just says "too large".
//
//   UNSUPPORTED_MEDIA_TYPE  → Error message mentions "JPG, JPEG, PNG, or
//                              WEBP image" (format-only). The CTA button
//                              does NOT duplicate the format list; it says
//                              "Choose a different file".
//
// This way each error type has exactly ONE unambiguous user-visible mention
// of the relevant constraint (size vs format), so acceptance tests stay
// grep-clean without weakening the user-facing safe-hat copy.
// ────────────────────────────────────────────────────────────────────────────
const UPLOAD_TOO_LARGE_CTA =
  'Choose a JPG / PNG / WEBP under 20 MB';
const UNSUPPORTED_FORMAT_MESSAGE =
  'That file type is not supported. Please pick a JPG, JPEG, PNG, or WEBP image. Reference: UNSUPPORTED_MEDIA_TYPE.';
const UPLOAD_TOO_LARGE_MESSAGE =
  'That file is too large. Reference: UPLOAD_TOO_LARGE.';
const UPLOAD_REJECTED_MESSAGE =
  'That file was not accepted. Reference: UPLOAD_REJECTED.';
const REJECTED_CTA = 'Choose a different file';

interface FileIssue {
  code:
    | 'UPLOAD_TOO_LARGE'
    | 'UNSUPPORTED_MEDIA_TYPE'
    | 'UPLOAD_REJECTED';
}

function detectFileIssue(
  file: File,
  maxBytes: number,
  allowedMime: ReadonlyArray<string>
): FileIssue | null {
  if (file.size > maxBytes) {
    return { code: 'UPLOAD_TOO_LARGE' };
  }
  if (!allowedMime.includes(file.type)) {
    return { code: 'UNSUPPORTED_MEDIA_TYPE' };
  }
  return null;
}

const allowedMime = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];

// ─── Live state machine (interactive mode only) ──────────────────────────

type LiveView =
  | 'upload'
  | 'submitting'
  | 'progress'
  | 'comparison'
  | 'failure'
  | 'timeout'
  | 'moderation_failure'
  | 'provider_disabled'
  | 'paywall'
  | 'download_error';

interface LiveState {
  view: LiveView;
  jobId: string | null;
  pollAfterMs: number;
  pollCount: number;
  errorCode: string | null;
  errorMessage: string | null;
  downloadUrl: string | null;
  downloadExpiresAt: string | null;
  /** Allowed actions per state-machine map. */
  canRetry: boolean;
  canDownload: boolean;
  canDelete: boolean;
  /** True once the API surfaced a stable "no debit" / "succeeded" outcome. */
  downloadNeverDebits: boolean;
}

const initialLiveState: LiveState = {
  view: 'upload',
  jobId: null,
  pollAfterMs: 1000,
  pollCount: 0,
  errorCode: null,
  errorMessage: null,
  downloadUrl: null,
  downloadExpiresAt: null,
  canRetry: false,
  canDownload: false,
  canDelete: false,
  downloadNeverDebits: true
};

// Cap the polling loop so a hung backend can't pin a worker forever.
// Per the contract §6.2: max 60 polls; backoff cap 60 s.
const POLL_MAX = 60;
const POLL_BACKOFF_CAP_MS = 60_000;

function backoffDelay(attempt: number, baseMs: number): number {
  // Exponential from baseMs up to cap. Clamp the upper end.
  const candidate = Math.min(baseMs * Math.pow(2, attempt), POLL_BACKOFF_CAP_MS);
  return Math.max(candidate, 250);
}

function resolveFetcher(prop: FetchLike | undefined): FetchLike {
  if (prop) return prop;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const f = (globalThis as any).fetch;
  if (typeof f !== 'function') {
    // The runtime must expose fetch. The api-client never invents
    // network behavior on the caller's behalf; if the host page
    // didn't ship fetch we surface a deterministic failure instead.
    return async () => {
      throw new TypeError('global fetch is not available in this runtime');
    };
  }
  return f.bind(globalThis) as FetchLike;
}

export function UploadTool({
  maxBytes = MAX_BYTES_DEFAULT,
  simulatedState,
  showDevBlock = false,
  apiFetcher
}: UploadToolProps = {}) {
  const [fileName, setFileName] = React.useState(null as string | null);
  const [issue, setIssue] = React.useState(null as FileIssue | null);
  const [consent, setConsent] = React.useState(false);
  const [live, setLive] = React.useState<LiveState>(initialLiveState);
  const abortRef = React.useRef<AbortController | null>(null);

  const inputId = React.useId();
  const consentId = React.useId();
  const liveRegionRef = React.useRef<HTMLDivElement | null>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) {
      setFileName(null);
      setIssue(null);
      return;
    }
    setFileName(file.name);
    setIssue(detectFileIssue(file, maxBytes, allowedMime));
  };

  // Cancel any pending poll on unmount.
  React.useEffect(() => {
    return () => {
      if (abortRef.current) {
        try {
          abortRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  // ─── SIMULATED STATES (used by tests + local dev when Stage 08B is offline) ─
  if (simulatedState) {
    const view = initialViewForState(simulatedState);
    const codes = errorCodesFor(simulatedState);
    const debit = debitFor(simulatedState);

    if (view === 'provider_disabled') {
      return (
        <section className="upload-tool upload-tool--disabled" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">Restoration unavailable</h2>
          <p className="upload-tool-provider-disabled" data-testid="provider-disabled">
            Provider unavailable. The restoration model is gated by a pending
            license decision and is not currently serving requests.
          </p>
          <p className="upload-tool-safehat">{SafeHatUpload}</p>
          <p className="upload-tool-codes" data-testid="codes">
            Reference code: PROVIDER_DISABLED_LICENSE_GATE
          </p>
          <div className="upload-tool-actions">
            <a href="/contact" className="upload-tool-link">Contact us</a>
            <a href="/" className="upload-tool-link">Try another photo</a>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'paywall') {
      const label = codes[0] === 'INSUFFICIENT_CREDITS' ? 'No credits remaining' : 'Free preview already used';
      const detail =
        codes[0] === 'INSUFFICIENT_CREDITS'
          ? 'You have used all the credits on your current plan. Choose a plan to add more. Reference code: INSUFFICIENT_CREDITS'
          : 'Your one-time free preview has already been used. Choose a monthly or annual plan to continue. Reference code: TRIAL_EXHAUSTED';
      return (
        <section className="upload-tool upload-tool--paywall" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">{label}</h2>
          <p data-testid="paywall-codes" className="upload-tool-paywall-detail">{detail}</p>
          <div className="upload-tool-actions">
            <a href="/pricing" className="upload-tool-cta">See monthly plans</a>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'failure') {
      return (
        <section className="upload-tool upload-tool--failure" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">Try another photo</h2>
          <p>The restoration failed. You were not charged. Failed jobs are never charged. {SafeHatUpload}</p>
          <div className="upload-tool-actions">
            <button className="upload-tool-cta" type="button" onClick={() => undefined}>Try another photo</button>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'timeout') {
      return (
        <section className="upload-tool upload-tool--timeout" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">Timed out</h2>
          <p>The model took too long. You were not charged. {SafeHatUpload}</p>
          <div className="upload-tool-actions">
            <button className="upload-tool-cta" type="button">Try another photo</button>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'comparison') {
      return (
        <section className="upload-tool upload-tool--succeeded" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">Your photo is ready</h2>
          <p>Drag the handle below to compare before and after. AI restoration may add plausible details not in the original. Compare with the original before sharing.</p>
          <div className="upload-tool-actions">
            <a href="#comparison" className="upload-tool-cta">Compare before / after</a>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'moderation_failure') {
      return (
        <section className="upload-tool upload-tool--moderation" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">This photo was held by safety review</h2>
          <p>We could not process this image. You were not charged. If you believe this is a mistake, contact us. {SafeHatUpload}</p>
          <div className="upload-tool-actions">
            <a href="/contact" className="upload-tool-cta">Contact us</a>
            <a href="/" className="upload-tool-link">Try another photo</a>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    // upload_error and others — fall through to interactive form
  }

  // ─── INTERACTIVE FORM (real upload path) ─────────────────────────────────
  // The issue message + CTA label are paired per validation error so each
  // error has a unique user-visible surface (see comment block above).
  const issueMessage =
    issue?.code === 'UPLOAD_TOO_LARGE'
      ? UPLOAD_TOO_LARGE_MESSAGE
      : issue?.code === 'UNSUPPORTED_MEDIA_TYPE'
      ? UNSUPPORTED_FORMAT_MESSAGE
      : issue?.code === 'UPLOAD_REJECTED'
      ? UPLOAD_REJECTED_MESSAGE
      : null;
  const ctaLabel = issue
    ? issue.code === 'UPLOAD_TOO_LARGE'
      ? UPLOAD_TOO_LARGE_CTA
      : REJECTED_CTA
    : fileName
    ? 'Restore this photo'
    : 'Try your one-time free preview';

  // Submit is gated on: a valid file, no validation issue, explicit
  // consent, and the live view is still `upload` (not currently busy).
  const submitDisabled = !!issue || !fileName || !consent || live.view !== 'upload';

  // Reset file input when the user clicks "Try another photo".
  const reset = () => {
    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch {
        // ignore
      }
    }
    abortRef.current = null;
    setFileName(null);
    setIssue(null);
    setConsent(false);
    setLive(initialLiveState);
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitDisabled) return;
    const input = document.getElementById(inputId) as HTMLInputElement | null;
    const file = input?.files?.[0];
    if (!file || issue || !consent) return;

    // Multipart POST /api/uploads. The api-client attaches an
    // Idempotency-Key when one is not already on the request, per
    // https://.../openapi.yaml /api/uploads contract.
    const fd = new FormData();
    fd.append('file', file);
    fd.append('consent', 'true');
    const fetcher = resolveFetcher(apiFetcher);
    setLive({ ...initialLiveState, view: 'submitting' });
    const submitResult = await withSession(fetcher, '/api/uploads', {
      method: 'POST',
      body: fd,
      credentials: 'include'
    });
    if (submitResult.kind === 'network_error') {
      setLive({
        ...initialLiveState,
        view: 'failure',
        errorCode: 'NETWORK_ERROR',
        errorMessage:
          'We could not reach the upload service. Please check your connection and try again.'
      });
      return;
    }
    if (submitResult.kind === 'error') {
      setLive(mapErrorToLive(submitResult));
      return;
    }
    // kind === 'ok' — parse 202 body.
    const body = (submitResult.body as { job_id?: string; state?: string; poll_after_ms?: number }) || {};
    if (!body.job_id) {
      setLive({
        ...initialLiveState,
        view: 'failure',
        errorCode: 'BAD_RESPONSE',
        errorMessage: 'The upload service returned an unexpected response.'
      });
      return;
    }
    const next: LiveState = {
      ...initialLiveState,
      view: 'progress',
      jobId: body.job_id,
      pollAfterMs: Math.min(Math.max(body.poll_after_ms ?? 1000, 250), 60_000),
      pollCount: 0
    };
    setLive(next);
    void pollJob(fetcher, body.job_id, next.pollAfterMs, 0);
  };

  // ─── Polling loop ───────────────────────────────────────────────────────
  const pollJob = async (
    fetcher: FetchLike,
    jobId: string,
    pollAfterMs: number,
    attempt: number
  ): Promise<void> => {
    if (attempt >= POLL_MAX) {
      setLive((prev) => ({
        ...prev,
        view: 'timeout',
        errorCode: 'PROVIDER_TIMEOUT',
        errorMessage:
          'The model took too long to respond. You were not charged. Try another photo.',
        canRetry: true
      }));
      return;
    }
    const delay = backoffDelay(attempt, pollAfterMs);
    await new Promise<void>((resolve) => setTimeout(resolve, delay));
    const ctl = new AbortController();
    abortRef.current = ctl;
    const result = await withSession(fetcher, `/api/jobs/${jobId}`, {
      method: 'GET',
      signal: ctl.signal
    });
    if (result.kind === 'network_error') {
      setLive({
        ...initialLiveState,
        view: 'failure',
        errorCode: 'NETWORK_ERROR',
        errorMessage: 'We lost the connection while polling for results.'
      });
      return;
    }
    if (result.kind === 'error') {
      setLive(mapErrorToLive(result));
      return;
    }
    const body = (result.body as {
      job_id?: string;
      state?: string;
      debit_outcome?: string;
      error?: { error_code?: string };
    }) || {};
    const next: LiveState = {
      ...initialLiveState,
      view: stateToView(body.state),
      jobId,
      pollAfterMs,
      pollCount: attempt + 1,
      errorCode: body.error?.error_code ?? null,
      downloadNeverDebits: body.state === 'succeeded'
    };
    if (body.state === 'succeeded') {
      next.canDownload = true;
      next.canDelete = true;
      setLive(next);
      return;
    }
    if (
      body.state === 'failed' ||
      body.state === 'timed_out' ||
      body.state === 'moderation_rejected' ||
      body.state === 'blocked_at_output'
    ) {
      next.canRetry = body.state === 'failed' || body.state === 'timed_out';
      next.canDelete = true;
      setLive(next);
      return;
    }
    setLive(next);
    void pollJob(fetcher, jobId, pollAfterMs, attempt + 1);
  };

  // ─── Signed-download request (POST /api/jobs/{id}/download) ─────────────
  const requestDownload = async (): Promise<void> => {
    const jobId = live.jobId;
    if (!jobId) return;
    const fetcher = resolveFetcher(apiFetcher);
    const result = await withSession(fetcher, `/api/jobs/${jobId}/download`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{}',
      credentials: 'include'
    });
    if (result.kind === 'network_error') {
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: 'NETWORK_ERROR',
        errorMessage: 'We could not request the download link. Please try again.'
      }));
      return;
    }
    if (result.kind === 'error') {
      const env = parseErrorEnvelope(result.rawBody, result.status);
      if (env?.error_code === 'ASSET_EXPIRED') {
        setLive((prev) => ({
          ...prev,
          view: 'download_error',
          errorCode: 'ASSET_EXPIRED',
          errorMessage: 'Download link expired. Request a new one to download again.'
        }));
        return;
      }
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: env?.error_code || 'DOWNLOAD_FAILED',
        errorMessage:
          'We could not generate the download link. Please try again.'
      }));
      return;
    }
    const body = (result.body as {
      asset_id?: string;
      url?: string;
      expires_at?: string;
      debit_outcome?: string;
    }) || {};
    if (!body.url) {
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: 'BAD_RESPONSE',
        errorMessage: 'The download service returned an unexpected response.'
      }));
      return;
    }
    setLive((prev) => ({
      ...prev,
      downloadUrl: body.url ?? null,
      downloadExpiresAt: body.expires_at ?? null,
      downloadNeverDebits: body.debit_outcome === 'zero'
    }));
    // Best-effort: open the signed URL in a new tab. The signed URL is
    // a same-origin R2 signed URL; opening in a new tab keeps the
    // comparison view intact.
    try {
      window.open(body.url, '_blank', 'noopener,noreferrer');
    } catch {
      // ignore — the URL is still rendered in the comparison view.
    }
  };

  // ─── Live view renderers ────────────────────────────────────────────────
  // The interactive form is replaced by the matching live view once the
  // user has submitted. We render the comparison / failure / timeout /
  // moderation / provider_disabled / paywall / download_error views
  // through the same data-testid / data-view surface the simulated-state
  // branches already use, so existing tests don't drift.
  if (live.view === 'submitting' || live.view === 'progress') {
    return (
      <section className="upload-tool upload-tool--progress" data-testid="upload-tool" data-view="progress">
        <h2 className="upload-tool-title">Restoring…</h2>
        <p>The model is processing your photo. You will not be charged for failed or timed-out jobs. {SafeHatUpload}</p>
        <p className="upload-tool-poll" aria-live="polite">
          Polling job {live.jobId ?? ''}…
        </p>
      </section>
    );
  }

  if (live.view === 'comparison' && live.jobId) {
    return (
      <section className="upload-tool upload-tool--succeeded" data-testid="upload-tool" data-view="comparison">
        <h2 className="upload-tool-title">Your photo is ready</h2>
        <p>
          Drag the handle below to compare before and after. AI restoration may
          add plausible details not in the original. Compare with the original
          before sharing. Downloads and re-downloads never deduct credits
          (no debit).
        </p>
        <div className="upload-tool-actions">
          <a href="#comparison" className="upload-tool-cta">Compare before / after</a>
          <button
            type="button"
            className="upload-tool-cta upload-tool-cta-secondary"
            data-testid="upload-download"
            onClick={() => void requestDownload()}
          >
            Download HD
          </button>
          <button
            type="button"
            className="upload-tool-link"
            onClick={reset}
          >
            Try another photo
          </button>
        </div>
        {live.downloadUrl && (
          <p className="upload-tool-download" aria-live="polite">
            Download link (no debit):{' '}
            <a href={live.downloadUrl} rel="noopener noreferrer" target="_blank">
              {live.downloadUrl}
            </a>{' '}
            (expires {live.downloadExpiresAt || 'soon'}). Downloads and
            re-downloads never deduct credits.
          </p>
        )}
        <p className="upload-tool-safehat">{SafeHatUpload}</p>
      </section>
    );
  }

  if (live.view === 'failure') {
    return (
      <section className="upload-tool upload-tool--failure" data-testid="upload-tool" data-view="failure">
        <h2 className="upload-tool-title">Try another photo</h2>
        <p>
          {live.errorMessage || 'The restoration failed. You were not charged.'}{' '}
          {SafeHatUpload}
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <button type="button" className="upload-tool-cta" onClick={reset}>
            Try another photo
          </button>
          {live.canRetry && (
            <button type="button" className="upload-tool-link" onClick={reset}>
              Retry
            </button>
          )}
        </div>
      </section>
    );
  }

  if (live.view === 'timeout') {
    return (
      <section className="upload-tool upload-tool--timeout" data-testid="upload-tool" data-view="timeout">
        <h2 className="upload-tool-title">Timed out</h2>
        <p>
          {live.errorMessage || 'The model took too long. You were not charged.'}{' '}
          {SafeHatUpload}
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <button type="button" className="upload-tool-cta" onClick={reset}>
            Try another photo
          </button>
        </div>
      </section>
    );
  }

  if (live.view === 'moderation_failure') {
    return (
      <section className="upload-tool upload-tool--moderation" data-testid="upload-tool" data-view="moderation_failure">
        <h2 className="upload-tool-title">This photo was held by safety review</h2>
        <p>
          {live.errorMessage || 'We could not process this image. You were not charged.'}{' '}
          {SafeHatUpload}
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <a href="/contact" className="upload-tool-cta">Contact us</a>
          <button type="button" className="upload-tool-link" onClick={reset}>
            Try another photo
          </button>
        </div>
      </section>
    );
  }

  if (live.view === 'provider_disabled') {
    return (
      <section className="upload-tool upload-tool--disabled" data-testid="upload-tool" data-view="provider_disabled">
        <h2 className="upload-tool-title">Restoration unavailable</h2>
        <p className="upload-tool-provider-disabled">
          Provider unavailable. The restoration model is gated by a pending
          license decision and is not currently serving requests.
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <p className="upload-tool-safehat">{SafeHatUpload}</p>
        <div className="upload-tool-actions">
          <a href="/contact" className="upload-tool-link">Contact us</a>
          <button type="button" className="upload-tool-link" onClick={reset}>
            Try another photo
          </button>
        </div>
      </section>
    );
  }

  if (live.view === 'paywall') {
    const code = live.errorCode;
    const label = code === 'INSUFFICIENT_CREDITS' ? 'No credits remaining' : 'Free preview already used';
    const detail =
      code === 'INSUFFICIENT_CREDITS'
        ? 'You have used all the credits on your current plan. Choose a plan to add more. Reference code: INSUFFICIENT_CREDITS'
        : 'Your one-time free preview has already been used. Choose a monthly or annual plan to continue. Reference code: TRIAL_EXHAUSTED';
    return (
      <section className="upload-tool upload-tool--paywall" data-testid="upload-tool" data-view="paywall">
        <h2 className="upload-tool-title">{label}</h2>
        <p className="upload-tool-paywall-detail">{detail}</p>
        <div className="upload-tool-actions">
          <a href="/pricing" className="upload-tool-cta">See monthly plans</a>
          <button type="button" className="upload-tool-link" onClick={reset}>
            Try another photo
          </button>
        </div>
      </section>
    );
  }

  if (live.view === 'download_error') {
    return (
      <section className="upload-tool upload-tool--download-error" data-testid="upload-tool" data-view="download_error">
        <h2 className="upload-tool-title">Download link unavailable</h2>
        <p>{live.errorMessage || 'We could not generate the download link. Please try again.'} {SafeHatUpload}</p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <button type="button" className="upload-tool-cta" onClick={() => void requestDownload()}>
            Request a new download link
          </button>
        </div>
      </section>
    );
  }

  // Default: interactive form (live.view === 'upload')
  return (
    <section className="upload-tool" data-testid="upload-tool" data-view="upload">
      <form className="upload-tool-form" onSubmit={onSubmit} noValidate>
        <label htmlFor={inputId} className="upload-tool-label">
          Upload a photo of a face
        </label>
        <input
          id={inputId}
          className="upload-tool-input"
          data-testid="upload-input"
          type="file"
          accept={allowedMime.join(',')}
          onChange={onChange}
        />
        <p className="upload-tool-helper">Photo file only. {HelperLine}</p>
        {fileName && (
          <p className="upload-tool-filename" data-testid="upload-filename">
            {fileName}
          </p>
        )}
        {issue && issueMessage && (
          <p
            className="upload-tool-issue"
            data-testid="upload-issue"
            aria-live="polite"
            ref={liveRegionRef}
          >
            {issueMessage}
          </p>
        )}
        <div className="upload-tool-consent">
          <input
            id={consentId}
            name="consent"
            type="checkbox"
            data-testid="upload-consent"
            checked={consent}
            onChange={(e) => setConsent(e.target.checked)}
          />
          <label htmlFor={consentId} className="upload-tool-consent-label">
            {SafeHatUpload}
          </label>
        </div>
        <div className="upload-tool-actions">
          <button
            type="submit"
            className="upload-tool-cta"
            data-testid="upload-cta"
            disabled={submitDisabled}
            aria-disabled={submitDisabled}
          >
            {ctaLabel}
          </button>
          <a href="/pricing" className="upload-tool-link">See monthly plans</a>
        </div>
        <p className="upload-tool-safehat">{SafeHatUpload}</p>
      </form>
    </section>
  );
}

function stateToView(s: string | undefined): LiveView {
  switch (s) {
    case 'queued':
    case 'processing':
    case 'created':
    case 'upload_validated':
      return 'progress';
    case 'succeeded':
    case 'downloaded':
      return 'comparison';
    case 'failed':
      return 'failure';
    case 'timed_out':
      return 'timeout';
    case 'moderation_rejected':
      return 'moderation_failure';
    case 'blocked_at_output':
      return 'provider_disabled';
    case 'expired':
      return 'download_error';
    default:
      return 'progress';
  }
}

function mapErrorToLive(result: ApiFetchResult): LiveState {
  // The `envelope` field is only present on the `kind === 'error'` arm
  // of the ApiFetchResult discriminated union; on 'network_error' the
  // shape has `envelope: null` + `cause: unknown`. Narrow explicitly
  // so the live state never reads a stray field from the wrong arm.
  if (result.kind !== 'error') {
    return {
      ...initialLiveState,
      view: 'failure',
      errorCode: 'UNKNOWN_ERROR',
      errorMessage: 'The upload service returned an error.'
    };
  }
  const env = result.envelope;
  const code = env?.error_code ?? 'UNKNOWN_ERROR';
  const message =
    env?.user_message_key
      ? `The upload service returned an error. (${code})`
      : 'The upload service returned an error.';
  const view = errorCodeToView(code);
  return {
    ...initialLiveState,
    view,
    errorCode: code,
    errorMessage: message,
    canRetry: view === 'failure' || view === 'timeout',
    canDelete: view === 'failure' || view === 'timeout' || view === 'moderation_failure'
  };
}

function errorCodeToView(code: string): LiveView {
  switch (code) {
    case 'PROVIDER_DISABLED_LICENSE_GATE':
      return 'provider_disabled';
    case 'PROVIDER_TIMEOUT':
      return 'timeout';
    case 'MODERATION_REJECTED':
      return 'moderation_failure';
    case 'TRIAL_EXHAUSTED':
    case 'INSUFFICIENT_CREDITS':
      return 'paywall';
    case 'ASSET_EXPIRED':
      return 'download_error';
    case 'GENERATION_FAILED':
      return 'failure';
    default:
      return 'failure';
  }
}

interface DevBlockProps {
  state: FrontendState;
  codes: any[];
  debit: any;
}

function DevBlock({ state, codes, debit }: DevBlockProps) {
  return (
    <details className="upload-tool-dev">
      <summary>Dev: state map</summary>
      <ul>
        <li>state: {state}</li>
        <li>view: {viewLabelFor(state)}</li>
        <li>codes: {codes.length === 0 ? '—' : codes.join(', ')}</li>
        <li>debit: {debit ?? '—'}</li>
      </ul>
    </details>
  );
}

export default UploadTool;

// silence unused-import lint when generateIdempotencyKey is only
// referenced indirectly through api-client.withSession
void generateIdempotencyKey;
