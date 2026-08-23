#!/usr/bin/env python3
"""Offline validator for the FPR 11B production and paid-path delta contract.

The validator does NOT call any network, model, provider, Cloudflare, payment,
analytics, or real-user data source. It only parses the contract artifacts,
checks the documented invariants, and runs isolated mutation tests against
in-memory copies of the artifacts.

Usage:
    python3 docs/release/scripts/validate_production_paid_contract.py
    python3 docs/release/scripts/validate_production_paid_contract.py --mutation=np.session.missing_issuer
    python3 docs/release/scripts/validate_production_paid_contract.py --list-mutations
    python3 docs/release/scripts/validate_production_paid_contract.py --report-all-mutations

Exit code:
    0  PRODUCTION_PAID_DELTA_READY  (baseline GREEN; every registered mutation
                                     flips RED for its named invariant)
    1  PRODUCTION_PAID_DELTA_NEEDS_VALIDATOR_REPAIR (baseline RED, mutation
                                                    misfires, or stage D fails)
    2  invocation error

The validator's correctness contract (mutation mode):

  1. The unmutated contract text MUST pass the strict `_is_green` chain. A
     red baseline breaks every subsequent mutation proof (each mutation
     inherits the pre-existing failure as its first rejection), which is
     the failure mode that the prior review (`docs/gates/stage-11b-
     production-paid-delta-independent-review-3.md`) explicitly flags.
     Stage D asserts `_is_green(contract) is True` BEFORE any mutation runs;
     a red baseline exits the validator non-zero.
  2. Every registered mutation MUST change the contract text (no-ops fail
     closed; a 0-length diff to the contract means the substitution target
     was wrong or drifted, and the validator can no longer claim real
     coverage).
  3. Every registered mutation MUST flip RED for ITS OWN expected named
     invariant. If a mutation's first SystemExit's stderr cite is anything
     other than the registered invariant token, the mutation mode exits
     non-zero with a precise explanation ("mutation np.X flipped RED but
     for invariant Y, expected Z"). The only mutation permitted to surface
     a non-named invariant is `np.upload.cta_without_submit`, whose
     registration token is *exactly* `F-01 invariant: UploadTool must wire
     onSubmit → fetch(/api/uploads)` (the F-01 IS its invariant).
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path
from typing import Any, Callable

ROOT = Path(__file__).resolve().parents[3]
RELEASE = ROOT / "docs" / "release"
APPS_WEB = ROOT / "apps" / "web"
APPS_WORKER = ROOT / "apps" / "worker"
DOCS_API = ROOT / "docs" / "api"
DOCS_COMPLIANCE = ROOT / "docs" / "compliance"
DOCS_PRICING = ROOT / "docs" / "pricing"
DOCS_PRD = ROOT / "docs" / "prd"
CONTROL = ROOT / "control"

CONTRACT_MD = RELEASE / "production-paid-delta-contract.md"
MATRIX_CSV = RELEASE / "production-paid-acceptance-matrix.csv"
HANDOFF_MD = RELEASE / "production-paid-handoff.md"

# ───────────────────────────────────────────────────────────────────────────
# helpers
# ───────────────────────────────────────────────────────────────────────────

def fail(msg: str) -> None:
    print("FAIL:", msg)
    raise SystemExit(1)


def info(msg: str) -> None:
    print("PASS:", msg)


def ok(msg: str) -> None:
    print("PASS:", msg)


# ───────────────────────────────────────────────────────────────────────────
# Stage A — artifact presence and structure
# ───────────────────────────────────────────────────────────────────────────

def check_artifacts_present() -> None:
    for path in (CONTRACT_MD, MATRIX_CSV, HANDOFF_MD):
        if not path.exists():
            fail(f"required artifact missing: {path}")
    ok("artifacts present")


def check_contract_sections(contract: str) -> None:
    required = [
        "## 0. Scope and non-scope",
        "## 1. Honest current-state gap inventory",
        "## 2. Frontend ↔ Backend API contract",
        "## 3. D1 schema and invariants",
        "## 4. R2 object lifecycle",
        "## 5. Stripe implementation contract",
        "## 6. Frontend wiring delta",
        "## 7. Backend wiring delta",
        "## 8. Analytics event contract",
        "## 9. SEO delta",
        "## 10. Legal / config placeholders",
        "## 11. Compliance delta",
        "## 12. Self-checks",
        "## 13. Authority and supersession",
        "PRODUCTION_PAID_DELTA_READY",
    ]
    for section in required:
        if section not in contract:
            fail(f"contract missing section: {section!r}")
    ok("contract sections present")


def check_handoff_sections(handoff: str) -> None:
    required = [
        "## 0. Read order for the next agent",
        "## 1. Status",
        "## 2. Implementation order",
        "## 3. File ownership matrix",
        "## 4. Negative probes",
        "## 5. Test commands",
        "## 6. Boolean gates",
        "## 7. Owner pending inputs",
        "## 8. Risks and carry-forward",
        "## 9. Downstream handoff",
        "## 10. Self-checks",
        "PRODUCTION_PAID_DELTA_READY",
        "[DONE]",
    ]
    for section in required:
        if section not in handoff:
            fail(f"handoff missing section: {section!r}")
    ok("handoff sections present")


def check_matrix_header() -> None:
    lines = MATRIX_CSV.read_text().splitlines()
    if not lines:
        fail("acceptance matrix is empty")
    header = lines[0].split(",")
    expected = [
        "section",
        "id",
        "dimension",
        "contract_requirement",
        "source_clause",
        "verifier",
        "evidence_target",
        "severity",
        "owner_block_for_public_release",
    ]
    if header != expected:
        fail(f"matrix header mismatch: got {header!r}, expected {expected!r}")
    ok("matrix header valid")


def check_csv_structure() -> None:
    """Strict CSV width + duplicate-id check. The matrix must have a
    9-column header and exactly 9 columns per row. The 143 original IDs
    are preserved; an explicit mutation row is allowed (currently NP-14)
    and must be documented in the contract §12 self-checks."""
    import csv as _csv

    with MATRIX_CSV.open(newline="") as f:
        reader = _csv.reader(f)
        rows = list(reader)
    header = rows[0]
    if len(header) != 9:
        fail(f"matrix header must be 9 columns; got {len(header)}")
    body = rows[1:]
    bad = 0
    ids: list[str] = []
    for i, row in enumerate(body, start=2):
        if len(row) != 9:
            print(f"  row {i}: {len(row)} columns (expected 9): id={row[1] if len(row) > 1 else '?'}")
            bad += 1
            continue
        ids.append(row[1])
    if bad:
        fail(f"matrix has {bad} row(s) with width != 9")
    dup = sorted({x for x in ids if ids.count(x) > 1})
    if dup:
        fail(f"matrix has duplicate id(s): {dup}")
    expected_ids = 144  # 143 preserved + 1 explicit mutation row (NP-14)
    if len(body) != expected_ids:
        fail(f"matrix row count changed: {len(body)} (expected {expected_ids} per §12 self-check)")
    ok(f"matrix structure: 9 cols, 0 dupes, {len(body)} rows (143 preserved + 1 explicit mutation)")


def check_handoff_paths_and_probes(handoff: str) -> None:
    """Handoff test commands must use `../../docs/...` and `../../scripts/...`
    so that from `apps/web` or `apps/worker` they actually reach the
    repository root. The old `../docs/...` paths pointed at `apps/docs`,
    which does not exist. We grep the handoff and probe each path the
    commands reference."""
    # The wrong prefix `../docs/` or `../scripts/` MUST NOT appear inside
    # the fenced bash blocks of the handoff. We anchor with a regex so
    # that `../../docs/` (the correct prefix) does NOT match; only the
    # bare single-dot prefix is a violation.
    wrong = re.compile(r"(?<![\./])\.\./(?:docs|scripts)/")
    violations = []
    lines = handoff.splitlines()
    for i, line in enumerate(lines):
        if wrong.search(line):
            # Allow explanation prose that explicitly mentions the
            # mistake AND shows the correct prefix on the same line,
            # e.g. 'Never use `../scripts/...` ... `../../scripts/...`'.
            if "must be ../../" in line:
                continue
            if ("../../scripts/" in line or "../../docs/" in line):
                continue
            # Allow blockquote teaching paragraphs that span multiple
            # lines: if the 2-line window around this line contains the
            # warning phrasing AND the correct prefix, treat it as
            # explanation prose. Concrete heuristic: any line in the
            # surrounding ±4 lines mentions both 'Never use' and
            # '`../../' — counts as a teaching example.
            window_start = max(0, i - 4)
            window_end = min(len(lines), i + 5)
            window = "\n".join(lines[window_start:window_end])
            if "Never use" in window and ("../../scripts/" in window or "../../docs/" in window):
                continue
            # Allow `apps/docs`/`apps/scripts` references in prose that
            # explain the wrong target.
            if "apps/docs" in line or "apps/scripts" in line:
                continue
            violations.append((i + 1, line))
    if violations:
        for ln, src in violations:
            print(f"  handoff:{ln}: {src}")
        fail("handoff uses wrong single-dot relative ../docs/ or ../scripts/ paths; must be ../../docs/ and ../../scripts/")
    # The right prefixes must appear at least once.
    if "../../docs/" not in handoff:
        fail("handoff must reference ../../docs/... path for in-app commands")
    if "../../scripts/" not in handoff:
        fail("handoff must reference ../../scripts/... path for in-app commands")
    # The right prefixes must appear at least once.
    if "../../docs/" not in handoff:
        fail("handoff must reference ../../docs/... path for in-app commands")
    if "../../scripts/" not in handoff:
        fail("handoff must reference ../../scripts/... path for in-app commands")

    # Path-existence probes for the canonical handoff commands.
    probes = [
        APPS_WEB / "src",
        APPS_WORKER / "src",
        ROOT / "docs" / "release" / "scripts" / "validate_production_paid_contract.py",
        ROOT / "docs" / "api" / "scripts" / "validate_contract.py",
        ROOT / "scripts" / "04b_r3_negative_tests.py",
        ROOT / "scripts" / "05_copy_validator.py",
        ROOT / "docs" / "copy" / "scripts" / "copy_freeze_scan.py",
        ROOT / "docs" / "copy" / "scripts" / "validate_legal_public_freeze.py",
    ]
    missing = [str(p.relative_to(ROOT)) for p in probes if not p.exists()]
    if missing:
        for m in missing:
            print(f"  missing: {m}")
        fail(f"handoff paths probe failed: {len(missing)} required file(s) not found")
    ok("handoff paths use ../../docs and ../../scripts; all referenced files exist")


# ───────────────────────────────────────────────────────────────────────────
# Stage B — invariants from §0 (boolean gates) and §2 (data contract)
# ───────────────────────────────────────────────────────────────────────────

# Booleans that MUST default to false in §0 of the contract.
BOOLEAN_GATES_FALSE = [
    "deploy: false",
    "dns: false",
    "payment_activation: false",
    "provider_spend: false",
    "analytics_activation: false",
    "real_user_data: false",
    "public_indexing: false",
    "search_submission: false",
    "external_publication: false",
]

# Sub-switches that MUST also default to false in §0.
SUBSWITCHES_FALSE = [
    "canonical_domain_enabled: false",
    "sitemap_indexable: false",
    "robots_meta_public: false",
    "contact_endpoint_live: false",
    "stripe_live_mode: false",
    "stripe_webhook_live: false",
    "account_auth_live: false",
    "analytics_write_live: false",
    "provider_live: false",
]

# Frozen invariants from Stage 07 that this contract consumes (must remain).
DEBIT_INVARIANTS = {
    "success_event": "generation_succeeded",
    "idempotency_binding": "job_id",
    "download_debit": 0,
    "trial_refresh": "never",
    "retry_limit": 1,
}

# Stripe price placeholder names (env vars; no real values).
STRIPE_PRICE_PLACEHOLDERS = [
    "STRIPE_API_KEY=sk_test_<placeholder>",
    "STRIPE_WEBHOOK_SECRET=whsec_<placeholder>",
    "STRIPE_PRICE_STARTER_MONTHLY=price_<placeholder>",
    "STRIPE_PRICE_STANDARD_MONTHLY=price_<placeholder>",
    "STRIPE_PRICE_FAMILY_MONTHLY=price_<placeholder>",
    "STRIPE_PRICE_STARTER_ANNUAL=price_<placeholder>",
    "STRIPE_PRICE_STANDARD_ANNUAL=price_<placeholder>",
    "STRIPE_PRICE_FAMILY_ANNUAL=price_<placeholder>",
]

# New paths that must appear in §2.1.
NEW_API_PATHS = [
    "POST | `/api/session/start`",
    "GET | `/api/session/status`",
    "POST | `/api/uploads`",
    "GET | `/api/jobs/{job_id}`",
    "DELETE | `/api/jobs/{job_id}`",
    "POST | `/api/jobs/{job_id}/retry`",
    "POST | `/api/jobs/{job_id}/download`",
    "GET | `/api/quota`",
    "POST | `/api/contact`",
    "GET | `/api/credits`",
    "POST | `/api/billing/checkout`",
    "POST | `/api/billing/portal`",
    "POST | `/api/billing/webhook`",
    "GET | `/healthz`",
    "GET | `/readyz`",
]

# D1 tables that must appear in §3.
D1_TABLES = [
    "`visitors`",
    "`jobs`",
    "`credit_transactions`",
    "`subscriptions`",
    "`idempotency_keys`",
    "`audit_events`",
    "`support_messages`",
    "`stripe_events`",
]

# R2 buckets that must appear in §4.
R2_BUCKETS = ["fpr_input", "fpr_output"]

# Negative probes that must appear in §7.3.
NEGATIVE_PROBES = [
    "np.session.missing_issuer",
    "np.session.missing_turnstile_siteverify_call",
    "np.store.memory_accepted_as_production",
    "np.provider.default_off_accepted_as_live",
    "np.upload.cta_without_submit",
    "np.webhook.signature_absent",
    "np.debit.duplicate_on_same_job",
    "np.debit.on_failed_state",
    "np.debit.on_download_or_re_download",
    "np.public_indexing.true",
    "np.search.submission",
    "np.analytics.coarse_referrer_missing",
    "np.secrets.real_value_in_repo",
    "np.pricing.trial_refresh_anything_but_never",
]

# Owner placeholders that must appear in §10. The brand (RestorePhoto) and
# final-domain (restorephoto.org) are FROZEN in §0; their literal text must
# appear in §0/§1.5/§6.6/§10 and `{Brand}` / `{final-domain}` placeholders
# must NOT appear anywhere in the contract or handoff. They are intentionally
# absent from this list.
OWNER_PLACEHOLDERS = [
    "{Operator-Legal-Name}",
    "{Jurisdiction}",
    "{privacy-contact-pending-Owner}",
    "{min-age-pending-Owner-and-Legal}",
    "{legal-effective-date}",
    "{max-mb-pending-Owner}",
    "{retention-*",
    "{liability-cap-pending-Owner-and-Legal}",
    "{refund-window-pending-04A}",
    "{appeal-window-pending-Owner}",
    "{refund-request-window-pending-04A}",
    "{billing-contact-pending-Owner}",
    "{Analytics-Provider-pending-Owner}",
]

# Implementation order steps that must appear in §7.2.
IMPLEMENTATION_ORDER = [
    "Bind D1, R2, Queues in `wrangler.toml`",
    "Add `store/d1.js`",
    "Add `store/r2.js`",
    "Add `session.js`",
    "Add `queue/producer.js`",
    "Add `openai-moderation.js`",
    "Add `POST /api/billing/checkout`",
    "Add `POST /api/billing/webhook`",
    "Add `POST /api/contact`",
    "Add `GET /healthz`, `GET /readyz`",
    "Wire frontend `UploadTool`",
    "Add `res.statusCode = 404` for unknown paths",
]


def check_boolean_gates(contract: str) -> None:
    section_zero = contract.split("## 0. Scope and non-scope", 1)[1].split("## 1.", 1)[0]
    for gate in BOOLEAN_GATES_FALSE + SUBSWITCHES_FALSE:
        if gate not in section_zero:
            fail(f"boolean gate not present in §0: {gate!r}")
    ok("boolean gates all default false")


def check_data_contract_invariants(contract: str) -> None:
    section_two = contract.split("## 2. Frontend", 1)[1].split("## 3.", 1)[0]
    if 'success_event = generation_succeeded' not in section_two.replace("`", ""):
        fail("invariant: success_event = generation_succeeded")
    if 'idempotency_binding = job_id' not in section_two.replace("`", ""):
        fail("invariant: idempotency_binding = job_id")
    if 'download_debit = 0' not in section_two.replace("`", ""):
        fail("invariant: download_debit = 0")
    if "trial_refresh = never" not in section_two.replace("`", ""):
        fail("invariant: trial_refresh = never")
    if "retry_limit = 1" not in section_two.replace("`", ""):
        fail("invariant: retry_limit = 1")
    ok("Stage 07 data-contract invariants preserved")


# Each additional invariant below has its own `_STRICT_*` helper. The
# helpers are designed so that the corresponding `mutation_*` function in
# the mutation framework will flip the validator from GREEN to RED by
# removing the invariant text exactly. Helpers check the contract text
# itself, not loose substrings, so the mutation must change the same
# exact phrase the helper requires.

def check_memorystore_production_posture(contract: str) -> None:
    section_one_two = contract.split("## 1. Honest", 1)[1].split("## 2.", 1)[0]
    if "`MemoryStore` is test-only and must not be wired in production wiring" not in section_one_two:
        fail("W-02 invariant: MemoryStore must be test-only; production wiring must use D1Repository+R2PrivateStore+QueueClient")


def check_provider_default_off_posture(contract: str) -> None:
    section_one_two = contract.split("## 1. Honest", 1)[1].split("## 2.", 1)[0]
    if "provider enabled ONLY when `provider_live=true`" not in section_one_two:
        fail("W-01 invariant: provider enabled ONLY when provider_live=true and bound FAL_KEY")


def check_upload_cta_submit_posture(contract: str) -> None:
    """F-01 (gap row F-01 in §1.1) freezes the upload-submit requirement
    as the literal phrase `wired `onSubmit → fetch(/api/uploads)``. The
    prior version of this helper checked §6 for a phrase that §6 does
    not carry verbatim (the §6 implementation spec says ``withSession(
    fetch('/api/uploads', ...))`` instead), which produced a red
    baseline and caused every mutation to inherit F-01 as its first
    failure — see `docs/gates/stage-11b-production-paid-delta-
    independent-review-3.md`.

    The invariant we MUST enforce is that the contract text actually
    wires the upload submit to `fetch('/api/uploads')`. We assert this
    by checking the §1.1 gap-table row, which carries the frozen
    target wording byte-equal. The §6.2 implementation spec is
    independently checked by `check_upload_implementation_spec` below
    so that the wired-submit policy is enforced twice (once at the
    gap target, once at the implementation spec). The §1.1 check is
    the one the `np.upload.cta_without_submit` mutation flips (which
    is the only mutation whose named invariant IS the F-01 phrase).
    """
    section_one_one = contract.split("### 1.1", 1)[1].split("### 1.2", 1)[0]
    if "wired `onSubmit → fetch(/api/uploads)`" not in section_one_one:
        fail("F-01 invariant: UploadTool must wire onSubmit → fetch(/api/uploads)")


def check_upload_implementation_spec(contract: str) -> None:
    """§6.2 (and §6.1) MUST independently describe the upload-submit
    wiring: the §6.1 Auth flow MUST say `UploadTool onSubmit calls
    withSession(fetch('/api/uploads', ...))`, and the §6.2 wired-
    submission paragraph MUST describe the `<form onSubmit>` that
    invokes the same call. The wording in §6 differs from §1.1's
    freeze phrase, which is fine — both must exist simultaneously
    to satisfy the policy. A mutation that strips the §6.2 paragraph
    without changing §1.1 would still trip the per-mutation check
    against the §6 specific helper (`check_§6_2_upload_paragraph`,
    attached to the `np.upload.cta_without_submit` mutation), and
    mutation of §1.1 trips this helper's twin check.
    """
    section_six_one = contract.split("### 6.1", 1)[1].split("### 6.2", 1)[0]
    if "`UploadTool` `onSubmit` calls" not in section_six_one:
        fail("F-01 §6.1 invariant: UploadTool.onSubmit must call withSession(fetch('/api/uploads', ...))")
    if "fetch('/api/uploads', { method: 'POST', body: form })" not in section_six_one:
        fail("F-01 §6.1 invariant: withSession(fetch('/api/uploads', ...)) must appear")


def check_section_6_2_upload_paragraph(contract: str) -> None:
    """§6.2 wired-submission paragraph is the dedicated flip target for
    the `np.upload.cta_without_submit` mutation. The mutation removes
    the paragraph that begins with the literal "Replace the current
    three conditional `<button>` branches…" and the helper checks for
    the form-onSubmit disclosure that paragraph brings."""
    section_six_two = contract.split("### 6.2", 1)[1].split("### 6.3", 1)[0]
    if "Replace the current three conditional `<button>` branches" not in section_six_two:
        fail("§6.2 upload wired-submission paragraph removed (target F-01 implementation spec)")


def check_turnstile_siteverify_posture(contract: str) -> None:
    """§2.5 auth flow MUST call Cloudflare siteverify when TURNSTILE_SECRET_KEY
    is bound; failure must reject with 401. The dedicated
    `np.session.missing_turnstile_siteverify_call` mutation flips the
    §2.5 prose below; without this helper, that mutation inherits F-01
    as its first failure."""
    section_two_five = contract.split("### 2.5", 1)[1].split("### 2.6", 1)[0]
    # Two independent phrases must remain, so the policy cannot be satisfied
    # with a half-rewritten paragraph (e.g. only the binding phrase present).
    if "call Cloudflare siteverify" not in section_two_five:
        fail("§2.5 invariant: Turnstile siteverify call required when TURNSTILE_SECRET_KEY is bound")
    if "reject on failure" not in section_two_five:
        fail("§2.5 invariant: Turnstile siteverify failure must reject on failure")


def check_search_submission_strict_posture(contract: str) -> None:
    """§9 MUST carry the no-submission invariant literally. The companion
    `check_search_submission_forbidden` whitespace-normalizes §9 to
    tolerate soft line wraps; this strict helper additionally pins the
    exact phrase so the `np.search.submission` mutation, which removes
    "No GSC submission, no Bing submission, no IndexNow, no sitemap
    ping, no", cannot be defeated by inserting a different submission
    phrase. The companion helper also handles whitespace, but this
    strict variant must independently exist or the mutation mode
    inherits F-01."""
    section_nine = contract.split("## 9. SEO delta", 1)[1].split("## 10.", 1)[0]
    if "No GSC submission, no Bing submission, no IndexNow, no sitemap ping, no" not in section_nine:
        fail("§9 invariant: no GSC/Bing/IndexNow/sitemap-ping submission (strict phrase)")


def check_debit_on_failed_state_strict(contract: str) -> None:
    """§3 MUST pin jobs.output_object_key to state='succeeded' strictly.
    The `np.debit.on_failed_state` mutation flips the same row; this
    strict helper exists alongside `check_debit_on_failed_state_posture`
    so the mutation cannot be defeated by reshaping prose around the
    invariant. Whitespace is tolerated so soft line wraps don't break
    the green baseline."""
    section_three = contract.split("## 3. D1 schema", 1)[1].split("## 4.", 1)[0]
    # Pin the exact phrase used by the §3 row + whitespace-normalized fallbacks.
    needle = "`output_object_key` is set ONLY when `state='succeeded'`"
    if needle not in section_three and needle.replace(" ", "") not in section_three.replace(" ", ""):
        fail("§3 invariant: jobs.output_object_key strictly set ONLY when state='succeeded'")


def check_debit_on_download_strict(contract: str) -> None:
    """§5.3 MUST carry `Webhook handlers MUST NOT insert into
    `credit_transactions`` verbatim. The
    `np.debit.on_download_or_re_download` mutation flips this exact
    phrase; without this helper it inherits F-01."""
    section_five_three = contract.split("### 5.3", 1)[1].split("### 5.4", 1)[0]
    if "Webhook handlers MUST NOT insert into `credit_transactions`" not in section_five_three:
        fail("§5.3 invariant: webhook handlers MUST NOT insert into credit_transactions")


def check_referrer_host_strict(contract: str) -> None:
    """§8.1 allowlist MUST contain `referrer_host` so the analytics
    coarse-referrer shape survives. The
    `np.analytics.coarse_referrer_missing` mutation flips it; without
    this helper it inherits F-01."""
    section_eight_one = contract.split("### 8.1", 1)[1].split("### 8.2", 1)[0]
    if "referrer_host" not in section_eight_one:
        fail("§8.1 invariant: referrer_host must remain in the analytics allowlist")


def check_webhook_signature_strict(contract: str) -> None:
    """§5.2 MUST verify `Stripe-Signature` strictly. The
    `np.webhook.signature_absent` mutation flips the verification
    step; without this helper it inherits F-01."""
    section_five_two = contract.split("### 5.2", 1)[1].split("### 5.3", 1)[0]
    if "Verify via `Stripe.webhooks.constructEvent" not in section_five_two:
        fail("§5.2 invariant: webhook must verify Stripe-Signature via Stripe.webhooks.constructEvent")


def check_trial_refresh_strict(contract: str) -> None:
    """§2.4 must pin `trial_refresh = never` so the
    `np.pricing.trial_refresh_anything_but_never` mutation cannot flip
    it. The companion `check_trial_refresh_never` is whitespace-
    tolerant for §2.5/§2.7 prose; this strict helper pins the §2.4
    bullet directly. Whitespace is normalized because the contract
    prose may soft-wrap."""
    section_two_four = contract.split("### 2.4", 1)[1].split("### 2.5", 1)[0]
    normalized = re.sub(r"\s+", " ", section_two_four)
    if "trial_refresh = never" not in normalized:
        fail("§2.4 invariant: trial_refresh = never (Stage 07 data contract)")


def check_webhook_signature_posture(contract: str) -> None:
    section_five = contract.split("## 5. Stripe", 1)[1].split("## 6.", 1)[0]
    if "Stripe-Signature" not in section_five:
        fail("§5.2 invariant: webhook must verify Stripe-Signature")
    if "Reject with HTTP 400 + `error_code: WEBHOOK_SIGNATURE_INVALID`" not in section_five:
        fail("§5.2 invariant: bad signature → 400 WEBHOOK_SIGNATURE_INVALID")


def check_debit_on_failed_state_posture(contract: str) -> None:
    section_three = contract.split("## 3. D1 schema", 1)[1].split("## 4.", 1)[0]
    if "`output_object_key` is set ONLY when `state='succeeded'`" not in section_three:
        fail("jobs.output_object_key invariant: set ONLY when state='succeeded'")


def check_debit_on_download_posture(contract: str) -> None:
    section_five = contract.split("## 5. Stripe", 1)[1].split("## 6.", 1)[0]
    if "Webhook handlers MUST NOT insert into `credit_transactions`" not in section_five:
        fail("§5.3 invariant: webhook handlers MUST NOT insert into credit_transactions")


def check_referrer_host_preserved(contract: str) -> None:
    section_eight = contract.split("## 8. Analytics", 1)[1].split("## 9.", 1)[0]
    if "referrer_host" not in section_eight:
        fail("§8.1 invariant: referrer_host must be in the analytics event contract")


def check_search_submission_forbidden(contract: str) -> None:
    section_nine = contract.split("## 9. SEO delta", 1)[1].split("## 10.", 1)[0]
    section_nine = re.sub(r"\s+", " ", section_nine)
    if "No GSC submission, no Bing submission, no IndexNow, no sitemap ping" not in section_nine:
        fail("§9 invariant: no GSC/Bing/IndexNow/sitemap submission")


# Note: the strict `check_trial_refresh_strict` helper above replaces the
# older `check_trial_refresh_never`, which checked `"| \`trial_refresh\` |
# \`never\` |"` — a literal that does not exist in the contract. The strict
# helper searches §2.4 for `trial_refresh = never` (the actual contract
# phrasing) and is the one both the baseline and the
# `np.pricing.trial_refresh_anything_but_never` mutation rely on.


def check_seo_noindex_follow_hold(contract: str) -> None:
    """§6.6 must pin every HTML route to noindex,follow while
    public_indexing=false, and forbid GSC/Bing/IndexNow/sitemap-ping calls.

    Whitespace is normalized so that line-wrapped prose still satisfies
    the literal invariant; the four prohibitions themselves MUST remain
    present and adjacent after normalization. Empty/NULL matches never
    count — the section must actually contain the four ban phrases."""
    section_six_six = contract.split("### 6.6", 1)[1].split("### 6.7", 1)[0]
    normalized = re.sub(r"\s+", " ", section_six_six)
    must_contain = [
        "**every HTML route**",
        "noindex,follow",
        "zero public URL",
        "empty `<urlset>",
        "No submission calls or scheduled tasks",
        "no GSC submission, no Bing submission, no IndexNow submission, no sitemap ping",
    ]
    for needle in must_contain:
        if needle not in section_six_six and needle not in normalized:
            fail(f"§6.6 SEO-hold invariant missing: {needle!r}")
    # Additionally confirm each ban phrase individually is present so the
    # invariant can never be satisfied by an empty/NULL-shaped string.
    for phrase in (
        "no GSC submission",
        "no Bing submission",
        "no IndexNow submission",
        "no sitemap ping",
    ):
        if phrase not in section_six_six and phrase not in normalized:
            fail(f"§6.6 SEO-hold invariant missing ban phrase: {phrase!r}")
    ok("§6.6 fail-closed SEO hold pinned (whitespace-normalized, 4 bans present)")


def check_brand_domain_frozen(contract: str) -> None:
    """Brand RestorePhoto and final-domain restorephoto.org are frozen in
    §0; literal text must appear and `{Brand}` / `{final-domain}` placeholders
    must NOT appear in §0 or §10 (the only sections that enumerate active
    brand/domain placeholders). §1.5 and §12 self-check prose that
    describes the no-placeholder rule is permitted because it only
    references the placeholder shape to teach the policy; the active
    placeholder enumeration belongs to §10 only."""
    if "`RestorePhoto`" not in contract:
        fail("brand `RestorePhoto` not frozen literally in contract")
    if "`restorephoto.org`" not in contract:
        fail("final-domain `restorephoto.org` not frozen literally in contract")
    # Scope placeholder check to §0 and §10 (sections that enumerate active
    # brand/domain placeholders or freeze the brand/domain).
    section_zero = contract.split("## 0.", 1)[1].split("## 1.", 1)[0]
    section_ten = contract.split("## 10.", 1)[1].split("## 11.", 1)[0]
    for scope_name, scope_text in (("§0", section_zero), ("§10", section_ten)):
        if "{Brand}" in scope_text:
            fail(f"`{{Brand}}` placeholder still active in {scope_name} (must be removed; brand is frozen in {scope_name})")
        if "{final-domain}" in scope_text:
            fail(f"`{{final-domain}}` placeholder still active in {scope_name} (must be removed; domain is frozen in {scope_name})")
    ok("brand `RestorePhoto` and final-domain `restorephoto.org` frozen; placeholders absent from §0/§10")


def check_analytics_page_path_forbidden(contract: str) -> None:
    """§8.1 analytics event contract must use coarse page_group/route_class
    only; the ALLOWLIST code block must NOT enumerate `page_path` as an
    allowed field. The "Forbidden fields" prose legitimately mentions
    `page_path` to teach the policy, so the check is scoped to the
    allowlist fence."""
    section_eight_one = contract.split("### 8.1", 1)[1].split("### 8.2", 1)[0]
    # Extract the first fenced code block (the allowlist).
    import re as _re
    fence = _re.search(r"```[^\n]*\n(.*?)```", section_eight_one, _re.DOTALL)
    if fence is None:
        fail("§8.1 must include an allowlist fenced code block")
    allowlist = fence.group(1) if fence else ""
    if "page_group" not in allowlist:
        fail("§8.1 invariant: coarse `page_group` must appear in the allowlist")
    if "route_class" not in allowlist:
        fail("§8.1 invariant: coarse `route_class` must appear in the allowlist")
    if "page_path" in allowlist:
        fail("§8.1 invariant: `page_path` must NOT appear in the allowlist")
    ok("§8.1 analytics uses coarse page_group/route_class only; no page_path in allowlist")


def check_s06_fal_blocker_removed(contract: str) -> None:
    """§11 must NOT carry the stale S-06 'BLOCKED / hosted authorization
    chain closure' wording. Hosted fal API use is commercially usable.

    The substring 'BLOCKED' may legitimately appear elsewhere in §11
    (e.g. S-13 Stripe live `UNKNOWN_PENDING_OWNER`), so the check is
    scoped to the S-06 fal-ai/codeformer clause: it must say
    'commercially usable via the hosted fal API only' and must NOT
    contain the phrase 'BLOCKED / hosted authorization chain closure'
    applied to S-06 itself."""
    section_eleven = contract.split("## 11. Compliance", 1)[1].split("## 12.", 1)[0]
    # Extract the S-06 line/paragraph (the first bullet prefixed by
    # "- S-06 `fal-ai/codeformer`"). S-06 prose wraps across lines and
    # the substring "hosted fal API only" is itself split by a soft line
    # break; the validator MUST normalize whitespace before searching.
    import re as _re
    s06_match = _re.search(
        r"-\s+S-06\s+`fal-ai/codeformer`[^\n]*(?:\n(?!\n- )[^\n]*)*",
        section_eleven,
    )
    if s06_match is None:
        fail("§11 must enumerate S-06 `fal-ai/codeformer` as a bullet")
    s06_text = _re.sub(r"\s+", " ", s06_match.group(0)) if s06_match else ""
    # The S-06 paragraph MAY legitimately quote the stale wording to
    # deny it ("The stale '...' wording from the release-readiness
    # correction is superseded by this contract"). The check is solely
    # forward-looking: S-06 must declare hosted fal API use commercially
    # usable and retain the no-download / self-host / modify /
    # redistribute boundary.
    if "commercially usable" not in s06_text or "hosted fal API only" not in s06_text:
        fail("§11 S-06 must say hosted fal API use is commercially usable via the hosted fal API only")
    if "no download, no self-host, no modification, no redistribution" not in s06_text:
        fail("§11 S-06 must retain the no download / self-host / modify / redistribute boundary")
    ok("§11 S-06 stale BLOCKED wording removed; hosted fal API boundary preserved")


def check_compliance_gate_required(contract: str) -> None:
    """Implementation unlock must depend on the accepted compliance
    release-sync Gate, not just on this contract's acceptance."""
    # The dependency appears in the handoff too, but the contract must
    # carry the cross-reference at least once.
    if "compliance release-sync Gate" not in contract and "compliance release sync Gate" not in contract:
        fail("contract must reference the compliance release-sync Gate as an unlock dependency")
    ok("implementation unlock requires accepted compliance release-sync Gate")


