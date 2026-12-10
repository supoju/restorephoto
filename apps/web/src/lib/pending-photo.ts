import { generateIdempotencyKey } from './api-client';

export const PENDING_PHOTO_TTL_MS = 10 * 60_000;
export const PHOTO_RETURN_PATH = '/#restore-photo';
const DB = 'restorephoto-home-sign-in-v1';
const STORE = 'pending';
const SLOT = 'restorephoto:home-sign-in:v1';
type Draft = { id: string; file: File; createdAt: number; expiresAt: number };

function openDrafts(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1);
    let abandoned = false;
    request.onblocked = () => { abandoned = true; reject(new Error('Photo storage is blocked')); };
    request.onerror = () => reject(new Error('Photo storage is unavailable'));
    request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: 'id' }).createIndex('expiry', 'expiresAt');
    request.onsuccess = () => {
      const db = request.result;
      if (abandoned) { db.close(); return; }
      db.onversionchange = () => db.close();
      resolve(db);
    };
  });
}

async function update<T>(work: (store: IDBObjectStore, result: (value: T) => void) => void): Promise<T> {
  const db = await openDrafts();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, 'readwrite');
      const store = tx.objectStore(STORE);
      let value: T;
      tx.oncomplete = () => resolve(value);
      tx.onabort = () => reject(new Error('Photo storage could not be updated'));
      // Walk index keys only: never load another tab's photo into this document.
      const expired = store.index('expiry').openKeyCursor(IDBKeyRange.upperBound(Date.now()));
      expired.onsuccess = () => {
        const cursor = expired.result;
        if (cursor) { store.delete(cursor.primaryKey); cursor.continue(); }
      };
      work(store, next => { value = next; });
    });
  } finally { db.close(); }
}

const isId = (id: string | null): id is string => !!id && /^[a-f0-9]{32}$/i.test(id);

/** Store the original only when starting the home tool's OAuth handoff. The lookup key stays in this tab. */
export async function savePendingPhoto(file: File): Promise<void> {
  const previous = sessionStorage.getItem(SLOT);
  const id = generateIdempotencyKey();
  const createdAt = Date.now();
  const draft: Draft = { id, file, createdAt, expiresAt: createdAt + PENDING_PHOTO_TTL_MS };
  await update<void>((store, result) => {
    if (isId(previous)) store.delete(previous);
    store.put(draft);
    result(undefined);
  });
  try { sessionStorage.setItem(SLOT, id); }
  catch (error) {
    await update<void>((store, result) => { store.delete(id); result(undefined); }).catch(() => {});
    throw error;
  }
}

export async function readPendingPhoto(): Promise<{ file: File; expiresAt: number } | 'expired' | null> {
  let id: string | null;
  try { id = sessionStorage.getItem(SLOT); } catch { return null; }
  if (!isId(id)) {
    // Best-effort cleanup of drafts abandoned in other visits or closed tabs.
    void update<void>((_store, result) => result(undefined)).catch(() => {});
    return null;
  }
  const draft = await update<Draft | undefined>((store, result) => {
    const request = store.get(id);
    request.onsuccess = () => result(request.result);
  });
  if (sessionStorage.getItem(SLOT) !== id) return null;
  const now = Date.now();
  if (!draft || !(draft.file instanceof File) || !Number.isSafeInteger(draft.createdAt) ||
      draft.createdAt > now || draft.expiresAt !== draft.createdAt + PENDING_PHOTO_TTL_MS || draft.expiresAt <= now) {
    await clearPendingPhoto();
    return 'expired';
  }
  return { file: draft.file, expiresAt: draft.expiresAt };
}

export async function clearPendingPhoto(): Promise<void> {
  const id = sessionStorage.getItem(SLOT);
  if (!isId(id)) return;
  // Invalidate the tab's lookup even if the browser subsequently refuses the deletion.
  sessionStorage.removeItem(SLOT);
  await update<void>((store, result) => { store.delete(id); result(undefined); });
}
