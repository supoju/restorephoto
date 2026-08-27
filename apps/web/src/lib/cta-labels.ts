// CTA label matrix. Source of truth: docs/copy/site-copy-freeze.md §5.
// These labels are FROZEN. Don't auto-generate from templates.
// Future-state labels (Sign up to download HD, Choose Starter, etc.) are
// design-source labels only; the runtime flow requires Owner G2 + payment
// activation, neither of which is authorized at Stage 08A.
//
// Stage 12B-R3: `{max-mb-pending-Owner}` resolved to the Owner-bound
// upload commitment `20` (the `MAX_UPLOAD_BYTES = 20 * 1024 * 1024`
// runtime is 20 MiB; the user-facing commitment per Owner direction is
// "20 MB"). See docs/compliance/stage-12b-r3-owner-decision-sync.md.

export interface CtaContext {
  surface: 'home' | 'pricing' | 'contact';
  state:
    | 'idle'
    | 'file_selected_valid'
    | 'file_rejected'
    | 'mid_generation'
    | 'succeeded'
    | 'succeeded_hd_click'
    | 'failed'
    | 'idle_starter'
    | 'idle_standard'
    | 'idle_family'
    | 'idle_annual'
    | 'submitting'
    | 'submitted';
}

const HOME_LABELS: Record<string, string> = {
  idle: 'Try your one-time free preview',
  file_selected_valid: 'Restore this photo',
  file_rejected: 'Choose a JPG / PNG / WEBP under 20 MB',
  mid_generation: 'Restoring…',
  succeeded: 'Compare before / after',
  succeeded_hd_click: 'Sign up to download HD',
  failed: 'Try another photo'
};

const PRICING_LABELS: Record<string, string> = {
  idle_starter: 'Choose Starter',
  idle_standard: 'Choose Standard',
  idle_family: 'Choose Family',
  idle_annual: 'Save 17% with annual',
  failed: 'We could not send that. Please try again or email us.'
};

const CONTACT_LABELS: Record<string, string> = {
  idle: 'Send message',
  submitting: 'Sending…',
  submitted: 'Thanks — we received your message.',
  failed: 'We could not send that. Please try again or email us.'
};

export function labelForCta(ctx: CtaContext): string {
  if (ctx.surface === 'home') {
    return HOME_LABELS[ctx.state] ?? '';
  }
  if (ctx.surface === 'pricing') {
    return PRICING_LABELS[ctx.state] ?? '';
  }
  if (ctx.surface === 'contact') {
    return CONTACT_LABELS[ctx.state] ?? '';
  }
  return '';
}