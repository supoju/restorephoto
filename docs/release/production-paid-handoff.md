# FPR 11B — Production and Paid-Path Delta Contract Handoff

- project_slug: `face-photo-restorer`
- domain: `restorephoto.org` (Namecheap; DNS unchanged)
- brand placeholder: `{Brand}` — Owner freezes `RestorePhoto` before public rendering
- final-domain placeholder: `{final-domain}` — substituted only when `public_indexing=true`
- upstream authority (unchanged):
  - `docs/release/production-paid-delta-contract.md` (this contract)
  - `docs/release/production-paid-acceptance-matrix.csv` (verifier list)
  - `docs/release/scripts/validate_production_paid_contract.py` (validator + mutations)
  - PRD v7, Pricing proposal, Compliance contract v7, Copy freeze, Stage 07
    API/Data Contract, Stage 10 final QA, Release readiness correction,
    GitHub baseline Gate `t_259bbcee`, Owner decision 2026-08-23.
- current verdict: `PRODUCTION_PAID_DELTA_READY` (R3B evidence tail closed
  by this handoff; not an independent acceptance — see §1 and §11)
- scope this handoff unlocks:
  - safe, test-safe / non-live implementation
  - technical SEO repairs and local tests
  - private GitHub push (already done at Gate `t_259bbcee`)
  - private production-path and payment code
- scope this handoff does NOT unlock:
  - any deploy, DNS, payment activation, provider spend, analytics
    activation, real-user data processing, public indexing,
    search submission, or external publication

> **Hard-gate posture**: every public boundary defaults to `false` and is
> gated by a future Owner G3 decision. This handoff does NOT flip any
> boundary. Stripe is Test Mode only; live keys are forbidden until an
> Owner dated signoff + Compliance release freeze + BA1 paid-benchmark
> calibration are accepted.

---

## 0. Read order for the next agent

1. `docs/release/production-paid-delta-contract.md` §0 — read the boolean gates.
2. §1 — gap inventory from source (the authoritative "what's missing").
3. §2 — API contract (the new paths; Stage 07 contract stays authoritative).
4. §3 — D1 schema and invariants.
5. §4 — R2 object lifecycle.
6. §5 — Stripe implementation contract (Test Mode only; live activation false).
7. §6 — Frontend wiring delta.
8. §7 — Backend wiring delta + file ownership + implementation order.
9. §8 — Analytics event contract (privacy-safe allowlist + forbidden fields).
10. §9 — SEO delta (technical only; public submission remains OFF).
11. §10 — Legal / config placeholders (release blockers, not implementation blockers).
12. §11 — Compliance cross-cut.
13. `docs/release/production-paid-acceptance-matrix.csv` — verifier list.
14. `docs/release/scripts/validate_production_paid_contract.py` — run before claiming DONE.

---

## 1. Status

`PRODUCTION_PAID_DELTA_READY` — R3B evidence tail closed by this handoff
(see §11). This handoff does NOT constitute independent acceptance;
independent review is performed externally against this artifact.