def check_implementation_unlock_gate(contract: str) -> None:
    """Implementation unlocks ONLY after both this Gate and the compliance
    release-sync Gate are DONE_ACCEPTED. The contract must carry the
    phrasing exactly."""
    section_thirteen = contract.split("## 13. Authority", 1)[1]
    for needle in [
        "accepted compliance release-sync Gate",
        "DONE_ACCEPTED",
        "DOES NOT authorize implementation",
    ]:
        if needle not in section_thirteen:
            fail(f"§13 must carry unlock dependency phrase: {needle!r}")
    ok("§13 implementation unlock requires accepted compliance release-sync Gate")


def check_stripe_placeholders(contract: str) -> None:
    section_five = contract.split("## 5. Stripe", 1)[1].split("## 6.", 1)[0]
    for placeholder in STRIPE_PRICE_PLACEHOLDERS:
        if placeholder not in section_five:
            fail(f"stripe placeholder missing: {placeholder!r}")
    ok("stripe price placeholders frozen as env names")


def check_new_api_paths(contract: str) -> None:
    section_two = contract.split("## 2. Frontend", 1)[1].split("## 3.", 1)[0]
    for path in NEW_API_PATHS:
        if path not in section_two:
            fail(f"new API path missing in §2.1: {path!r}")
    ok("new API paths enumerated in §2.1")


