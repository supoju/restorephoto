// IndexedDB holds the bytes; sessionStorage holds only an opaque tab key.
// Store one photo per tab, only when the user elects to leave for sign-in.
export const PENDING_PHOTO_TTL_MS = 15 * 60_000;
const TAB_KEY = 'restorephoto:pending-home-tab';
const DB_NAME = 'restorephoto-pending-home';
const STORE = 'photos';
const EXPIRY = 'expiresAt';

export interface PendingPhoto { file: File; expiresAt: number }

function tabKey(create = false): string | null {
  const existing = sessionStorage.getItem(TAB_KEY);
  if (existing || !create) return existing;
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  const key = Array.from(bytes, value => value.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem(TAB_KEY, key);
  return key;
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; reject(new Error('Photo storage unavailable')); }, 3000);
    request.onupgradeneeded = () => {
      if (timedOut) { request.transaction?.abort(); return; }
      request.result.createObjectStore(STORE).createIndex(EXPIRY, EXPIRY);
    };
    request.onsuccess = () => {
      clearTimeout(timer);
      if (timedOut) request.result.close();
      else resolve(request.result);
    };
    request.onerror = () => { clearTimeout(timer); reject(new Error('Photo storage unavailable')); };
  });
}

async function transact<T>(run: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await openDatabase();
  try {
    return await new Promise<T>((resolve, reject) => {
      const transaction = db.transaction(STORE, 'readwrite');
      transaction.onabort = () => reject(new Error('Photo storage unavailable'));
      const request = run(transaction.objectStore(STORE));
      transaction.oncomplete = () => resolve(request.result);
    });
  } finally { db.close(); }
}

export async function savePendingPhoto(file: File): Promise<number> {
  const key = tabKey(true)!;
  const expiresAt = Date.now() + PENDING_PHOTO_TTL_MS;
  await transact(store => store.put({ file, expiresAt }, key));
  return expiresAt;
}

export async function loadPendingPhoto(): Promise<PendingPhoto | null> {
  const key = tabKey();
  return transact(store => {
    // Read before sweeping so the originating tab can explain expiry.
    const request = store.get(key ?? '');
    const cursor = store.index(EXPIRY).openCursor(IDBKeyRange.upperBound(Date.now()));
    cursor.onsuccess = () => {
      const current = cursor.result;
      if (current) { current.delete(); current.continue(); }
    };
    return request;
  }).then(record => record ?? null);
}

export async function clearPendingPhoto(): Promise<void> {
  const key = tabKey();
  if (key) await transact(store => store.delete(key));
}
