export const R12_CATALOG_VERSION = 'r12_20260911' as const;
export const R12_SPEC_VERSION = 'r12_pixels_v1' as const;

import { RESTORATION_PLANS as R12_PLANS } from './restoration-plans.generated';
export { R12_PLANS };

export type R12Plan = (typeof R12_PLANS)[number];
export type R12CatalogPlan = {
  plan: R12Plan['slug'];
  amount_cents: 299 | 599 | 999;
  credits: 25 | 60 | 120;
  standard_count: 25 | 60 | 120;
  mode: 'payment' | 'subscription';
};
export type R12Catalog = {
  catalog_version: typeof R12_CATALOG_VERSION;
  spec_version: typeof R12_SPEC_VERSION;
  currency: 'usd';
  plans: R12CatalogPlan[];
  checkout_available: boolean;
  provider_available: boolean;
};

export type R12Quote = { quote_id: string; quote_version: 1; catalog_version: 'r12_20260911' | 'legacy_r11'; spec_version: 'r12_pixels_v1' | 'legacy_preserved'; mode: 'free' | 'paid'; original?: { width: number; height: number }; processing: { width: number; height: number }; expected_output: { width: number; height: number }; normalized_sha256?: string; restoration_type?: 'face' | 'old_photo'; cost_credits: 0 | 1 | 4; standard_equivalent: 0 | 1 | 4; resized: boolean; resize_consent: boolean; created_at?: number; expires_at: number; retention_deadline_at: number };
export type R12Job = { restoration_type?: 'face' | 'old_photo'; cost_credits?: 0 | 1 | 4; job_id: string; state: 'created' | 'upload_validated' | 'queued' | 'processing' | 'succeeded' | 'failed' | 'timed_out' | 'moderation_rejected' | 'blocked_at_output' | 'canceled' | 'deleted' | 'expired' | string; phase: 'waiting' | 'dispatching' | 'restoring' | 'reconciling' | 'complete' | 'terminal'; mode: 'free' | 'paid'; cancelable: boolean; retryable: boolean; result_available: boolean; poll_after_ms: number; error_code: string | null; reservation_state?: 'reserved' | 'unknown' | 'settled' | 'released' | null; debit_outcome?: 'zero' | 'trial_consumed' | 'credits_debited'; retention_deadline_at?: number; waiting_expires_at?: number | null; completed_at?: number | null; reconciliation_required?: boolean };
export type R12FreeQuota = { state: 'eligible' | 'cooldown' | 'held' | 'account_required' | 'legacy_time_unknown' | 'reconciliation_required' | 'risk_blocked'; available: boolean; identity_kind: 'google' | 'legacy_once' | 'anonymous'; next_eligible_at: number | null; daily_state: 'available' | 'capacity_reserved' | 'daily_capacity_exhausted' | 'unavailable'; daily_resets_at: number; held_job_id: string | null };
export type R12Quota = { credits: number; free: R12FreeQuota; balances_by_version: Array<{ catalog_version: 'r12_20260911' | 'legacy_r11'; spendable: number; pack_available: number; subscription_available: number }>; reconciliation_required: boolean };
export function formatUtc(seconds: number | null | undefined): string { return typeof seconds === 'number' ? new Date(seconds * 1000).toLocaleString('en-US') : 'Unavailable'; }
