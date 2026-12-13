// Upload validation. Mirrors docs/api/error-codes.json and the upload_rejected
// state in docs/api/frontend-state-map.json. Pure logic, no React.
//
// Rules:
//   - allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
//   - default max bytes: 20 MB, matching the processing input limit.
//   - decoded dimensions are validated by the Worker, not inferred from bytes.
//   - errors map to stable error codes; debit outcome is always 'zero'

export const MAX_BYTES_DEFAULT = 20_000_000;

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

/** Run after the size and MIME checks. Read and decode locally; never re-encode the original. */
export async function decodePhotoLocally(file: File): Promise<void> {
  const bytes = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  const matches = (offset: number, signature: number[]) => signature.every((byte, i) => bytes[offset + i] === byte);
  const signatureMatches = file.type === 'image/png'
    ? matches(0, [137, 80, 78, 71, 13, 10, 26, 10])
    : file.type === 'image/webp'
    ? matches(0, [82, 73, 70, 70]) && matches(8, [87, 69, 66, 80])
    : (file.type === 'image/jpeg' || file.type === 'image/jpg') && matches(0, [255, 216, 255]);
  if (!signatureMatches) throw new Error('Photo contents do not match its format');
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
    if (!image.naturalWidth || !image.naturalHeight) throw new Error('Missing photo dimensions');
  } finally {
    image.removeAttribute('src');
    URL.revokeObjectURL(url);
  }
}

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
