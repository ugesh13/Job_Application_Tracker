import { setRequestHandler } from '@workspace/api-client-react';
import { createDemoApi, type DemoApi } from './api';
import { createMemoryStorage, type KeyValueStorage } from './store';

/** The demo lives under /demo, for example /demo or /demo/insights. */
export const DEMO_BASE = '/demo';

export function isDemoPath(pathname: string): boolean {
  return pathname === DEMO_BASE || pathname.startsWith(`${DEMO_BASE}/`);
}

let api: DemoApi | null = null;

/** localStorage, or an in-memory stand-in when the browser blocks it. */
function browserStorage(): KeyValueStorage {
  try {
    const probe = '__momentum_demo_probe__';
    window.localStorage.setItem(probe, '1');
    window.localStorage.removeItem(probe);
    return window.localStorage;
  } catch {
    return createMemoryStorage();
  }
}

export function isDemoMode(): boolean {
  return typeof window !== 'undefined' && isDemoPath(window.location.pathname);
}

/** Routes every API call to browser storage. Safe to call more than once. */
export function enableDemoMode(): DemoApi {
  if (!api) {
    api = createDemoApi(browserStorage());
    setRequestHandler((url, init) => api!.handle(url, init));
  }
  return api;
}

export function getDemoApi(): DemoApi | null {
  return api;
}