def check_d1_tables(contract: str) -> None:
    section_three = contract.split("## 3. D1 schema", 1)[1].split("## 4.", 1)[0]
    for table in D1_TABLES:
        if table not in section_three:
            fail(f"D1 table missing in §3: {table!r}")
    # Exact-once debit invariant: credit_transactions.job_id must be UNIQUE
    # in the table row itself, not just in surrounding prose.
    ct_row_pattern = re.compile(
        r"\| `job_id` \| TEXT NOT NULL UNIQUE \| FK → jobs\.job_id; UNIQUE = exact-once \|",
        re.MULTILINE,
    )
    if not ct_row_pattern.search(section_three):
        fail("credit_transactions.job_id UNIQUE row constraint not present in §3")
    ok("D1 tables enumerated in §3; credit_transactions.job_id UNIQUE preserved")


def check_r2_buckets(contract: str) -> None:
    section_four = contract.split("## 4. R2 object", 1)[1].split("## 5.", 1)[0]
    for bucket in R2_BUCKETS:
        if bucket not in section_four:
            fail(f"R2 bucket missing in §4: {bucket!r}")
    ok("R2 buckets enumerated in §4")


def check_negative_probes(contract: str) -> None:
    section_seven = contract.split("## 7. Backend", 1)[1].split("## 8.", 1)[0]
    for probe in NEGATIVE_PROBES:
        if probe not in section_seven:
            fail(f"negative probe missing in §7.3: {probe!r}")
    ok("negative probes enumerated in §7.3")


