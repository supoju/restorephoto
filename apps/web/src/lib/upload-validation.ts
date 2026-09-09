// Upload validation. Mirrors docs/api/error-codes.json and the upload_rejected
// state in docs/api/frontend-state-map.json. Pure logic, no React.
//
// Rules:
//   - allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
//   - default max bytes: 20 MiB, matching Worker MAX_UPLOAD_BYTES.
//   - decoded dimensions are validated by the Worker, not inferred from bytes.
//   - errors map to stable error codes; debit outcome is always 'zero'

export const MAX_BYTES_DEFAULT = 20 * 1024 * 1024;

export const ALLOWED_TYPES: readonly string[] = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp'
];

export type Validated =
  | { ok: true }
  | {
      ok: false;
      errorCode:
        | 'UPLOAD_TOO_LARGE'
        | 'UNSUPPORTED_MEDIA_TYPE'
        | 'UPLOAD_REJECTED';
      retryable: boolean;
      userMessageKey: string;
      debitOutcome: 'zero';
    };

export interface UploadRuleOptions {
  maxBytes?: number;
  allowedTypes?: readonly string[];
}

export function validateUpload(
  file: File,
  options: UploadRuleOptions = {}
): Validated {
  const maxBytes = options.maxBytes ?? MAX_BYTES_DEFAULT;
  const allowed = options.allowedTypes ?? ALLOWED_TYPES;

  if (typeof file === 'undefined' || file === null || file.size === 0) {
    return {
      ok: false,
      errorCode: 'UPLOAD_REJECTED',
      retryable: false,
      userMessageKey: 'error.upload_rejected',
      debitOutcome: 'zero'
    };
  }

  if (file.size > maxBytes) {
    return {
      ok: false,
      errorCode: 'UPLOAD_TOO_LARGE',
      retryable: false,
      userMessageKey: 'error.upload_too_large',
      debitOutcome: 'zero'
    };
  }

  if (!allowed.includes(file.type)) {
    return {
      ok: false,
      errorCode: 'UNSUPPORTED_MEDIA_TYPE',
      retryable: false,
      userMessageKey: 'error.unsupported_media',
      debitOutcome: 'zero'
    };
  }

  return { ok: true };
}
