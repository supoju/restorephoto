// State machine mirroring docs/api/frontend-state-map.json + docs/api/error-codes.json.
// Single source of truth for view + allowed actions + error codes + debit outcome
// per frontend state. Imported by UploadTool and any server-side rendering that
// needs to produce honest state-mapped UI.

export type FrontendState =
  | 'idle'
  | 'validating'
  | 'upload_rejected'
  | 'queued'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'timed_out'
  | 'moderation_rejected'
  | 'blocked_at_output'
  | 'trial_exhausted'
  | 'insufficient_credits'
  | 'download_expired';

export type ViewKind =
  | 'upload'
  | 'upload_error'
  | 'progress'
  | 'comparison'
  | 'failure'
  | 'timeout'
  | 'moderation_failure'
  | 'provider_disabled'
  | 'paywall'
  | 'download_error';

export type ActionKind =
  | 'select_file'
  | 'poll'
  | 'compare'
  | 'download'
  | 'retry'
  | 'delete'
  | 'contact'
  | 'new_upload'
  | 'view_pricing'
  | 'request_new_url';

export type ErrorCode =
  | 'UPLOAD_TOO_LARGE'
  | 'UNSUPPORTED_MEDIA_TYPE'
  | 'UPLOAD_REJECTED'
  | 'NO_FACE_DETECTED'
  | 'MODERATION_REJECTED'
  | 'PROVIDER_DISABLED_LICENSE_GATE'
  | 'PROVIDER_TIMEOUT'
  | 'GENERATION_FAILED'
  | 'ASSET_EXPIRED'
  | 'TRIAL_EXHAUSTED'
  | 'INSUFFICIENT_CREDITS';

export type DebitOutcome = 'zero' | 'trial_or_credits_once';

interface StateDescriptor {
  view: ViewKind;
  actions: ActionKind[];
  error_codes?: ErrorCode[];
  debit?: DebitOutcome | null;
  label: string;
}

const STATES: Record<FrontendState, StateDescriptor> = {
  idle: {
    view: 'upload',
    actions: ['select_file'],
    debit: null,
    label: 'Ready to upload'
  },
  validating: {
    view: 'upload',
    actions: [],
    debit: null,
    label: 'Validating file'
  },
  upload_rejected: {
    view: 'upload_error',
    actions: ['select_file'],
    error_codes: [
      'UPLOAD_TOO_LARGE',
      'UNSUPPORTED_MEDIA_TYPE',
      'UPLOAD_REJECTED',
      'NO_FACE_DETECTED',
      'MODERATION_REJECTED'
    ],
    debit: 'zero',
    label: 'Upload rejected'
  },
  queued: {
    view: 'progress',
    actions: ['poll'],
    debit: null,
    label: 'Queued'
  },
  processing: {
    view: 'progress',
    actions: ['poll'],
    debit: null,
    label: 'Processing'
  },
  succeeded: {
    view: 'comparison',
    actions: ['compare', 'download', 'delete'],
    debit: 'trial_or_credits_once',
    label: 'Ready to compare'
  },
  failed: {
    view: 'failure',
    actions: ['delete', 'retry'],
    error_codes: ['GENERATION_FAILED'],
    debit: 'zero',
    label: 'Generation failed'
  },
  timed_out: {
    view: 'timeout',
    actions: ['delete', 'retry'],
    error_codes: ['PROVIDER_TIMEOUT'],
    debit: 'zero',
    label: 'Timed out'
  },
  moderation_rejected: {
    view: 'moderation_failure',
    actions: ['contact', 'new_upload'],
    error_codes: ['MODERATION_REJECTED'],
    debit: 'zero',
    label: 'Moderation rejected'
  },
  blocked_at_output: {
    view: 'provider_disabled',
    actions: ['contact', 'new_upload'],
    error_codes: ['PROVIDER_DISABLED_LICENSE_GATE'],
    debit: 'zero',
    label: 'Provider unavailable'
  },
  trial_exhausted: {
    view: 'paywall',
    actions: ['view_pricing'],
    error_codes: ['TRIAL_EXHAUSTED'],
    debit: null,
    label: 'Free preview already used'
  },
  insufficient_credits: {
    view: 'paywall',
    actions: ['view_pricing'],
    error_codes: ['INSUFFICIENT_CREDITS'],
    debit: null,
    label: 'No restorations remaining'
  },
  download_expired: {
    view: 'download_error',
    actions: ['request_new_url'],
    error_codes: ['ASSET_EXPIRED'],
    debit: null,
    label: 'Download link expired'
  }
};

export function isFrontendState(value: unknown): value is FrontendState {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(STATES, value);
}

export function initialViewForState(state: FrontendState): ViewKind {
  return STATES[state].view;
}

export function allowedActionsFor(state: FrontendState): ActionKind[] {
  return [...STATES[state].actions];
}

export function errorCodesFor(state: FrontendState): ErrorCode[] {
  const codes = STATES[state].error_codes;
  return codes ? [...codes] : [];
}

export function debitFor(state: FrontendState): DebitOutcome | null {
  return STATES[state].debit === undefined ? null : STATES[state].debit;
}

export function viewLabelFor(state: FrontendState): string {
  return STATES[state].label;
}

export const ALL_STATES: readonly FrontendState[] = Object.freeze(
  Object.keys(STATES) as FrontendState[]
);