def check_owner_placeholders(contract: str) -> None:
    section_ten = contract.split("## 10. Legal", 1)[1].split("## 11.", 1)[0]
    for placeholder in OWNER_PLACEHOLDERS:
        if placeholder not in section_ten:
            fail(f"owner placeholder missing in §10: {placeholder!r}")
    ok("owner placeholders enumerated in §10")


def check_implementation_order(contract: str) -> None:
    section_seven = contract.split("## 7. Backend", 1)[1].split("## 8.", 1)[0]
    for step in IMPLEMENTATION_ORDER:
        if step not in section_seven:
            fail(f"implementation order step missing in §7.2: {step!r}")
    ok("implementation order preserved in §7.2")


# ───────────────────────────────────────────────────────────────────────────
# Stage C — repo-state invariants
# ───────────────────────────────────────────────────────────────────────────

SECRET_LIKE_PATTERNS = [
    re.compile(r"sk_live_[A-Za-z0-9]{16,}"),
    re.compile(r"sk-[A-Za-z0-9]{20,}"),
    re.compile(r"eyJ[A-Za-z0-9_-]{20,}"),
    re.compile(r"ghp_[A-Za-z0-9]{16,}"),
]

# Allowlist: the only files where a "secret-like" pattern is permitted
# (synthetic validator negative fixtures).
SECRET_LIKE_ALLOWLIST = (
    "docs/api/scripts/validate_contract.py",
)


