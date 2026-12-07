import { DemoDbState } from './types';

export const DEMO_DB_KEY = 'hbt_demo_db_v1';
export const DEMO_SESSION_KEY = 'hbt_demo_session_v1';
export const DEMO_EVENT_NAME = 'hbt-demo-update';
const IDB_NAME = 'hbt_demo_media';
const IDB_STORE = 'screenshots';

export interface DemoSession {
  userId: string;
  email: string;
}

// Fallback store used in memory if IndexedDB or window.localStorage is unavailable (e.g. Node unit tests).
let memoryDb: DemoDbState | null = null;
let memorySession: DemoSession | null = null;
const memoryMedia = new Map<string, string>();

function isBrowser(): boolean {
  return typeof window !== 'undefined' && typeof window.localStorage !== 'undefined';
}

export function emitDemoStoreChange(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DEMO_EVENT_NAME));
  }
}

export function subscribeDemoStoreChange(listener: () => void): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === DEMO_DB_KEY || ev.key === DEMO_SESSION_KEY || ev.key === null) {
      listener();
    }
  };
  const onLocal = () => listener();
  window.addEventListener('storage', onStorage);
  window.addEventListener(DEMO_EVENT_NAME, onLocal);
  return () => {
    window.removeEventListener('storage', onStorage);
    window.removeEventListener(DEMO_EVENT_NAME, onLocal);
  };
}

export function readStoredDb(): DemoDbState | null {
  if (!isBrowser()) return memoryDb;
  try {
    const raw = window.localStorage.getItem(DEMO_DB_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DemoDbState;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

export function writeStoredDb(state: DemoDbState): void {
  if (!isBrowser()) {
    memoryDb = state;
    return;
  }
  try {
    window.localStorage.setItem(DEMO_DB_KEY, JSON.stringify(state));
    emitDemoStoreChange();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error(
        'Browser storage limit reached. Please remove old screenshots or click Reset Demo Data in Admin Settings.'
      );
    }
    throw new Error('Could not save changes to browser storage.');
  }
}

export function readStoredSession(): DemoSession | null {
  if (!isBrowser()) return memorySession;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as DemoSession;
  } catch {
    return null;
  }
}

export function writeStoredSession(session: DemoSession | null): void {
  if (!isBrowser()) {
    memorySession = session;
    return;
  }
  try {
    if (!session) {
      window.localStorage.removeItem(DEMO_SESSION_KEY);
    } else {
      window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify(session));
    }
    emitDemoStoreChange();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'QuotaExceededError') {
      throw new Error('Browser storage limit reached while updating session.');
    }
    throw new Error('Could not update demo session.');
  }
}

function openMediaDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(IDB_STORE)) {
          db.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

export async function saveMediaDataUrl(key: string, dataUrl: string): Promise<void> {
  memoryMedia.set(key, dataUrl);
  const db = await openMediaDb();
  if (!db) {
    if (isBrowser()) {
      try {
        window.localStorage.setItem(`hbt_media_${key}`, dataUrl);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'QuotaExceededError') {
          throw new Error(
            'Storage quota exceeded while saving payment screenshot. Please Reset Demo Data in Admin Settings or upload a smaller image.'
          );
        }
      }
    }
    return;
  }

  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(dataUrl, key);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(
        new Error(
          'Browser IndexedDB storage failed. Please free space or Reset Demo Data in Admin Settings.'
        )
      );
    };
  });
}

export async function getMediaDataUrl(key: string): Promise<string | null> {
  const mem = memoryMedia.get(key);
  if (mem) return mem;

  const db = await openMediaDb();
  if (db) {
    const val = await new Promise<string | null>((resolve) => {
      try {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => {
          db.close();
          resolve(typeof req.result === 'string' ? req.result : null);
        };
        req.onerror = () => {
          db.close();
          resolve(null);
        };
      } catch {
        db.close();
        resolve(null);
      }
    });
    if (val) {
      memoryMedia.set(key, val);
      return val;
    }
  }

  if (isBrowser()) {
    const ls = window.localStorage.getItem(`hbt_media_${key}`);
    if (ls) return ls;
  }
  return null;
}

export async function clearAllDemoStorage(): Promise<void> {
  memoryDb = null;
  memoryMedia.clear();
  if (isBrowser()) {
    const keysToDelete: string[] = [];
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const k = window.localStorage.key(i);
      if (k && (k === DEMO_DB_KEY || k.startsWith('hbt_media_'))) {
        keysToDelete.push(k);
      }
    }
    for (const k of keysToDelete) {
      window.localStorage.removeItem(k);
    }
  }

  const db = await openMediaDb();
  if (db) {
    await new Promise<void>((resolve) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  }
}
