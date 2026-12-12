// Upload validation. Mirrors docs/api/error-codes.json and the upload_rejected
// state in docs/api/frontend-state-map.json. Pure logic, no React.
//
// Rules:
//   - allowed MIME types: image/jpeg, image/jpg, image/png, image/webp
//   - default max bytes: 20 MB, matching the processing input limit.
//   - the Worker remains authoritative; the local check also tests actual decoding.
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

export type PhotoDimensions = { width: number; height: number };

function checkSize(width: number, height: number): PhotoDimensions {
  if (!width || !height) throw new Error('This photo has invalid dimensions. Choose another copy.');
  // R12 original-resolution input bounds, not the 4,096 px processing target.
  if (width > 32_768 || height > 32_768 || width * height > 67_108_864) {
    throw new Error('This photo exceeds the input limit of 32,768 pixels per side or 67,108,864 total pixels. Choose a smaller copy.');
  }
  return { width, height };
}

function headerSize(bytes: Uint8Array, type: string): PhotoDimensions {
  const tag = (offset: number) => String.fromCharCode(...bytes.subarray(offset, offset + 4));
  const invalid = () => new Error('This file does not contain a readable image matching its format. Export a new JPG, PNG or WebP copy.');
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  if (type === 'image/png' && bytes.length >= 24 && [137,80,78,71,13,10,26,10].every((v,i) => bytes[i] === v) && tag(12) === 'IHDR') {
    return checkSize(view.getUint32(16), view.getUint32(20));
  }
  if ((type === 'image/jpeg' || type === 'image/jpg') && bytes[0] === 255 && bytes[1] === 216) {
    for (let p = 2; p + 3 < bytes.length;) {
      if (bytes[p++] !== 255) break;
      while (bytes[p] === 255) p++;
      const marker = bytes[p++];
      if (marker === 218 || marker === 217 || p + 2 > bytes.length) break;
      if (marker === 1 || (marker >= 208 && marker <= 215)) continue;
      const size = view.getUint16(p);
      if (size < 2 || p + size > bytes.length) break;
      if ([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(marker) && size >= 8) {
        return checkSize(view.getUint16(p + 5), view.getUint16(p + 3));
      }
      p += size;
    }
  }
  if (type === 'image/webp' && bytes.length >= 20 && tag(0) === 'RIFF' && tag(8) === 'WEBP') {
    const chunkSize = view.getUint32(16, true);
    if (view.getUint32(4, true) + 8 <= bytes.length && 20 + chunkSize <= bytes.length) {
      const chunk = tag(12);
      if (chunk === 'VP8X' && chunkSize >= 10) {
        return checkSize(1 + bytes[24] + (bytes[25] << 8) + (bytes[26] << 16), 1 + bytes[27] + (bytes[28] << 8) + (bytes[29] << 16));
      }
      if (chunk === 'VP8 ' && chunkSize >= 10 && bytes[23] === 157 && bytes[24] === 1 && bytes[25] === 42) {
        return checkSize(view.getUint16(26, true) & 16383, view.getUint16(28, true) & 16383);
      }
      if (chunk === 'VP8L' && chunkSize >= 5 && bytes[20] === 47) {
        const bits = view.getUint32(21, true);
        return checkSize(1 + (bits & 16383), 1 + ((bits >>> 14) & 16383));
      }
    }
  }
  throw invalid();
}

/** Like the local editor, bound the input before using the browser's real decoder. */
export async function checkPhoto(file: File, maxBytes = MAX_BYTES_DEFAULT): Promise<PhotoDimensions> {
  const result = validateUpload(file, { maxBytes });
  if (!result.ok) {
    if (result.errorCode === 'UNSUPPORTED_MEDIA_TYPE') throw new Error('Choose a supported JPG, PNG or WebP photo.');
    if (result.errorCode === 'UPLOAD_TOO_LARGE') throw new Error(`This photo exceeds the ${maxBytes.toLocaleString('en-US')}-byte limit. Choose a smaller copy.`);
    throw new Error('This file is empty. Choose another image.');
  }
  let bytes: ArrayBuffer;
  try { bytes = await file.arrayBuffer(); }
  catch { throw new Error('The browser could not read this file. Choose a copy saved on this device.'); }
  headerSize(new Uint8Array(bytes), file.type);
  const url = URL.createObjectURL(file);
  const image = new Image();
  try {
    image.src = url;
    await image.decode();
  } catch {
    throw new Error('The browser could not decode this photo. It may be damaged; export a new copy and try again.');
  } finally { URL.revokeObjectURL(url); }
  return checkSize(image.naturalWidth, image.naturalHeight);
}
