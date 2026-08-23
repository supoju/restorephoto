// Tests for src/lib/state-machine.ts — Upload tool state map.
// Mirrors docs/api/frontend-state-map.json verbatim. Implementations MUST keep these in lockstep.

import { initialViewForState, viewLabelFor, allowedActionsFor, errorCodesFor, debitFor } from '@/lib/state-machine';

describe('frontend state machine', () => {
  test('idle maps to upload view and only allows select_file', () => {
    expect(initialViewForState('idle')).toBe('upload');
    expect(allowedActionsFor('idle')).toEqual(['select_file']);
    expect(debitFor('idle')).toBeNull();
  });

  test('validating maps to upload view and allows no actions', () => {
    expect(initialViewForState('validating')).toBe('upload');
    expect(allowedActionsFor('validating')).toEqual([]);
  });

  test('upload_rejected maps to upload_error view and lists upload error codes', () => {
    expect(initialViewForState('upload_rejected')).toBe('upload_error');
    const codes = errorCodesFor('upload_rejected').sort();
    expect(codes).toEqual(
      ['NO_FACE_DETECTED', 'MODERATION_REJECTED', 'UNSUPPORTED_MEDIA_TYPE', 'UPLOAD_REJECTED', 'UPLOAD_TOO_LARGE'].sort()
    );
    expect(allowedActionsFor('upload_rejected')).toEqual(['select_file']);
    expect(debitFor('upload_rejected')).toBe('zero');
  });

  test('queued and processing map to progress view and only allow poll', () => {
    for (const s of ['queued', 'processing']) {
      expect(initialViewForState(s)).toBe('progress');
      expect(allowedActionsFor(s)).toEqual(['poll']);
    }
  });

  test('succeeded maps to comparison view with compare/download/delete and trial_or_credits_once debit', () => {
    expect(initialViewForState('succeeded')).toBe('comparison');
    expect(allowedActionsFor('succeeded')).toEqual(['compare', 'download', 'delete']);
    expect(debitFor('succeeded')).toBe('trial_or_credits_once');
  });

  test('failed and timed_out use retry+delete and zero debit', () => {
    expect(initialViewForState('failed')).toBe('failure');
    expect(allowedActionsFor('failed').sort()).toEqual(['delete', 'retry']);
    expect(debitFor('failed')).toBe('zero');
    expect(errorCodesFor('failed')).toEqual(['GENERATION_FAILED']);

    expect(initialViewForState('timed_out')).toBe('timeout');
    expect(allowedActionsFor('timed_out').sort()).toEqual(['delete', 'retry']);
    expect(debitFor('timed_out')).toBe('zero');
    expect(errorCodesFor('timed_out')).toEqual(['PROVIDER_TIMEOUT']);
  });

  test('moderation_rejected view is moderation_failure, zero debit, contact/new_upload only', () => {
    expect(initialViewForState('moderation_rejected')).toBe('moderation_failure');
    expect(allowedActionsFor('moderation_rejected').sort()).toEqual(['contact', 'new_upload']);
    expect(debitFor('moderation_rejected')).toBe('zero');
    expect(errorCodesFor('moderation_rejected')).toEqual(['MODERATION_REJECTED']);
  });

  test('blocked_at_output (provider-disabled license gate) is provider_disabled view with honest zero debit', () => {
    expect(initialViewForState('blocked_at_output')).toBe('provider_disabled');
    expect(allowedActionsFor('blocked_at_output').sort()).toEqual(['contact', 'new_upload']);
    expect(debitFor('blocked_at_output')).toBe('zero');
    expect(errorCodesFor('blocked_at_output')).toEqual(['PROVIDER_DISABLED_LICENSE_GATE']);
  });

  test('trial_exhausted is paywall with view_pricing action and TRIAL_EXHAUSTED code', () => {
    expect(initialViewForState('trial_exhausted')).toBe('paywall');
    expect(allowedActionsFor('trial_exhausted')).toEqual(['view_pricing']);
    expect(errorCodesFor('trial_exhausted')).toEqual(['TRIAL_EXHAUSTED']);
    expect(debitFor('trial_exhausted')).toBeNull();
  });

  test('insufficient_credits is paywall with INSUFFICIENT_CREDITS', () => {
    expect(initialViewForState('insufficient_credits')).toBe('paywall');
    expect(allowedActionsFor('insufficient_credits')).toEqual(['view_pricing']);
    expect(errorCodesFor('insufficient_credits')).toEqual(['INSUFFICIENT_CREDITS']);
    expect(debitFor('insufficient_credits')).toBeNull();
  });

  test('download_expired is download_error and only allows request_new_url', () => {
    expect(initialViewForState('download_expired')).toBe('download_error');
    expect(allowedActionsFor('download_expired')).toEqual(['request_new_url']);
    expect(errorCodesFor('download_expired')).toEqual(['ASSET_EXPIRED']);
  });

  test('view labels exist for every state', () => {
    const states = ['idle','validating','upload_rejected','queued','processing','succeeded',
      'failed','timed_out','moderation_rejected','blocked_at_output','trial_exhausted',
      'insufficient_credits','download_expired'];
    for (const s of states) {
      const label = viewLabelFor(s);
      expect(typeof label).toBe('string');
      expect(label.length).toBeGreaterThan(0);
    }
  });
});
