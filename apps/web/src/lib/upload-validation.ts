// Upload validation. Mirrors docs/api/error-codes.json and the upload_rejected
// state in docs/api/frontend-state-map.json. Pure logic, no React.
//
// Rules:
//   - allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
//   - default max bytes: 8 MiB (Owner-frozen placeholder 8 MiB; visible in UI as
//     the safe-hat helper line that must update once Owner freezes the value)
//   - errors map to stable error codes; debit outcome is always 'zero'

export const MAX_BYTES_DEFAULT = 8 * 1024 * 1024;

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

  if (typeof file === 'undefined' || file === null) {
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
