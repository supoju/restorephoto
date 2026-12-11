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
//     with a local check, Google sign-in, multipart prepare, explicit confirmation, and polling,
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
import {trackEvent} from '@/lib/analytics';
import {flowReason} from '@/lib/photo-flow-analytics';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { MAX_BYTES_DEFAULT, ALLOWED_TYPES } from '@/lib/upload-validation';
import { checkLocalPhoto } from '@/lib/local-photo-check';
import { clearPendingPhoto, PHOTO_RETURN_PATH, readPendingPhoto, savePendingPhoto } from '@/lib/pending-photo';
import { COMMERCIAL_RELEASE_APPROVED, useServiceGuard } from '@/lib/service-guard';
import { PRICING_COPY } from '@/lib/pricing-copy';
import { R12Quote, R12Job, R12Quota, R12_CATALOG_VERSION, R12_SPEC_VERSION, formatUtc } from '@/lib/r12-contract';
import { RestorationQuote } from '@/components/RestorationQuote';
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
  /** Explicit user-initiated handoff; never auto-submits. */
  initialFile?: File | null;
  /** Only the homepage uploader can reopen a pending OAuth photo. */
  resumeOnHome?: boolean;
  /** Override the default max upload size (bytes). Default = 20 MB. */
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
  'Choose another image';
const UNSUPPORTED_FORMAT_MESSAGE =
  'That file type is not supported. Please pick a JPG, JPEG, PNG, or WEBP image. Reference: UNSUPPORTED_MEDIA_TYPE.';
const UPLOAD_TOO_LARGE_MESSAGE =
  'That file is too large. Choose a photo up to 20 MB. Reference: UPLOAD_TOO_LARGE.';
const UPLOAD_REJECTED_MESSAGE =
  'That file was not accepted. Reference: UPLOAD_REJECTED.';
const REJECTED_CTA = 'Choose a different file';

interface FileIssue {
  code:
    | 'UPLOAD_TOO_LARGE'
    | 'EMPTY_FILE'
    | 'UNSUPPORTED_MEDIA_TYPE'
    | 'UPLOAD_REJECTED';
}

function detectFileIssue(
  file: File,
  maxBytes: number,
  allowedMime: ReadonlyArray<string>
): FileIssue | null {
  if (file.size === 0) return { code: 'EMPTY_FILE' };
  if (file.size > maxBytes) {
    return { code: 'UPLOAD_TOO_LARGE' };
  }
  if (!allowedMime.includes(file.type)) {
    return { code: 'UNSUPPORTED_MEDIA_TYPE' };
  }
  return null;
}

const allowedMime = ALLOWED_TYPES;

type LocalCheck = { state: 'idle' | 'checking' } | { state: 'error'; message: string } | { state: 'done'; width: number; height: number };

// ─── Live state machine (interactive mode only) ──────────────────────────

type LiveView =
  | 'upload'
  | 'quote'
  | 'unknown'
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
  quote: R12Quote | null;
  job: R12Job | null;
  /** Server-provided size shown before the user approves a new resize prepare. */
  resizeProposal: { width: number; height: number } | null;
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
  downloadNeverDebits: true,
  quote: null,
  job: null,
  resizeProposal: null
};

// Cap the polling loop so a hung backend can't pin a worker forever.
// Per the contract §6.2: max 60 polls; backoff cap 60 s.
const POLL_MAX = 60;
const POLL_BACKOFF_CAP_MS = 60_000;
const UNKNOWN_RESULT = "We could not confirm the restoration's status. Please do not start it again yet. Check this job or contact support.";
const READY_RESULT = 'Your photo is ready. Save the result while it remains available, and review it alongside your original before sharing.';
const UNKNOWN_DOWNLOAD = 'We could not open the download. Try requesting it again, or contact support.';

