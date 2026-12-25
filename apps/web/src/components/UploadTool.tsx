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
//     with explicit submission, multipart POST, Idempotency-Key, 202 polling,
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
import {createJobMeasurement, trackEvent} from '@/lib/analytics';
import {flowReason, recordHomeRestorationStarted, recordHomeResult} from '@/lib/photo-flow-analytics';
import { PRODUCT_FACTS } from '@/lib/product-facts';
import { labelForCta } from '@/lib/cta-labels';
import { ALLOWED_TYPES, MAX_BYTES_DEFAULT, validateUpload } from '@/lib/upload-validation';
import { checkDimensions, imageHeaderDimensions } from '@/lib/local-photo-editor';
import { HOME_PHOTO_RETURN, clearPendingPhoto, pendingPhotoTicket, readPendingPhoto, savePendingPhoto, sweepPendingPhotos, type PhotoTicket } from '@/lib/pending-photo';
import { COMMERCIAL_RELEASE_APPROVED, useServiceGuard } from '@/lib/service-guard';
import { PRICING_COPY } from '@/lib/pricing-copy';
import { R12Quote, R12Job, R12Quota, R12_CATALOG_VERSION, R12_SPEC_VERSION, formatUtc } from '@/lib/r12-contract';
import { RestorationQuote } from '@/components/RestorationQuote';
import { UpgradePrompt } from '@/components/UpgradePrompt';
import {
  FrontendState,
  initialViewForState,
  viewLabelFor,
  errorCodesFor,
  debitFor
} from '@/lib/state-machine';
import {
  withSession,
  readRestorationStatus,
  generateIdempotencyKey,
  parseErrorEnvelope,
  FetchLike,
  ApiFetchResult
} from '@/lib/api-client';

export interface FaceExampleHandle {
  /** Synchronous selection only. A busy tool or a private selection always wins. */
  loadOriginal: (file: File) => 'loaded' | 'selected' | 'blocked';
}

export interface UploadToolProps {
  /** Opt-in archive workspace only; never used by ordinary initialFile handoffs. */
  faceExampleRef?: React.Ref<FaceExampleHandle>;
  renderFaceEditor?: (file: File, apply: (copy: File) => boolean, disabled: boolean) => React.ReactNode;
  restorationType?: 'face' | 'old_photo';
  pickerPlacement?: 'inline' | 'hero';
  /** Enable the same-photo repair selector in the quality enhancer workspace. */
  qualityEnhancer?: boolean;
  /** Opt in only for the homepage workspace. */
  trackHomeFlow?: boolean;
  /** Explicit user-initiated handoff; never auto-submits. */
  initialFile?: File | null;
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
  const result = validateUpload(file, { maxBytes, allowedTypes: allowedMime });
  return result.ok ? null : { code: result.errorCode };
}

const allowedMime = ALLOWED_TYPES;

