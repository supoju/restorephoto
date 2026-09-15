// Test-only replacement for @/lib/service-guard. The fixture builder aliases
// this module only while emitting a temporary, localhost-only evidence bundle.
// It is never imported by a route, SSR entry, or normal client bundle.
import * as React from 'react';
import type { FetchLike } from '@/lib/api-client';

export const COMMERCIAL_RELEASE_APPROVED = true;
export interface ServiceGuard { checkout_paused: boolean; provider_submit_paused: boolean }
export function parseServiceGuard(_body: unknown): ServiceGuard | null { return null; }
export function useServiceGuard(_fetcher?: FetchLike, _enabled = true) {
  return React.useMemo(() => ({
    guard: { checkout_paused: false, provider_submit_paused: false },
    loaded: true
  }), []);
}