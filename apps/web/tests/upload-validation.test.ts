// Tests for src/lib/upload-validation.ts
// Verify upload validation matches docs/api/frontend-state-map.json + docs/api/error-codes.json.

import { checkPhoto, validateUpload, MAX_BYTES_DEFAULT, ALLOWED_TYPES } from '@/lib/upload-validation';

function makeFile(name: string, type: string, sizeBytes: number): File {
  // jsdom File constructor signature
  const parts = [new Uint8Array(sizeBytes)];
  return new File(parts, name, { type });
}

describe('local photo check', () => {
  const png = (width: number, height: number, type = 'image/png') => {
    const bytes = new Uint8Array(24);
    bytes.set([137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82]);
    const view = new DataView(bytes.buffer);
    view.setUint32(16,width);
    view.setUint32(20,height);
    const file = new File([bytes],'fixture.png',{type});
    Object.defineProperty(file,'arrayBuffer',{value:async () => bytes.buffer});
    return file;
  };
  test('rejects oversize, mismatched type and excessive header dimensions', async () => {
    await expect(checkPhoto(png(100,100),23)).rejects.toThrow(/byte limit/);
    await expect(checkPhoto(png(100,100,'image/jpeg'))).rejects.toThrow(/matching its format/);
    await expect(checkPhoto(png(10_000,10_000))).rejects.toThrow(/total pixels/);
  });
  test('requires browser decode after header inspection and releases the temporary URL', async () => {
    const create = Object.getOwnPropertyDescriptor(URL,'createObjectURL');
    const revoke = Object.getOwnPropertyDescriptor(URL,'revokeObjectURL');
    const NativeImage = window.Image;
    const release = jest.fn();
    const decode = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error('invalid pixels'));
    Object.defineProperty(URL,'createObjectURL',{configurable:true,value:()=>'blob:fixture'});
    Object.defineProperty(URL,'revokeObjectURL',{configurable:true,value:release});
    window.Image = jest.fn(() => ({decode,naturalWidth:640,naturalHeight:480})) as unknown as typeof Image;
    try {
      await expect(checkPhoto(png(640,480))).resolves.toEqual({width:640,height:480});
      await expect(checkPhoto(png(640,480))).rejects.toThrow(/could not decode/);
      expect(decode).toHaveBeenCalledTimes(2);
      expect(release).toHaveBeenCalledTimes(2);
    } finally {
      window.Image = NativeImage;
      if (create) Object.defineProperty(URL,'createObjectURL',create); else Reflect.deleteProperty(URL,'createObjectURL');
      if (revoke) Object.defineProperty(URL,'revokeObjectURL',revoke); else Reflect.deleteProperty(URL,'revokeObjectURL');
    }
  });
});

describe('validateUpload', () => {
  test('rejects oversize file with UPLOAD_TOO_LARGE', () => {
    const file = makeFile('huge.png', 'image/png', MAX_BYTES_DEFAULT + 1);
    const result = validateUpload(file, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errorCode).toBe('UPLOAD_TOO_LARGE');
      expect(result.retryable).toBe(false);
    }
  });

  test('rejects unsupported MIME type with UNSUPPORTED_MEDIA_TYPE', () => {
    const file = makeFile('doc.pdf', 'application/pdf', 1024);
    const result = validateUpload(file, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.errorCode).toBe('UNSUPPORTED_MEDIA_TYPE');
      expect(result.retryable).toBe(false);
    }
  });

  test('accepts a valid PNG under default limit', () => {
    const file = makeFile('face.png', 'image/png', 100 * 1024);
    const result = validateUpload(file, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
    expect(result.ok).toBe(true);
  });

  test('accepts JPG, JPEG, PNG, WEBP (all allowed formats)', () => {
    const types = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    for (const t of types) {
      const f = makeFile('face.' + t.split('/')[1], t, 1024);
      const r = validateUpload(f, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
      expect(r.ok).toBe(true);
    }
  });

  test('error result provides user_message_key as the safe-hat UI label', () => {
    const file = makeFile('huge.png', 'image/png', MAX_BYTES_DEFAULT + 1);
    const result = validateUpload(file, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
    if (!result.ok) {
      expect(typeof result.userMessageKey).toBe('string');
      expect(result.userMessageKey.length).toBeGreaterThan(0);
    }
  });

  test('error result debit is always zero (never charges for upload validation)', () => {
    const file = makeFile('huge.png', 'image/png', MAX_BYTES_DEFAULT + 1);
    const result = validateUpload(file, { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
    if (!result.ok) {
      expect(result.debitOutcome).toBe('zero');
    }
  });

  test('errors map to the exact codes in docs/api/error-codes.json', () => {
    const cases: Array<[string, string, number, string]> = [
      ['.gif', 'image/gif', 1024, 'UNSUPPORTED_MEDIA_TYPE'],
      ['.pdf', 'application/pdf', 1024, 'UNSUPPORTED_MEDIA_TYPE'],
      ['big.png', 'image/png', MAX_BYTES_DEFAULT + 1, 'UPLOAD_TOO_LARGE'],
      ['big.jpg', 'image/jpeg', MAX_BYTES_DEFAULT + 1, 'UPLOAD_TOO_LARGE'],
    ];
    for (const [name, type, size, expectedCode] of cases) {
      const r = validateUpload(makeFile(name, type, size), { maxBytes: MAX_BYTES_DEFAULT, allowedTypes: ALLOWED_TYPES });
      if (!r.ok) {
        expect(r.errorCode).toBe(expectedCode);
      } else {
        throw new Error(`Expected failure for ${name}`);
      }
    }
  });
});
