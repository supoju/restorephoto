// Original bytes stay in IndexedDB. Only the tab that started the handoff
// has the lookup key in sessionStorage; neither goes into the OAuth URL.
const SLOT = 'restorephoto:pending-photo:v1';
const STORE = 'photos';
const TTL = 10 * 60_000;
// A clear or replacement must also invalidate a write whose transaction has
// not committed yet. No photo data or identity is placed in the return URL.
let generation = 0;
export const HOME_PHOTO_RETURN = '/#restore-photo';

export function openPhotoSignIn() {
  window.location.assign(`/api/auth/google/begin?return_to=${encodeURIComponent(HOME_PHOTO_RETURN)}`);
}

export type PhotoMode = 'face' | 'old_photo';
export type PhotoTicket = { id: string; expiresAt: number };
type StoredPhoto = PhotoTicket & { file: File; mode: PhotoMode };

export function pendingPhotoTicket(): PhotoTicket | null {
  const raw = sessionStorage.getItem(SLOT);
  if (!raw) return null;
  try {
    const ticket = JSON.parse(raw);
    if (!ticket || typeof ticket.id !== 'string' || !ticket.id || !Number.isSafeInteger(ticket.expiresAt) || ticket.expiresAt > Date.now() + TTL) {
      throw new Error('Invalid pending photo ticket');
    }
    return { id: ticket.id, expiresAt: ticket.expiresAt };
  } catch {
    sessionStorage.removeItem(SLOT);
    throw new Error('Invalid pending photo ticket');
  }
}

export function isCurrentPhotoTicket(ticket: PhotoTicket): boolean {
  const current = pendingPhotoTicket();
  return current?.id === ticket.id && current.expiresAt === ticket.expiresAt;
}

function openPhotos(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('restorephoto-pending-photo', 1);
    let blocked = false;
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('expiresAt', 'expiresAt');
    };
    request.onblocked = () => { blocked = true; reject(new Error('Photo storage is blocked')); };
    request.onerror = () => reject(request.error);
    request.onsuccess = () => { if (blocked) request.result.close(); else resolve(request.result); };
  });
}

async function transaction<T>(work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openPhotos();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      tx.onabort = () => reject(tx.error || new Error('Photo storage transaction failed'));
      try {
        const request = work(tx.objectStore(STORE));
        tx.oncomplete = () => resolve(request.result);
      } catch (error) {
        tx.abort();
        reject(error);
      }
    });
  } finally {
    db.close();
  }
}

// Also removes abandoned files once the browser next opens photo storage.
function pruneExpired(store: IDBObjectStore) {
  const cursor = store.index('expiresAt').openCursor(IDBKeyRange.upperBound(Date.now()));
  cursor.onsuccess = () => {
    const entry = cursor.result;
    if (entry) { entry.delete(); entry.continue(); }
  };
}

export async function clearPendingPhoto(expected?: PhotoTicket) {
  // Invalidate the tab's lookup before the first asynchronous operation.
  // A late recovery must never remove a newer selection.
  if (expected && !isCurrentPhotoTicket(expected)) return;
  ++generation;
  const raw = sessionStorage.getItem(SLOT);
  sessionStorage.removeItem(SLOT);
  if (!raw) return;
  let ticket: Partial<PhotoTicket> | null;
  try { ticket = JSON.parse(raw); } catch { return; }
  const id = ticket?.id;
  if (typeof id === 'string' && id) await transaction(store => store.delete(id));
}

export async function savePendingPhoto(file: File, mode: PhotoMode): Promise<PhotoTicket> {
  const clearing = clearPendingPhoto();
  const version = generation;
  await clearing;
  if (version !== generation) throw new Error('Photo selection changed');
  const record: StoredPhoto = { id: crypto.randomUUID(), expiresAt: Date.now() + TTL, file, mode };
  await transaction(store => {
    pruneExpired(store);
    return store.put(record);
  });
  try {
    if (version !== generation || record.expiresAt <= Date.now()) throw new Error('Photo selection expired or changed');
    const ticket = { id: record.id, expiresAt: record.expiresAt };
    sessionStorage.setItem(SLOT, JSON.stringify(ticket));
    if (!isCurrentPhotoTicket(ticket)) throw new Error('Photo ticket was not saved');
    return ticket;
  } catch (error) {
    try {
      if (isCurrentPhotoTicket(record)) sessionStorage.removeItem(SLOT);
    } catch { /* The original storage error is reported to the caller. */ }
    await transaction(store => store.delete(record.id)).catch(() => undefined);
    throw error;
  }
}

export async function readPendingPhoto(ticket: PhotoTicket): Promise<StoredPhoto | null> {
  if (!isCurrentPhotoTicket(ticket)) return null;
  if (ticket.expiresAt <= Date.now()) {
    await clearPendingPhoto(ticket);
    return null;
  }
  const record = await transaction(store => {
    pruneExpired(store);
    return store.get(ticket.id);
  });
  if (!isCurrentPhotoTicket(ticket)) return null;
  if (!record || ticket.expiresAt <= Date.now()) {
    await clearPendingPhoto(ticket);
    return null;
  }
  if (record.id !== ticket.id || record.expiresAt !== ticket.expiresAt || !(record.file instanceof File) || !['face', 'old_photo'].includes(record.mode)) {
    await clearPendingPhoto(ticket);
    throw new Error('Invalid pending photo');
  }
  return record;
}