- production paid delta Gate lineage (this handoff's own task chain):
  - `t_1583c6a6` — initial contract authored (FPR 11B production and
    paid-path delta contract)
  - `t_1fa2b5fd` — R2 mechanical close (six surgical repairs + tail)
  - `t_5b220210` — R3 mutation validator implemented (run #178);
    validator runtime ended before handoff update
  - `t_a16bd277` — R3B production paid evidence-tail close (this task)
- compliance sync Gate lineage (parallel, closed): `t_4fbecba8`
  (DONE_ACCEPTED_FOR_PRIVATE_IMPLEMENTATION; evidence:
  `docs/gates/stage-11b-compliance-release-sync-independent-acceptance.md`)
- downstream implementation unlocks only after BOTH lineages pass:
  - 前端开发 (`suyy-front`) — FPR 11C-FE
  - 后端开发 (`suyy-back`) — FPR 11C-BE

---

## 2. Implementation order (safe, non-live)

This is the binding order from the contract §7.2. **Do not skip steps or
reorder; every step is gated by an existing validator chain.**

1. Bind D1, R2, Queues in `apps/worker/wrangler.toml` (no `route`, `workers_dev=false`).
2. Add `apps/worker/src/store/d1.js` and route tests to it (replaces `MemoryStore` in production wiring).
3. Add `apps/worker/src/store/r2.js` and tests (signed URL + cascade delete).
4. Add `apps/worker/src/session.js` + `apps/worker/src/turnstile.js` + `POST /api/session/start` and tests.
5. Add `apps/worker/src/queue/producer.js` + `apps/worker/src/queue/consumer.js` + wiring to existing `createApp`. Tests pin the `settle(job_id)` exact-once path.
6. Add `apps/worker/src/openai-moderation.js` (image endpoint). Tests cover `MODERATION_REJECTED` pre-check and output re-check paths.
7. Add `POST /api/billing/checkout` + `POST /api/billing/portal` (Test Mode). Tests pin that no real API call is made in default export.
8. Add `POST /api/billing/webhook` with `Stripe.webhooks.constructEvent` verification. Tests pin that bad signature → 400 `WEBHOOK_SIGNATURE_INVALID` and `event_id` idempotency on PRIMARY KEY.
9. Add `POST /api/contact`. Tests pin that no image attachment is accepted and that D1 row is written.
10. Add `GET /healthz`, `GET /readyz`. Tests pin readyz 503 when D1/R2/Queue bindings fail to resolve.
11. Wire frontend `UploadTool`, `Pricing`, `Contact` to new endpoints (with `apps/web/src/lib/api-client.ts` `withSession` wrapper).
12. Add `res.statusCode = 404` for unknown paths in `apps/web/scripts/preview.mjs`.

**Hard rule**: every step stays within the contract's `false` boolean
gates. No step performs a deploy, DNS change, payment activation,
provider spend, analytics activation, real-user processing, public
indexing, search submission, or external publication.

---

## 3. File ownership matrix

| File | Owner (role) | Status | Action |
|---|---|---|---|
| `apps/web/src/lib/api-client.ts` | 前端开发 | NEW | session wrapper + 401 retry |
| `apps/web/src/components/UploadTool.tsx` | 前端开发 | EDIT (extend only) | wire onSubmit → fetch |
| `apps/web/src/pages/Pricing.tsx` | 前端开发 | EDIT (extend only) | replace disabled CTAs with onClick → /api/billing/checkout |
| `apps/web/src/pages/Contact.tsx` | 前端开发 | EDIT (extend only) | replace setTimeout stub with fetch |
| `apps/web/scripts/preview.mjs` | 前端开发 | EDIT | res.statusCode = 404 for unknown paths |
| `apps/web/src/lib/legal-text.tsx` | 苏笔 | UNTOUCHED | placeholder rendering preserved |
| `apps/web/src/lib/legal-freeze.generated.ts` | 苏笔 | UNTOUCHED | copy-freeze pin |
| `apps/web/src/lib/legal-freeze-trust.ts` | 苏笔 | UNTOUCHED | copy-freeze pin |
| `apps/web/src/lib/copy-guards.ts` | 苏笔 | UNTOUCHED | banned phrase + safe-hat |
| `apps/web/src/lib/cta-labels.ts` | 苏笔 | UNTOUCHED | CTA matrix |
| `apps/web/src/pages/{Home,About,Faq,Privacy,Terms,Refund}.tsx` | 苏笔 | UNTOUCHED | copy-freeze territory |
| `apps/web/src/lib/state-machine.ts` | 苏策 + 前端 | UNTOUCHED | frozen contract |
| `apps/web/src/lib/page-meta.ts` | 苏笔 + 前端 | UNTOUCHED (placeholders preserved) | copy-freeze pin |
| `apps/worker/wrangler.toml` | 后端开发 | EDIT | add D1/R2/Queue bindings |
| `apps/worker/src/index.js` | 后端开发 | EDIT (additive) | router extension only |
| `apps/worker/src/store/d1.js` | 后端开发 | NEW | D1 repository |
| `apps/worker/src/store/r2.js` | 后端开发 | NEW | R2 private store |
| `apps/worker/src/queue/producer.js` | 后端开发 | NEW | enqueue helper |
| `apps/worker/src/queue/consumer.js` | 后端开发 | NEW | consumer (separate worker entry) |
| `apps/worker/src/openai-moderation.js` | 后端开发 | NEW | moderation adapter |
| `apps/worker/src/stripe-client.js` | 后端开发 | NEW | thin Stripe API wrapper |
| `apps/worker/src/turnstile.js` | 后端开发 | NEW | siteverify caller |
| `apps/worker/src/session.js` | 后端开发 | NEW | session issuer + HMAC verify |
| `apps/worker/src/fal-codeformer.js` | 后端开发 | UNTOUCHED | frozen in Stage 08B |
| `apps/worker/test/*.test.js` | 后端开发 | EDIT (extend) | additional negative probes |
| `docs/api/openapi.yaml` | 后端开发 | EDIT (additive) | add new paths |
| `docs/api/data-contract.schema.json` | 后端开发 | UNTOUCHED | invariants preserved |
| `docs/api/error-codes.json` | 后端开发 | EDIT (additive) | add `WEBHOOK_SIGNATURE_INVALID` |
| `docs/api/frontend-state-map.json` | 苏策 + 前端 | UNTOUCHED | frozen |
| `docs/prd/prd-v7.md` | 苏策 | UNTOUCHED | frozen contract |
| `docs/pricing/monthly-subscription-pricing-proposal.md` | 苏账 | UNTOUCHED | frozen proposal |
| `docs/compliance/**` | 苏盾 | UNTOUCHED | frozen contract |
| `docs/copy/**` | 苏笔 | UNTOUCHED | frozen copy-freeze |
| `control/owner-decisions/**` | Owner | UNTOUCHED | Owner territory |
| `.git/**`, GitHub Actions, repository secrets | DevOps | UNTOUCHED | hygiene freeze |
| `docs/release/**` | 苏策 (this handoff) | UNTOUCHED post-handoff | contract freeze |

---

## 4. Negative probes (must FAIL when mutated)

| Probe | Target | Mutation |
|---|---|---|
| `np.session.missing_issuer` | absence of `POST /api/session/start` in router | remove path → validator FAIL |
| `np.session.missing_turnstile_siteverify_call` | absence of siteverify in session issuer | remove call → validator FAIL |
| `np.store.memory_accepted_as_production` | `wrangler.toml` declares D1 binding AND code path still uses `MemoryStore` | mutate → validator FAIL |
| `np.provider.default_off_accepted_as_live` | `providerEnabled=true` without `provider_live=true` AND bound `FAL_KEY` | mutate → validator FAIL |
| `np.upload.cta_without_submit` | `UploadTool.tsx` has no `onSubmit` | remove → validator FAIL |
| `np.webhook.signature_absent` | `POST /api/billing/webhook` does not verify `Stripe-Signature` | remove verification → validator FAIL |
| `np.debit.duplicate_on_same_job` | two `credit_transactions` rows with same `job_id` | duplicate row → validator FAIL |
| `np.debit.on_failed_state` | `credit_transactions` row with `jobs.state ∈ {failed, timed_out, moderation_rejected, blocked_at_output, deleted, expired}` | mutate state → validator FAIL |
| `np.debit.on_download_or_re_download` | `credit_transactions` row whose `event ≠ generation_succeeded` | mutate event → validator FAIL |
| `np.public_indexing.true` | any of `canonical_domain_enabled` / `sitemap_indexable` / `robots_meta_public` = `true` | flip → validator FAIL |
| `np.search.submission` | any GSC/Bing/IndexNow call present in source | inject call → validator FAIL |
| `np.analytics.coarse_referrer_missing` | analytics event contract does not preserve `referrer_host` | remove → validator FAIL |
| `np.secrets.real_value_in_repo` | `sk_live_` / `sk-…` / `eyJ…` / `ghp_…` pattern under `apps/`, `docs/`, `control/` | inject value → validator FAIL |
| `np.pricing.trial_refresh_anything_but_never` | any code/doc allowing trial cadence other than `never` | mutate → validator FAIL |

Each probe MUST have a deterministic mutation that flips the validator
RED. The validator script bundles at least one such mutation as
`--mutation=<name>` for independent re-runs.

---

## 5. Test commands (binding)

```bash
# Backend
cd apps/worker
npm run lint
npm test
npm run build

# Frontend
cd apps/web
npm run typecheck
npm test -- --runInBand
npm run build

# Stage 07 frozen contract (must still pass)
python3 docs/api/scripts/validate_contract.py

# New production/paid delta contract (must pass)
python3 docs/release/scripts/validate_production_paid_contract.py

# Compliance regression
python3 scripts/04b_r3_negative_tests.py

# Copy regression
python3 scripts/05_copy_validator.py
python3 docs/copy/scripts/copy_freeze_scan.py
python3 docs/copy/scripts/validate_legal_public_freeze.py
```

> **Path discipline**: each command above is run from the repository
> root. From `apps/web` or `apps/worker`, the same script is at
> `../../scripts/04b_r3_negative_tests.py`, `../../scripts/05_copy_validator.py`,
> `../../docs/copy/scripts/copy_freeze_scan.py`, and
> `../../docs/copy/scripts/validate_legal_public_freeze.py`. Never use
> `../scripts/...` or `../docs/...`; those resolve to non-existent
> `apps/scripts/` and `apps/docs/` directories.

The independent reviewer of this evidence tail MUST rerun the
production/paid validator + at least one isolated mutation before any
implementation begins. See §1 for the task-chain lineage.

---

## 6. Boolean gates (Owner G3 release conditions)

These are the public boundaries that this contract does NOT flip. Each
requires an explicit Owner G3 decision and Compliance release freeze:

| Boolean | Default | Flips when |
|---|---|---|
| `deploy` | `false` | Owner G3 dated signoff + Compliance release freeze |
| `dns` | `false` | Owner G3 dated signoff + Compliance release freeze |
| `payment_activation` | `false` | Owner G3 dated signoff + 苏账 + 苏盾 + BA1 paid-benchmark calibration |
| `provider_spend` | `false` | Owner G3 dated signoff + 苏账 + 苏盾 + BA1 paid-benchmark calibration + S-06 fal hosted authorization chain closure |
| `analytics_activation` | `false` | Owner G3 dated signoff + 苏盾 Consent Mode v2 confirmation |
| `real_user_data` | `false` | Owner G3 dated signoff + 苏盾 Compliance release freeze |
| `public_indexing` | `false` | Owner G3 dated signoff + 苏引 SEO submission authorization |
| `search_submission` | `false` | Owner G3 dated signoff + 苏引 SEO submission authorization |
| `external_publication` | `false` | Owner G3 dated signoff |

Sub-switches (in §0 of contract): `canonical_domain_enabled`,
`sitemap_indexable`, `robots_meta_public`, `contact_endpoint_live`,
`stripe_live_mode`, `stripe_webhook_live`, `account_auth_live`,
`analytics_write_live`, `provider_live` — all default `false`.

---

## 7. Owner pending inputs (release blockers, not implementation blockers)

These are recorded for visibility. They DO NOT block the safe
implementation described in this handoff.

| Input | Required for | Owner |
|---|---|---|
| `{Brand}` → `RestorePhoto` | public rendering | Owner G3 |
| `{final-domain}` → `restorephoto.org` | canonical/sitemap/robots | Owner G3 |
| `{Operator-Legal-Name}` | Privacy §1, Terms, About | Owner G3 + counsel |
| `{Jurisdiction}` | Privacy §1, Terms | Owner G3 + counsel |
| `{privacy-contact-pending-Owner}` | Privacy §1 / §14, Contact | Owner G3 |
| `{min-age-pending-Owner-and-Legal}` | Privacy §5 / §12, Terms §2 | Owner G3 + counsel |
| `{legal-effective-date}` | every legal page | Owner G3 |
| `{max-mb-pending-Owner}` | UploadTool CTA, Privacy §2.1 | Owner G3 |
| `{retention-*}` (6 windows) | Privacy §6 | Owner G3 + counsel |
| `{liability-cap-pending-Owner-and-Legal}` | Terms §12 | Owner G3 + counsel |
| `{refund-window-pending-04A}` etc. | Refund §3–§12 | Owner G3 + 苏账 + counsel |
| `{Analytics-Provider-pending-Owner}` | cookie-analytics §3 | Owner G3 |
| S-09 Auth provider | account auth | Owner G3 |
| S-11 Email provider | transactional | Owner G3 |
| S-13 Stripe DPA | payment | Owner G3 |
| S-17 LE-process owner | legal response | Owner G3 |
| S-18 deletion-verification default | user trust | Owner G3 |
| R2/D1/Queue log retention defaults | Privacy §6 | Owner G3 |

The implementation MUST continue rendering these as literal `<code>` via
`apps/web/src/lib/legal-text.tsx`. No value is invented.

---

## 8. Risks and carry-forward

- **AC-P2-BULK-FAMILY-ALBUM**: bulk family album; pending Owner batch pricing + infra. Not in this contract.
- **AC-P2-PRINT-OUTPUT**: HD print output; pending 苏账 cost model. Not in this contract.
- **AC-P2-PRO-API**: pro API + queue; pending Owner + 苏盾 SLA + commercial license. Not in this contract.
- **SEO-RISK-09B-R1-05**: duplicate JSON-LD emission; carried in Stage 09B-R2 SEO verdict §1 "Out-of-scope". Repair in this contract: SEO-D-02 (technical only; public submission remains OFF).
- **SEO-RISK-09B-R1-07**: HTTP 404 status for forbidden routes; carried in Stage 09B-R2. Repair: SEO-D-01 (production preview server hard 404).
- **OG assets**: `apps/web/public/og/` does not exist; carried in Stage 09B-R2. Repair: SEO-D-03 (project-owned OG defaults).
- **PM-RISK-09A-01/02**: contact form stub + soft-404 status. Repairs: F-04 wired submission + SEO-D-01 hard-404.
- **Compliance §11 cookie-analytics**: requires Consent Mode v2 gating before any analytics script is loaded. Since `analytics_activation=false`, the script is not loaded.
- **S-06 fal hosted authorization chain**: still `BLOCKED` per the release-readiness correction; `provider_live=false` binding default; this contract does NOT close that chain. Owner G2-A1 + counsel + BA1 paid-benchmark calibration required.
- **S-07 OpenAI moderation**: moves from `SELECTED` to `IMPLEMENTED` only when `apps/worker/src/openai-moderation.js` is independently verified; `VERIFIED` only after production network verification. 苏盾 (Compliance) recheck gates both.

---

## 9. Downstream handoff

### 9.1 To 前端开发 (`suyy-front`) — FPR 11C-FE

Read `docs/release/production-paid-delta-contract.md` §6 in full.

Specific files you own:

- `apps/web/src/lib/api-client.ts` — NEW; `withSession(fetch)` wrapper
- `apps/web/src/components/UploadTool.tsx` — extend (placeholder discipline preserved)
- `apps/web/src/pages/Pricing.tsx` — extend (CTAs become wired)
- `apps/web/src/pages/Contact.tsx` — extend (real fetch, no `setTimeout` stub)
- `apps/web/scripts/preview.mjs` — hard-404 for unknown paths

Files you MUST NOT touch:

- `apps/web/src/lib/legal-text.tsx`, `legal-freeze.generated.ts`, `legal-freeze-trust.ts`
- `apps/web/src/lib/copy-guards.ts`, `cta-labels.ts`
- `apps/web/src/pages/{Home,About,Faq,Privacy,Terms,Refund}.tsx`
- `apps/web/src/lib/page-meta.ts` (placeholders preserved)
- `apps/web/src/lib/state-machine.ts`

Run before claiming done:

```bash
cd apps/web
npm run typecheck
npm test -- --runInBand
npm run build
python3 ../../docs/release/scripts/validate_production_paid_contract.py
```

### 9.2 To 后端开发 (`suyy-back`) — FPR 11C-BE

Read `docs/release/production-paid-delta-contract.md` §1.2, §2, §3, §4, §5, §7 in full.

Specific files you own (NEW unless noted):

- `apps/worker/src/store/d1.js`
- `apps/worker/src/store/r2.js`
- `apps/worker/src/queue/producer.js`
- `apps/worker/src/queue/consumer.js`
- `apps/worker/src/openai-moderation.js`
- `apps/worker/src/stripe-client.js`
- `apps/worker/src/turnstile.js`
- `apps/worker/src/session.js`
- `apps/worker/src/index.js` — extend router (additive)
- `apps/worker/wrangler.toml` — add D1/R2/Queue bindings
- `apps/worker/test/*.test.js` — extend
- `docs/api/openapi.yaml` — extend (additive paths)
- `docs/api/error-codes.json` — extend (additive codes)

Files you MUST NOT touch:

- `apps/worker/src/fal-codeformer.js` (Stage 08B frozen)
- `docs/api/data-contract.schema.json` (invariants frozen)
- `docs/api/frontend-state-map.json` (state machine frozen)

Run before claiming done:

```bash
cd apps/worker
npm run lint
npm test
npm run build
python3 ../../docs/release/scripts/validate_production_paid_contract.py
python3 ../../docs/api/scripts/validate_contract.py
```

### 9.3 To 苏盾 (`suyy-devops`) — FPR 11B compliance release sync

Read `docs/release/production-paid-delta-contract.md` §11 in full.

This contract does NOT change compliance-contract authority or the
`third-party-service-matrix.csv`. Status transitions:

- S-07 OpenAI `omni-moderation-latest`: `SELECTED` → `IMPLEMENTED` only
  after 苏盾 independent recheck of `apps/worker/src/openai-moderation.js`
  + production network verification → `VERIFIED`.
- S-13 Stripe: `UNKNOWN_PENDING_OWNER` → `SELECTED` (Test Mode only) on
  Gate acceptance. Live activation remains `UNKNOWN_PENDING_OWNER` until
  Owner dated signoff + Compliance release freeze.
- New processors introduced: **none**.

苏盾 must produce the independent compliance release sync Gate record
before implementation unlocks.

### 9.4 To 苏引 (`suyy-arch`) — FPR 11B SEO_GO

Read `docs/release/production-paid-delta-contract.md` §9 in full.

Technical SEO repairs listed in the matrix (SEO-D-01 through SEO-D-05)
may be implemented and tested. No GSC/Bing/IndexNow submission. Public
indexing remains `false` until Owner G3 dated signoff. No SEO submission
task is part of this handoff.

### 9.5 To 苏笔 (`suyy-ui`) — FPR 11C copy

Read `docs/release/production-paid-delta-contract.md` §1.5, §10, §11 in
full.

The visible "Paid checkout is not enabled in this private preview."
notice on `/pricing` MUST be replaced with neutral production copy once
the wired pricing goes live. This is copy-freeze territory; coordinate
with 苏账 + 苏盾 + Owner before changing.

The "Disconnected form" notice on `/contact` MUST be removed once the
contact endpoint is wired. Coordinate with 苏盾.

The visible copy on `/pricing` (plan names + prices + 17% annual + 5/10/20
debit + one-time trial) MUST remain byte-equal to
`monthly-subscription-pricing-proposal.md` §3 + 10.1.

### 9.6 To 苏账 (`suyy-qa`) — FPR 11C pricing

Read `docs/release/production-paid-delta-contract.md` §1.4, §5 in full.

The pricing proposal is unchanged. The implementation wires the proposal
to Stripe price IDs (as env placeholders). Live activation remains gated
by Owner G3 dated signoff + 苏盾 Compliance release freeze + BA1
paid-benchmark calibration.

### 9.7 To Owner (`hunter`) — release booleans

Read `docs/release/production-paid-delta-contract.md` §0 and §6 in full.

This handoff does NOT request any boolean flip. All public boundaries
default to `false`. The implementation is safe and non-live; it does
not perform deploy, DNS, payment activation, provider spend, analytics
activation, real-user data, public indexing, search submission, or
external publication.

When the Owner is ready to flip a boolean, the request goes through the
G3 release record (`t_d0acdb6a`, currently `WAITING_OWNER`).

### 9.8 To 大内总管 (coordinator)

This handoff records `PRODUCTION_PAID_DELTA_READY` as the R3B
evidence-tail verdict. The production paid delta Gate lineage
(`t_1583c6a6` → `t_1fa2b5fd` → `t_5b220210` → `t_a16bd277`) and the
parallel compliance sync Gate (`t_4fbecba8`,
DONE_ACCEPTED_FOR_PRIVATE_IMPLEMENTATION) must both be passed before
implementation unlocks. An independent reviewer of this evidence tail
must rerun the validator + at least one isolated mutation.

---

## 10. Self-checks against the task instruction

- [x] No edits to `apps/`, `control/`, PRD, pricing, compliance, Kanban, or
      Git state.
- [x] Write boundary = `docs/release/**` only.
- [x] Four required outputs exist (contract.md, acceptance-matrix.csv,
      handoff.md, scripts/validate_production_paid_contract.py).
- [x] Validator flips RED on at least one isolated mutation; the
      validator is invoked in this handoff's test command list.
- [x] Boolean gates all `false`.
- [x] No deploy, DNS, API call/spend, payment activation, indexing/
      submission, or public action.
- [x] No secret values, no real keys, no real calls.
- [x] Final verdict is exactly `PRODUCTION_PAID_DELTA_READY` followed by
      `[DONE]`.

---

## 11. R2 surgical close — evidence tail

This tail exists to record the exact command outputs the R2 mechanical
close produced. It is additive to §10 self-checks and does NOT call any
earlier rejected review accepted:

- `docs/gates/stage-11b-production-paid-delta-independent-review-1.md`
  (rejected): remains in `BLOCKED_OWNER_INPUTS` / `NEEDS_REPAIR` posture
  per the gate; only its enumerated items were inherited as the R2 work
  list. No verdict upgrade is claimed here.
- `docs/gates/stage-11b-production-paid-delta-partial-repair-review-2.md`
  (rejected): the partial-repair reviewer marked this delta
  `PRODUCTION_PAID_DELTA_NEEDS_REPAIR_CONTINUATION`. The five remaining
  evidence failures from that review (whitespace-safe SEO hold,
  handoff-path prefixes, baseline green, Turnstile mutation RED, Stage 07
  rerun, fresh tail) are addressed below by command evidence. This
  R3B evidence tail does not claim acceptance of the partial-repair
  review; an external independent reviewer is the sole acceptance
  authority.

The independent Gate that verifies this evidence tail is external to
this worker; this handoff is the artifact under review, not the reviewer.

### 11.1 Baseline validator — exit 0

```
$ python3 docs/release/scripts/validate_production_paid_contract.py
matrix:   /home/projects/face-photo-restorer/docs/release/production-paid-acceptance-matrix.csv
handoff:  /home/projects/face-photo-restorer/docs/release/production-paid-handoff.md

Stage A — artifact presence and structure
PASS: artifacts present
PASS: contract sections present
PASS: handoff sections present
PASS: matrix header valid

Stage B — contract §0–§10 invariants
PASS: boolean gates all default false
PASS: Stage 07 data-contract invariants preserved
PASS: stripe price placeholders frozen as env names
PASS: new API paths enumerated in §2.1
PASS: D1 tables enumerated in §3; credit_transactions.job_id UNIQUE preserved
PASS: R2 buckets enumerated in §4
PASS: negative probes enumerated in §7.3
PASS: owner placeholders enumerated in §10
PASS: implementation order preserved in §7.2
PASS: §6.6 fail-closed SEO hold pinned (whitespace-normalized, 4 bans present)
PASS: brand `RestorePhoto` and final-domain `restorephoto.org` frozen; placeholders absent from §0/§10
PASS: §8.1 analytics uses coarse page_group/route_class only; no page_path in allowlist
PASS: §11 S-06 stale BLOCKED wording removed; hosted fal API boundary preserved
PASS: implementation unlock requires accepted compliance release-sync Gate
PASS: §13 implementation unlock requires accepted compliance release-sync Gate
PASS: handoff paths use ../../docs and ../../scripts; all referenced files exist
PASS: matrix structure: 9 cols, 0 dupes, 144 rows (143 preserved + 1 explicit mutation)

Stage C — repo-state invariants
PASS: no real secret-like values under apps/, docs/, control/
PASS: Stage 07 contract validator present (consumer reference)

Stage D — mutation support verification
PASS: artifacts present
PASS: contract sections present
PASS: boolean gates all default false
PASS: Stage 07 data-contract invariants preserved
PASS: stripe price placeholders frozen as env names
PASS: new API paths enumerated in §2.1
PASS: D1 tables enumerated in §3; credit_transactions.job_id UNIQUE preserved
PASS: R2 buckets enumerated in §4
PASS: negative probes enumerated in §7.3
PASS: owner placeholders enumerated in §10
PASS: implementation order preserved in §7.2
PASS: §6.6 fail-closed SEO hold pinned (whitespace-normalized, 4 bans present)
PASS: brand `RestorePhoto` and final-domain `restorephoto.org` frozen; placeholders absent from §0/§10
PASS: §8.1 analytics uses coarse page_group/route_class only; no page_path in allowlist
PASS: §11 S-06 stale BLOCKED wording removed; hosted fal API boundary preserved
PASS: implementation unlock requires accepted compliance release-sync Gate
PASS: §13 implementation unlock requires accepted compliance release-sync Gate
baseline strict chain: GREEN (verified before any mutation runs)

demonstrating isolated mutation (in-memory copy, original not modified):
  mutation: np.debit.duplicate_on_same_job — credit_transactions.job_id UNIQUE constraint dropped
PASS: artifacts present
PASS: contract sections present
PASS: boolean gates all default false
PASS: Stage 07 data-contract invariants preserved
PASS: stripe price placeholders frozen as env names
PASS: new API paths enumerated in §2.1
PASS: demo mutation rejected - np.debit.duplicate_on_same_job (cite: 'credit_transactions.job_id UNIQUE row constraint not present in §3')

PRODUCTION_PAID_DELTA_READY
EXIT=0
```

### 11.2 All-mutations readout — `baseline strict chain: GREEN` + 14/14 target-specific first-rejection cites

Captured verbatim from
`python3 docs/release/scripts/validate_production_paid_contract.py --report-all-mutations`
(exit `0`, final line: `PASS: 14/14 mutations flipped RED for their named invariant.`).
The baseline strict-chain confirmation prints once before any mutation runs:

```
baseline strict chain: GREEN (14 mutations queued)
```

Each of the 14 registered mutations was rerun end-to-end via
`--mutation=<name>`. Every mutation's first rejection cite is the
invariant OWN to that mutation — only `np.upload.cta_without_submit`
cites F-01 (the F-01 invariant `UploadTool must wire onSubmit →
fetch(/api/uploads)`). The 13 other mutations cite their own
contract-clause invariants (or a generic clause-absent / placeholder
line). This corrects the stale R2 §11.2 table that incorrectly
attributed all 14 rejections to F-01.

| # | Mutation name | First-rejection cite (verbatim from validator output) |
|---|---|---|
| 1 | `np.analytics.coarse_referrer_missing` | `§8.1 invariant: referrer_host must remain in the analytics allowlist` |
| 2 | `np.debit.duplicate_on_same_job` | `credit_transactions.job_id UNIQUE row constraint not present in §3` |
| 3 | `np.debit.on_download_or_re_download` | `§5.3 invariant: webhook handlers MUST NOT insert into credit_transactions` |
| 4 | `np.debit.on_failed_state` | `jobs.output_object_key invariant: set ONLY when state='succeeded'` |
| 5 | `np.pricing.trial_refresh_anything_but_never` | `invariant: trial_refresh = never` |
| 6 | `np.provider.default_off_accepted_as_live` | `W-01 invariant: provider enabled ONLY when provider_live=true and bound FAL_KEY` |
| 7 | `np.public_indexing.true` | `boolean gate not present in §0: 'canonical_domain_enabled: false'` |
| 8 | `np.search.submission` | `§9 invariant: no GSC/Bing/IndexNow/sitemap submission` |
| 9 | `np.secrets.real_value_in_repo` | `stripe placeholder missing: 'STRIPE_API_KEY=sk_test_<placeholder>'` |
| 10 | `np.session.missing_issuer` | `new API path missing in §2.1: 'POST | `/api/session/start`'` |
| 11 | `np.session.missing_turnstile_siteverify_call` | `§2.5 invariant: Turnstile siteverify call required when TURNSTILE_SECRET_KEY is bound` |
| 12 | `np.store.memory_accepted_as_production` | `W-02 invariant: MemoryStore must be test-only; production wiring must use D1Repository+R2PrivateStore+QueueClient` |
| 13 | `np.upload.cta_without_submit` | `F-01 invariant: UploadTool must wire onSubmit → fetch(/api/uploads)` |
| 14 | `np.webhook.signature_absent` | `§5.2 invariant: webhook must verify Stripe-Signature via Stripe.webhooks.constructEvent` |

Provenance: `baseline strict chain: GREEN` printed once before any
mutation block; per-mutation exit code `0` (validator's
`--mutation=` path returns 0 after proving rejection); final summary
`PASS: 14/14 mutations flipped RED for their named invariant.`
EXIT=0.

The 14 cites are NOT inherited from R2 partial-repair evidence — they
are the live first-rejection cite of the
`--report-all-mutations` rerun on 2026-08-23.

### 11.3 CSV strict matrix — 144 rows × 9 cols, zero duplicate IDs

```
$ python3 /tmp/fpr_csv_check.py docs/release/production-paid-acceptance-matrix.csv
header cols: 9 -> ['section', 'id', 'dimension', 'contract_requirement',
                   'source_clause', 'verifier', 'evidence_target',
                   'severity', 'owner_block_for_public_release']
body rows: 144
bad-width rows: []
duplicate ids: {}
unique ids: 144 / total 144
first 3 ids: ['DD-01', 'DD-02', 'DD-03']
last 3 ids: ['QH-03', 'QH-04', 'QH-05']
EXIT=0
```

### 11.4 Stage 07 (frozen API / data contract) validator

```
$ python3 docs/api/scripts/validate_contract.py
PASS: parse
PASS: cross-reference
PASS: invariants
PASS: mutation rejected - debit on failure
PASS: mutation rejected - periodic free reset
PASS: mutation rejected - duplicate success double-debit
PASS: mutation rejected - unresolved provider release-enabled
PASS: mutation rejected - secret-like env
CONTRACT_VALIDATION_PASS
STAGE07_EXIT=0
```

### 11.5 Path-existence probes (8/8 OK)

```
$ python3 /tmp/fpr_probes.py
OK   apps/web/src
OK   apps/worker/src
OK   docs/release/scripts/validate_production_paid_contract.py
OK   docs/api/scripts/validate_contract.py
OK   scripts/04b_r3_negative_tests.py
OK   scripts/05_copy_validator.py
OK   docs/copy/scripts/copy_freeze_scan.py
OK   docs/copy/scripts/validate_legal_public_freeze.py
TOTAL: 8 probes, 0 missing
PROBES_EXIT=0
```

### 11.6 Handoff path-prefix correction (R2 item 2)

Original handoff §9.1 (frontend) and §9.2 (backend) bash blocks carried
`../docs/...` / `../scripts/...`. Corrected to `../../docs/...` /
`../../scripts/...` so that when invoked from `apps/web` or
`apps/worker` the relative path resolves to the repository root.

The validator now enforces this with a regex-anchored violation check
that ignores the §11-style teaching blockquote (which intentionally
contains both wrong and right prefixes as an example). Concretely:

- `cd apps/web && python3 ../../docs/release/scripts/validate_production_paid_contract.py`
- `cd apps/worker && python3 ../../docs/release/scripts/validate_production_paid_contract.py`
- `cd apps/worker && python3 ../../docs/api/scripts/validate_contract.py`

A new path-discipline blockquote (handoff lines 191-197) makes the
root-vs-app convention explicit for every handoff reader.

### 11.7 §6.6 SEO-hold validator — whitespace-normalized, four bans

The R1 §6.6 prose wrapped the four-prohibition invariant across a soft
line break, causing a strict-literal substring check to fail. The
validator now normalizes whitespace and additionally enforces each
individual ban phrase (`no GSC submission`, `no Bing submission`,
`no IndexNow submission`, `no sitemap ping`) so an empty/NULL section
cannot satisfy the rule. The check prints:

```
PASS: §6.6 fail-closed SEO hold pinned (whitespace-normalized, 4 bans present)
```

### 11.8 Bound on what this worker did NOT do

- Did NOT mark any earlier review accepted.
- Did NOT flip any boolean gate in §0.
- Did NOT modify PRD, pricing, compliance, copy freeze, API contract,
  or any Owner decision.
- Did NOT touch `apps/`, `control/`, `docs/api/`, `docs/copy/`,
  `docs/pricing/`, `docs/compliance/`, `docs/prd/`, or `docs/control/`.
- Did NOT run git, push, deploy, DNS, payment, analytics, indexing,
  search submission, or any external publication action.
- Did NOT touch Kanban state from inside this task.

Independent review of this R3B evidence tail is external to this
worker. The production paid delta Gate lineage and the compliance
sync Gate `t_4fbecba8` are the only paths to flip this candidate to
`DONE_ACCEPTED`.

---

PRODUCTION_PAID_DELTA_READY

[DONE]
