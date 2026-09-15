// Read-only contract: docs/qa/r10-protective-guard.md + Worker default fetch.
import * as React from 'react';
import { FetchLike } from './api-client';

// Deliberately not derived from an API, URL, storage, build environment flag,
// or runtime global. A commercial release needs a separately reviewed change.
// Local browser fixtures replace this module at their isolated esbuild entry;
// this production module must remain fail-closed in every normal client build.
// Owner authorization: docs/control/r12-owner-domain-release.md.
// Runtime safety-status still must explicitly allow each operation.
export const COMMERCIAL_RELEASE_APPROVED = true;
export interface ServiceGuard { checkout_paused: boolean; provider_submit_paused: boolean }
export function parseServiceGuard(body: unknown): ServiceGuard | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.guard_version !== 'r10-protective-v1' || typeof b.checkout_paused !== 'boolean' || typeof b.provider_submit_paused !== 'boolean') return null;
  return { checkout_paused: b.checkout_paused, provider_submit_paused: b.provider_submit_paused };
}
export function useServiceGuard(fetcher?: FetchLike, enabled = true) {
  const [state, setState] = React.useState<{ guard: ServiceGuard | null; loaded: boolean }>({ guard: null, loaded: false });
  React.useEffect(() => {
    if (!enabled) return;
    let active = true;
    const controller = new AbortController();
    const timer = setTimeout(() => { controller.abort(); if (active) setState({ guard: null, loaded: true }); }, 8000);
    const run = async () => {
      try {
        const f = fetcher || globalThis.fetch?.bind(globalThis);
        if (!f) throw Error('No fetch');
        const response = await f('/api/safety-status', { method: 'GET', cache: 'no-store', credentials: 'omit', signal: controller.signal });
        const guard = response.ok ? parseServiceGuard(await response.json()) : null;
        if (active && !controller.signal.aborted) setState({ guard, loaded: true });
      } catch { if (active) setState({ guard: null, loaded: true }); }
      finally { clearTimeout(timer); }
    };
    void run();
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [fetcher, enabled]);
  return state;
}