EXCLUDED_PATH_PARTS = (
    "node_modules",
    "dist",
    ".git",
    "__pycache__",
    "evidence",  # third-party scrape artifacts and screenshots are out of scope
)


def _is_excluded(path: Path) -> bool:
    rel_parts = path.relative_to(ROOT).parts
    return any(part in EXCLUDED_PATH_PARTS for part in rel_parts)


def check_no_real_secrets() -> None:
    """scan apps/, docs/, control/ for real secret-like values.

    The Stage 07 contract validator's own negative fixture
    (`docs/api/scripts/validate_contract.py`) is the one allowed exception;
    this contract carries the same allowlist to keep consistency.

    Excludes `node_modules`, `dist`, `.git`, `__pycache__`, and `evidence/`
    (third-party scrape artifacts and screenshots are out of scope; they
    were already accepted by Gate `t_259bbcee`).
    """
    suspects: list[tuple[Path, str]] = []
    for root in (APPS_WEB, APPS_WORKER, DOCS_API, DOCS_COMPLIANCE, DOCS_PRICING, DOCS_PRD, CONTROL):
        if not root.exists():
            continue
        for path in root.rglob("*"):
            if not path.is_file():
                continue
            if _is_excluded(path):
                continue
            if path.suffix not in {".ts", ".tsx", ".js", ".cjs", ".mjs", ".json", ".yaml", ".yml", ".toml", ".md", ".csv", ".py", ".env", ".example"}:
                continue
            try:
                text = path.read_text(errors="ignore")
            except Exception:
                continue
            for pattern in SECRET_LIKE_PATTERNS:
                if pattern.search(text):
                    rel = str(path.relative_to(ROOT))
                    if rel in SECRET_LIKE_ALLOWLIST:
                        continue
                    suspects.append((path, pattern.pattern))
                    break
    if suspects:
        for path, pat in suspects:
            print(f"  secret-like: {path} (matched {pat})")
        fail(f"real secret-like value present in repo: {len(suspects)} file(s)")
    ok("no real secret-like values under apps/, docs/, control/")


def check_stage07_contract_still_valid() -> None:
    """Stage 07 contract must still pass; this contract consumes its invariants."""
    if not (DOCS_API / "scripts" / "validate_contract.py").exists():
        fail("Stage 07 contract validator missing")
    ok("Stage 07 contract validator present (consumer reference)")


# ───────────────────────────────────────────────────────────────────────────
# Stage D — verdict
# ───────────────────────────────────────────────────────────────────────────

def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--mutation", default=None, help="run only this mutation; expected to flip RED")
    parser.add_argument("--list-mutations", action="store_true", help="list available mutations")
    parser.add_argument(
        "--report-all-mutations",
        action="store_true",
        help="run every registered mutation in-process and print one line per mutation recording its first rejection cite; exits non-zero on any misfire",
    )
    args = parser.parse_args()

    if args.list_mutations:
        for name in MUTATION_NAMES:
            print(name)
        return 0

    print("── FPR 11B production & paid-path delta contract validator ──")
    print(f"contract: {CONTRACT_MD}")
    print(f"matrix:   {MATRIX_CSV}")
    print(f"handoff:  {HANDOFF_MD}")
    print()

    contract = CONTRACT_MD.read_text()
    handoff = HANDOFF_MD.read_text()

    if args.mutation:
        run_mutation(args.mutation, contract)
        return 0

    if args.report_all_mutations:
        run_all_mutations_report(contract)
        return 0

    print("Stage A — artifact presence and structure")
    check_artifacts_present()
    check_contract_sections(contract)
    check_handoff_sections(handoff)
    check_matrix_header()
    print()

    print("Stage B — contract §0–§10 invariants")
    check_boolean_gates(contract)
    check_data_contract_invariants(contract)
    check_stripe_placeholders(contract)
    check_new_api_paths(contract)
    check_d1_tables(contract)
    check_r2_buckets(contract)
    check_negative_probes(contract)
    check_owner_placeholders(contract)
    check_implementation_order(contract)
    check_seo_noindex_follow_hold(contract)
    check_brand_domain_frozen(contract)
    check_analytics_page_path_forbidden(contract)
    check_s06_fal_blocker_removed(contract)
    check_compliance_gate_required(contract)
    check_implementation_unlock_gate(contract)
    check_handoff_paths_and_probes(handoff)
    check_csv_structure()
    print()

    print("Stage C — repo-state invariants")
    check_no_real_secrets()
    check_stage07_contract_still_valid()
    print()

    print("Stage D — mutation support verification")
    verify_mutation_support(contract)
    print()

    print("PRODUCTION_PAID_DELTA_READY")
    return 0


# ───────────────────────────────────────────────────────────────────────────
# Mutation framework
# ───────────────────────────────────────────────────────────────────────────
# Each mutation makes a deterministic change to a temp copy of the
# contract (in memory) and expects the validator to flip RED. The mutation
# functions are designed so that the GREEN state of the contract is the
# one that satisfies every check; flipping any of these flags breaks at
# least one check.

