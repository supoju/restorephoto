import { checkLocalPhoto } from '@/lib/local-photo-check';

// PNG signature and IHDR reach the decoder, but there are no image pixels.
const header = [137,80,78,71,13,10,26,10,0,0,0,13,73,72,68,82,0,0,0,2,0,0,0,3,8,2,0,0,0,0,0,0,0];

 test('a plausible header is not a successful check when the browser decoder rejects it', async () => {
  const bytes = Uint8Array.from(header);
  const file = { type: 'image/png', size: bytes.length, slice: () => ({ arrayBuffer: async () => bytes.buffer }) } as unknown as File;
  const originalCreate = URL.createObjectURL;
  const originalRevoke = URL.revokeObjectURL;
  const originalDecode = Object.getOwnPropertyDescriptor(HTMLImageElement.prototype, 'decode');
  const decode = jest.fn().mockRejectedValue(new DOMException('invalid image', 'EncodingError'));
  URL.createObjectURL = jest.fn(() => 'blob:local-test');
  URL.revokeObjectURL = jest.fn();
  Object.defineProperty(HTMLImageElement.prototype, 'decode', { configurable: true, value: decode });
  try {
    await expect(checkLocalPhoto(file)).rejects.toThrow('could not decode');
    expect(decode).toHaveBeenCalledTimes(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:local-test');
  } finally {
    URL.createObjectURL = originalCreate;
    URL.revokeObjectURL = originalRevoke;
    if (originalDecode) Object.defineProperty(HTMLImageElement.prototype, 'decode', originalDecode);
    else Reflect.deleteProperty(HTMLImageElement.prototype, 'decode');
  }
});
