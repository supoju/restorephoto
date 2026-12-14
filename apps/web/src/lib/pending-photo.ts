import { validateUpload } from './upload-validation';

export const HOME_PHOTO_RETURN = '/#restore-photo';
export const PHOTO_TTL = 10 * 60 * 1000;
const KEY = 'restorephoto:pending:v1';
const STORE = 'photos';
type Mode = 'old_photo' | 'face';
export interface PhotoTicket { id: string; expiresAt: number; key: number[] }
interface StoredPhoto { id: string; expiresAt: number; iv: Uint8Array; data: ArrayBuffer }
let generation = 0;

// Only the current tab holds the decryption key. Abandoned database entries
// contain ciphertext only; sweep them on the next visit as well as on expiry.
function database<T>(work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('restorephoto-handoff', 1);
    let finished = false;
    let transaction: IDBTransaction | undefined;
    const fail = () => {
      finished = true;
      clearTimeout(timer);
      reject(new Error('Browser photo storage unavailable'));
    };
    const timer = setTimeout(() => {
      try { transaction?.abort(); } catch { /* already closed */ }
      fail();
    }, 10000);
    request.onblocked = request.onerror = fail;
    request.onupgradeneeded = () => {
      const store = request.result.createObjectStore(STORE, { keyPath: 'id' });
      store.createIndex('expires', 'expiresAt');
    };
    request.onsuccess = () => {
      const db = request.result;
      if (finished) { db.close(); return; }
      try {
        const tx = transaction = db.transaction(STORE, 'readwrite');
        tx.onabort = tx.onerror = fail;
        const operation = work(tx.objectStore(STORE));
        tx.oncomplete = () => {
          finished = true;
          clearTimeout(timer);
          resolve(operation.result);
        };
      } catch { fail(); } finally { db.close(); }
    };
  });
}

export function sweepPendingPhotos() {
  return database(store => {
    const cursor = store.index('expires').openCursor(IDBKeyRange.upperBound(Date.now()));
    cursor.onsuccess = () => {
      const entry = cursor.result;
      if (entry) { entry.delete(); entry.continue(); }
    };
    return cursor;
  }).catch(() => undefined);
}

function remove(id: string) {
  return database(store => store.delete(id)).catch(() => undefined);
}

export function pendingPhotoTicket(): PhotoTicket | null {
  const raw = sessionStorage.getItem(KEY);
  if (raw === null) return null;
  try {
    const t = JSON.parse(raw) as PhotoTicket;
    if (typeof t.id !== 'string' || !/^[a-f0-9]{32}$/.test(t.id) || !Number.isSafeInteger(t.expiresAt) ||
        t.expiresAt > Date.now() + PHOTO_TTL || !Array.isArray(t.key) || t.key.length !== 32 ||
        !t.key.every(n => Number.isInteger(n) && n >= 0 && n <= 255)) throw new Error();
    return t;
  } catch {
    sessionStorage.removeItem(KEY);
    throw new Error('Invalid photo ticket');
  }
}

// Revoke synchronously, before any asynchronous delete or replacement. A late
// callback may only release its own ticket, never a more recent selection.
export function clearPendingPhoto(expected?: PhotoTicket) {
  const ticket = pendingPhotoTicket();
  if (expected && ticket?.id !== expected.id) return;
  ++generation;
  if (!ticket) return;
  try { sessionStorage.removeItem(KEY); } finally { void remove(ticket.id); }
}

function cryptKey(ticket: PhotoTicket) {
  return crypto.subtle.importKey('raw', new Uint8Array(ticket.key), 'AES-GCM', false, ['encrypt', 'decrypt']);
}

function parameters(ticket: PhotoTicket, iv: Uint8Array) {
  return { name: 'AES-GCM', iv, additionalData: new TextEncoder().encode(`${ticket.id}:${ticket.expiresAt}`) };
}

export async function savePendingPhoto(file: File, mode: Mode): Promise<PhotoTicket> {
  clearPendingPhoto();
  const version = generation;
  if (!validateUpload(file).ok || !file.name || !['face','old_photo'].includes(mode)) throw new Error('Invalid photo');
  const ticket: PhotoTicket = {
    id: Array.from(crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2, '0')).join(''),
    key: Array.from(crypto.getRandomValues(new Uint8Array(32))), expiresAt: Date.now() + PHOTO_TTL
  };
  const iv = crypto.getRandomValues(new Uint8Array(12));
  // Encrypt metadata as well as the exact original bytes, never a canvas export.
  const header = new TextEncoder().encode(JSON.stringify({ name: file.name, type: file.type, lastModified: file.lastModified, mode }));
  const bytes = new Uint8Array(4 + header.length + file.size);
  new DataView(bytes.buffer).setUint32(0, header.length);
  bytes.set(header, 4);
  bytes.set(new Uint8Array(await file.arrayBuffer()), 4 + header.length);
  const data = await crypto.subtle.encrypt(parameters(ticket, iv), await cryptKey(ticket), bytes);
  if (version !== generation) throw new Error('Selection changed');
  try {
    await database(store => store.put({ id: ticket.id, expiresAt: ticket.expiresAt, iv, data }));
    if (version !== generation || Date.now() >= ticket.expiresAt) throw new Error('Selection changed');
    const raw = JSON.stringify(ticket);
    sessionStorage.setItem(KEY, raw);
    if (sessionStorage.getItem(KEY) !== raw) throw new Error('Ticket not saved');
    return ticket;
  } catch (error) {
    void remove(ticket.id);
    throw error;
  }
}

export async function readPendingPhoto(ticket: PhotoTicket): Promise<{ file: File; mode: Mode } | null> {
  const current = () => pendingPhotoTicket()?.id === ticket.id && Date.now() < ticket.expiresAt;
  if (!current()) { clearPendingPhoto(ticket); return null; }
  const row = await database<StoredPhoto | undefined>(store => store.get(ticket.id));
  if (!current()) { clearPendingPhoto(ticket); return null; }
  try {
    if (!row || row.id !== ticket.id || row.expiresAt !== ticket.expiresAt) throw new Error();
    const buffer = await crypto.subtle.decrypt(parameters(ticket, row.iv), await cryptKey(ticket), row.data);
    const length = new DataView(buffer).getUint32(0);
    if (length > 65536 || length + 4 >= buffer.byteLength) throw new Error();
    const meta = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 4, length)));
    if (typeof meta.name !== 'string' || !meta.name || typeof meta.type !== 'string' || !Number.isSafeInteger(meta.lastModified) ||
        (meta.mode !== 'face' && meta.mode !== 'old_photo')) throw new Error();
    const file = new File([buffer.slice(4 + length)], meta.name, { type: meta.type, lastModified: meta.lastModified });
    if (!validateUpload(file).ok || !current()) throw new Error();
    return { file, mode: meta.mode };
  } catch {
    clearPendingPhoto(ticket);
    return null;
  }
}
