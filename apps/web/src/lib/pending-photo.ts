// Original bytes stay in IndexedDB. Only the tab that started the handoff
// has the lookup key in sessionStorage; neither goes into the OAuth URL.
const SLOT = 'restorephoto:pending-photo:v1';
const STORE = 'photos';
const TTL = 10 * 60_000;
export const HOME_PHOTO_RETURN = '/#restore-photo';

export type PhotoMode = 'face' | 'old_photo';
export type PhotoTicket = { id: string; expiresAt: number };
type StoredPhoto = PhotoTicket & { file: File; mode: PhotoMode };

export function pendingPhotoTicket(): PhotoTicket | null {
  const raw = sessionStorage.getItem(SLOT);
  if (!raw) return null;
  const ticket = JSON.parse(raw);
  if (!ticket || typeof ticket.id !== 'string' || !Number.isFinite(ticket.expiresAt)) {
    throw new Error('Invalid pending photo ticket');
  }
  return ticket;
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

export async function clearPendingPhoto() {
  // Invalidate the tab's lookup before the first asynchronous operation.
  const raw = sessionStorage.getItem(SLOT);
  sessionStorage.removeItem(SLOT);
  if (!raw) return;
  const ticket = JSON.parse(raw);
  if (typeof ticket?.id === 'string') await transaction(store => store.delete(ticket.id));
}

export async function savePendingPhoto(file: File, mode: PhotoMode) {
  await clearPendingPhoto();
  const record: StoredPhoto = { id: crypto.randomUUID(), expiresAt: Date.now() + TTL, file, mode };
  await transaction(store => {
    pruneExpired(store);
    return store.put(record);
  });
  try {
    sessionStorage.setItem(SLOT, JSON.stringify({ id: record.id, expiresAt: record.expiresAt }));
  } catch (error) {
    await transaction(store => store.delete(record.id)).catch(() => undefined);
    throw error;
  }
}

export async function readPendingPhoto(ticket: PhotoTicket): Promise<StoredPhoto | null> {
  if (ticket.expiresAt <= Date.now()) return null;
  const record = await transaction(store => {
    pruneExpired(store);
    return store.get(ticket.id);
  });
  if (!record) return null;
  if (record.expiresAt !== ticket.expiresAt || !(record.file instanceof File) || !['face', 'old_photo'].includes(record.mode)) {
    throw new Error('Invalid pending photo');
  }
  return record.expiresAt > Date.now() ? record : null;
}