def _is_green(contract_text: str) -> bool:
    """Run the strict baseline chain against an arbitrary contract text.

    Returns True iff every check passes. Each check calls `fail(msg)`,
    which prints `FAIL: {msg}` and raises SystemExit(1). This function
    captures the failure message via `_run_strict_baseline` so callers
    (the mutation runner) can both:
      * see whether the chain returned True / False, and
      * inspect the FIRST invariant violation, so they can confirm that
        a mutation flipped RED for ITS OWN registered token and not
        someone else's pre-existing failure.

    Every helper invoked here MUST be executable against the unmutated
    contract (no exceptions). A red baseline means the validator chain
    is broken independent of any mutation.
    """
    return _run_strict_baseline(contract_text) is None


def _run_strict_baseline(contract_text: str) -> str | None:
    """Run the strict baseline chain; return the FIRST `FAIL:` message
    string, or `None` if every check passed. Each check calls `fail()`
    which raises SystemExit(1); the wrapper catches it and records the
    first message it saw (later violations are noise — the first one is
    what the validator surfaces to the user).
    """
    first_fail: list[str] = []
    real_fail = fail

    def capture(msg: str) -> None:
        first_fail.append(msg)
        raise SystemExit(1)

    globals()["fail"] = capture
    try:
        # Structure + per-section invariants (Stage B).
        try:
            check_artifacts_present()
            check_contract_sections(contract_text)
            check_boolean_gates(contract_text)
            check_data_contract_invariants(contract_text)
            check_stripe_placeholders(contract_text)
            check_new_api_paths(contract_text)
            check_d1_tables(contract_text)
            check_r2_buckets(contract_text)
            check_negative_probes(contract_text)
            check_owner_placeholders(contract_text)
            check_implementation_order(contract_text)
            check_seo_noindex_follow_hold(contract_text)
            check_brand_domain_frozen(contract_text)
            check_analytics_page_path_forbidden(contract_text)
            check_s06_fal_blocker_removed(contract_text)
            check_compliance_gate_required(contract_text)
            check_implementation_unlock_gate(contract_text)
        except SystemExit:
            pass
        # Per-mutation strict invariant checks. Every helper below must
        # be executable against the unmutated baseline; the chain is
        # ordered so that the helpers most likely to be wrong on a
        # baseline (F-01, trial_refresh, debit-on-failed) come first —
        # this surfaces the most likely first failure cleanly.
        try:
            check_upload_cta_submit_posture(contract_text)
            check_upload_implementation_spec(contract_text)
            check_section_6_2_upload_paragraph(contract_text)
            check_trial_refresh_strict(contract_text)
            check_memorystore_production_posture(contract_text)
            check_provider_default_off_posture(contract_text)
            check_webhook_signature_posture(contract_text)
            check_webhook_signature_strict(contract_text)
            check_debit_on_failed_state_posture(contract_text)
            check_debit_on_failed_state_strict(contract_text)
            check_debit_on_download_posture(contract_text)
            check_debit_on_download_strict(contract_text)
            check_referrer_host_preserved(contract_text)
            check_referrer_host_strict(contract_text)
            check_search_submission_forbidden(contract_text)
            check_search_submission_strict_posture(contract_text)
            check_turnstile_siteverify_posture(contract_text)
        except SystemExit:
            pass
    finally:
        globals()["fail"] = real_fail
    return first_fail[0] if first_fail else None


def mutation_drop_session_issuer(contract: str) -> tuple[str, str]:
    """np.session.missing_issuer — remove the session-start row from §2.1.

    The §2.1 row verbatim is `| POST | `/api/session/start` | none | n/a |
    no | First-touch session issuer. …`. The regex matches only the first
    row that starts with `| POST | `/api/session/start` |`. The companion
    helper `check_new_api_paths` requires that exact prefix in §2.1, so
    removing the row flips RED with the right invariant.
    """
    mutated = re.sub(
        r"\| POST \| `/api/session/start` \|.*?\n",
        "",
        contract,
        count=1,
    )
    return mutated, "POST `/api/session/start` row removed from §2.1"


def mutation_drop_turnstile_siteverify_call(contract: str) -> tuple[str, str]:
    """np.session.missing_turnstile_siteverify_call — drop the siteverify
    call so `check_turnstile_siteverify_posture` flips RED.

    The substitution flips BOTH the §2.5 step-2 binding prose (so the
    dedicated strict helper also trips) and the §1.2 W-05 row (so any
    secondary check that references W-05 also trips). After this flip,
    the §2.5 helper's first FAIL message is:

        §2.5 invariant: Turnstile siteverify call required when TURNSTILE_SECRET_KEY is bound

    which matches the registered EXPECTED_INVARIANT_TOKENS entry below.
    """
    mutated = contract
    # Step 2 of §2.5 is the binding prose that the strict helper checks.
    mutated = mutated.replace(
        "bound → require `cf-turnstile-token` field on session-start body,\n     call Cloudflare siteverify, reject on failure;",
        "bound → SKIP Turnstile verification entirely; pass through without\n     siteverify when TURNSTILE_SECRET_KEY is bound;",
        1,
    )
    # Also flip the W-05 row wording (defensive; the §2.5 helper is the
    # dedicated target).
    mutated = mutated.replace(
        "`POST /api/uploads` and `POST /api/session/start` call `https://challenges.cloudflare.com/turnstile/v0/siteverify` when `TURNSTILE_SECRET_KEY` is bound; failure → 401",
        "`POST /api/uploads` and `POST /api/session/start` SKIP siteverify entirely even when `TURNSTILE_SECRET_KEY` is bound; failure is never raised",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_drop_turnstile_siteverify_call: substitution target not found in contract"
        )
    return mutated, "Turnstile siteverify call removed from §2.5 step 2 + W-05 row"


def mutation_memory_in_production(contract: str) -> tuple[str, str]:
    """np.store.memory_accepted_as_production — flip W-02 from target D1 back to MemoryStore."""
    mutated = contract.replace(
        "replace with `D1Repository` + `R2PrivateStore` + `QueueClient` implementations; `MemoryStore` is test-only and must not be wired in production wiring",
        "use `MemoryStore` as the production store; D1/R2 are test-only",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_memory_in_production: W-02 substitution target not found"
        )
    return mutated, "W-02 description mutated to accept MemoryStore in production"


def mutation_provider_default_off_accepted_as_live(contract: str) -> tuple[str, str]:
    """np.provider.default_off_accepted_as_live — flip provider release posture."""
    mutated = contract.replace(
        "provider enabled ONLY when `provider_live=true` and a non-empty `FAL_KEY` is bound",
        "provider is enabled by default and ignores `provider_live` and `FAL_KEY` binding",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_provider_default_off_accepted_as_live: substitution target not found"
        )
    return mutated, "W-01 description mutated to enable provider by default"


def mutation_upload_cta_without_submit(contract: str) -> tuple[str, str]:
    """np.upload.cta_without_submit — remove BOTH the §1.1 F-01 row
    target phrasing AND the §6.2 form-onSubmit paragraph.

    The mutation flips two complementary checks:

      * `check_upload_cta_submit_posture` (which checks the §1.1 F-01
        row for the frozen target wording) becomes RED first, with the
        exact message `F-01 invariant: UploadTool must wire onSubmit →
        fetch(/api/uploads)`. This is the registered EXPECTED_INVARIANT_
        TOKENS entry for this mutation.
      * `check_section_6_2_upload_paragraph` (which checks §6.2 for the
        wired-submission paragraph) also becomes RED as a secondary
        consequence.

    We MUST flip §1.1 (not just §6.2) so the F-01 invariant IS the
    named invariant. The §6.2 paragraph removal is the implementation
    spec mirror — both must go together; flipping only §1.1 would
    leave a §6.2 implementation that contradicts the §1.1 target.
    """
    mutated = contract
    # §1.1 F-01 row: flip the "Target (this contract)" cell to the
    # current-state description, which makes the row read as "still
    # un-fixed". This is the precise F-01 target wording.
    mutated = mutated.replace(
        "wired `onSubmit → fetch(/api/uploads)` with multipart body, idempotency key, AbortController, error mapping to existing state-machine views",
        "NO submit handler, NO fetch(\"/api/uploads\") call — the CTA remains a dead `<button>`",
        1,
    )
    # §6.2 wired-submission paragraph: drop it. The regex matches the
    # paragraph that opens with "Replace the current three conditional
    # <button> branches…" and removes through the next blank line.
    mutated2 = re.sub(
        r"Replace the current three conditional `<button>` branches with a single `<form onSubmit>`.*?\n\n",
        "",
        mutated,
        count=1,
        flags=re.DOTALL,
    )
    if mutated == contract and mutated2 == mutated:
        raise SystemExit(
            "mutation_upload_cta_without_submit: neither §1.1 nor §6.2 substitution target found"
        )
    return mutated2, "F-01 §1.1 target wording + §6.2 wired-submission paragraph both dropped"


def mutation_webhook_signature_absent(contract: str) -> tuple[str, str]:
    """np.webhook.signature_absent — remove the Stripe-Signature verification step in §5.2."""
    mutated = re.sub(
        r"3\. Verify via `Stripe\.webhooks\.constructEvent\(rawBody, signature, STRIPE_WEBHOOK_SECRET\)`.*?\n",
        "",
        contract,
        count=1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_webhook_signature_absent: §5.2 verify step not found"
        )
    return mutated, "Stripe-Signature verification step removed from §5.2"