function isAcceptedRestoration(job: R12Job) {
  return typeof job.job_id === 'string' && !!job.job_id.trim() &&
    ['queued', 'processing', 'succeeded', 'downloaded'].includes(job.state);
}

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
  requestReference?: string;
  downloadUrl: string | null;
  visibleResultUrl?: string | null;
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
const UNKNOWN_RESULT = "We could not confirm the restoration's status. Please do not start it again yet. Check your saved results first.";
const PENDING_STATUS = 'restorephoto:pending-status:v1';
const validJobId = (value: unknown): value is string => typeof value === 'string' && /^[a-zA-Z0-9_-]{1,128}$/.test(value);
function safeReference(value: unknown): string | undefined {
  if (typeof value !== 'string' || !/^(job|req)_[a-f0-9]{32}$/i.test(value)) return undefined;
  return `${value.slice(0, 3)}…${value.slice(-8)}`;
}
function jobCode(job: R12Job): string {
  const code = job.error_code || (job as R12Job & {error?: {error_code?: unknown}}).error?.error_code;
  return typeof code === 'string' ? code : '';
}
function jobView(job: R12Job): LiveView {
  const code = jobCode(job);
  if (job.phase === 'reconciling' || job.reconciliation_required || job.reservation_state === 'unknown' ||
      ['GENERATION_OUTCOME_UNKNOWN','STATUS_UNCONFIRMED','PROVIDER_SUBMISSION_AMBIGUOUS','PROVIDER_REQUEST_PERSISTENCE_FAILED'].includes(code)) return 'unknown';
  if (job.state === 'failed' || job.state === 'blocked_at_output') {
    const mapped = errorCodeToView(code);
    if (['moderation_failure','provider_disabled','paywall','timeout'].includes(mapped)) return mapped;
    if (job.state === 'blocked_at_output') return 'provider_disabled';
  }
  return stateToView(job.state, job.phase);
}
function readJobs(body: unknown): R12Job[] | null {
  const jobs = (body as {jobs?: unknown} | null)?.jobs;
  return Array.isArray(jobs) && jobs.every(job => validJobId(job?.job_id) && typeof job.state === 'string') ? jobs : null;
}
function jobState(job: R12Job): LiveState {
  const view = jobView(job);
  return { ...initialLiveState, jobId: job.job_id, job, view,
    pollAfterMs: Number.isFinite(job.poll_after_ms) && job.poll_after_ms > 0 ? job.poll_after_ms : 1000,
    errorCode: view === 'download_error' ? 'ASSET_EXPIRED' : jobCode(job) || null,
    errorMessage: view === 'download_error' ? 'This result is no longer available for download. Upload the photo again to start a new restoration.' : null,
    canDownload: view === 'comparison', canDelete: view === 'comparison' || view === 'failure',
    canRetry: view === 'failure' && job.retryable === true };
}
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
  faceExampleRef,
  renderFaceEditor,
  restorationType: defaultType = 'face',
  pickerPlacement = 'inline',
  qualityEnhancer = false,
  trackHomeFlow = false
}: UploadToolProps = {}) {
  const { guard } = useServiceGuard(apiFetcher, !simulatedState);
  const submitAllowed = COMMERCIAL_RELEASE_APPROVED && guard?.provider_submit_paused === false;
  const [fileName, setFileName] = React.useState(null as string | null);
  // The native input is reset after picking so the same file can be selected again.
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const exampleEnabled = !!faceExampleRef && !simulatedState && !initialFile && defaultType === 'face' && pickerPlacement === 'inline' && !qualityEnhancer;
  const exampleSelection = React.useRef<File | null>(null);
  const exampleOriginal = React.useRef<File | null>(null);
  const isExample = !!selectedFile && selectedFile === exampleSelection.current;
  const localPhotoFlow = pickerPlacement === 'hero' && !simulatedState;
  const qualityFlow = qualityEnhancer && localPhotoFlow;
  // A recovered handoff and a deliberate tool choice both belong to this selection.
  const [restoredType, setRestoredType] = React.useState<'face' | 'old_photo' | null>(null);
  const restorationType = localPhotoFlow && restoredType ? restoredType : defaultType;
  const [handoff, setHandoff] = React.useState<'idle' | 'saving' | 'leaving' | 'loading' | 'retry'>('idle');
  const [handoffNotice, setHandoffNotice] = React.useState<string | null>(null);
  const saving = React.useRef(false);
  const returning = React.useRef<PhotoTicket | null>(null);
  const [recoveryAttempt, setRecoveryAttempt] = React.useState(0);
  const [selectionVersion, setSelectionVersion] = React.useState(0);
  const [localCheck, setLocalCheck] = React.useState<'idle' | 'checking' | 'passed'>('idle');
  const [photoSession, setPhotoSession] = React.useState<'unknown' | 'google' | 'anonymous' | 'error'>('unknown');
  const [sessionAttempt, setSessionAttempt] = React.useState(0);
  const primaryRef = React.useRef<HTMLButtonElement>(null);
  const [issue, setIssue] = React.useState(null as FileIssue | null);
  const [mode, setMode] = React.useState<'free' | 'paid'>('free');
  const [upgradeOpen, setUpgradeOpen] = React.useState(false);
  const [needsLogin, setNeedsLogin] = React.useState(false);
  const prepareLock=React.useRef(false);
  const preparationVersion=React.useRef(0);
  const confirmLock=React.useRef(false);
  const [preparing,setPreparing]=React.useState(false);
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
  const pollVersion = React.useRef(0);
  const statusLock = React.useRef(false);
  const mutationLock = React.useRef(false);
  const [checkingStatus, setCheckingStatus] = React.useState(false);
  const [checkedRecords, setCheckedRecords] = React.useState<R12Job[] | null>(null);
  const [checkNotice, setCheckNotice] = React.useState<string | null>(null);
  const recoveryRef = React.useRef<HTMLElement | null>(null);
  // This tab retains only an opaque job locator (or an unresolved marker), never a file,
  // account identifier, provider message, signed URL or idempotency key.
  const rememberPending = (jobId: string | null) => {
    if (!localPhotoFlow) return;
    try { sessionStorage.setItem(PENDING_STATUS, validJobId(jobId) ? jobId : '?'); } catch { /* in-memory guard remains active */ }
  };
  const forgetPending = () => {
    if (!localPhotoFlow) return;
    try { sessionStorage.removeItem(PENDING_STATUS); } catch { /* storage unavailable */ }
  };
  const restoringStatus = React.useRef(false);
  React.useEffect(() => {
    if (!localPhotoFlow) return;
    try {
      const pending = sessionStorage.getItem(PENDING_STATUS);
      if (pending === '?' || validJobId(pending)) {
        restoringStatus.current = true;
        setLive({...initialLiveState, view:'unknown', jobId: pending === '?' ? null : pending});
      }
    } catch { /* storage unavailable */ }
  }, [localPhotoFlow]);
  React.useEffect(() => {
    if (simulatedState) return;
    if (live.view === 'unknown' || live.view === 'timeout' || live.view === 'progress') rememberPending(live.jobId);
    else if (['comparison','failure','moderation_failure','provider_disabled','paywall','download_error'].includes(live.view)) {
      restoringStatus.current = false;
      forgetPending();
    }
    const region = recoveryRef.current;
    if (region) {
      region.querySelector<HTMLElement>('[data-primary-action="recovery"]')?.focus({preventScroll:true});
      region.scrollIntoView?.({block:'center',behavior:'instant' as ScrollBehavior});
    }
  }, [live.view, live.jobId, simulatedState]);
  const mounted = React.useRef(true);
  const telemetry = React.useRef({startedAt:0,retries:0,selection:0,resumed:false});
  const measurement = React.useMemo(() => createJobMeasurement('cloud'), []);
  const measuredJob = React.useRef<string | null>(null);
  const flowId = React.useRef(generateIdempotencyKey());
  const recordHomeJob = React.useCallback((event: 'home_result_displayed' | 'home_result_not_displayed', jobId: string, reason?: string) => {
    if (trackHomeFlow && !simulatedState && mounted.current) recordHomeResult(event, jobId, reason);
  }, [trackHomeFlow, simulatedState]);
  const recordHomeStart = (job: R12Job, retry = false) => {
    if (trackHomeFlow && !simulatedState && mounted.current && isAcceptedRestoration(job)) {
      recordHomeRestorationStarted(job.job_id, retry);
    }
  };
  const failed=(stage:string,code:unknown,id=live.jobId||flowId.current)=>{
    const reason = flowReason(code);
    if (stage === 'processing' || stage === 'result_fetch') {
      if (measuredJob.current === id) measurement.finish('error',reason);
    } else if (stage === 'validation' || stage === 'upload') {
      trackEvent('task_error',{stage,reason,lane:'cloud'},`failed:${stage}:${id}`);
    }
    trackEvent('tool_error',{stage,reason,error_code:code},`failed:${stage}:${id}`);
  };
  React.useEffect(()=>{
    if(simulatedState)return;
    if(issue){failed('validation',issue.code,flowId.current);return;}
    // Unknown polling/network status is not a confirmed final failure. Internal
    // provider retries stay non-terminal; only authoritative terminal states count.
    const job=live.job;
    if(job&&jobView(job)!=='unknown'&&['failed','timed_out','moderation_rejected','blocked_at_output'].includes(job.state)){
      failed('processing',live.errorCode||(job as any).error?.error_code||(job.state==='timed_out'?'PROVIDER_TIMEOUT':job.state.includes('moderation')||job.state==='blocked_at_output'?'MODERATION_REJECTED':'PROVIDER_ERROR'),job.job_id);
    }
  },[issue,live.job,live.errorCode,simulatedState]);
  React.useEffect(() => {
    const { job, jobId, errorCode } = live;
    if (!job || !jobId || jobView(job) === 'unknown') return;
    const error = job as { error?: { error_code?: string }; error_code?: string | null };
    const code = errorCode || error.error?.error_code || error.error_code;
    let reason: string | undefined;
    switch (job.state) {
      case 'canceled': reason = 'cancelled'; break;
      case 'expired':
      case 'deleted': reason = 'result_unavailable'; break;
      case 'timed_out': reason = 'timeout'; break;
      case 'moderation_rejected': reason = 'moderation_rejected'; break;
      case 'blocked_at_output':
      case 'failed':
        reason = code === 'PROVIDER_DISABLED_LICENSE_GATE' ? 'service_unavailable' : code ? flowReason(code) : undefined;
        break;
      default: return;
    }
    recordHomeJob('home_result_not_displayed', jobId, reason);
  }, [live.job, live.jobId, live.errorCode, recordHomeJob]);
  const resultVisible=(image:HTMLImageElement)=>{
    if(!live.jobId||image.naturalWidth<=0||!live.job||!['succeeded','downloaded'].includes(live.job.state))return;
    if (live.view !== 'comparison' || !image.isConnected || !live.downloadUrl) return;
    const url = live.downloadUrl;
    setLive(previous => previous.view === 'comparison' && previous.jobId === live.jobId && previous.downloadUrl === url && previous.visibleResultUrl !== url
      ? { ...previous, visibleResultUrl: url } : previous);
    if (measuredJob.current !== live.jobId || !measurement.finish('ok')) return;
    recordHomeJob('home_result_displayed', live.jobId);
  };

  const inputId = React.useId();
  const inputRef = React.useRef<HTMLInputElement | null>(null);
  const liveRegionRef = React.useRef<HTMLDivElement | null>(null);
  React.useEffect(() => {
    if (!selectedFile || issue) { setOriginalPreview(null); return; }
    if (!localPhotoFlow) {
      if (typeof URL.createObjectURL !== 'function') return;
      const url = URL.createObjectURL(selectedFile);
      setOriginalPreview(url);
      return () => URL.revokeObjectURL(url);
    }
    const version = selectionVersion;
    let active = true;
    let url: string | null = null;
    let image: HTMLImageElement | null = null;
    const current = () => active && version === preparationVersion.current;
    const release = () => {
      if (image) { image.removeAttribute('src'); image = null; }
      if (url) { URL.revokeObjectURL(url); url = null; }
    };
    void (async () => {
      try {
        // Inspect bounded headers before allowing the browser to decode the image.
        await imageHeaderDimensions(selectedFile);
        if (!current()) return;
        url = URL.createObjectURL(selectedFile);
        image = new Image();
        image.src = url;
        await image.decode();
        if (!current()) return;
        checkDimensions({ width: image.naturalWidth, height: image.naturalHeight });
        const ticket = returning.current;
        if (ticket) {
          if (ticket.expiresAt <= Date.now() || pendingPhotoTicket()?.id !== ticket.id) {
            clearPendingPhoto(ticket);
            returning.current = null;
            release();
            selectFile(null);
            setHandoffNotice('The saved photo expired or was cleared. Choose it again to continue.');
            return;
          }
          // Only consume the handoff after the original passed both checks.
          clearPendingPhoto(ticket);
          returning.current = null;
          setHandoffNotice('Your photo is back. Review it before uploading.');
        }
        setOriginalPreview(url);
        setLocalCheck('passed');
      } catch {
        if (!current()) return;
        release();
        setOriginalPreview(null);
        setLocalCheck('idle');
        setIssue({ code: 'UPLOAD_REJECTED' });
        if (returning.current) {
          setHandoff('retry');
          setHandoffNotice('The saved photo could not be opened. Retry recovery or choose another photo.');
        }
      }
    })();
    return () => { active = false; release(); };
  }, [selectedFile, selectionVersion, localPhotoFlow, issue]);

  // Session lookup is read-only and deliberately separate from local decoding.
  // A successful lookup never submits the file or prepares a quote.
  React.useEffect(() => {
    if (!localPhotoFlow || localCheck !== 'passed' || !selectedFile || live.view !== 'upload') return;
    let active = true;
    const controller = new AbortController();
    const version = selectionVersion;
    const timer = window.setTimeout(() => controller.abort(), 10000);
    void (async () => {
      try {
        // Like Header and AuthCompletion, never bootstrap an anonymous session on an identity read.
        const result = await resolveFetcher(apiFetcher)('/api/auth/account', {
          method: 'GET', credentials: 'include', cache: 'no-store', signal: controller.signal
        });
        const account = result.ok ? await result.json() : null;
        if (!active || version !== preparationVersion.current) return;
        if (result.status === 401 || account?.authenticated === false) setPhotoSession('anonymous');
        else if (account?.authenticated === true && account.provider === 'google') setPhotoSession('google');
        else setPhotoSession('error');
      } catch {
        if (active && version === preparationVersion.current) setPhotoSession('error');
      } finally { window.clearTimeout(timer); }
    })();
    return () => { active = false; window.clearTimeout(timer); controller.abort(); };
  }, [apiFetcher, localPhotoFlow, localCheck, selectedFile, selectionVersion, sessionAttempt, live.view]);
  React.useEffect(() => {
    const open = () => inputRef.current?.click();
    window.addEventListener('restorephoto:choose-file', open);
    return () => window.removeEventListener('restorephoto:choose-file', open);
  }, []);

  const refreshJobs = async () => {
    if (resumeLoading) return;
    setResumeLoading(true);
    setResumeError(null);
    const result = await readRestorationStatus(resolveFetcher(apiFetcher));
    if (result.kind !== 'ok') {
      if (result.status === 401) { setResumeJobs([]); setResumeLoading(false); return; }
      setResumeError('We could not load your restoration queue. Try refreshing the status again.');
      setResumeLoading(false);
      return;
    }
    const jobs = readJobs(result.body);
    if (Array.isArray(jobs)) { setResumeJobs(jobs); setResumeNeedsRefresh(false); }
    else setResumeError('The restoration queue response was incomplete. Please try again.');
    setResumeLoading(false);
  };

  const discardHandoff = () => {
    saving.current = false;
    returning.current = null;
    setHandoff('idle');
    setHandoffNotice(null);
    setRestoredType(null);
    try { clearPendingPhoto(); } catch {
      setHandoffNotice('Browser storage is unavailable. Check your storage settings before signing in.');
    }
  };
  const selectFile = (file: File | null | undefined, restored?: { ticket: PhotoTicket; mode: 'face' | 'old_photo' }, archiveOriginal?: File) => {
    const leavingExample = !!exampleSelection.current;
    exampleSelection.current = archiveOriginal && file ? file : null;
    exampleOriginal.current = archiveOriginal ?? null;
    if (archiveOriginal || leavingExample) {
      setLive(initialLiveState);
      setUpgradeOpen(false);
      setHandoffNotice(null);
      setNeedsLogin(false);
      setMode('free');
    }
    if (localPhotoFlow) {
      if (!restored) discardHandoff();
      else {
        returning.current = restored.ticket;
        setRestoredType(restored.mode);
        setHandoff('idle');
      }
    }
    const version = ++preparationVersion.current;
    // Stop synchronously before private state/preview, including programmatic handoff.
    window.dispatchEvent(new Event('restorephoto:private-preview'));
    setSelectionVersion(version);
    setOriginalPreview(null);
    setLocalCheck('idle');
    setPhotoSession('unknown');
    if (localPhotoFlow) {
      setLive(initialLiveState);
      setUpgradeOpen(false);
      setNeedsLogin(false);
      setResizeConsent(false);
    }
    if (!file) {
      setFileName(null);
      setSelectedFile(null);
      setIssue(null);
      return;
    }
    if (!restored) measurement.next('another');
    measuredJob.current = null;
    flowId.current=generateIdempotencyKey();
    telemetry.current={startedAt:0,retries:0,selection:telemetry.current.selection+1,resumed:false};
    setFileName(file.name);
    setDeletedNotice(false);
    setSelectedFile(file);
    setResizeConsent(false);
    setNeedsLogin(false);
    const fileIssue = detectFileIssue(file, maxBytes, allowedMime);
    setIssue(fileIssue);
    if (localPhotoFlow && !fileIssue) setLocalCheck('checking');
    inputRef.current?.closest('.upload-tool')?.scrollIntoView?.({block:'center',behavior:'instant' as ScrollBehavior});
  };
  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.currentTarget.files?.[0];
    if (saving.current) return;
    if (exampleEnabled) {
      e.currentTarget.value = '';
      if (!file || live.view !== 'upload' || prepareLock.current || confirmLock.current || mutationLock.current || statusLock.current) return;
    }
    if (localPhotoFlow) {
      e.currentTarget.value = '';
      // Dismissing the native replacement dialog keeps the current selection.
      if (!file || prepareLock.current) return;
    }
    selectFile(file);
  };
  React.useEffect(() => {
    if (initialFile && !restoringStatus.current && live.view === 'upload' && !prepareLock.current && !mutationLock.current) { selectFile(initialFile); setResizeConsent(false); }
  }, [initialFile]);

  // Capture the rendered revision as well as checking synchronous locks. A late
  // editor callback cannot replace a newer file, even before React re-renders.
  const exampleRevision = preparationVersion.current;
  const canSelectExample = () => exampleEnabled && mounted.current && live.view === 'upload' &&
    exampleRevision === preparationVersion.current && !saving.current && !returning.current &&
    !restoringStatus.current && !prepareLock.current && !confirmLock.current &&
    !mutationLock.current && !statusLock.current && !preparing && !actionBusy && handoff === 'idle';
  React.useImperativeHandle(faceExampleRef, () => ({
    loadOriginal(file: File): 'loaded' | 'selected' | 'blocked' {
      if (!canSelectExample() || !file.name || detectFileIssue(file, maxBytes, allowedMime)) return 'blocked';
      if (selectedFile) {
        if (!isExample || exampleOriginal.current !== file) return 'blocked';
        inputRef.current?.closest('.upload-tool')?.scrollIntoView?.({block:'center'});
        inputRef.current?.closest('form')?.querySelector<HTMLButtonElement>('.upload-tool-picker')?.focus({preventScroll:true});
        return 'selected';
      }
      selectFile(file, undefined, file);
      inputRef.current?.closest('form')?.querySelector<HTMLButtonElement>('.upload-tool-picker')?.focus({preventScroll:true});
      return 'loaded';
    }
  }));
  const applyExampleEdit = (copy: File) => {
    const original = exampleOriginal.current;
    if (!canSelectExample() || !original || !isExample || selectedFile !== exampleSelection.current ||
        !copy.name || detectFileIssue(copy, maxBytes, allowedMime)) return false;
    selectFile(copy, undefined, original);
    return true;
  };

  // The handoff only fills this form. Session verification is started by the
  // existing preview effect, never by a redirect parameter or stored identity.
  React.useEffect(() => {
    if (!localPhotoFlow || initialFile || restoringStatus.current) return;
    let active = true;
    void sweepPendingPhotos();
    const recover = async () => {
      let version = preparationVersion.current;
      const current = () => active && version === preparationVersion.current;
      try {
        const ticket = pendingPhotoTicket();
        if (!ticket) {
          if (recoveryAttempt) {
            setHandoff('idle');
            setHandoffNotice('There is no saved photo to restore. Choose a photo to continue.');
          }
          return;
        }
        version = ++preparationVersion.current;
        setHandoff('loading');
        setHandoffNotice('Restoring your photo from this browser…');
        const record = await readPendingPhoto(ticket);
        if (!current()) return;
        if (!record || ticket.expiresAt <= Date.now() || pendingPhotoTicket()?.id !== ticket.id || detectFileIssue(record.file, maxBytes, allowedMime)) {
          clearPendingPhoto(ticket);
          setHandoff('idle');
          setHandoffNotice(ticket.expiresAt <= Date.now() ? 'Your saved photo expired. Choose it again to continue.' : 'The saved photo is missing or damaged. Choose it again to continue.');
          return;
        }
        setHandoffNotice(null);
        selectFile(record.file, { ticket, mode: record.mode });
      } catch {
        if (!current()) return;
        setHandoff('retry');
        setHandoffNotice('We could not read your saved photo. Check browser storage and retry, or choose a photo again.');
      }
    };
    void recover();
    return () => { active = false; };
  }, [localPhotoFlow, initialFile, recoveryAttempt]);

  React.useEffect(() => {
    if (!localPhotoFlow) return;
    const refresh = () => {
      setPhotoSession('unknown');
      setNeedsLogin(false);
      setSessionAttempt(n => n + 1);
    };
    const back = (event: PageTransitionEvent) => {
      if (!event.persisted && !saving.current) return;
      if (saving.current || returning.current) {
        // A BFCache snapshot can predate a clear/replacement on another page.
        // Drop its in-memory File before consulting the live tab ticket.
        saving.current = false;
        returning.current = null;
        ++preparationVersion.current;
        setSelectedFile(null);
        setFileName(null);
        setOriginalPreview(null);
        setLocalCheck('idle');
        setIssue(null);
        setRestoredType(null);
        setHandoff('idle');
        setRecoveryAttempt(n => n + 1);
      }
      refresh();
    };
    window.addEventListener('pageshow', back);
    window.addEventListener('fpr:auth-changed', refresh);
    return () => {
      window.removeEventListener('pageshow', back);
      window.removeEventListener('fpr:auth-changed', refresh);
    };
  }, [localPhotoFlow]);

  const signInWithPhoto = async () => {
    if (saving.current || prepareLock.current || !selectedFile || issue || selectionVersion !== preparationVersion.current) return;
    if (localPhotoFlow && (localCheck !== 'passed' || !originalPreview)) return;
    const version = selectionVersion;
    saving.current = true;
    setHandoff('saving');
    setHandoffNotice(null);
    try {
      const ticket = await savePendingPhoto(selectedFile, restorationType);
      if (!mounted.current || version !== preparationVersion.current || !saving.current) {
        clearPendingPhoto(ticket);
        return;
      }
      setHandoff('leaving');
      setHandoffNotice('Your photo is saved in this browser for up to 10 minutes. If sign-in does not open, cancel and retry.');
      const returnTo = qualityFlow ? '/photo-quality-enhancer#restore-photo' : HOME_PHOTO_RETURN;
      window.location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(returnTo)}`);
    } catch {
      if (!mounted.current || version !== preparationVersion.current) return;
      saving.current = false;
      setHandoff('idle');
      setHandoffNotice('We could not save your photo or open Google sign-in. Your selection is still here. Allow browser storage and try signing in again.');
    }
  };

  // Cancel any pending poll on unmount.
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      ++pollVersion.current;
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
    if (simulatedState || live.view !== 'upload' || restoringStatus.current) return;
    const fetcher = resolveFetcher(apiFetcher);
    let active = true;
    const load = async () => {
      const [quotaResult, jobsResult] = await Promise.all([
        withSession(fetcher, '/api/quota', { method: 'GET', credentials: 'include' }),
        readRestorationStatus(fetcher)
      ]);
      if (!active) return;
      if (quotaResult.kind === 'ok') setQuota(quotaResult.body as R12Quota);
      if (jobsResult.kind === 'ok') {
        const jobs = readJobs(jobsResult.body);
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
      if (!body || !validDownloadUrl(body.url)) {
        const code = (result.kind !== 'ok' ? result.envelope?.error_code : null) ||
          (result.kind === 'network_error' ? 'NETWORK_ERROR' : 'RESULT_UNAVAILABLE');
        failed('result_fetch', code, jobId);
        const reason = result.kind === 'ok' ? 'invalid_response' : result.kind === 'network_error' ? 'network_error' : flowReason(result.envelope?.error_code);
        recordHomeJob('home_result_not_displayed', jobId, reason);
      }
      setLive(previous => {
        if (previous.jobId !== jobId || previous.view !== 'comparison') return previous;
        if (!body || !validDownloadUrl(body.url)) return { ...previous, errorMessage: 'The result preview could not load. Use Download result to try again; no new restoration will be started.' };
        return { ...previous, downloadUrl: body.url!, downloadExpiresAt: body.expires_at ?? null, downloadNeverDebits: body.debit_outcome === 'zero', errorMessage: null };
      });
    })();
    return () => { active = false; };
  }, [live.view, live.jobId, apiFetcher, simulatedState, recordHomeJob]);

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
      ? UPLOAD_TOO_LARGE_MESSAGE
      : issue?.code === 'UNSUPPORTED_MEDIA_TYPE'
      ? UNSUPPORTED_FORMAT_MESSAGE
      : issue?.code === 'UPLOAD_REJECTED'
      ? localPhotoFlow ? 'This photo could not be opened safely in this browser. Choose a smaller, still JPG, PNG or WebP copy and try again. Reference: UPLOAD_REJECTED.' : UPLOAD_REJECTED_MESSAGE
      : null;
  const ctaLabel = issue
    ? issue.code === 'UPLOAD_TOO_LARGE'
      ? UPLOAD_TOO_LARGE_CTA
      : REJECTED_CTA
    : fileName
    ? 'Restore this photo'
    : 'Check my photo';

  // Only an explicit submit can prepare a quote. A server-proposed resize
  // requires its own approval, independently of the photo selection.
  const handoffBusy = handoff === 'saving' || handoff === 'leaving' || handoff === 'loading';
  const homeReady = !handoffBusy && localCheck === 'passed' && !!originalPreview && photoSession === 'google' && !needsLogin;
  const submitDisabled = preparing || handoffBusy || !submitAllowed || !!issue || !fileName || live.view !== 'upload' ||
    (localPhotoFlow && !homeReady) || (live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED' && !resizeConsent);
  const choosePhoto = !selectedFile || !!issue;
  const checkingPhoto = localCheck === 'checking';
  const checkingAccount = localCheck === 'passed' && photoSession === 'unknown';
  const signInRequired = needsLogin || photoSession === 'anonymous';
  const homeLabel = handoff === 'saving' ? 'Saving in this browser…'
    : handoff === 'leaving' ? 'Opening Google sign-in…'
    : handoff === 'loading' ? 'Restoring your photo…'
    : choosePhoto ? (issue ? ctaLabel : labelForCta({ surface: 'home', state: 'idle' }))
    : checkingPhoto ? 'Checking your photo…'
    : checkingAccount ? 'Checking sign-in…'
    : signInRequired ? 'Sign in with Google to continue'
    : photoSession === 'error' ? 'Retry sign-in check'
    : preparing ? 'Preparing your photo…' : 'Upload and review details';
  const homeDisabled = handoffBusy || preparing || checkingPhoto || checkingAccount ||
    (!choosePhoto && !signInRequired && photoSession !== 'error' && submitDisabled);

  const changeRepair = (next: 'face' | 'old_photo') => {
    if (!qualityFlow || next === restorationType || live.view !== 'upload' || localCheck !== 'passed' ||
        !selectedFile || !originalPreview || handoffBusy || saving.current || prepareLock.current ||
        confirmLock.current || mutationLock.current || statusLock.current || restoringStatus.current) return;
    // Keep the checked File and its object URL. A proposed resize or allowance
    // prompt for the previous repair must not carry over to a different one.
    setRestoredType(next);
    setResizeConsent(false);
    setUpgradeOpen(false);
    if (live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED') setLive(initialLiveState);
  };

  // Reset file input when the user clicks "Try another photo".
  const reset = () => {
    exampleSelection.current = null;
    exampleOriginal.current = null;
    ++pollVersion.current;
    restoringStatus.current = false;
    forgetPending();
    setCheckedRecords(null);
    setCheckNotice(null);
    if (localPhotoFlow) discardHandoff();
    preparationVersion.current++;
    if (abortRef.current) {
      try {
        abortRef.current.abort();
      } catch {
        // ignore
      }
    }
    abortRef.current = null;
    setFileName(null);
    setSelectedFile(null);
    setOriginalPreview(null);
    setIssue(null);
    setLocalCheck('idle');
    setPhotoSession('unknown');
    setNeedsLogin(false);
    setUpgradeOpen(false);
    setResizeConsent(false);
    setLive(initialLiveState);
    if (inputRef.current) inputRef.current.value = '';
  };

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitDisabled || prepareLock.current || confirmLock.current || mutationLock.current || statusLock.current || restoringStatus.current || needsLogin || saving.current) return;
    if (localPhotoFlow && (selectionVersion !== preparationVersion.current || !homeReady || saving.current || returning.current)) return;
    prepareLock.current=true;setPreparing(true);
    try {
    const file = selectedFile;
    const snapshotVersion=preparationVersion.current;
    if (!file || issue) return;
    if (localPhotoFlow) {
      // A restored tab may have lost its session since preview. Never send the
      // photo on the strength of a cached login or a successful OAuth redirect.
      try {
        const response = await resolveFetcher(apiFetcher)('/api/auth/account', { method: 'GET', credentials: 'include', cache: 'no-store' });
        const account = response.ok ? await response.json() : null;
        if (!mounted.current || preparationVersion.current !== snapshotVersion) return;
        if (account?.authenticated !== true || account.provider !== 'google') {
          setPhotoSession(response.status === 401 || account?.authenticated === false ? 'anonymous' : 'error');
          return;
        }
      } catch {
        if (mounted.current && preparationVersion.current === snapshotVersion) setPhotoSession('error');
        return;
      }
    }

    // Multipart POST /api/uploads. The api-client attaches an
    // Idempotency-Key when one is not already on the request, per
    // https://.../openapi.yaml /api/uploads contract.
    // Re-read entitlement before preparing. Never guess a paid/free mode from a radio
    // or stale browser balance; the final server quote remains authoritative.
    const quotaResult = await withSession(resolveFetcher(apiFetcher), '/api/quota', { method:'GET',credentials:'include' });
    if (!mounted.current || preparationVersion.current!==snapshotVersion) return;
    if (quotaResult.kind !== 'ok') {
      setNeedsLogin(quotaResult.status === 401);
      setLive({...initialLiveState, errorMessage:quotaResult.status===401?'Sign in with Google to check your free photo and saved balance.':'We could not check your allowance. Please try again; no restoration has started.'});
      return;
    }
    const currentQuota=quotaResult.body as R12Quota;
    if(!currentQuota?.free || !Array.isArray(currentQuota.balances_by_version)){
      setLive({...initialLiveState,errorMessage:'We could not check your allowance. Please try again; no restoration has started.'});return;
    }
    setQuota(currentQuota);
    if(currentQuota.free.state==='account_required'){
      setNeedsLogin(true);setLive({...initialLiveState,errorMessage:'Sign in with Google to check your free photo and saved balance.'});return;
    }
    if(currentQuota.reconciliation_required || ['held','reconciliation_required','risk_blocked'].includes(currentQuota.free.state)){
      if (currentQuota.free.state === 'risk_blocked') {
        setLive({...initialLiveState,errorMessage:'Your allowance needs review. Contact support before starting another photo.'});return;
      }
      setLive({...initialLiveState,view:'unknown',jobId:validJobId(currentQuota.free.held_job_id) ? currentQuota.free.held_job_id : null,errorMessage:UNKNOWN_RESULT});return;
    }
    if (isExample && (restorationType !== 'face' || currentQuota.free.available !== true)) {
      setLive({...initialLiveState, errorMessage:'A free restoration is not available for this example. No credits were used. You can still edit the portrait or choose your own photo.'});
      return;
    }
    const selectedMode:'free'|'paid'=currentQuota.free.available?'free':'paid';
    const cost=restorationType==='old_photo'?4:1;
    const spendable=currentQuota.balances_by_version.find(b=>b.catalog_version===R12_CATALOG_VERSION)?.spendable??0;
    if(selectedMode==='paid'&&spendable<cost){setUpgradeOpen(true);return;}
    setMode(selectedMode);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('mode', selectedMode);
    fd.append('restoration_type', restorationType);
    fd.append('entitlement_version', R12_CATALOG_VERSION);
    fd.append('target_long_side', '4096');
    // Approval of a proposed resize is separate from asking for a quote.
    fd.append('resize_consent', String(resizeConsent));
    const fetcher = resolveFetcher(apiFetcher);
    setLive({ ...initialLiveState, view: 'submitting' });
    const submitResult = await withSession(fetcher, '/api/uploads/prepare', {
      method: 'POST',
      body: fd,
      credentials: 'include'
    });
    if (!mounted.current || preparationVersion.current!==snapshotVersion) {
      if(mounted.current)setLive(initialLiveState);
      return;
    }
    if (submitResult.kind === 'network_error') {
      failed('upload','NETWORK_ERROR',flowId.current);
      setLive({ ...initialLiveState, errorMessage: 'We could not prepare your photo. Check your connection and upload again. No restoration has started.' });
      return;
    }
    if (submitResult.kind === 'error') {
      if (submitResult.envelope?.error_code === 'NORMALIZATION_CONSENT_REQUIRED') {
        const proposed = submitResult.envelope.details?.proposed_processing as Record<string, unknown> | undefined;
        const resizeProposal = proposed && typeof proposed.width === 'number' && typeof proposed.height === 'number'
          ? { width: proposed.width, height: proposed.height }
          : null;
        setLive({ ...initialLiveState, view: 'upload', errorCode: 'NORMALIZATION_CONSENT_REQUIRED', errorMessage: 'This image needs proportional resizing. Review the proposed size and approve resizing to continue.', resizeProposal });
        return;
      }
      if (['INSUFFICIENT_CREDITS','TRIAL_EXHAUSTED'].includes(submitResult.envelope?.error_code||'')) {
        if (isExample) {
          setLive({...initialLiveState,errorMessage:'Free restoration is unavailable for this portrait. No paid restoration was started.'});return;
        }
        setLive(initialLiveState);setUpgradeOpen(true);return;
      }
      if (submitResult.status===401 || submitResult.envelope?.error_code==='ACCOUNT_REQUIRED') {
        setNeedsLogin(true);setLive({...initialLiveState,errorMessage:'Sign in with Google to continue. Your photo is still selected.'});return;
      }
      failed('upload',submitResult.envelope?.error_code||(submitResult.status===429?'RATE_LIMITED':'UNKNOWN_ERROR'),flowId.current);
      if (['NORMALIZER_INPUT_LIMIT', 'UPLOAD_REJECTED'].includes(submitResult.envelope?.error_code || '')) {
        setLive({ ...initialLiveState, view: 'upload', errorCode: submitResult.envelope!.error_code,
          errorMessage: 'No restoration was started. This photo could not be prepared. Save a smaller JPG, PNG or WebP (up to 20 MB) and choose it below.' });
        return;
      }
      if (errorCodeToView(submitResult.envelope?.error_code || '') === 'unknown') {
        setLive({ ...initialLiveState, errorMessage: 'Your photo could not be prepared. Wait a moment and upload again. No restoration has started.' });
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
      setLive({ ...initialLiveState, errorMessage: 'We could not verify the photo details. Upload again to request a new review.' });
      return;
    }
    if (isExample && (quote.mode !== 'free' || quote.restoration_type !== 'face' || quote.cost_credits !== 0)) {
      setLive({...initialLiveState,errorMessage:'A free face enhancement could not be verified. No restoration was started.'});return;
    }
    trackEvent('photo_upload_success',{},`upload:${quote.quote_id}`);
    setLive({ ...initialLiveState, view: 'quote', quote });
    } finally { prepareLock.current=false;if(mounted.current)setPreparing(false); }
  };

  const confirmQuote = async () => {
    const quote = live.quote;
    if (!quote || !submitAllowed || confirmLock.current || mutationLock.current || statusLock.current || restoringStatus.current) return;
    if (isExample && (quote.mode !== 'free' || quote.restoration_type !== 'face' || quote.cost_credits !== 0 || selectedFile !== exampleSelection.current)) return;
    if (quote.resized && !quote.resize_consent) {
      if (!resizeConsent) return;
      // A resize approval changes the prepare request. Never submit the
      // earlier quote with a client-only consent bit; return to the form so
      // the server can issue a fresh authoritative quote.
      setLive({ ...initialLiveState, view: 'upload', errorCode: 'NORMALIZATION_CONSENT_REQUIRED', errorMessage: 'Resize approval recorded. Submit again to prepare a new quote with the approved processing dimensions.' });
      return;
    }
    confirmLock.current=true;
    try {
    telemetry.current.startedAt=Date.now();
    measuredJob.current = quote.quote_id;
    measurement.start(selectedFile?.type);
    setQuoteConfirming(true);
    rememberPending(null);
    setLive((previous) => ({ ...previous, view: 'submitting' }));
    const result = await withSession(resolveFetcher(apiFetcher), '/api/uploads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quote_id: quote.quote_id, quote_version: quote.quote_version, confirm: true }), credentials: 'include' });
    if (!mounted.current) return;
    setQuoteConfirming(false);
    if (result.kind !== 'ok') {
      const next = mapErrorToLive(result);
      if (next.view !== 'unknown') failed('processing',next.errorCode,quote.quote_id);
      setLive(next); return;
    }
    const job = result.body as R12Job | null;
    if (!job || !validJobId(job.job_id)) { setLive({ ...initialLiveState, view: 'unknown', errorMessage: UNKNOWN_RESULT }); return; }
    rememberPending(job.job_id);
    measuredJob.current = job.job_id;
    recordHomeStart(job);
    showJob(job);
    } finally { confirmLock.current=false; }
  };

  // Polls and explicit recovery use the same decoder. Only a matching job can
  // resolve a known attempt; a queue snapshot cannot establish that identity.
  const showJob = (job: R12Job, attempt = 0) => {
    const next = jobState(job);
    if (next.view === 'upload') { restoringStatus.current = false; forgetPending(); }
    setLive({...next, pollCount:attempt});
    if (next.view === 'progress') void pollJob(job.job_id, next.pollAfterMs, attempt);
  };
  const checkExisting = async (jobId: string | null, attempt = 0, manual = true) => {
    if (statusLock.current || mutationLock.current || !mounted.current) return;
    statusLock.current = true;
    const version = ++pollVersion.current;
    const controller = new AbortController();
    abortRef.current = controller;
    const timer = setTimeout(() => controller.abort(), 15000);
    if (manual) { setCheckingStatus(true); setCheckNotice(null); setCheckedRecords(null); }
    try {
      const result = await readRestorationStatus(resolveFetcher(apiFetcher), jobId, controller.signal);
      if (!mounted.current || version !== pollVersion.current) return;
      const body = result.kind === 'ok' && !controller.signal.aborted ? result.body : null;
      if (!jobId) {
        const jobs = readJobs(body);
        setCheckedRecords(jobs);
        setCheckNotice(result.status === 401 ? 'Sign in with the same account, then check again.' : jobs?.length ? 'These are your saved records. Only open a record you recognize. We cannot match this request automatically.' : 'No matching result could be verified. Check again later or contact support.');
        return;
      }
      const job = body as R12Job | null;
      if (!job || job.job_id !== jobId || typeof job.state !== 'string') {
        const timedOut = controller.signal.aborted || result.status === 504 || result.status === 408;
        setLive({...initialLiveState,jobId,view:timedOut?'timeout':'unknown',errorMessage:UNKNOWN_RESULT});
        if (manual) setCheckNotice(result.status === 401 ? 'Sign in with the same account, then check again.' : 'The result is still unconfirmed. Please check again later.');
        return;
      }
      if (manual && jobView(job) === 'unknown') setCheckNotice('The result is still unconfirmed. Please check again later.');
      if (manual && jobView(job) === 'timeout') setCheckNotice('The saved record still reports a timeout. No new request was sent.');
      showJob(job, attempt);
    } finally {
      clearTimeout(timer);
      statusLock.current = false;
      if (mounted.current && manual) setCheckingStatus(false);
    }
  };
  const pollJob = async (jobId: string, pollAfterMs: number, attempt: number) => {
    if (attempt >= POLL_MAX) {
      setLive({...initialLiveState,view:'timeout',jobId,errorMessage:UNKNOWN_RESULT});
      return;
    }
    const version = ++pollVersion.current;
    await new Promise<void>(resolve => setTimeout(resolve, backoffDelay(attempt, pollAfterMs)));
    if (!mounted.current || version !== pollVersion.current) return;
    await checkExisting(jobId, attempt + 1, false);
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
    measurement.next('download');
    trackEvent('export',{lane:'cloud'});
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
    if (!validJobId(job.job_id) || prepareLock.current || confirmLock.current || statusLock.current || saving.current) return;
    ++pollVersion.current;
    setCheckedRecords(null);
    setCheckNotice(null);
    if (localPhotoFlow) discardHandoff();
    if (measuredJob.current !== job.job_id) measuredJob.current = null;
    telemetry.current.resumed=true;telemetry.current.startedAt=0;
    // A file currently selected in the upload form is not evidence that it
    // belongs to this saved job. Never present an unrelated image as before.
    exampleSelection.current = null;
    exampleOriginal.current = null;
    preparationVersion.current++;
    setLocalCheck('idle');
    setPhotoSession('unknown');
    setIssue(null);
    setSelectedFile(null);
    setFileName(null);
    setOriginalPreview(null);
    showJob(job);
  };

  const mutateJob = async (job: R12Job, action: 'cancel' | 'retry' | 'delete') => {
    if (mutationLock.current || prepareLock.current || confirmLock.current || statusLock.current || saving.current || !validJobId(job.job_id)) return;
    if (action === 'retry' && (!submitAllowed || job.retryable !== true || jobView(job) !== 'failure')) return;
    if (action === 'cancel' && (!job.cancelable || jobView(job) !== 'progress')) return;
    mutationLock.current = true;
    if(action==='retry'){
      rememberPending(job.job_id);
      telemetry.current.retries++;
      measuredJob.current = job.job_id;
      measurement.start(selectedFile?.type,true);
    }
    setActionBusy(true);
    const result = await withSession(resolveFetcher(apiFetcher), `/api/jobs/${job.job_id}${action === 'delete' ? '' : `/${action}`}`, {
      method: action === 'delete' ? 'DELETE' : 'POST',
      headers: action === 'delete' ? undefined : { 'content-type': 'application/json' },
      body: action === 'delete' ? undefined : '{}',
      credentials: 'include'
    });
    mutationLock.current = false;
    if (!mounted.current) return;
    setActionBusy(false);
    if (result.kind !== 'ok') {
      const next = mapErrorToLive(result);
      if (action === 'retry' && next.view !== 'unknown') measurement.finish('error',flowReason(next.errorCode));
      setLive({...next, jobId:job.job_id}); return;
    }
    if(action==='cancel') {
      if (measuredJob.current === job.job_id) measurement.finish('stopped');
      trackEvent('photo_flow_cancelled',{stage:'processing'},`cancel:${job.job_id}`);
    }
    if (action === 'delete') {
      if (live.jobId === job.job_id) recordHomeJob('home_result_not_displayed', job.job_id, 'result_unavailable');
      setResumeJobs(items => items.filter(item => item.job_id !== job.job_id));
      reset();
      setDeletedNotice(true);
      return;
    }
    const next = result.body as R12Job | null;
    if (!next || !validJobId(next.job_id) || typeof next.state !== 'string') {
      setLive({...initialLiveState,view:'unknown',jobId:job.job_id}); return;
    }
    if (action === 'retry') {
      measuredJob.current = next.job_id;
      recordHomeStart(next, true);
    }
    setResumeJobs((items) => items.map((item) => item.job_id === job.job_id ? next : item).filter((item) => item.state !== 'deleted'));
    resumeJob(next);
  };

  // ─── Live view renderers ────────────────────────────────────────────────
  // The interactive form is replaced by the matching live view once the
  // user has submitted. We render the comparison / failure / timeout /
  // moderation / provider_disabled / paywall / download_error views
  // through the same data-testid / data-view surface the simulated-state
  // branches already use, so existing tests don't drift.
  if (live.view === 'unknown' || live.view === 'timeout' || live.view === 'failure' || live.view === 'moderation_failure' || live.view === 'paywall' || live.view === 'provider_disabled') {
    const trial = live.errorCode === 'TRIAL_EXHAUSTED';
    const recovery = {
      unknown: ['Restoration status unconfirmed', UNKNOWN_RESULT, 'STATUS_UNCONFIRMED'],
      timeout: ['Restoration timed out', 'We ran out of time waiting for a result. Check the existing restoration before starting another one.', 'TIMEOUT'],
      failure: ['Restoration did not complete', 'Processing failed. Choose a photo to start over and review the details before confirming.', 'GENERATION_FAILED'],
      moderation_failure: ['This photo did not pass safety review', 'Choose a different photo that meets the safety requirements. The same safety checks apply.', 'MODERATION_REJECTED'],
      paywall: trial ? ['Free restoration unavailable', 'Review your balance or explore the available plans.', 'TRIAL_EXHAUSTED'] : ['Not enough credits', 'Your available balance does not cover this restoration. Check your balance or view plans.', 'INSUFFICIENT_CREDITS'],
      provider_disabled: ['Restoration unavailable', 'Processing is unavailable right now. Return to the photo picker and try later.', 'PROCESSING_UNAVAILABLE']
    }[live.view];
    const reference = safeReference(live.jobId) || live.requestReference;
    const pending = live.view === 'unknown' || live.view === 'timeout';
    const returnToPicker = () => {
      if (statusLock.current || mutationLock.current) return;
      reset();
      window.requestAnimationFrame?.(() => {
        const picker = primaryRef.current || inputRef.current?.closest('form')?.querySelector<HTMLButtonElement>('.upload-tool-picker');
        picker?.focus();
      });
    };
    return <section ref={recoveryRef} className="upload-tool upload-tool--recovery" data-testid="upload-tool" data-view={live.view}>
      <h2 className="upload-tool-title">{recovery[0]}</h2>
      <p role="status" id={`${inputId}-recovery`}>{recovery[1]}</p>
      <div className="upload-tool-actions">
        {pending ? <button type="button" data-primary-action="recovery" className="upload-tool-cta" aria-describedby={`${inputId}-recovery`} disabled={checkingStatus} onClick={() => void checkExisting(live.jobId)}>{checkingStatus ? 'Checking status…' : 'Check restoration status'}</button>
          : live.view === 'paywall' ? <a data-primary-action="recovery" className="upload-tool-cta" href="/auth/complete/">View balance</a>
          : <button type="button" data-primary-action="recovery" className="upload-tool-cta" aria-describedby={`${inputId}-recovery`} onClick={returnToPicker}>{live.view === 'moderation_failure' ? 'Choose a different photo' : live.view === 'provider_disabled' ? 'Back to photo picker' : 'Try another photo'}</button>}
        {live.view === 'paywall' && <a className="upload-tool-link" href="/pricing/">View plans</a>}
        {pending && checkNotice && <p role="status">{checkNotice}</p>}
        {pending && checkedRecords?.map((job,index) => <button type="button" className="upload-tool-link" key={job.job_id} disabled={checkingStatus} onClick={() => resumeJob(job)}>Open saved restoration {safeReference(job.job_id) || index + 1}{job.completed_at ? ` · ${formatUtc(job.completed_at)}` : ''}</button>)}
        <small className="upload-tool-codes" data-clarity-mask="true">Reference: {recovery[2]}{reference ? ` · ${reference}` : ''}</small>
        <a href="/contact/" className="upload-tool-link">Contact support</a>
      </div>
    </section>;
  }
  if (live.view === 'quote' && live.quote) {
    return <RestorationQuote quote={live.quote} confirming={quoteConfirming} resizeConsent={resizeConsent} onResizeConsentChange={setResizeConsent} onConfirm={() => void confirmQuote()} />;
  }
  if (qualityFlow && live.view === 'submitting' && preparing) {
    return <section className="upload-tool upload-tool--progress" data-testid="upload-tool" data-view="progress">
      <h2 className="upload-tool-title">Preparing your photo</h2>
      <p role="status">Uploading your photo for review. Restoration has not started.</p>
    </section>;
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
            data-shipsite-export=""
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
          <div className="upload-tool-comparison" onClick={() => measurement.next('play')}>
          {originalPreview ? <figure><img src={originalPreview} alt="Original photo" style={{ maxWidth: '100%', height: 'auto' }} /><figcaption>Original — available only in this browser session.</figcaption></figure> : <p>Your original photo is not available in this browser session. Compare this result with the original you saved on your device.</p>}
          <figure className="upload-tool-result"><img key={live.downloadUrl} src={live.downloadUrl} onLoad={e=>resultVisible(e.currentTarget)} onError={() => {
            setLive(previous => previous.jobId === live.jobId && previous.downloadUrl === live.downloadUrl
              ? { ...previous, visibleResultUrl: null } : previous);
            failed('result_fetch', 'RESULT_UNAVAILABLE');
            if (live.jobId) recordHomeJob('home_result_not_displayed', live.jobId, 'image_load_failed');
          }} alt="Restored photo" style={{ maxWidth: '100%', height: 'auto' }} />{live.visibleResultUrl === live.downloadUrl && <figcaption>Check each face against the original before saving or sharing. AI can change facial details.</figcaption>}</figure>
          </div>
        )}
        {live.downloadUrl && (
          <p className="upload-tool-download" aria-live="polite">
            Download your result. Downloading the same available result again uses no extra restorations.{' '}
            <a href={live.downloadUrl} data-shipsite-export="" onClick={()=>{measurement.next('download');trackEvent('export',{lane:'cloud'});}} rel="noopener noreferrer" target="_blank">
              Open result
            </a>{' '}

          </p>
        )}
        <p>For help removing an uploaded photo, <a href="/contact/">contact support</a>.</p>
      </section>
    );
  }

  if (live.view === 'download_error') {
    return (
      <section className="upload-tool upload-tool--download-error" data-testid="upload-tool" data-view="download_error">
        <h2 className="upload-tool-title">Download link unavailable</h2>
        <p>{live.errorMessage || UNKNOWN_DOWNLOAD}</p>
        {live.errorCode && (
          <p className="upload-tool-codes">Reference: {live.errorCode === 'ASSET_EXPIRED' ? 'ASSET_EXPIRED' : 'DOWNLOAD_UNAVAILABLE'} {safeReference(live.jobId)}</p>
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
    <section className="upload-tool" data-testid="upload-tool" data-view="upload" data-restoration-type={restorationType} data-selected={String(!!selectedFile)}>
      {deletedNotice && <p role="status">Photo deletion requested. This result is no longer available here. Your payment and usage records are retained separately.</p>}
      {isExample && selectedFile && renderFaceEditor?.(selectedFile, applyExampleEdit, preparing || actionBusy || checkingStatus || handoffBusy)}
      <form className="upload-tool-form" onSubmit={onSubmit} noValidate>
        {!localPhotoFlow && (pickerPlacement==='inline'||selectedFile)&&<button type="button" className="upload-tool-picker" data-testid="upload-picker" disabled={preparing || handoffBusy} onClick={()=>inputRef.current?.click()}>{selectedFile?'Change photo':restorationType==='old_photo'?'Upload an old photo':'Upload a photo'}</button>}
        <input
          ref={inputRef}
          id={inputId}
          className="upload-tool-input"
          data-testid="upload-input"
          disabled={preparing}
          type="file"
          hidden
          aria-label="Photo file"
          accept={allowedMime.join(',')}
          onChange={onChange}
        />
        {exampleEnabled && selectedFile && <button type="button" className="upload-tool-link" disabled={preparing || actionBusy || checkingStatus || handoffBusy} onClick={() => {
          if (!canSelectExample()) return;
          reset();
          setHandoffNotice(null);
          inputRef.current?.closest('form')?.querySelector<HTMLButtonElement>('.upload-tool-picker')?.focus();
        }}>Clear photo</button>}
        {(!localPhotoFlow || selectedFile) && <p className="upload-tool-helper">{PRODUCT_FACTS.upload}</p>}
        {localPhotoFlow && (selectedFile || handoffNotice) && <div className="home-photo-preview" data-clarity-mask="true">
          <div role="status" aria-live="polite" aria-atomic="true">
            {handoffNotice && <p>{handoffNotice}</p>}
            {checkingPhoto && <p>Checking your photo in this browser…</p>}
            {localCheck === 'passed' && originalPreview && <p>{qualityFlow ? 'Preview of your selected photo. Switching tools keeps this original.' : 'Photo checked in this browser. Nothing has been uploaded.'}</p>}
            {photoSession === 'error' && <p>We could not verify your sign-in. Retry without selecting the photo again.</p>}
            {localCheck === 'passed' && signInRequired && <p>Sign in with Google to check your free allowance or saved credit balance. We keep a local copy for up to 10 minutes during sign-in. If you canceled, you can sign in again or clear the photo.</p>}
          </div>
          {localCheck === 'passed' && originalPreview && <img src={originalPreview} alt="Local preview of your selected photo" />}
        </div>}
        {qualityFlow && selectedFile && localCheck === 'passed' && originalPreview && <fieldset className="quality-repair" disabled={preparing || handoffBusy || actionBusy}>
          <legend>What would you like to improve?</legend>
          <div className="quality-repair-options">
            <label className={restorationType === 'old_photo' ? 'is-selected' : undefined}>
              <input type="radio" name={`${inputId}-repair`} value="old_photo" checked={restorationType === 'old_photo'} onChange={() => changeRepair('old_photo')} />
              <span><strong>The whole photo looks faded</strong>Old Photo Restoration</span>
            </label>
            <label className={restorationType === 'face' ? 'is-selected' : undefined}>
              <input type="radio" name={`${inputId}-repair`} value="face" checked={restorationType === 'face'} onChange={() => changeRepair('face')} />
              <span><strong>A recognizable face looks blurry</strong>Face Enhancer</span>
            </label>
          </div>
        </fieldset>}
        {!localPhotoFlow && handoffNotice && <p role="status">{handoffNotice}</p>}
        {selectedFile && !issue && (!localPhotoFlow || localCheck === 'passed') && <div className="home-photo-notes" id={`${inputId}-instructions`}>
          <p className="photo-free-note">{PRODUCT_FACTS.freeLogin}</p>
          <p className="photo-free-note">{PRODUCT_FACTS.freeCycle} Daily availability applies.</p>
          <p className="upload-tool-cost-note">{isExample ? 'This example will not use paid credits.' : <>{restorationType==='old_photo'?'Old Photo Restoration: 4 credits per successful paid photo.':'Face Enhancer: 1 credit per successful paid photo.'} Your available free photo is applied automatically.</>}</p>
          <p className="photo-free-note">Photos above 4,096 pixels on the longest side are resized proportionally. Smaller photos keep their actual input dimensions. Review the details before you confirm.</p>
        </div>}
        {live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED' && <div className="upload-tool-consent" role="status"><p>{live.errorMessage}</p>{live.resizeProposal && <p>Proposed processing size: {live.resizeProposal.width} × {live.resizeProposal.height} px.</p>}<label><input type="checkbox" checked={resizeConsent} onChange={(event) => setResizeConsent(event.target.checked)} /> I agree to proportional resizing to the processing dimensions shown above.</label><p>Continue to prepare your photo. No restoration has started yet.</p></div>}
        {live.errorMessage && live.errorCode !== 'NORMALIZATION_CONSENT_REQUIRED' && <p role="alert">{live.errorMessage}</p>}
        {quota && (localPhotoFlow ? homeReady : (!!selectedFile && !issue) || resumeJobs.length > 0) && <aside className="upload-tool-quota" aria-live="polite">
          {quota.free?.available ? <p>Your free restoration is ready to use.</p> : <p>Your next free restoration{quota.free?.next_eligible_at ? ` is available ${formatUtc(quota.free.next_eligible_at)}` : ' is not available yet'}.{!localPhotoFlow && <> <a href="/pricing/">Explore plans</a> to keep going.</>}</p>}
          {(quota.balances_by_version?.find(balance=>balance.catalog_version===R12_CATALOG_VERSION)?.spendable??0)>0&&<p>Available credits: {quota.balances_by_version.find(balance=>balance.catalog_version===R12_CATALOG_VERSION)?.spendable}.</p>}
          {quota.balances_by_version?.some(balance => balance.catalog_version !== R12_CATALOG_VERSION && balance.spendable > 0) && <p>Your earlier purchase balance is preserved. <a href="/contact/">Contact support to use it</a>.</p>}
          {quota.reconciliation_required && <p role="status">Your balance is being checked. Do not submit a duplicate restoration.</p>}
          {quota.free?.state === 'account_required' ? <p>Sign in with Google to use the recurring free preview.</p> : quota.free?.next_eligible_at ? <p>Next eligible: {formatUtc(quota.free.next_eligible_at)}.</p> : quota.free?.state === 'legacy_time_unknown' ? <p>Your previous preview needs support review before a next eligible date can be shown.</p> : null}
          {quota.free?.state === 'legacy_time_unknown' && quota.free.next_eligible_at && <p>We cannot verify the date of your earlier free preview. For this older record, the next eligibility date is 30 days after we first recorded the missing date during the update. Contact support if this looks wrong.</p>}
          {quota.free?.daily_state === 'daily_capacity_exhausted' ? <p>Today's 200 free results have been used. The daily allowance resets at {formatUtc(quota.free.daily_resets_at)}.</p> : quota.free?.daily_state === 'capacity_reserved' ? <p>No free processing slot is available right now.</p> : null}
        </aside>}
        {!submitAllowed && guard?.provider_submit_paused === true && <div role="status">
          <p>{PRICING_COPY['status.restoration_paused']}</p>
          <a href="/contact/" className={localPhotoFlow ? 'upload-tool-link' : 'upload-tool-cta'}>Contact support</a>
        </div>}
        {fileName && (
          <p className="upload-tool-filename" data-testid="upload-filename" data-clarity-mask="true">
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
        {localPhotoFlow ? <div className="home-photo-actions">
          {qualityFlow && homeReady && !choosePhoto && <div className="quality-upload-notice">
            <p>Uploading sends this photo for review. Restoration starts only after you confirm the details.</p>
            <p className="upload-tool-rights">I confirm I have the right to upload and process this image.</p>
          </div>}
          <button
            ref={primaryRef}
            type={homeReady && !choosePhoto ? 'submit' : 'button'}
            className="archival-hero-cta"
            data-primary-action="upload"
            data-analytics-cta={choosePhoto ? 'hero' : undefined}
            data-analytics-destination={choosePhoto ? 'generator' : undefined}
            data-testid="upload-cta"
            disabled={homeDisabled}
            aria-busy={handoffBusy || checkingPhoto || checkingAccount || preparing}
            aria-describedby={`${inputId}-instructions`}
            onClick={event => {
              if (homeReady && !choosePhoto) return;
              event.preventDefault();
              if (choosePhoto) { inputRef.current?.click(); return; }
              if (signInRequired) {
                void signInWithPhoto();
              } else if (photoSession === 'error') {
                setPhotoSession('unknown');
                setSessionAttempt(value => value + 1);
              }
            }}
          >{homeLabel}</button>
          {localCheck !== 'passed' && <small id={`${inputId}-instructions`} className="upload-tool-helper" style={{display:'block',textAlign:'center'}}>
            Preview on your device without uploading. Sign in with Google to restore your photo.
          </small>}
          {(selectedFile || handoff === 'retry' || handoff === 'loading') && <div className="home-photo-secondary">
            {handoff === 'retry' && <button type="button" className="upload-tool-link" onClick={() => setRecoveryAttempt(n => n + 1)}>Retry recovery</button>}
            {selectedFile && !issue && <button type="button" className="upload-tool-link" disabled={preparing} onClick={() => inputRef.current?.click()}>Replace photo</button>}
            <button type="button" className="upload-tool-link" disabled={preparing} onClick={() => {
              if (saving.current) {
                // Invalidate the pending write while keeping the checked File in memory.
                saving.current = false;
                try { clearPendingPhoto(); } catch { /* storage may already be unavailable */ }
                setHandoff('idle');
                setHandoffNotice('Sign-in canceled. Your photo is still selected.');
              } else reset();
              window.requestAnimationFrame?.(() => primaryRef.current?.focus());
            }}>{handoffBusy || checkingPhoto || checkingAccount ? 'Cancel' : 'Clear photo'}</button>
          </div>}
        </div> : <div className="upload-tool-actions">
          <button
            type={needsLogin?'button':'submit'}
            onClick={needsLogin ? () => {
              if (isExample) {
                // A stored handoff does not carry the archive-only free restriction.
                // Never transfer an example into an unrestricted upload session.
                setHandoffNotice('Sign in using the account menu, then load the portrait again to check your free allowance.');
                return;
              }
              void signInWithPhoto();
            } : undefined}
            className="upload-tool-cta"
            data-testid="upload-cta"
            disabled={submitDisabled}
            aria-disabled={submitDisabled}
            aria-describedby={selectedFile && !issue ? `${inputId}-instructions` : undefined}
          >
            {handoffBusy ? 'Saving in this browser…' : needsLogin?(isExample?'How to sign in for this portrait':'Sign in with Google to continue'):preparing?'Checking your photo…':isExample?'Review free face enhancement':ctaLabel}
          </button>
          <a href="/pricing/" className="upload-tool-link">View plans</a>
        </div>}
      </form>
      {upgradeOpen&&<UpgradePrompt onClose={()=>setUpgradeOpen(false)} nextFreeAt={quota?.free?.next_eligible_at}/>}
          {(resumeLoading || resumeError || resumeNeedsRefresh || resumeJobs.length > 0) && <section className="upload-tool-resume" aria-labelledby="resume-jobs-heading"><div className="upload-tool-resume-heading"><h3 id="resume-jobs-heading">Your restorations</h3><button type="button" className="upload-tool-link" onClick={() => void refreshJobs()} disabled={actionBusy || resumeLoading}>{resumeLoading ? 'Loading status…' : 'Refresh status'}</button></div>{resumeLoading && <p role="status">Loading your saved restoration status…</p>}{resumeError && <p role="alert">{resumeError}</p>}{resumeJobs.map((job) => <article key={job.job_id}><p>{job.state === 'expired' ? 'Result expired' : job.state === 'canceled' ? 'Canceled' : job.phase === 'waiting' ? 'Waiting to process' : job.phase === 'dispatching' ? 'Preparing your restoration' : job.phase === 'restoring' ? 'Restoring' : job.phase === 'reconciling' ? 'Result not confirmed — please do not submit it again.' : job.phase === 'complete' || job.state === 'succeeded' ? 'Complete' : 'Restoration status available.'}</p><div className="upload-tool-actions"><button type="button" className="upload-tool-link" disabled={actionBusy || preparing || handoffBusy} onClick={() => resumeJob(job)}>Check restoration status</button>{job.cancelable && jobView(job) === 'progress' && <button type="button" className="upload-tool-link" disabled={actionBusy} onClick={() => void mutateJob(job, 'cancel')}>Cancel waiting job</button>}{job.retryable === true && jobView(job) === 'failure' && <button type="button" className="upload-tool-link" disabled={actionBusy || preparing || !submitAllowed} onClick={() => void mutateJob(job, 'retry')}>Try again</button>}<button type="button" className="upload-tool-link" disabled={actionBusy} onClick={() => void mutateJob(job, 'delete')}>Delete</button></div></article>)}</section>}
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
      return 'unknown';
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
  const view = result.status === 408 || result.status === 504 ? 'timeout' : errorCodeToView(code);
  const jobId = env?.details?.job_id;
  return {
    ...initialLiveState,
    view,
    jobId: validJobId(jobId) ? jobId : null,
    requestReference: safeReference(env?.request_id),
    errorCode: view === 'unknown' ? 'STATUS_UNCONFIRMED' : code,
    errorMessage: view === 'unknown' ? UNKNOWN_RESULT : null,
    canDelete: view === 'failure' || view === 'moderation_failure'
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
    case 'OUTPUT_MODERATION_REJECTED':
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
