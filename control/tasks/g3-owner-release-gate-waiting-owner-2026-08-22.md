# G3 Owner Release Gate — WAITING_OWNER

Project: Face Photo Restorer  
Date prepared: 2026-08-22  
Upstream QA: `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER` (`t_2acbf522`)

## Current accepted state

- Local/private frontend and backend implementation: accepted.
- PM: `PM_GO_PRIVATE`.
- Pricing private copy/implementation: `PRICING_DONE_ACCEPTED_PRIVATE`.
- SEO: `SEO_GO_PRIVATE_RELEASE_PENDING_OWNER`.
- Compliance: `COMPLIANCE_GO_PRIVATE_PUBLIC_RELEASE_BLOCKED`.
- Independent QA: `QA_GO_PRIVATE_RELEASE_BLOCKED_OWNER`.
- No production/public action is authorized by any of the above.

## Minimal Owner decision groups

### 1. Release lane

Choose one:

- `KEEP_PRIVATE` — recommended default; no additional decision required now.
- `PREPARE_PUBLIC_NON_PAID` — preparation only; does not authorize deploy/indexing.
- `PREPARE_PAID_LIVE` — preparation only; does not authorize payment or spend.

### 2. Model authorization before any public CodeFormer surface

Choose/evidence one:

- `PATH_A_WRITTEN_GRANT` — written S-Lab / `sczhou` grant covering the fal-hosted commercial use; or
- `PATH_B_MIGRATE_MODEL` — migrate to a model with an auditable commercial license.

Until one path closes, free public preview, public landing, paid use and public marketing around CodeFormer remain blocked.

### 3. Identity + legal block

Provide/freeze as one grouped input:

- final brand and permanent domain;
- operator legal name and jurisdiction;
- privacy, legal and billing contact mailboxes;
- minimum age;
- legal effective date;
- liability cap;
- refund, appeal and request windows;
- production retention/deletion windows.

### 4. Production service/data block

Provide/freeze:

- Auth, Analytics, Email and payment providers;
- applicable DPAs and data residency;
- law-enforcement process owner;
- deletion-verification default.

Analytics must preserve a privacy-safe coarse referrer domain. Payment may remain disabled.

### 5. Explicit G3 booleans

Every value defaults to `false`. Omitted means `false`.

```yaml
deploy: false
dns: false
public_indexing: false
analytics: false
payment: false
real_user_data: false
```

If `payment: true`, additionally require Owner dated paid-live signoff, Compliance release freeze and BA1 real billing calibration.

## Current Gate state

`WAITING_OWNER`

No deploy, DNS, indexing, analytics activation, payment, real fal call, real-user photo or public release may occur until the relevant prerequisites are closed and the exact corresponding G3 booleans are set to `true` by hunter.