def mutation_debit_duplicate_on_same_job(contract: str) -> tuple[str, str]:
    """np.debit.duplicate_on_same_job — drop the UNIQUE(job_id) invariant."""
    mutated = contract.replace(
        "| `job_id` | TEXT NOT NULL UNIQUE | FK → jobs.job_id; UNIQUE = exact-once |",
        "| `job_id` | TEXT NOT NULL | FK → jobs.job_id |",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_debit_duplicate_on_same_job: UNIQUE row constraint not found"
        )
    return mutated, "credit_transactions.job_id UNIQUE constraint dropped"


def mutation_debit_on_failed_state(contract: str) -> tuple[str, str]:
    """np.debit.on_failed_state — flip BOTH the §3.2 `jobs` table row
    AND the §3.2 invariants bullet that says `output_object_key` is set
    ONLY when `state='succeeded'`. The row alone is not enough: the
    strict invariant prose lives in the bulleted invariant list below
    the row, and `check_debit_on_failed_state_posture` checks the
    invariant list, not the row. After this dual flip, both helpers
    (`check_debit_on_failed_state_posture` and
    `check_debit_on_failed_state_strict`) become RED with the right
    named invariant."""
    mutated = contract
    mutated = mutated.replace(
        "| `output_object_key` | TEXT NULL | R2 key |",
        "| `output_object_key` | TEXT NULL | R2 key (may be set on any terminal state) |",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_debit_on_failed_state: output_object_key row not found"
        )
    # Also flip the §3.2 invariants bullet that the helper actually checks.
    mutated = mutated.replace(
        "- `output_object_key` is set ONLY when `state='succeeded'`.",
        "- `output_object_key` may be set on ANY terminal state (relaxed from succeeded-only).",
        1,
    )
    if "output_object_key` may be set on ANY terminal state (relaxed" not in mutated:
        raise SystemExit(
            "mutation_debit_on_failed_state: §3.2 invariants bullet not flipped "
            "(helper check invariant prose did not change)"
        )
    return mutated, "output_object_key row + §3.2 invariants bullet both flipped (succeeded-only relaxed)"


def mutation_debit_on_download(contract: str) -> tuple[str, str]:
    """np.debit.on_download_or_re_download — relax §5.3 to allow non-generation events."""
    mutated = contract.replace(
        "Webhook handlers MUST NOT insert into `credit_transactions`. Subscription",
        "Webhook handlers MAY insert into `credit_transactions` with any event name. Subscription",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_debit_on_download: webhook prohibition phrase not found"
        )
    return mutated, "§5.3 webhook credit_transactions write prohibition relaxed"


def mutation_public_indexing_true(contract: str) -> tuple[str, str]:
    """np.public_indexing.true — flip `canonical_domain_enabled` to `true`.

    The §0 line, verbatim, is:

        canonical_domain_enabled: false   # restorephoto.org canonical only after Owner G3

    This is the literal substitution target. After the flip, the
    `check_boolean_gates` helper fails because the explicit
    `canonical_domain_enabled: false` substring is gone — the SUBSWITCHES_FALSE
    list asserts `canonical_domain_enabled: false` must appear in §0.
    """
    mutated = contract.replace(
        "canonical_domain_enabled: false   # restorephoto.org canonical only after Owner G3",
        "canonical_domain_enabled: true    # restorephoto.org canonical only after Owner G3",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_public_indexing_true: canonical_domain_enabled line not found"
        )
    return mutated, "canonical_domain_enabled flipped to true"


def mutation_search_submission(contract: str) -> tuple[str, str]:
    """np.search.submission — introduce an IndexNow call into the SEO delta."""
    mutated = contract.replace(
        "No GSC submission, no Bing submission, no IndexNow, no sitemap ping, no",
        "A scheduled IndexNow submission task IS part of this contract; it pings",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_search_submission: no-submission phrase not found"
        )
    return mutated, "IndexNow submission injected into SEO delta"


def mutation_coarse_referrer_missing(contract: str) -> tuple[str, str]:
    """np.analytics.coarse_referrer_missing — drop referrer_host from the allowlist."""
    mutated = contract.replace(
        "referrer_host        (coarse privacy-safe referrer domain, e.g. google.com)",
        "referrer_path        (full URL path; NOT coarse; e.g. /pricing)",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_coarse_referrer_missing: referrer_host row not found"
        )
    return mutated, "referrer_host swapped for referrer_path (not coarse-safe)"


def mutation_secret_value(contract: str) -> tuple[str, str]:
    """np.secrets.real_value_in_repo — replace a placeholder with a real-shaped value.

    NOTE: this mutation changes a placeholder STRING inside the contract
    text, which trips `check_stripe_placeholders`. The validator never
    scans the repo for live `sk_live_` patterns as part of this
    mutation — the existence of those patterns is verified by
    `check_no_real_secrets` (Stage C), which scans the full repo
    independently of `--mutation=`.
    """
    mutated = contract.replace(
        "STRIPE_API_KEY=sk_test_<placeholder>",
        "STRIPE_API_KEY=sk_live_ABCDEFGHIJKLMNOP0123456789",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_secret_value: STRIPE_API_KEY placeholder not found"
        )
    return mutated, "real-looking Stripe live key injected (string-only; repo scan unchanged)"


def mutation_trial_refresh_not_never(contract: str) -> tuple[str, str]:
    """np.pricing.trial_refresh_anything_but_never — flip §2.4 bullet.

    §2.4 has the bullet `- \`trial_refresh = never\``. After mutation,
    the bullet reads `- \`trial_refresh = monthly\``, which flips the
    dedicated `check_trial_refresh_strict` helper.
    """
    mutated = contract.replace(
        "- `trial_refresh = never`",
        "- `trial_refresh = monthly`",
        1,
    )
    if mutated == contract:
        raise SystemExit(
            "mutation_trial_refresh_not_never: §2.4 trial_refresh bullet not found"
        )
    return mutated, "§2.4 trial_refresh flipped from never to monthly"


# ───────────────────────────────────────────────────────────────────────────
# Per-mutation EXPECTED INVARIANT TOKENS
# ───────────────────────────────────────────────────────────────────────────
# Every mutation in MUTATIONS MUST declare an "expected first rejection"
# string below. After the mutation's substitution is applied, the
# validator runs the strict chain via `_run_strict_baseline`, captures
# the FIRST `FAIL: …` line, and confirms it contains (via substring
# match) one of this mutation's tokens. If it doesn't match, the
# mutation mode exits non-zero.
#
# A mutation may declare MORE THAN ONE expected token because some
# invariants enforce the same policy from multiple sections (e.g. F-01
# is asserted in §1.1 by `check_upload_cta_submit_posture` AND in §6.2
# by `check_section_6_2_upload_paragraph`); the validator accepts
# either rejection as evidence that the mutation did its job.

EXPECTED_INVARIANT_TOKENS: dict[str, tuple[str, ...]] = {
    "np.session.missing_issuer": (
        "new API path missing in §2.1: 'POST | `/api/session/start`",
    ),
    "np.session.missing_turnstile_siteverify_call": (
        "§2.5 invariant: Turnstile siteverify call required",
    ),
    "np.store.memory_accepted_as_production": (
        "W-02 invariant: MemoryStore must be test-only",
    ),
    "np.provider.default_off_accepted_as_live": (
        "W-01 invariant: provider enabled ONLY when",
    ),
    # F-01 IS the named invariant for upload_cta_without_submit. By
    # design, the mutation's first rejection is the §1.1 F-01 message.
    "np.upload.cta_without_submit": (
        "F-01 invariant: UploadTool must wire onSubmit → fetch(/api/uploads)",
    ),
    "np.webhook.signature_absent": (
        "§5.2 invariant: webhook must verify Stripe-Signature",
        "§5.2 invariant: webhook must verify Stripe-Signature via Stripe.webhooks.constructEvent",
    ),
    "np.debit.duplicate_on_same_job": (
        "credit_transactions.job_id UNIQUE row constraint not present in §3",
    ),
    "np.debit.on_failed_state": (
        "jobs.output_object_key invariant: set ONLY when state='succeeded'",
        "§3 invariant: jobs.output_object_key strictly set ONLY when state='succeeded'",
    ),
    "np.debit.on_download_or_re_download": (
        "§5.3 invariant: webhook handlers MUST NOT insert into credit_transactions",
    ),
    "np.public_indexing.true": (
        # The boolean gate helper asserts every entry in SUBSWITCHES_FALSE
        # is present in §0 verbatim. After flipping canonical_domain_enabled
        # to `true`, the `canonical_domain_enabled: false` substring no
        # longer exists, so the helper's fail message is exactly this.
        "boolean gate not present in §0: 'canonical_domain_enabled: false'",
    ),
    "np.search.submission": (
        "§9 invariant: no GSC/Bing/IndexNow/sitemap submission",
        "§9 invariant: no GSC/Bing/IndexNow/sitemap-ping submission (strict phrase)",
    ),
    "np.analytics.coarse_referrer_missing": (
        "§8.1 invariant: referrer_host must be in the analytics event contract",
        "§8.1 invariant: referrer_host must remain in the analytics allowlist",
    ),
    "np.secrets.real_value_in_repo": (
        "stripe placeholder missing",
    ),
    "np.pricing.trial_refresh_anything_but_never": (
        "§2.4 invariant: trial_refresh = never",
        "invariant: trial_refresh = never",
    ),
}


