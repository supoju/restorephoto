import { clearPendingPhoto, pendingPhotoTicket, readPendingPhoto, savePendingPhoto } from '@/lib/pending-photo';

const slot = 'restorephoto:pending-photo:v1';
const records = new Map<string, any>();
const descriptors = new Map<string, PropertyDescriptor | undefined>();
let failWrite = false;
let delayWrite = false;
let finishWrite: (() => void) | undefined;
let sequence = 0;

// Exercise the real ticket and transaction code with a deterministic browser-store fixture.
function install(name: string, value: unknown) {
  descriptors.set(name, Object.getOwnPropertyDescriptor(globalThis, name));
  Object.defineProperty(globalThis, name, { configurable: true, value });
}
function open() {
  const request: any = {};
  Promise.resolve().then(() => {
    request.result = {
      close() {},
      transaction() {
        const tx: any = { abort() { tx.onabort?.(); } };
        const complete = (result: unknown, write = false) => {
          const operation = { result };
          const finish = () => {
            if (write && failWrite) { tx.error = new Error('disk full'); tx.onabort(); }
            else tx.oncomplete();
          };
          if (write && delayWrite) finishWrite = finish;
          else Promise.resolve().then(finish);
          return operation;
        };
        tx.objectStore = () => ({
          index: () => ({ openCursor: (bound: number) => {
            for (const [id, record] of records) if (record.expiresAt <= bound) records.delete(id);
            return {};
          } }),
          put(record: any) {
            if (!failWrite) records.set(record.id, { ...record });
            return complete(record.id, true);
          },
          get(id: string) { return complete(records.get(id)); },
          delete(id: string) { records.delete(id); return complete(undefined); }
        });
        return tx;
      }
    };
    request.onsuccess();
  });
  return request;
}

beforeEach(() => {
  sessionStorage.clear(); records.clear(); failWrite = false; delayWrite = false; finishWrite = undefined;
  jest.spyOn(Date, 'now').mockReturnValue(1_800_000_000_000);
  install('indexedDB', { open });
  install('IDBKeyRange', { upperBound: (time: number) => time });
  install('crypto', { randomUUID: () => `fixture-${++sequence}` });
});
afterEach(() => {
  jest.restoreAllMocks(); sessionStorage.clear();
  for (const [name, descriptor] of descriptors) {
    if (descriptor) Object.defineProperty(globalThis, name, descriptor);
    else Reflect.deleteProperty(globalThis, name);
  }
  descriptors.clear();
});

const photo = (name = 'original.png') => new File([new Uint8Array([137, 80, 78, 71, 0, 255, 13])], name, { type: 'image/png', lastModified: 1234 });
async function bytes(file: File): Promise<number[]> {
  if (typeof file.arrayBuffer === 'function') return Array.from(new Uint8Array(await file.arrayBuffer()));
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(Array.from(new Uint8Array(reader.result as ArrayBuffer)));
    reader.onerror = () => reject(reader.error);
    reader.readAsArrayBuffer(file);
  });
}

test.each(['face', 'old_photo'] as const)('preserves original file bytes and %s mode, with only an opaque ticket in the tab', async mode => {
  const file = photo();
  await savePendingPhoto(file, mode);
  const ticket = pendingPhotoTicket()!;
  expect(ticket.expiresAt).toBe(Date.now() + 600_000);
  expect(Object.keys(JSON.parse(sessionStorage.getItem(slot)!)).sort()).toEqual(['expiresAt', 'id']);
  const restored = await readPendingPhoto(ticket);
  expect(restored?.mode).toBe(mode);
  expect(restored?.file.name).toBe(file.name);
  expect(restored?.file.type).toBe(file.type);
  expect(restored?.file.lastModified).toBe(1234);
  expect(await bytes(restored!.file)).toEqual([137, 80, 78, 71, 0, 255, 13]);
});

test('expiry at the exact deadline removes both the ticket and original', async () => {
  await savePendingPhoto(photo(), 'old_photo');
  const ticket = pendingPhotoTicket()!;
  jest.spyOn(Date, 'now').mockReturnValue(ticket.expiresAt);
  expect(await readPendingPhoto(ticket)).toBeNull();
  expect(pendingPhotoTicket()).toBeNull();
  expect(records.size).toBe(0);
});

test('replacement and clearing invalidate stale readers without deleting a newer ticket', async () => {
  await savePendingPhoto(photo('first.png'), 'face');
  const first = pendingPhotoTicket()!;
  await savePendingPhoto(photo('second.png'), 'old_photo');
  const second = pendingPhotoTicket()!;
  expect(await readPendingPhoto(first)).toBeNull();
  await clearPendingPhoto(first);
  expect((await readPendingPhoto(second))?.file.name).toBe('second.png');
  await clearPendingPhoto();
  expect(await readPendingPhoto(second)).toBeNull();
  expect(records.size).toBe(0);
});

test('clearing during a delayed IndexedDB commit prevents late ticket publication', async () => {
  delayWrite = true;
  const saving = savePendingPhoto(photo(), 'face');
  for (let turn = 0; turn < 20 && !finishWrite; turn++) await Promise.resolve();
  expect(finishWrite).toBeDefined();
  expect(pendingPhotoTicket()).toBeNull();
  await clearPendingPhoto();
  finishWrite!();
  await expect(saving).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
  expect(records.size).toBe(0);
});

test('transaction and tab-storage failures never publish an unusable ticket and allow retry', async () => {
  failWrite = true;
  await expect(savePendingPhoto(photo(), 'face')).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
  failWrite = false;
  const write = jest.spyOn(Storage.prototype, 'setItem').mockImplementationOnce(() => { throw new Error('blocked'); });
  await expect(savePendingPhoto(photo(), 'face')).rejects.toThrow();
  write.mockRestore();
  expect(records.size).toBe(0);
  expect(pendingPhotoTicket()).toBeNull();
  await savePendingPhoto(photo(), 'face');
  expect(pendingPhotoTicket()).not.toBeNull();
});

test('corrupt tickets and records cannot be restored or block a new selection', async () => {
  sessionStorage.setItem(slot, '{');
  expect(() => pendingPhotoTicket()).toThrow();
  expect(sessionStorage.getItem(slot)).toBeNull();
  await savePendingPhoto(photo(), 'face');
  const ticket = pendingPhotoTicket()!;
  records.get(ticket.id).mode = 'invalid';
  await expect(readPendingPhoto(ticket)).rejects.toThrow();
  expect(pendingPhotoTicket()).toBeNull();
  expect(records.size).toBe(0);
  await savePendingPhoto(photo('replacement.png'), 'old_photo');
  expect((await readPendingPhoto(pendingPhotoTicket()!))?.file.name).toBe('replacement.png');
});
