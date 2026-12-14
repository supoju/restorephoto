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
import {trackEvent} from '@/lib/analytics';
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
  generateIdempotencyKey,
  parseErrorEnvelope,
  FetchLike,
  ApiFetchResult
} from '@/lib/api-client';

export interface UploadToolProps {
  restorationType?: 'face' | 'old_photo';
  pickerPlacement?: 'inline' | 'hero';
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

const SafeHatUpload =
  'I confirm I have the right to upload and process this image.';

const HelperLine =
  'Free face preview or paid credits: face enhancement 1 credit; whole-photo restoration 4 credits.';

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
  restorationType: defaultType = 'face',
  pickerPlacement = 'inline',
  trackHomeFlow = false
}: UploadToolProps = {}) {
  const { guard } = useServiceGuard(apiFetcher, !simulatedState);
  const submitAllowed = COMMERCIAL_RELEASE_APPROVED && guard?.provider_submit_paused === false;
  const [fileName, setFileName] = React.useState(null as string | null);
  // The native input is reset after picking so the same file can be selected again.
  const [selectedFile, setSelectedFile] = React.useState<File | null>(null);
  const localPhotoFlow = pickerPlacement === 'hero' && !simulatedState;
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
  const mounted = React.useRef(true);
  const telemetry = React.useRef({startedAt:0,retries:0,selection:0,resumed:false});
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
  React.useEffect(() => {
    const { job, jobId, errorCode } = live;
    if (!job || !jobId || job.phase === 'reconciling') return;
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
    if (live.view === 'comparison' && image.isConnected) recordHomeJob('home_result_displayed', live.jobId);
    trackEvent('tool_complete',{resumed:telemetry.current.resumed,...(telemetry.current.startedAt?{duration_ms:Date.now()-telemetry.current.startedAt}:{})},`complete:${live.jobId}`);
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
  const selectFile = (file: File | null | undefined, restored?: { ticket: PhotoTicket; mode: 'face' | 'old_photo' }) => {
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
    flowId.current=generateIdempotencyKey();
    telemetry.current={startedAt:0,retries:0,selection:telemetry.current.selection+1,resumed:false};
    if (!restored) trackEvent('tool_start',{input_type:'file',input_size:file.size,input_format:file.type});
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
    if (localPhotoFlow) {
      e.currentTarget.value = '';
      // Dismissing the native replacement dialog keeps the current selection.
      if (!file || prepareLock.current) return;
    }
    selectFile(file);
  };
  React.useEffect(() => {
    if (initialFile) { selectFile(initialFile); setResizeConsent(false); }
  }, [initialFile]);

  // The handoff only fills this form. Session verification is started by the
  // existing preview effect, never by a redirect parameter or stored identity.
  React.useEffect(() => {
    if (!localPhotoFlow || initialFile) return;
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
    if (saving.current || prepareLock.current || !selectedFile || issue || localCheck !== 'passed' || !originalPreview || selectionVersion !== preparationVersion.current) return;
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
      window.location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(HOME_PHOTO_RETURN)}`);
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
          <p className="upload-tool-safehat">{SafeHatUpload}</p>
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
          <p>We could not process this image. You were not charged. If you believe this is a mistake, contact us. {SafeHatUpload}</p>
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

  // Submit is gated on: a valid file, no validation issue, explicit
  // consent, and the live view is still `upload` (not currently busy).
  const handoffBusy = handoff === 'saving' || handoff === 'leaving' || handoff === 'loading';
  const homeReady = !handoffBusy && localCheck === 'passed' && !!originalPreview && photoSession === 'google' && !needsLogin;
  const submitDisabled = preparing || !submitAllowed || !!issue || !fileName || live.view !== 'upload' ||
    (localPhotoFlow && (!homeReady || (live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED' && !resizeConsent)));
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

  // Reset file input when the user clicks "Try another photo".
  const reset = () => {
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
    if (submitDisabled || prepareLock.current) return;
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
      setLive({...initialLiveState,errorMessage:'A restoration or allowance check is still in progress. Check your saved status before starting another photo.'});return;
    }
    const selectedMode:'free'|'paid'=currentQuota.free.available?'free':'paid';
    const cost=restorationType==='old_photo'?4:1;
    const spendable=currentQuota.balances_by_version.find(b=>b.catalog_version===R12_CATALOG_VERSION)?.spendable??0;
    if(selectedMode==='paid'&&spendable<cost){setUpgradeOpen(true);return;}
    setMode(selectedMode);
    const fd = new FormData();
    fd.append('file', file);
    fd.append('consent', 'true');
    fd.append('mode', selectedMode);
    fd.append('restoration_type', restorationType);
    fd.append('entitlement_version', R12_CATALOG_VERSION);
    fd.append('target_long_side', '4096');
    // Explicit submit follows the visible 4K resize/rights notice; selection alone never uploads.
    fd.append('resize_consent', 'true');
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
      if (localPhotoFlow) {
        setLive({ ...initialLiveState, errorMessage: 'We could not prepare your photo. Check your connection and upload again. No restoration has started.' });
        return;
      }
      setLive({
        ...initialLiveState,
        view: 'unknown',
        errorCode: 'NETWORK_ERROR',
        errorMessage: UNKNOWN_RESULT
      });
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
      if (localPhotoFlow && (submitResult.status === 429 || submitResult.status >= 500 || submitResult.envelope?.retryable) && errorCodeToView(submitResult.envelope?.error_code || '') === 'unknown') {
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
      if (localPhotoFlow) {
        setLive({ ...initialLiveState, errorMessage: 'We could not verify the photo details. Upload again to request a new review.' });
        return;
      }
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
    } finally { prepareLock.current=false;if(mounted.current)setPreparing(false); }
  };

  const confirmQuote = async () => {
    const quote = live.quote;
    if (!quote || confirmLock.current) return;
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
    trackEvent('tool_submit',{input_size:selectedFile?.size,mode},`submit:${quote.quote_id}`);
    setQuoteConfirming(true);
    setLive((previous) => ({ ...previous, view: 'submitting' }));
    const result = await withSession(resolveFetcher(apiFetcher), '/api/uploads', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ quote_id: quote.quote_id, quote_version: quote.quote_version, confirm: true }), credentials: 'include' });
    if (result.kind !== 'ok') { if(result.kind==='error'&&result.envelope?.error_code&&result.envelope.error_code!=='STATUS_UNCONFIRMED')failed('processing',result.envelope.error_code,quote.quote_id);setQuoteConfirming(false); setLive(mapErrorToLive(result)); return; }
    const job = result.body as R12Job | null;
    if (!job?.job_id) { setQuoteConfirming(false); setLive({ ...initialLiveState, view: 'unknown', errorMessage: UNKNOWN_RESULT }); return; }
    recordHomeStart(job);
    setQuoteConfirming(false);
    const next = { ...initialLiveState, view: 'progress' as LiveView, jobId: job.job_id, job, pollAfterMs: job.poll_after_ms, pollCount: 0 };
    setLive(next);
    void pollJob(resolveFetcher(apiFetcher), job.job_id, job.poll_after_ms, 0);
    } finally { confirmLock.current=false; }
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
    if (localPhotoFlow) discardHandoff();
    telemetry.current.resumed=true;telemetry.current.startedAt=0;
    // A file currently selected in the upload form is not evidence that it
    // belongs to this saved job. Never present an unrelated image as before.
    preparationVersion.current++;
    setLocalCheck('idle');
    setPhotoSession('unknown');
    setIssue(null);
    setSelectedFile(null);
    setFileName(null);
    setOriginalPreview(null);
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
      if (live.jobId === job.job_id) recordHomeJob('home_result_not_displayed', job.job_id, 'result_unavailable');
      setResumeJobs(items => items.filter(item => item.job_id !== job.job_id));
      reset();
      setDeletedNotice(true);
      return;
    }
    const next = (result.body || job) as R12Job;
    if (action === 'retry' && result.body) recordHomeStart(next, true);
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
          <figure className="upload-tool-result"><img src={live.downloadUrl} onLoad={e=>resultVisible(e.currentTarget)} onError={() => {
            failed('result_fetch', 'RESULT_UNAVAILABLE');
            if (live.jobId) recordHomeJob('home_result_not_displayed', live.jobId, 'image_load_failed');
          }} alt="Restored photo" style={{ maxWidth: '100%', height: 'auto' }} /><figcaption>Review the restored photo before saving or sharing.</figcaption></figure>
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
        {!localPhotoFlow && <p className="upload-tool-safehat">{SafeHatUpload}</p>}
        <p>For help removing an uploaded photo, <a href="/contact/">contact support</a>.</p>
      </section>
    );
  }

  if (live.view === 'failure') {
    return (
      <section className="upload-tool upload-tool--failure" data-testid="upload-tool" data-view="failure">
        <h2 className="upload-tool-title">Restoration did not complete</h2>
        <p>
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.{' '}
          {!localPhotoFlow && SafeHatUpload}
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
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.{' '}
          {!localPhotoFlow && SafeHatUpload}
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
          This restoration did not complete. Confirmed failed or safety-rejected restorations do not use restorations. Contact support if your balance looks wrong.{' '}
          {!localPhotoFlow && SafeHatUpload}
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
        {!localPhotoFlow && <p className="upload-tool-safehat">{SafeHatUpload}</p>}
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
        <p>{live.errorMessage || UNKNOWN_DOWNLOAD} {!localPhotoFlow && SafeHatUpload}</p>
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
    <section className="upload-tool" data-testid="upload-tool" data-view="upload" data-restoration-type={restorationType} data-selected={String(!!selectedFile)}>
      {deletedNotice && <p role="status">Photo deletion requested. This result is no longer available here. Your payment and usage records are retained separately.</p>}
      <form className="upload-tool-form" onSubmit={onSubmit} noValidate>
        {!localPhotoFlow && (pickerPlacement==='inline'||selectedFile)&&<button type="button" className="upload-tool-picker" data-testid="upload-picker" disabled={preparing} onClick={()=>inputRef.current?.click()}>{selectedFile?'Change photo':restorationType==='old_photo'?'Upload an old photo':'Upload a photo'}</button>}
        {localPhotoFlow && localCheck !== 'passed' && <div className="home-photo-notes" id={`${inputId}-instructions`}>
          <p className="upload-tool-helper">Preview on your device without uploading. Sign in with Google to restore your photo.</p>
        </div>}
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
        {(!localPhotoFlow || selectedFile) && <p className="upload-tool-helper">{PRODUCT_FACTS.upload}</p>}
        {localPhotoFlow && <div className="home-photo-preview" data-clarity-mask="true">
          <div role="status" aria-live="polite" aria-atomic="true">
            {handoffNotice && <p>{handoffNotice}</p>}
            {checkingPhoto && <p>Checking your photo in this browser…</p>}
            {localCheck === 'passed' && originalPreview && <p>Photo checked in this browser. Nothing has been uploaded.</p>}
            {photoSession === 'error' && <p>We could not verify your sign-in. Retry without selecting the photo again.</p>}
            {localCheck === 'passed' && signInRequired && <p>Sign in with Google to check your free allowance or saved credit balance. We keep a local copy for up to 10 minutes during sign-in. If you canceled, you can sign in again or clear the photo.</p>}
          </div>
          {localCheck === 'passed' && originalPreview && <img src={originalPreview} alt="Local preview of your selected photo" />}
        </div>}
        {localPhotoFlow && localCheck === 'passed' && <div className="home-photo-notes" id={`${inputId}-instructions`}>
          <p className="photo-free-note">{PRODUCT_FACTS.freeLogin}</p>
          <p className="photo-free-note">{PRODUCT_FACTS.freeCycle} Daily availability applies.</p>
        </div>}
        {(!localPhotoFlow || localCheck === 'passed') && <>
          <p className="upload-tool-cost-note">{restorationType==='old_photo'?'Old Photo Restoration: 4 credits per successful paid photo.':'Face Enhancer: 1 credit per successful paid photo.'} Your available free photo is applied automatically.</p>
          <p className="photo-free-note">Photos above 4,096 pixels on the longest side are resized proportionally. Smaller photos keep their actual input dimensions. Review the details before you confirm.</p>
        </>}
        {live.errorCode === 'NORMALIZATION_CONSENT_REQUIRED' && <div className="upload-tool-consent" role="status"><p>{live.errorMessage}</p>{live.resizeProposal && <p>Proposed processing size: {live.resizeProposal.width} × {live.resizeProposal.height} px.</p>}<label><input type="checkbox" checked={resizeConsent} onChange={(event) => setResizeConsent(event.target.checked)} /> I agree to proportional resizing to the processing dimensions shown above.</label><p>Continue to prepare your photo. No restoration has started yet.</p></div>}
        {live.errorMessage && live.errorCode !== 'NORMALIZATION_CONSENT_REQUIRED' && <p role="alert">{live.errorMessage}</p>}
        {quota && (!localPhotoFlow || homeReady) && <aside className="upload-tool-quota" aria-live="polite">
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
        {(!localPhotoFlow || localCheck === 'passed') && <div className="upload-tool-rights" id={`${inputId}-rights`}><span>{localPhotoFlow ? 'By uploading:' : 'By continuing:'}</span><p>{SafeHatUpload}</p></div>}
        {localPhotoFlow ? <div className="home-photo-actions">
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
            aria-describedby={localCheck === 'passed' ? `${inputId}-instructions ${inputId}-rights` : `${inputId}-instructions`}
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
            onClick={needsLogin?()=>location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(location.pathname+location.hash)}`):undefined}
            className="upload-tool-cta"
            data-testid="upload-cta"
            disabled={submitDisabled}
            aria-disabled={submitDisabled}
            aria-describedby={`${inputId}-rights`}
          >
            {needsLogin?'Sign in with Google to continue':preparing?'Checking your photo…':ctaLabel}
          </button>
          <a href="/pricing/" className="upload-tool-link">View plans</a>
        </div>}
      </form>
      {upgradeOpen&&<UpgradePrompt onClose={()=>setUpgradeOpen(false)} nextFreeAt={quota?.free?.next_eligible_at}/>}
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
