import { buildSeedState, DEMO_STATE_VERSION, type DemoState } from './seed';

/** The slice of the Storage API the demo uses, so tests can pass an in-memory one. */
export interface KeyValueStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export const DEMO_STORAGE_KEY = 'momentum-demo-v1';

export function createMemoryStorage(): KeyValueStorage {
  const map = new Map<string, string>();
  return {
    getItem: (k) => (map.has(k) ? map.get(k)! : null),
    setItem: (k, v) => void map.set(k, v),
    removeItem: (k) => void map.delete(k),
  };
}

function isDemoState(value: unknown): value is DemoState {
  const v = value as Partial<DemoState> | null;
  return (
    !!v &&
    v.version === DEMO_STATE_VERSION &&
    typeof v.nextId === 'number' &&
    Array.isArray(v.jobs) &&
    Array.isArray(v.skills) &&
    Array.isArray(v.projects) &&
    Array.isArray(v.alerts) &&
    !!v.profile
  );
}

/** Reads the demo data, or seeds it when nothing valid is stored. Never throws. */
export function loadDemoState(storage: KeyValueStorage, now: number = Date.now()): DemoState {
  try {
    const raw = storage.getItem(DEMO_STORAGE_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (isDemoState(parsed)) return parsed;
    }
  } catch {
    // Corrupt or blocked storage: fall through and reseed.
  }
  const fresh = buildSeedState(now);
  saveDemoState(storage, fresh);
  return fresh;
}

/** Saves the demo data. Storage can be full or blocked (private mode), so failures are ignored. */
export function saveDemoState(storage: KeyValueStorage, state: DemoState): void {
  try {
    storage.setItem(DEMO_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Data then lives only until reload; the app keeps working.
  }
}

export function resetDemoState(storage: KeyValueStorage, now: number = Date.now()): DemoState {
  try {
    storage.removeItem(DEMO_STORAGE_KEY);
  } catch {
    // ignore
  }
  return loadDemoState(storage, now);
}