function validDownloadUrl(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim()) return false;
  try {
    const url = new URL(value, window.location.origin);
    return ['https:', 'http:'].includes(url.protocol) && !url.username && !url.password;
  } catch { return false; }
}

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
  apiFetcher,
  initialFile,
  resumeOnHome = false
}: UploadToolProps = {}) {
  const { guard } = useServiceGuard(apiFetcher, !simulatedState);
  const submitAllowed = COMMERCIAL_RELEASE_APPROVED && guard?.provider_submit_paused === false;
  const [fileName, setFileName] = React.useState(null as string | null);
  // The check and the restoration use this same original File, not the input's transient value.
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const [issue, setIssue] = React.useState(null as FileIssue | null);
  const [localCheck, setLocalCheck] = React.useState<LocalCheck>({ state: 'idle' });
  const [signInNeeded, setSignInNeeded] = React.useState(false);
  const [accountBusy, setAccountBusy] = React.useState(false);
  const [handoffNotice, setHandoffNotice] = React.useState<string | null>(null);
  const [restoredUntil, setRestoredUntil] = React.useState<number | null>(null);
  const selectionVersion = React.useRef(0);
  const restoreLock = React.useRef(false);
  const leavingForGoogle = React.useRef(false);
  const [mode, setMode] = React.useState<'free' | 'paid'>('free');
  const targetLongSide = mode === 'free' ? '512' : '1024';
  const [resizeConsent, setResizeConsent] = React.useState(false);
  const [quota, setQuota] = React.useState<R12Quota | null>(null);
  const [resumeJobs, setResumeJobs] = React.useState<R12Job[]>([]);
  const [resumeLoading, setResumeLoading] = React.useState(false);
  const [resumeError, setResumeError] = React.useState<string | null>(null);
  const [resumeNeedsRefresh, setResumeNeedsRefresh] = React.useState(false);
  const [actionBusy, setActionBusy] = React.useState(false);
  const [originalPreview, setOriginalPreview] = React.useState<string | null>(null);
  const [deletedNotice, setDeletedNotice] = React.useState(false);
  const [quoteConfirming, setQuoteConfirming] = React.useState(false);
  const [live, setLive] = React.useState<LiveState>(initialLiveState);
  const abortRef = React.useRef<AbortController | null>(null);
  const mounted = React.useRef(true);
  const telemetry = React.useRef({startedAt:0,retries:0,selection:0,resumed:false});
  const flowId = React.useRef(generateIdempotencyKey());
  const failed=(stage:string,code:unknown,id=live.jobId||flowId.current)=>{
    trackEvent('tool_error',{stage,reason:flowReason(code),error_code:code},`failed:${stage}:${id}`);
  };
  React.useEffect(()=>{
    if(simulatedState)return;
    if(issue){failed('validation',issue.code,flowId.current);return;}
    // Unknown polling/network status is not a confirmed final failure. Internal
    // provider retries stay non-terminal; only authoritative terminal states count.
    const job=live.job;
    if(job&&['failed','timed_out','moderation_rejected','blocked_at_output'].includes(job.state)){
      failed('processing',live.errorCode||(job as any).error?.error_code||(job.state==='timed_out'?'PROVIDER_TIMEOUT':job.state.includes('moderation')||job.state==='blocked_at_output'?'MODERATION_REJECTED':'PROVIDER_ERROR'),job.job_id);
    }
  },[issue,live.job,live.errorCode,simulatedState]);
  const resultVisible=(image:HTMLImageElement)=>{
    if(!live.jobId||image.naturalWidth<=0||!live.job||!['succeeded','downloaded'].includes(live.job.state))return;
    trackEvent('tool_complete',{resumed:telemetry.current.resumed,...(telemetry.current.startedAt?{duration_ms:Date.now()-telemetry.current.startedAt}:{})},`complete:${live.jobId}`);
  };

  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const liveRegionRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!selectedFile || typeof URL.createObjectURL !== 'function') { setOriginalPreview(null); return; }
    const url = URL.createObjectURL(selectedFile);
    setOriginalPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [selectedFile]);
  React.useEffect(() => {
    const open = () => inputRef.current?.click();
    window.addEventListener('restorephoto:choose-file', open);
    return () => window.removeEventListener('restorephoto:choose-file', open);
  }, []);

  const refreshJobs = async () => {
    if (resumeLoading) return;
    setResumeLoading(true);
    setResumeError(null);
    const result = await withSession(resolveFetcher(apiFetcher), '/api/jobs', { method: 'GET', credentials: 'include' });
    if (result.kind !== 'ok') {
      if (result.status === 401) { setResumeJobs([]); setResumeLoading(false); return; }
      setResumeError('We could not load your restoration queue. Try refreshing the status again.');
      setResumeLoading(false);
      return;
    }
    const jobs = (result.body as { jobs?: R12Job[] } | null)?.jobs;
    if (Array.isArray(jobs)) { setResumeJobs(jobs); setResumeNeedsRefresh(false); }
    else setResumeError('The restoration queue response was incomplete. Please try again.');
    setResumeLoading(false);
  };

  const forgetPending = () => {
    if (!resumeOnHome) return;
    void clearPendingPhoto().catch(() => {
      if (mounted.current) setHandoffNotice('Browser storage could not be cleared. Any remaining saved copy will expire.');
    });
  };

  const selectFile = (file: File | null, recovering = false) => {
    // Stop recording before putting any photo or file details in the page.
    window.dispatchEvent(new Event('restorephoto:private-preview'));
    ++selectionVersion.current;
    setLocalCheck({ state: 'idle' });
    setSignInNeeded(false);
    setHandoffNotice(null);
    setRestoredUntil(null);
    setResizeConsent(false);
    setOriginalPreview(null);
    if (!recovering) forgetPending();
    setFileName(file?.name ?? null);
    setSelectedFile(file);
    setIssue(file ? detectFileIssue(file, maxBytes, allowedMime) : null);
    setLive(initialLiveState);
    if (!file) return;
    flowId.current = generateIdempotencyKey();
    telemetry.current = { startedAt: 0, retries: 0, selection: telemetry.current.selection + 1, resumed: false };
    setDeletedNotice(false);
  };
  const onChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = '';
    if (!file || leavingForGoogle.current) return;
    selectFile(file);
    if (resumeOnHome) event.currentTarget.closest('#restore-photo')?.scrollIntoView?.({ block: 'start' });
  };
  React.useEffect(() => {
    if (initialFile) selectFile(initialFile);
  }, [initialFile]);

  React.useEffect(() => {
    if (!resumeOnHome || simulatedState) return;
    let active = true;
    const revision = selectionVersion.current;
    const isCurrent = () => active && revision === selectionVersion.current;
    void readPendingPhoto().then(draft => {
      if (!isCurrent() || !draft) return;
      if (draft === 'expired' || draft.expiresAt <= Date.now() || detectFileIssue(draft.file, maxBytes, allowedMime)) {
        forgetPending();
        setHandoffNotice('The saved photo expired or is no longer usable. Choose a photo again.');
        return;
      }
      selectFile(draft.file, true);
      setRestoredUntil(draft.expiresAt);
    }).catch(() => {
      if (isCurrent()) setHandoffNotice('The saved photo could not be opened in this browser. Choose it again.');
    });
    return () => { active = false; };
  }, [resumeOnHome, simulatedState, maxBytes]);

  React.useEffect(() => {
    const back = (event: PageTransitionEvent) => {
      if (!event.persisted || !leavingForGoogle.current) return;
      leavingForGoogle.current = false;
      setAccountBusy(false);
      setHandoffNotice('Sign-in did not finish here. You can try again with the same photo.');
    };
    window.addEventListener('pageshow', back);
    return () => window.removeEventListener('pageshow', back);
  }, []);

  const expireRestoredPhoto = () => {
    selectFile(null);
    setHandoffNotice('The saved photo expired. Choose a photo again.');
  };
  React.useEffect(() => {
    if (restoredUntil === null) return;
    const expireIfDue = () => {
      if (Date.now() >= restoredUntil && !leavingForGoogle.current) expireRestoredPhoto();
    };
    const timer = window.setTimeout(expireIfDue, Math.max(0, restoredUntil - Date.now()));
    window.addEventListener('pageshow', expireIfDue);
    window.addEventListener('focus', expireIfDue);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener('pageshow', expireIfDue);
      window.removeEventListener('focus', expireIfDue);
    };
  }, [restoredUntil]);

  const runLocalCheck = async () => {
    if (!selectedFile || issue || localCheck.state === 'checking') return;
    const revision = selectionVersion.current;
    setLocalCheck({ state: 'checking' });
    try {
      const dimensions = await checkLocalPhoto(selectedFile);
      if (mounted.current && revision === selectionVersion.current) setLocalCheck({ state: 'done', ...dimensions });
    } catch (error) {
      if (mounted.current && revision === selectionVersion.current) setLocalCheck({ state: 'error', message: error instanceof Error ? error.message : 'The photo could not be checked.' });
    }
  };

  const beginGoogle = async (withoutDraft = false) => {
    if (!selectedFile || issue || leavingForGoogle.current || restoreLock.current || !submitAllowed) return;
    if (restoredUntil !== null && Date.now() >= restoredUntil) { expireRestoredPhoto(); return; }
    leavingForGoogle.current = true;
    setAccountBusy(true);
    setHandoffNotice(null);
    try {
      if (resumeOnHome && !withoutDraft) await savePendingPhoto(selectedFile);
      if (resumeOnHome && withoutDraft) await clearPendingPhoto().catch(() => {});
      if (!mounted.current) return;
      const returnPath = resumeOnHome ? PHOTO_RETURN_PATH : window.location.pathname;
      window.location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(returnPath)}`);
    } catch {
      leavingForGoogle.current = false;
      if (mounted.current) {
        setAccountBusy(false);
        setHandoffNotice('This browser could not keep this photo for sign-in. Try again, or sign in without saving and choose it again afterward.');
      }
    }
  };

  // Cancel any pending poll on unmount.
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ++selectionVersion.current;
      if (abortRef.current) {
        try {
          abortRef.current.abort();
        } catch {
          // ignore
        }
      }
    };
  }, []);

  React.useEffect(() => {
    if (simulatedState) return;
    const fetcher = resolveFetcher(apiFetcher);
    let active = true;
    const load = async () => {
      const [quotaResult, jobsResult] = await Promise.all([
        withSession(fetcher, '/api/quota', { method: 'GET', credentials: 'include' }),
        withSession(fetcher, '/api/jobs', { method: 'GET', credentials: 'include' })
      ]);
      if (!active) return;
      if (quotaResult.kind === 'ok') setQuota(quotaResult.body as R12Quota);
      if (jobsResult.kind === 'ok') {
        const jobs = (jobsResult.body as { jobs?: R12Job[] } | null)?.jobs;
        if (Array.isArray(jobs)) { setResumeJobs(jobs); setResumeNeedsRefresh(false); }
        else setResumeNeedsRefresh(true); // No failed upload: expose a manual queue check instead.
      } else if (jobsResult.status === 401) {
        setResumeJobs([]); // Signing in is an entry step, not a failed restoration.
      } else {
        setResumeNeedsRefresh(true); // Background lookup failure is not a restoration failure.
      }
      setResumeLoading(false);
    };
    void load();
    return () => { active = false; };
  }, [apiFetcher, simulatedState, live.view]);

  React.useEffect(() => {
    if (!simulatedState) window.dispatchEvent(new Event('fpr:quota-changed'));
  }, [live.view, simulatedState]);

  // Preview an already completed result without submitting a new restoration
  // or opening a popup. Ignore late grants after leaving/deleting this job.
  React.useEffect(() => {
    if (simulatedState || live.view !== 'comparison' || !live.jobId || live.downloadUrl) return;
    let active = true;
    const jobId = live.jobId;
    void (async () => {
      const result = await withSession(resolveFetcher(apiFetcher), `/api/jobs/${jobId}/download`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}', credentials: 'include'
      });
      if (!active) return;
      const body = result.kind === 'ok' ? result.body as { url?: string; expires_at?: string; debit_outcome?: string } | null : null;
      if(!body||!validDownloadUrl(body.url))failed('result_fetch',(result.kind!=='ok'?result.envelope?.error_code:null)||(result.kind==='network_error'?'NETWORK_ERROR':'RESULT_UNAVAILABLE'),jobId);
      setLive(previous => {
        if (previous.jobId !== jobId || previous.view !== 'comparison') return previous;
        if (!body || !validDownloadUrl(body.url)) return { ...previous, errorMessage: 'The result preview could not load. Use Download result to try again; no new restoration will be started.' };
        return { ...previous, downloadUrl: body.url!, downloadExpiresAt: body.expires_at ?? null, downloadNeverDebits: body.debit_outcome === 'zero', errorMessage: null };
      });
    })();
    return () => { active = false; };
  }, [live.view, live.jobId, apiFetcher, simulatedState]);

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
            Provider unavailable. The restoration provider is temporarily unavailable; please try again later. No charge was made.
          </p>
          <p className="upload-tool-codes" data-testid="codes">
            Reference code: PROCESSING_UNAVAILABLE
          </p>
          <div className="upload-tool-actions">
            <a href="/contact/" className="upload-tool-link">Contact us</a>
            <a href="/" className="upload-tool-link">Try another photo</a>
          </div>
          {showDevBlock && (
            <DevBlock state={simulatedState} codes={codes} debit={debit} />
          )}
        </section>
      );
    }

    if (view === 'paywall') {
      const label = codes[0] === 'INSUFFICIENT_CREDITS' ? 'No restorations remaining' : 'Free preview already used';
      const detail =
        codes[0] === 'INSUFFICIENT_CREDITS'
          ? 'You have used all the restorations on your current plan. Choose a plan to add more. Reference code: INSUFFICIENT_CREDITS'
          : 'Your free preview is not currently available. Contact support if you need help with an existing purchase. Reference code: TRIAL_EXHAUSTED';
      return (
        <section className="upload-tool upload-tool--paywall" data-testid="upload-tool" data-state={simulatedState} data-view={view}>
          <h2 className="upload-tool-title">{label}</h2>
          <p data-testid="paywall-codes" className="upload-tool-paywall-detail">{detail}</p>
          <div className="upload-tool-actions">
            <a href="/pricing/" className="upload-tool-cta">View payment availability</a>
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
          <p>The restoration failed. You were not charged. Failed jobs are never charged.</p>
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
          <p>The model took too long. You were not charged.</p>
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
          <p>{READY_RESULT}</p>
          <div className="upload-tool-actions">
            <a href="/contact/" className="upload-tool-cta">Contact support</a>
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
          <p>We could not process this image. You were not charged. If you believe this is a mistake, contact us.</p>
          <div className="upload-tool-actions">
            <a href="/contact/" className="upload-tool-cta">Contact us</a>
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
    issue?.code === 'EMPTY_FILE'
      ? 'This file is empty. Choose another image.'
      : issue?.code === 'UPLOAD_TOO_LARGE'
      ? maxBytes === MAX_BYTES_DEFAULT ? UPLOAD_TOO_LARGE_MESSAGE : `That file is too large. Choose a photo up to ${maxBytes.toLocaleString()} bytes. Reference: UPLOAD_TOO_LARGE.`
      : issue?.code === 'UNSUPPORTED_MEDIA_TYPE'
      ? UNSUPPORTED_FORMAT_MESSAGE
      : issue?.code === 'UPLOAD_REJECTED'
      ? UPLOAD_REJECTED_MESSAGE
      : null;
  const ctaLabel = issue
    ? issue.code === 'UPLOAD_TOO_LARGE'
      ? UPLOAD_TOO_LARGE_CTA
      : REJECTED_CTA
    : restoredUntil !== null
    ? 'Continue to restoration'
    : selectedFile
    ? 'Restore this photo'
    : 'Prepare free restoration';

  const submitDisabled = !submitAllowed || !!issue || !selectedFile || accountBusy || signInNeeded || live.view !== 'upload';

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitDisabled || restoreLock.current || !selectedFile) return;
    if (restoredUntil !== null && Date.now() >= restoredUntil) { expireRestoredPhoto(); return; }
    const file = selectedFile;
    const revision = selectionVersion.current;
    const fetcher = resolveFetcher(apiFetcher);
    restoreLock.current = true;
    setAccountBusy(true);
    setHandoffNotice(null);
    try {
      // Checking a Google session must not bootstrap an anonymous session or send the photo.
      const response = await fetcher('/api/auth/account', { credentials: 'include', cache: 'no-store' });
      if (!response.ok && response.status !== 401) throw new Error('Account not verified');
      const account = response.ok ? await response.json() : null;
      if (!mounted.current || revision !== selectionVersion.current) return;
      if (account?.authenticated !== true || account.provider !== 'google') {
        setSignInNeeded(true);
        return;
      }
    } catch {
      if (mounted.current && revision === selectionVersion.current) setHandoffNotice('We could not verify your sign-in. Please try again.');
      return;
    } finally {
      restoreLock.current = false;
      if (mounted.current) setAccountBusy(false);
    }
    if (restoredUntil !== null && Date.now() >= restoredUntil) { expireRestoredPhoto(); return; }
    setRestoredUntil(null);
    forgetPending();

    // Preserve the existing prepare contract; only an explicit restoration action reaches it.
    const fd = new FormData();
    fd.append('file', file);
    fd.append('consent', 'true');
    fd.append('mode', mode);
    fd.append('entitlement_version', R12_CATALOG_VERSION);
    fd.append('target_long_side', mode === 'free' ? '512' : targetLongSide);
    fd.append('resize_consent', String(resizeConsent));
    setLive({ ...initialLiveState, view: 'submitting' });
    const submitResult = await withSession(fetcher, '/api/uploads/prepare', {
      method: 'POST',
      body: fd,
      credentials: 'include'
    });
    if (submitResult.kind === 'network_error') {
      failed('upload','NETWORK_ERROR',flowId.current);
      setLive({
        ...initialLiveState,
        view: 'unknown',
        errorCode: 'NETWORK_ERROR',
        errorMessage: UNKNOWN_RESULT
      });
      return;
    }
    if (submitResult.kind === 'error') {
      if (submitResult.status === 401 || submitResult.envelope?.error_code === 'AUTH_REQUIRED') {
        setLive(initialLiveState);
        setSignInNeeded(true);
        return;
      }
      if (submitResult.envelope?.error_code === 'NORMALIZATION_CONSENT_REQUIRED') {
        const proposed = submitResult.envelope.details?.proposed_processing as Record<string, unknown> | undefined;
        const resizeProposal = proposed && typeof proposed.width === 'number' && typeof proposed.height === 'number'
          ? { width: proposed.width, height: proposed.height }
          : null;
        setLive({ ...initialLiveState, view: 'upload', errorCode: 'NORMALIZATION_CONSENT_REQUIRED', errorMessage: 'This image needs proportional resizing. Review the proposed size and approve resizing to continue.', resizeProposal });
        return;
      }
      failed('upload',submitResult.envelope?.error_code||(submitResult.status===429?'RATE_LIMITED':'UNKNOWN_ERROR'),flowId.current);
      if (['NORMALIZER_INPUT_LIMIT', 'UPLOAD_REJECTED'].includes(submitResult.envelope?.error_code || '')) {
        setLive({ ...initialLiveState, view: 'upload', errorCode: submitResult.envelope!.error_code,
          errorMessage: 'No restoration was started. This photo could not be prepared. Save a smaller JPG, PNG or WebP (up to 20 MB) and choose it below.' });
        return;
      }
      setLive(mapErrorToLive(submitResult));
      return;
    }
    // A prepared quote is the only source of dimensions and cost. Preparing
    // does not enqueue or reserve a successful result.
    const quote = submitResult.body as R12Quote | null;
    if (!quote?.quote_id || quote.catalog_version !== R12_CATALOG_VERSION || quote.spec_version !== R12_SPEC_VERSION) {
      failed('upload','BAD_RESPONSE',flowId.current);
      setLive({
        ...initialLiveState,
        view: 'unknown',
        errorCode: 'BAD_RESPONSE',
        errorMessage: UNKNOWN_RESULT
      });
      return;
    }
    trackEvent('photo_upload_success',{},`upload:${quote.quote_id}`);
    setLive({ ...initialLiveState, view: 'quote', quote });
  };

  const confirmQuote = async () => {
    const quote = live.quote;
    if (!quote) return;
    if (quote.resized && !quote.resize_consent) {
      if (!resizeConsent) return;
      // A resize approval changes the prepare request. Never submit the
      // earlier quote with a client-only consent bit; return to the form so
      // the server can issue a fresh authoritative quote.
      setLive({ ...initialLiveState, view: 'upload', errorCode: 'NORMALIZATION_CONSENT_REQUIRED', errorMessage: 'Resize approval recorded. Submit again to prepare a new quote with the approved processing dimensions.' });
      return;
    }
    telemetry.current.startedAt=Date.now();
    trackEvent('tool_submit',{mode},`submit:${quote.quote_id}`);
    setQuoteConfirming(true);
    setLive((previous) => ({ ...previous, view: 'submitting' }));
    const result = await withSession(resolveFetcher(apiFetcher), '/api/uploads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quote_id: quote.quote_id, quote_version: quote.quote_version, confirm: true }), credentials: 'include' });
    if (result.kind !== 'ok') { if(result.kind==='error'&&result.envelope?.error_code&&result.envelope.error_code!=='STATUS_UNCONFIRMED')failed('processing',result.envelope.error_code,quote.quote_id);setQuoteConfirming(false); setLive(mapErrorToLive(result)); return; }
    const job = result.body as R12Job | null;
    if (!job?.job_id) { setQuoteConfirming(false); setLive({ ...initialLiveState, view: 'unknown', errorMessage: UNKNOWN_RESULT }); return; }
    // A confirmed job has entered restoration; choosing a file and preparing a quote have not.
    trackEvent('tool_start', { input_type: 'file' }, `start:${job.job_id}`);
    setQuoteConfirming(false);
    const next = { ...initialLiveState, view: 'progress' as LiveView, jobId: job.job_id, job, pollAfterMs: job.poll_after_ms, pollCount: 0 };
    setLive(next);
    void pollJob(resolveFetcher(apiFetcher), job.job_id, job.poll_after_ms, 0);
  };

  // ─── Polling loop ───────────────────────────────────────────────────────
  const pollJob = async (
    fetcher: FetchLike,
    jobId: string,
    pollAfterMs: number,
    attempt: number
  ): Promise<void> => {
    if (!mounted.current) return;
    if (attempt >= POLL_MAX) {
      setLive((prev) => ({
        ...prev,
        view: 'unknown',
        errorCode: 'STATUS_UNCONFIRMED',
        errorMessage: UNKNOWN_RESULT,
        canRetry: false
      }));
      return;
    }
    const delay = backoffDelay(attempt, pollAfterMs);
    await new Promise<void>((resolve) => setTimeout(resolve, delay));
    if (!mounted.current) return;
    const ctl = new AbortController();
    abortRef.current = ctl;
    const result = await withSession(fetcher, `/api/jobs/${jobId}`, {
      method: 'GET',
      signal: ctl.signal
    });
    if (!mounted.current || ctl.signal.aborted) return;
    if (result.kind === 'network_error') {
      setLive({
        ...initialLiveState,
        jobId,
        view: 'unknown',
        errorCode: 'NETWORK_ERROR',
        errorMessage: UNKNOWN_RESULT
      });
      return;
    }
    if (result.kind === 'error') {
      setLive({ ...initialLiveState, jobId, view: 'unknown', errorMessage: UNKNOWN_RESULT });
      return;
    }
    const body = (result.body as {
      job_id?: string;
      state?: string;
      phase?: R12Job['phase'];
      debit_outcome?: string;
      error?: { error_code?: string };
      reconciliation_required?: boolean;
    }) || {};
    const next: LiveState = {
      ...initialLiveState,
      view: stateToView(body.state, body.phase),
      jobId,
      job: body as R12Job,
      pollAfterMs,
      pollCount: attempt + 1,
      errorCode: body.error?.error_code ?? null,
      downloadNeverDebits: body.state === 'succeeded'
    };
    if (body.state === 'succeeded' || body.state === 'downloaded') {
      next.canDownload = true;
      next.canDelete = true;
      setLive(next);
      return;
    }
    if (body.state === 'expired') {
      setLive({ ...next, view: 'download_error', errorCode: 'ASSET_EXPIRED', errorMessage: 'This result is no longer available for download. Contact support if you need help.' });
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
      failed('download','NETWORK_ERROR',jobId);
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: 'NETWORK_ERROR',
        errorMessage: UNKNOWN_DOWNLOAD
      }));
      return;
    }
    if (result.kind === 'error') {
      const env = parseErrorEnvelope(result.rawBody, result.status);
      failed('download',env?.error_code||(result.status===429?'RATE_LIMITED':'DOWNLOAD_FAILED'),jobId);
      if (env?.error_code === 'ASSET_EXPIRED') {
        setLive((prev) => ({
          ...prev,
          view: 'download_error',
          errorCode: 'ASSET_EXPIRED',
          errorMessage: 'This result is no longer available for download. Contact support if you need help.'
        }));
        return;
      }
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: env?.error_code || 'DOWNLOAD_FAILED',
        errorMessage:
          UNKNOWN_DOWNLOAD
      }));
      return;
    }
    const body = (result.body as {
      asset_id?: string;
      url?: string;
      expires_at?: string;
      debit_outcome?: string;
    }) || {};
    if (!validDownloadUrl(body.url)) {
      failed('download','RESULT_UNAVAILABLE',jobId);
      setLive((prev) => ({
        ...prev,
        view: 'download_error',
        errorCode: 'BAD_RESPONSE',
        errorMessage: UNKNOWN_DOWNLOAD
      }));
      return;
    }
    setLive((prev) => ({
      ...prev,
      view: 'comparison',
      downloadUrl: body.url ?? null,
      downloadExpiresAt: body.expires_at ?? null,
      downloadNeverDebits: body.debit_outcome === 'zero'
    }));
    trackEvent('result_download',{download_stage:'clicked'},`download:${jobId}`);
    // Best-effort: open the signed URL in a new tab. The signed URL is
    // a same-origin R2 signed URL; opening in a new tab keeps the
    // comparison view intact.
    try {
      window.open(body.url, '_blank', 'noopener,noreferrer');
    } catch {
      // ignore — the URL is still rendered in the comparison view.
    }
  };

  const resumeJob = (job: R12Job) => {
    telemetry.current.resumed=true;telemetry.current.startedAt=0;
    // A file currently selected in the upload form is not evidence that it
    // belongs to this saved job. Never present an unrelated image as before.
    selectFile(null);
    setLive({ ...initialLiveState, view: stateToView(job.state, job.phase), jobId: job.job_id, job, pollAfterMs: job.poll_after_ms,
      ...(job.state === 'expired' ? { errorCode: 'ASSET_EXPIRED', errorMessage: 'This result is no longer available for download. Upload the photo again to start a new restoration.' } : {})
    });
    if (job.state !== 'succeeded' && job.phase !== 'terminal') void pollJob(resolveFetcher(apiFetcher), job.job_id, job.poll_after_ms, 0);
  };

  const mutateJob = async (job: R12Job, action: 'cancel' | 'retry' | 'delete') => {
    if(action==='retry')trackEvent('tool_retry',{retry_count:++telemetry.current.retries});
    setActionBusy(true);
    const result = await withSession(resolveFetcher(apiFetcher), `/api/jobs/${job.job_id}${action === 'delete' ? '' : `/${action}`}`, {
      method: action === 'delete' ? 'DELETE' : 'POST',
      headers: action === 'delete' ? undefined : { 'content-type': 'application/json' },
      body: action === 'delete' ? undefined : '{}',
      credentials: 'include'
    });
    setActionBusy(false);
    if (result.kind !== 'ok') { setLive(mapErrorToLive(result)); return; }
    if(action==='cancel')trackEvent('photo_flow_cancelled',{stage:'processing'},`cancel:${job.job_id}`);
    if (action === 'delete') {
      setResumeJobs(items => items.filter(item => item.job_id !== job.job_id));
      selectFile(null);
      setDeletedNotice(true);
      return;
    }
    const next = (result.body || job) as R12Job;
    setResumeJobs((items) => items.map((item) => item.job_id === job.job_id ? next : item).filter((item) => item.state !== 'deleted'));
    resumeJob(next);
  };

  // ─── Live view renderers ────────────────────────────────────────────────
  // The interactive form is replaced by the matching live view once the
  // user has submitted. We render the comparison / failure / timeout /
  // moderation / provider_disabled / paywall / download_error views
  // through the same data-testid / data-view surface the simulated-state
  // branches already use, so existing tests don't drift.
  if (live.view === 'unknown') {
    return <section className="upload-tool" data-testid="upload-tool" data-view="unknown">
      <h2 className="upload-tool-title">Restoration status unconfirmed</h2>
      <p role="status">{UNKNOWN_RESULT}</p>
      <div className="upload-tool-actions">
        {live.jobId && <button type="button" className="upload-tool-cta" onClick={() => {
          setLive(prev => ({ ...prev, view: 'progress' }));
          void pollJob(resolveFetcher(apiFetcher), live.jobId!, 250, 0);
        }}>Check restoration status</button>}
        <a href="/contact/" className="upload-tool-cta">Contact support</a>
      </div>
    </section>;
  }
  if (live.view === 'quote' && live.quote) {
    return <RestorationQuote quote={live.quote} confirming={quoteConfirming} resizeConsent={resizeConsent} onResizeConsentChange={setResizeConsent} onConfirm={() => void confirmQuote()} />;
  }
  if (live.view === 'submitting' || live.view === 'progress') {
    return (
      <section className="upload-tool upload-tool--progress" data-testid="upload-tool" data-view="progress">
        <h2 className="upload-tool-title">{live.job?.phase === 'waiting' ? 'Waiting to process' : live.job?.phase === 'dispatching' ? 'Preparing your restoration' : 'Restoring'}</h2>
        <p>You can leave this page and return to check your job while it remains available.</p>
        <p className="upload-tool-poll" aria-live="polite">
          Checking restoration status…
        </p>
      </section>
    );
  }

  if (live.view === 'comparison' && live.jobId) {
    return (
      <section className="upload-tool upload-tool--succeeded" data-testid="upload-tool" data-view="comparison">
        <h2 className="upload-tool-title">Your photo is ready</h2>
        <p>
          {READY_RESULT}
        </p>
        <div className="upload-tool-actions">
          <button
            type="button"
            className="upload-tool-cta upload-tool-cta-secondary"
            data-testid="upload-download"
            onClick={() => void requestDownload()}
          >
            Download result
          </button>
          {live.job && <button type="button" className="upload-tool-cta upload-tool-cta-secondary" disabled={actionBusy} onClick={() => void mutateJob(live.job!, 'delete')}>Delete photo</button>}
          <a href="/contact/" className="upload-tool-link">Contact support</a>
        </div>
        {live.errorMessage && <p role="status">{live.errorMessage}</p>}
        {!live.downloadUrl && !live.errorMessage && <p role="status">Loading your result preview…</p>}
        {live.downloadUrl && (
          <div className="upload-tool-comparison">
          {originalPreview ? <figure><img src={originalPreview} alt="Original photo" style={{ maxWidth: '100%', height: 'auto' }} /><figcaption>Original — available only in this browser session.</figcaption></figure> : <p>Your original photo is not available in this browser session. Compare this result with the original you saved on your device.</p>}
          <figure className="upload-tool-result"><img src={live.downloadUrl} onLoad={e=>resultVisible(e.currentTarget)} onError={()=>failed('result_fetch','RESULT_UNAVAILABLE')} alt="Restored photo" style={{ maxWidth: '100%', height: 'auto' }} /><figcaption>Review the restored photo before saving or sharing.</figcaption></figure>
          </div>
        )}
        {live.downloadUrl && (
          <p className="upload-tool-download" aria-live="polite">
            Download your result. Downloading the same available result again uses no extra restorations.{' '}
            <a href={live.downloadUrl} onClick={()=>trackEvent('result_download',{download_stage:'clicked'},`download:${live.jobId}`)} rel="noopener noreferrer" target="_blank">
              Open result
            </a>{' '}

          </p>
        )}
        <p>For help removing an uploaded photo, <a href="/contact/">contact support</a>.</p>
      </section>
    );
  }

  if (live.view === 'failure') {
    return (
      <section className="upload-tool upload-tool--failure" data-testid="upload-tool" data-view="failure">
        <h2 className="upload-tool-title">Restoration did not complete</h2>
        <p>
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.
        </p>
        <p>{PRICING_COPY.statusUnverified}</p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <a href="/contact/" className="upload-tool-cta">Contact support</a>
        </div>
      </section>
    );
  }

  if (live.view === 'timeout') {
    return (
      <section className="upload-tool upload-tool--timeout" data-testid="upload-tool" data-view="timeout">
        <h2 className="upload-tool-title">Timed out</h2>
        <p>
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <a href="/contact/" className="upload-tool-cta">Contact support</a>
        </div>
      </section>
    );
  }

  if (live.view === 'moderation_failure') {
    return (
      <section className="upload-tool upload-tool--moderation" data-testid="upload-tool" data-view="moderation_failure">
        <h2 className="upload-tool-title">This photo was held by safety review</h2>
        <p>
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <a href="/contact/" className="upload-tool-cta">Contact us</a>
        </div>
      </section>
    );
  }

  if (live.view === 'provider_disabled') {
    return (
      <section className="upload-tool upload-tool--disabled" data-testid="upload-tool" data-view="provider_disabled">
        <h2 className="upload-tool-title">Restoration unavailable</h2>
        <p className="upload-tool-provider-disabled">
          This service is unavailable right now. Contact support for help.
        </p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          <a href="/contact/" className="upload-tool-link">Contact us</a>
        </div>
      </section>
    );
  }

  if (live.view === 'paywall') {
    const code = live.errorCode;
    const label = 'Contact support about your allowance';
    const detail = 'We cannot confirm your available restorations right now. Contact support for help with your balance.';
    return (
      <section className="upload-tool upload-tool--paywall" data-testid="upload-tool" data-view="paywall">
        <h2 className="upload-tool-title">{label}</h2>
        <p className="upload-tool-paywall-detail">{detail}</p>
        <div className="upload-tool-actions">
          <a href="/pricing/" className="upload-tool-cta">View payment availability</a>
          <a href="/contact/" className="upload-tool-cta">Contact support</a>
        </div>
      </section>
    );
  }

  if (live.view === 'download_error') {
    return (
      <section className="upload-tool upload-tool--download-error" data-testid="upload-tool" data-view="download_error">
        <h2 className="upload-tool-title">Download link unavailable</h2>
        <p>{live.errorMessage || UNKNOWN_DOWNLOAD}</p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference code: {live.errorCode}</p>
        )}
        <div className="upload-tool-actions">
          {live.errorCode !== 'ASSET_EXPIRED' && <button type="button" className="upload-tool-cta" onClick={() => void requestDownload()}>
            Request download again
          </button>}
          {live.errorCode === 'ASSET_EXPIRED' && <a href="/" className="upload-tool-cta">Upload another photo</a>}
          <a href="/contact/" className="upload-tool-cta">Contact support</a>
        </div>
      </section>
    );
  }

  // Default: interactive form (live.view === 'upload')
  return (
    <section className="upload-tool" data-testid="upload-tool" data-view="upload">
      {deletedNotice && <p role="status">Photo deletion requested. This result is no longer available here. Your payment and usage records are retained separately.</p>}
      <form className="upload-tool-form" data-clarity-mask="true" onSubmit={onSubmit} noValidate>
        <label htmlFor={inputId} className="upload-tool-label">
          Upload a photo of a face
        </label>
        <input
          ref={inputRef}
          id={inputId}
          className="upload-tool-input"
          data-testid="upload-input"
          type="file"
          accept={allowedMime.join(',')}
          onChange={onChange}
          disabled={accountBusy}
        />
        <p className="upload-tool-helper">{PRODUCT_FACTS.upload}</p>
        {selectedFile && <p className="upload-tool-filename" data-testid="upload-filename">{fileName}</p>}
        {(localCheck.state === 'done' || restoredUntil !== null) && originalPreview && <img className="upload-tool-local-preview" src={originalPreview} alt="Selected photo preview" />}
        {restoredUntil !== null && <p>Your photo is ready to continue. Nothing has been uploaded.</p>}
        <div className="upload-tool-actions">
          <button className="upload-tool-cta" type="button" disabled={!selectedFile || !!issue || localCheck.state === 'checking'} onClick={() => void runLocalCheck()}>
            {localCheck.state === 'checking' ? 'Checking photo…' : 'Check photo'}
          </button>
          {selectedFile && <button className="upload-tool-cta" type="button" disabled={accountBusy} onClick={() => selectFile(null)}>Clear photo</button>}
        </div>
        {localCheck.state === 'done' && <p role="status">Photo opened successfully: {localCheck.width} × {localCheck.height} px. This checks that the browser can open the photo, not how well it will restore.</p>}
        {localCheck.state === 'error' && <p className="upload-tool-issue" role="alert">{localCheck.message}</p>}
        <p className="upload-tool-helper">The check stays in this browser and uses no restorations.</p>
        <p className="photo-free-note">{PRODUCT_FACTS.freeLogin}</p>
        <fieldset className="upload-tool-processing" aria-label="Restoration type" disabled={accountBusy}>

          <legend>Choose restoration type</legend>
          <label><input type="radio" name="r12-mode" checked={mode === 'free'} onChange={() => { setMode('free'); setResizeConsent(false); }} /> Free restoration</label>
          <label><input type="radio" name="r12-mode" checked={mode === 'paid'} onChange={() => { setMode('paid'); }} /> Paid restoration</label>
        </fieldset>
        {live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED' && <div className="upload-tool-consent" role="status"><p>{live.errorMessage}</p>{live.resizeProposal && <p>Proposed processing size: {live.resizeProposal.width} × {live.resizeProposal.height} px.</p>}<label><input type="checkbox" checked={resizeConsent} onChange={(event) => setResizeConsent(event.target.checked)} /> I agree to proportional resizing to the processing dimensions shown above.</label><p>Continue to prepare your photo. No restoration has started yet.</p></div>}
        {live.errorMessage && live.errorCode !== 'NORMALIZATION_CONSENT_REQUIRED' && <p role="alert">{live.errorMessage}</p>}
        {quota && <aside className="upload-tool-quota" aria-live="polite">
          <p>Available restorations: {Math.floor((quota.balances_by_version?.find(balance => balance.catalog_version === R12_CATALOG_VERSION)?.spendable || 0) / 5)}.</p>
          {quota.balances_by_version?.some(balance => balance.catalog_version !== R12_CATALOG_VERSION && balance.spendable > 0) && <p>Your earlier purchase balance is preserved. <a href="/contact/">Contact support to use it</a>.</p>}
          {quota.reconciliation_required && <p role="status">Your balance is being checked. Do not submit a duplicate restoration.</p>}
          {quota.free?.state === 'account_required' ? <p>Sign in with Google to use the recurring free preview.</p> : quota.free?.next_eligible_at ? <p>Next eligible: {formatUtc(quota.free.next_eligible_at)}.</p> : quota.free?.state === 'legacy_time_unknown' ? <p>Your previous preview needs support review before a next eligible date can be shown.</p> : null}
          {quota.free?.state === 'legacy_time_unknown' && quota.free.next_eligible_at && <p>We cannot verify the date of your earlier free preview. For this older record, the next eligibility date is 30 days after we first recorded the missing date during the update. Contact support if this looks wrong.</p>}
          {quota.free?.daily_state === 'daily_capacity_exhausted' ? <p>Today's 200 free results have been used. The daily allowance resets at {formatUtc(quota.free.daily_resets_at)}.</p> : quota.free?.daily_state === 'capacity_reserved' ? <p>No free processing slot is available right now.</p> : null}
        </aside>}
        {!submitAllowed && guard?.provider_submit_paused === true && <div role="status">
          <p>{PRICING_COPY['status.restoration_paused']}</p>
          <a href="/contact/" className="upload-tool-cta">Contact support</a>
        </div>}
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
        {handoffNotice && <p role="alert">{handoffNotice}</p>}
        {signInNeeded && <div className="upload-tool-sign-in">
          <p>Sign in with Google so we can verify your restoration allowance before uploading your photo.</p>
          <p>{resumeOnHome ? 'This tab keeps your photo for up to 10 minutes during sign-in. You decide whether to continue when you return.' : 'After signing in, choose the photo again to continue.'}</p>
          <button className="upload-tool-cta" type="button" disabled={accountBusy || !submitAllowed} onClick={() => void beginGoogle()}>Sign in with Google</button>
          {resumeOnHome && handoffNotice?.startsWith('This browser could not keep') && <button className="upload-tool-cta" type="button" disabled={accountBusy || !submitAllowed} onClick={() => void beginGoogle(true)}>Sign in without keeping this photo</button>}
        </div>}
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
          <a href="/pricing/" className="upload-tool-link">View plans</a>
        </div>
      </form>
          {(resumeLoading || resumeError || resumeNeedsRefresh || resumeJobs.length > 0) && <section className="upload-tool-resume" aria-labelledby="resume-jobs-heading"><div className="upload-tool-resume-heading"><h3 id="resume-jobs-heading">Your restorations</h3><button type="button" className="upload-tool-link" onClick={() => void refreshJobs()} disabled={actionBusy || resumeLoading}>{resumeLoading ? 'Loading status…' : 'Refresh status'}</button></div>{resumeLoading && <p role="status">Loading your saved restoration status…</p>}{resumeError && <p role="alert">{resumeError}</p>}{resumeJobs.map((job) => <article key={job.job_id}><p>{job.state === 'expired' ? 'Result expired' : job.state === 'canceled' ? 'Canceled' : job.phase === 'waiting' ? 'Waiting to process' : job.phase === 'dispatching' ? 'Preparing your restoration' : job.phase === 'restoring' ? 'Restoring' : job.phase === 'reconciling' ? 'Result not confirmed — please do not submit it again.' : job.phase === 'complete' || job.state === 'succeeded' ? 'Complete' : 'Restoration status available.'}</p><div className="upload-tool-actions"><button type="button" className="upload-tool-link" onClick={() => resumeJob(job)}>Check restoration status</button>{job.cancelable && <button type="button" className="upload-tool-link" disabled={actionBusy} onClick={() => void mutateJob(job, 'cancel')}>Cancel waiting job</button>}{job.retryable && <button type="button" className="upload-tool-link" disabled={actionBusy} onClick={() => void mutateJob(job, 'retry')}>Try again</button>}<button type="button" className="upload-tool-link" disabled={actionBusy} onClick={() => void mutateJob(job, 'delete')}>Delete</button></div></article>)}</section>}
    </section>
  );
}

function stateToView(s: string | undefined, phase?: R12Job['phase']): LiveView {
  if (phase === 'reconciling') return 'unknown';
  if (phase === 'complete' && s === 'succeeded') return 'comparison';
  if (phase === 'terminal' && s === 'expired') return 'download_error';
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
      return 'moderation_failure';
    case 'expired':
      return 'download_error';
    case 'canceled':
    case 'deleted':
      return 'upload';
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
      view: 'unknown',
      errorCode: 'UNKNOWN_ERROR',
      errorMessage: UNKNOWN_RESULT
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
    case 'PROVIDER_UNAVAILABLE':
    case 'NEW_PROVIDER_SUBMIT_PAUSED':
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
      return 'unknown';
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
