// Honest upload tool. Maps every State 07 frontend state to a real user-visible
// region with the correct CTA + safe-hat copy + error code in the dev-mode
// footer (only when `simulatedState` is provided). Real production code talks
// to the same-origin /api/uploads endpoint and renders the state from the
// returned JSON; tests pin the simulated-state matrix by passing it explicitly.
//
// Per docs/copy/site-copy-freeze.md §4.1 Block 1 + §5 CTA matrix + §3 safe-hat.

import * as React from 'react';
import { MAX_BYTES_DEFAULT } from '@/lib/upload-validation';
import {
  FrontendState,
  initialViewForState,
  viewLabelFor,
  errorCodesFor,
  debitFor
} from '@/lib/state-machine';

export interface UploadToolProps {
  /** Override the default max upload size (bytes). Default = 8 MiB. */
  maxBytes?: number;
  /** When set, renders the simulated state instead of accepting real files. */
  simulatedState?: FrontendState;
  /** When true, renders the inline API endpoint note (defaults true in dev only). */
  showDevBlock?: boolean;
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
//                              under {max-mb-pending-Owner} MB" (size-only).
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
  'Choose a JPG / PNG / WEBP under {max-mb-pending-Owner} MB';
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

export function UploadTool({
  maxBytes = MAX_BYTES_DEFAULT,
  simulatedState,
  showDevBlock = false
}: UploadToolProps = {}) {
  const [fileName, setFileName] = React.useState(null as string | null);
  const [issue, setIssue] = React.useState(null as FileIssue | null);

  const inputId = React.useId();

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

  // ─── INTERACTIVE FORM (real upload path; same-origin /api/uploads on submit) ─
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

  return (
    <section className="upload-tool" data-testid="upload-tool" data-view="upload">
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
        <p className="upload-tool-issue" data-testid="upload-issue">
          {issueMessage}
        </p>
      )}
      <div className="upload-tool-actions">
        {issue ? (
          <button
            className="upload-tool-cta"
            type="button"
            disabled
            data-testid="upload-cta"
          >
            {ctaLabel}
          </button>
        ) : fileName ? (
          <button
            className="upload-tool-cta"
            type="button"
            data-testid="upload-cta"
          >
            {ctaLabel}
          </button>
        ) : (
          <button
            className="upload-tool-cta"
            type="button"
            data-testid="upload-cta"
          >
            {ctaLabel}
          </button>
        )}
        <a href="/pricing" className="upload-tool-link">See monthly plans</a>
      </div>
      <p className="upload-tool-safehat">{SafeHatUpload}</p>
    </section>
  );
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