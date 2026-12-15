import { webcrypto } from 'node:crypto';
import { TextDecoder, TextEncoder } from 'node:util';
import { clearPendingPhoto, pendingPhotoTicket, PHOTO_TTL, readPendingPhoto, savePendingPhoto } from '@/lib/pending-photo';

const rows = new Map<string, any>();
const originals = new Map<string, PropertyDescriptor | undefined>();
function install(name: string, value: unknown) {
  originals.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, value });
}
let abortWrite = false;
beforeAll(() => {
  install('crypto', webcrypto);
  install('TextEncoder', TextEncoder);
  install('TextDecoder', TextDecoder);
  install('indexedDB', { open() {
    const open: any = { result: { close() {}, transaction() {
      const tx: any = { objectStore: () => ({
        put(row: any) { if (!abortWrite) rows.set(row.id, row); return { result: row.id }; },
        get(id: string) { return { result: rows.get(id) }; },
        delete(id: string) { rows.delete(id); return { result: undefined }; }
      }) };
      queueMicrotask(() => abortWrite ? tx.onabort() : tx.oncomplete());
      return tx;
    } } };
    queueMicrotask(() => open.onsuccess());
    return open;
  } });
});
afterAll(() => {
  for (const [name, descriptor] of originals) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
});
afterEach(() => { jest.restoreAllMocks(); sessionStorage.clear(); rows.clear(); abortWrite = false; });
function original(name = 'private.png') {
  const bytes = new Uint8Array([0, 255, 9, 12]);
  const file = new File([bytes], name, { type: 'image/png', lastModified: 123 });
  if (!file.arrayBuffer) Object.defineProperty(file, 'arrayBuffer', { value: async () => bytes.buffer });
  return file;
}
function contents(file: File): Promise<ArrayBuffer> {
  if (file.arrayBuffer) return file.arrayBuffer();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as ArrayBuffer);
    reader.onerror = reject;
    reader.readAsArrayBuffer(file);
  });
}
test.each(['face','old_photo'] as const)('round trips original bytes, metadata and %s without a plaintext photo ticket', async mode => {
  const ticket = await savePendingPhoto(original(), mode);
  expect(JSON.stringify(sessionStorage)).not.toContain('private.png');
  expect(rows.get(ticket.id)).not.toHaveProperty('file');
  const restored = await readPendingPhoto(pendingPhotoTicket()!);
  expect(restored?.mode).toBe(mode);
  expect(restored?.file).toMatchObject({ name: 'private.png', type: 'image/png', lastModified: 123 });
  expect(Array.from(new Uint8Array(await contents(restored!.file)))).toEqual([0,255,9,12]);
});
test('expiry revokes the key and removes the record', async () => {
  const clock = jest.spyOn(Date, 'now').mockReturnValue(1000);
  const ticket = await savePendingPhoto(original(), 'face');
  clock.mockReturnValue(1000 + PHOTO_TTL);
  expect(await readPendingPhoto(ticket)).toBeNull();
  expect(pendingPhotoTicket()).toBeNull();
  expect(rows.size).toBe(0);
});
test('replacement, delayed clear and cancellation cannot revive an old selection', async () => {
  const first = await savePendingPhoto(original(), 'face');
  const second = await savePendingPhoto(original('second.png'), 'old_photo');
  clearPendingPhoto(first);
  expect(await readPendingPhoto(first)).toBeNull();
  expect((await readPendingPhoto(second))?.file.name).toBe('second.png');
  clearPendingPhoto();
  expect(await readPendingPhoto(second)).toBeNull();
  const writing = savePendingPhoto(original(), 'face');
  clearPendingPhoto();
  await expect(writing).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
});
test('damaged ciphertext and malformed tickets are discarded', async () => {
  const ticket = await savePendingPhoto(original(), 'face');
  new Uint8Array(rows.get(ticket.id).data)[0] ^= 1;
  expect(await readPendingPhoto(ticket)).toBeNull();
  expect(pendingPhotoTicket()).toBeNull();
  sessionStorage.setItem('restorephoto:pending:v1', '{');
  expect(pendingPhotoTicket).toThrow();
  expect(pendingPhotoTicket()).toBeNull();
});
test('aborted transaction and blocked tab storage never publish a usable handoff', async () => {
  abortWrite = true;
  await expect(savePendingPhoto(original(), 'face')).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
  abortWrite = false;
  jest.spyOn(Storage.prototype, 'setItem').mockImplementation(() => { throw Error('blocked'); });
  await expect(savePendingPhoto(original(), 'old_photo')).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
  expect(rows.size).toBe(0);
});
