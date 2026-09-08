# RestorePhoto Stage 1 — Pricing + compliance manual acceptance

**Date:** 2026-09-02
**Coordinator:** 大内总管
**Scope:** Stage 1 contract work only. This is not implementation, deployment, Stripe live activation, public indexing, or Compliance_GO.

## Why this manual Gate exists

`t_61d3b3c1`, `t_0058275f`, and their predecessors exhausted the Kanban worker iteration budget after persisting useful scoped artifacts. The budget exhaustion is an execution-loop limit, not a business, provider-quota, email-routing, or pricing failure. The coordinator independently read the current artifacts and reran the required deterministic gates from disk.

## Current authority

### Pricing

The current Stage 1 authority is `docs/pricing/stage-1-pricing-and-entitlement-contract.md`, together with the Stage 1 rows in `docs/pricing/cost-model.csv`.

- Debit unit: SD = 5 credits; HD = 10; HD-premium = 20.
- Credit grant rule: advertised maximum SD restorations × 5.
- Frozen Stage 1 grants: Small 15; Family 75; Starter monthly 60; Standard monthly 250 credits.
- This preserves the announced prices and maximum SD-restoration promises while correcting the prior impossible `3 credits → up to 3 SD restorations` claim.
- The conservative all-HD-premium modeled-stress margins verified from the cost model are 83.13%, 86.60%, 82.40%, and 77.32%, respectively; each exceeds the 70% floor.
- Earlier pack-retired/monthly-only artifacts remain historical audit inputs and are not implementation authority for Stage 1. No downstream task may combine their retired-pack rows with the Stage 1 catalog.

### Compliance and support mailbox

The current legal authority is the re-derived `docs/copy/legal-public-content-freeze.json` and its source drafts in `docs/compliance/legal/`.

- `support@restorephoto.org` is the sole public mailbox.
- Owner independently verified a real inbound email reached the private Gmail forwarding destination on 2026-09-02.
- Cloudflare Email Routing is enabled and MX/DKIM resolve.
- The private Gmail is absent from the legal public freeze.
- Public legal language is Test Mode only: no live Stripe activation, real charge, general-availability checkout, deployment, or indexing is authorized.

Historical baseline notes describing a then-expired Wrangler token are audit history only; they do not override the later Owner smoke evidence or the current legal-freeze authority. The app-side Contact page must be synchronized with this accepted legal wording by the later copy/frontend task; this Gate does not edit frontend code.

## Independent evidence

All commands were rerun against the current worktree after the final source state:

```text
python3 docs/pricing/scripts/crosscheck.py
PASS pricing cross-check + R2 negative tests passed

python3 docs/pricing/scripts/semantic_negative_tests.py
PASS all 15 current gates satisfied (82/82 sub-checks passed)

python3 docs/copy/scripts/build_legal_public_freeze.py
WROTE deterministic freeze; source inputs SHA-256 = 4cff7fcd2f2c8ed24865f8790e3f373fb7e87a06ff5a91089d8253de0f648426

python3 docs/copy/scripts/validate_legal_public_freeze.py
PASS overall: 68 checks pass, 0 fail
Includes live-payment, private-Gmail, Wyoming-law, unique-mailbox, operational-mailbox and stale-disclaimer mutations.

python3 docs/copy/scripts/validate_legal_full_block.py
PASS overall: 4 checks pass, 0 fail

python3 apps/web/tests/test_banned_claim_scan.py
PASSED: 5/5

python3 apps/web/tests/test_mobile_legal_geometry.py
VERDICT: 0/3 routes failed mobile geometry

node apps/web/scripts/generate-legal-freeze.mjs --check
OK; generated freeze hash = pinned hash = 457ff0132e3b5f165a8130a973e212af65eb040e46a743c317f56f64038f8118
```

## Gate verdict

**DONE_ACCEPTED for Stage 1 pricing and compliance contract work.**

## Not unlocked or not completed

- No frontend/backend payment or entitlement implementation.
- No copy/design freeze, private preview deployment, production deployment, public indexing, live Stripe keys, real charges, analytics activation, or external release.
- Production-only Owner/counsel items remain separate: legal entity/jurisdiction, DPA/data residency, analytics/consent, retention decisions, counsel sign-off, production billing calibration, and the future production Stripe credential Gate.