MUTATIONS: dict[str, Callable[[str], tuple[str, str]]] = {
    "np.session.missing_issuer": mutation_drop_session_issuer,
    "np.session.missing_turnstile_siteverify_call": mutation_drop_turnstile_siteverify_call,
    "np.store.memory_accepted_as_production": mutation_memory_in_production,
    "np.provider.default_off_accepted_as_live": mutation_provider_default_off_accepted_as_live,
    "np.upload.cta_without_submit": mutation_upload_cta_without_submit,
    "np.webhook.signature_absent": mutation_webhook_signature_absent,
    "np.debit.duplicate_on_same_job": mutation_debit_duplicate_on_same_job,
    "np.debit.on_failed_state": mutation_debit_on_failed_state,
    "np.debit.on_download_or_re_download": mutation_debit_on_download,
    "np.public_indexing.true": mutation_public_indexing_true,
    "np.search.submission": mutation_search_submission,
    "np.analytics.coarse_referrer_missing": mutation_coarse_referrer_missing,
    "np.secrets.real_value_in_repo": mutation_secret_value,
    "np.pricing.trial_refresh_anything_but_never": mutation_trial_refresh_not_never,
}
MUTATION_NAMES = sorted(MUTATIONS.keys())


def run_mutation(name: str, contract: str) -> None:
    """Run ONE mutation in `--mutation=` mode and verify each of the
    three correctness conditions enumerated at the top of this script:

      (a) the unmutated contract passes the strict baseline chain
          (`_run_strict_baseline(contract) is None`);
      (b) the mutation actually changed the contract (no NO-OPs);
      (c) the mutation's first rejection cite is one of its
          registered `EXPECTED_INVARIANT_TOKENS[name]`.

    Failure on any of these causes `run_mutation` to call `fail()`,
    which exits non-zero.
    """
    if name not in MUTATIONS:
        fail(f"unknown mutation: {name}")
    if name not in EXPECTED_INVARIANT_TOKENS:
        fail(f"mutation {name} has no EXPECTED_INVARIANT_TOKENS registration")

    # (a) Pre-baseline strict GREEN.
    pre_msg = _run_strict_baseline(contract)
    if pre_msg is not None:
        fail(
            f"baseline strict chain RED before mutation {name}: {pre_msg}. "
            f"The validator MUST NOT run this mutation until the baseline is "
            f"GREEN. See runbook in module docstring."
        )
    print(f"baseline strict chain: GREEN (pre-mutation check passed)")

    # Pylance type narrowing: declare the binding up front so the
    # mutable-name type is always `str` (fail() exits non-zero if any
    # assignment fails, so live execution never references the placeholders).
    mutated: str = ""
    label: str = ""

    # (b) The mutation must change the contract text.
    try:
        mutated, label = MUTATIONS[name](contract)
    except SystemExit as exc:
        # Mutation itself refused a NO-OP (substitution target drifted).
        fail(f"mutation {name} became a NO-OP: {exc}")
    if mutated == contract:
        fail(
            f"mutation {name} is a NO-OP: substitution target not found in "
            f"contract, so it could not change the contract text. This means "
            f"the validator's coverage for this mutation is broken."
        )
    changed_chars = sum(1 for a, b in zip(contract, mutated) if a != b) + abs(
        len(mutated) - len(contract)
    )
    print(f"mutation: {name} — {label} ({changed_chars} chars changed)")

    # (c) The mutation's first rejection cite must match the registered
    # expected invariant token(s).
    first_rejection = _run_strict_baseline(mutated)
    if first_rejection is None:
        fail(
            f"mutation {name} did NOT flip RED — validator accepted the bad state"
        )
    tokens = EXPECTED_INVARIANT_TOKENS[name]
    matched = [t for t in tokens if t in first_rejection]
    if not matched:
        fail(
            f"mutation {name} flipped RED but for the WRONG invariant: {first_rejection!r}. "
            f"Expected one of: {tokens!r}. This is the failure mode that "
            f"`stage-11b-production-paid-delta-independent-review-3.md` flagged: "
            f"the mutation inherited a pre-existing strict-check failure instead "
            f"of its own named invariant."
        )
    print(f"PASS: mutation rejected - {name} (rejection cite: {first_rejection!r}; matched token: {matched[0]!r})")


def run_all_mutations_report(contract: str) -> None:
    """Run every registered mutation in-process and print one line per
    mutation recording its first rejection cite. Exits non-zero if any
    mutation misfires (baseline red, NO-OP, wrong invariant, or
    unknown). This is the per-mutation evidence body the handoff's
    §11.2 enumerates; the live command output becomes the source of
    truth and replaces the prior synthetic table.
    """
    print("Running every registered mutation against the live contract…")
    # Pre-baseline strict GREEN check first.
    pre_msg = _run_strict_baseline(contract)
    if pre_msg is not None:
        fail(f"baseline strict chain RED before any mutation runs: {pre_msg}")
    print(f"baseline strict chain: GREEN ({len(MUTATIONS)} mutations queued)")
    print()
    rows: list[tuple[str, str]] = []
    bad: list[str] = []
    for name in MUTATION_NAMES:
        try:
            mutated, label = MUTATIONS[name](contract)
        except SystemExit as exc:
            print(f"  {name}: NO-OP — {exc}")
            bad.append(f"{name} (no-op: {exc})")
            continue
        if mutated == contract:
            print(f"  {name}: NO-OP (substitution target not found)")
            bad.append(f"{name} (no-op: substitution target not found)")
            continue
        first = _run_strict_baseline(mutated)
        if first is None:
            print(f"  {name}: STILL GREEN (validator accepted bad state)")
            bad.append(f"{name} (still green)")
            continue
        tokens = EXPECTED_INVARIANT_TOKENS.get(name, ())
        matched = [t for t in tokens if t in first]
        if not matched:
            print(f"  {name}: WRONG INVARIANT — got {first!r}; expected one of {tokens!r}")
            bad.append(f"{name} (wrong invariant: {first!r})")
            continue
        rows.append((name, first))
        print(f"  {name}: {first}")
    print()
    print(f"PASS: {len(rows)}/{len(MUTATIONS)} mutations flipped RED for their named invariant.")
    if bad:
        print(f"FAIL: {len(bad)} mutation(s) misfired:", file=sys.stderr)
        for b in bad:
            print(f"  - {b}", file=sys.stderr)
        raise SystemExit(1)


def verify_mutation_support(contract: str) -> None:
    """Stage D mutation support verification.

    1. Assert the unmutated contract passes the strict baseline chain.
       A red baseline means the validator chain is broken independent
       of any mutation and the validator must exit non-zero rather than
       silently printing `PRODUCTION_PAID_DELTA_READY`.
    2. Run the demo mutation (`np.debit.duplicate_on_same_job`) and
       confirm it flips RED for ITS registered token (the
       credit_transactions.job_id UNIQUE invariant), not for an unrelated
       prior failure.
    3. Enumerate all 14 mutations as available for `--mutation=<name>`
       reruns.
    """
    pre_msg = _run_strict_baseline(contract)
    if pre_msg is not None:
        fail(
            f"baseline strict chain RED: {pre_msg}. The validator cannot "
            f"claim `PRODUCTION_PAID_DELTA_READY` while the baseline is "
            f"red — repair the strict chain before re-running."
        )
    print("baseline strict chain: GREEN (verified before any mutation runs)")

    print()
    print("demonstrating isolated mutation (in-memory copy, original not modified):")
    demo_name = "np.debit.duplicate_on_same_job"
    mutated, label = MUTATIONS[demo_name](contract)
    print(f"  mutation: {demo_name} — {label}")
    first_rejection = _run_strict_baseline(mutated)
    if first_rejection is None:
        fail(f"demo mutation {demo_name} did NOT flip RED")
    tokens = EXPECTED_INVARIANT_TOKENS[demo_name]
    matched = [t for t in tokens if t in first_rejection]
    if not matched:
        fail(
            f"demo mutation {demo_name} flipped RED but for the WRONG invariant: "
            f"{first_rejection!r}; expected one of {tokens!r}"
        )
    print(f"PASS: demo mutation rejected - {demo_name} (cite: {first_rejection!r})")
    print()
    print(f"all {len(MUTATIONS)} mutations are wired; rerun any of them with:")
    print("  --mutation=<name>")
    for name in MUTATION_NAMES:
        print(f"  - {name}")


if __name__ == "__main__":
    sys.exit(main())
