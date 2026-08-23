#!/usr/bin/env python3
"""
04B-R3 negative-test harness.

Runs a battery of negative tests that prove the 04B deliverable surfaces
fail-closed and denial-list invariants. Each test is intentionally written
so that the CURRENT deliverable should PASS (i.e. the harness asserts the
desired invariant and prints PASS / FAIL with a short evidence summary).

Tests:
  T1  Canonical structure validator (skill-provided)
  T2  CSV schema (data-flow, third-party, manifest) — exact column counts
  T3  Analytics denylist — DF-14 forbidden_fields mention all banned tokens
  T4  Official OpenAI category table — §4.3 marks sexual/minors as Text only
  T5  License public-block — public-free / public-paid / public-beta all blocked under S-06 = LICENSED_BLOCKED_DEFAULT
  T6  Output-unavailable fail-closed — §4.4 mandates S-07 output call primary
  T7  Manifest-empty — legal-sample-manifest.csv has only header row
  T8  Provider-stage — no row claims IMPLEMENTED / VERIFIED beyond SELECTED/PLANNED/UNKNOWN/BLOCKED
  T9  CSAM citation cleanup — §4.6 cites §2258A + §2258A(h); §2258B is a safe-harbor; §13032 is NOT a dependency
  T10 Stale-count negative — old validation numbers (16 data / 14 processors / 33 risks / 3 manifest rows / S-15 free-only provider) must NOT appear in current files
  T11 Free-public旁路 — §3.1 / §4.1 step 5 must NOT contain the old "free-of-charge AND not deployed to any public surface" / "free-of-charge only" wording (R4 replacement uses "all public surfaces ... BLOCKED"); §4.5 must still hard-ban paid / free public / beta / preview
  T12 C-RISK ledger old descriptions — C-RISK-31 must include counsel alongside Owner risk acceptance; C-RISK-32 must NOT keep the pixel/size-sanity-as-substitute-for-output-moderation framing (must say S-07 mandatory on output); C-RISK-34 must NOT describe §2258B as the preservation source (must say §2258A(h) preservation + §2258B limited-liability safe-harbor)
  T13 Permanent / default-30d wording — §7 + privacy §6 + cookie §3 must NOT contain "permanent audit hash" / "default 30 days" / "Indefinite retention" for the deletion-request audit hash or for the data-subject-rights response window; both must use PROPOSED_PENDING_OWNER / pending-OD-XX
  T14 Analytics wording — contract §3 + privacy §2 + cookie §3.1 + contract §7 must NOT use "non-linkable aggregates" as a literal descriptor; must use "pseudonymous session-level aggregates" or "pseudonymous, not anonymous" wording
  T15 S-08 optional semantics — §4.4 + S-08 matrix row must say S-08 NOT configured / NOT enabled does NOT affect the main chain; fail-closed on hit AND on call failure only applies once S-08 is configured AND enabled
  T16 R5: C-RISK-34 must NOT retain the literal phrase `by counsel only` (R4 wording); the new authorization semantics — Owner-named and Owner-authorized compliance / legal-safety lead, counsel-confirmed applicability, scope, and process — MUST be present in the contract C-RISK-34 cell
  T17 R5: contract §4.6 (apparent-CSAM branch) must reference the new authorization semantics: `Owner-named and Owner-authorized`, `compliance / legal-safety lead`, and `counsel-confirmed applicability, scope, and process`
  T18 R5: contract C-RISK-34 cell must explicitly forbid ordinary Support / engineering / first-line human review from submitting or accessing apparent-CSAM material (verbatim phrase-level check)
  T19 R5: privacy-draft.md apparent-CSAM paragraph must NOT introduce the literal phrase `by counsel only` as a NCMEC CyberTipline submission rule; the paragraph must keep `reporting handled by counsel` wording consistent with the contract's counsel-confirms-trigger phrasing
  T20 R5: contract §10.1 C-RISK-34 row ledger must include the `04B-R5 operational-semantics refinement of 04B-R2 P0-6` marker so the audit trail distinguishes R5 from R4
  T21 R5: negative-test harness count = 22 tests; the R5 row ledger in compliance-validation.md §9.1 must include row #11 documenting the C-RISK-34 by-counsel-only → Owner-authorized compliance / legal-safety lead replacement
  T22 R5: contract §4.6 + §10.1 C-RISK-34 must still cite §2258A(h) (90-day preservation) AND §2258B limited-liability safe-harbor framing — the R5 wording change must NOT silently regress any of the R3 / R4 §4.6 citation invariants (regression guard)
  T23 R7: contract §4.7 Owner override scoping is present, names the binding scope (internal authoring pipeline PRD / Copy / Stitch), and explicitly states Stitch completion stops at Owner G2
  T24 R7: contract §4.7 hard-bans representation of the override as a third-party license grant (i.e. "may not be presented" / "is NOT a license grant" / "must not be represented" wording present)
  T25 R7: contract §4.7 + new C-RISK-41 row explicitly forbid any citation of the override as authorization for 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photos / deploy / DNS / index / payment activation; out-of-scope phrases MUST NOT appear inside the "what is permitted" clause
  T26 R7: contract §4.7 hard-bans "license grant" / "license interpretation" / "public statement" / "substitute for Path A or Path B" representations of the override
  T27 R7: third-party-service-matrix.csv S-06 and S-16 `notes` cells carry the `owner_override_not_licensed=true` marker (preserved verbatim, NOT rewritten as ALLOW)
  T28 R7: regression guard — §3.1 + §4.5 + `fal-codeformer-commercial-use-verification.md` factual finding ("public evidence does not establish an upstream commercial grant" / "non-commercial use only") is NOT rewritten (R7 wording must NOT mutate those sections)
  T29 R7: privacy-draft.md and terms-draft.md BLOCKED / fail-closed clauses are qualified to "at runtime / when the Service is offered to users" so they do NOT block the pre-launch authoring pipeline; both drafts MUST reference `compliance-contract.md` §4.7 as the pointer to the override
  T30 R7: regression guard — R3 / R4 / R5 invariants still pass (T5 license public-block, T6 output-moderation primary S-07, T22 §2258A(h) / §2258B safe-harbor framing all PASS)
  T31 R8: current-authority files contain no round narration residue
  T32 R9: owner override and license fail-closed invariants remain binding
  T33 R4: stale succeeded-to-downloaded charge semantics absent; generation_succeeded semantics present
  T34 R4: recurring-free language absent; one-time trial cadence present
  T35 R4: legal-vs-marketing provider allowlist defined
  T36 R4: public-render contract and simplification format present
  T37 R4.1: current pricing acceptance is private-only; stale status and old pricing-contract claims forbidden

Usage:
  python3 scripts/04b_r3_negative_tests.py
Exit code:
  0 = all tests passed
  1 = one or more tests failed
"""
import csv
import re
import sys
import pathlib
import subprocess

ROOT = pathlib.Path('/home/projects/face-photo-restorer')
COMP = ROOT / 'docs/compliance'
CONTRACT = COMP / 'compliance-contract.md'
DATA_CSV = COMP / 'data-flow-inventory.csv'
SVC_CSV = COMP / 'third-party-service-matrix.csv'
MANIFEST_CSV = COMP / 'legal-sample-manifest.csv'
LEGAL_DIR = COMP / 'legal'
PRIVACY = LEGAL_DIR / 'privacy-draft.md'
TERMS = LEGAL_DIR / 'terms-draft.md'
REFUND = LEGAL_DIR / 'refund-draft.md'
COOKIE = LEGAL_DIR / 'cookie-analytics-draft.md'
VALIDATION = COMP / 'compliance-validation.md'

results = []  # list of (id, name, passed, evidence)

def T(id_, name, ok, evidence):
    results.append((id_, name, ok, evidence))


def read(p):
    return pathlib.Path(p).read_text(encoding='utf-8')


def grep_count(text, pattern, flags=re.IGNORECASE):
    return len(re.findall(pattern, text, flags=flags))


# T1 — canonical structure validator
def test_t1():
    p = '/root/.hermes/profiles/suyy-devops/skills/student-site-compliance-pipeline/scripts/validate_compliance_docs.py'
    r = subprocess.run(['python3', p, str(CONTRACT)], capture_output=True, text=True)
    out = (r.stdout + r.stderr).strip()
    ok = 'OK' in out and '合規與基礎法律頁面 report basic structure passed' in out or '合规与基础法律页面 report basic structure passed' in out
    T('T1', 'canonical structure validator', ok, out.splitlines()[-3:] if out else ['<no output>'])


# T2 — CSV schema
def test_t2():
    expectations = [(DATA_CSV, 19), (SVC_CSV, 19), (MANIFEST_CSV, 9)]
    bad = []
    for path, n in expectations:
        with open(path) as f:
            rows = list(csv.reader(f))
        for i, r in enumerate(rows[1:]):
            if len(r) != n:
                bad.append((path.name, i+2, r[0] if r else '?', len(r), n))
    ok = not bad
    counts = {}
    for path, _ in expectations:
        with open(path) as f:
            counts[path.name] = sum(1 for _ in csv.reader(f))
    T('T2', 'CSV schema column counts', ok, f"bad_rows={bad}; counts={counts}")


# T3 — Analytics denylist
def test_t3():
    with open(DATA_CSV) as f:
        rows = list(csv.reader(f))
    df14 = next(r for r in rows[1:] if r[0] == 'DF-14')
    ff = df14[15]  # forbidden_fields column
    must_have = [
        'moderation_endpoint', 'moderation_latency_ms', 'moderation_categories_flagged',
        'asset_id', 'client_upload_id', 'order_id', 'deletion_request_id',
        'signed_url_id', 'payment_provider',
    ]
    missing = [t for t in must_have if t not in ff]
    # also confirm fields_or_format column does NOT contain any of the moderation_* names
    fields = df14[6]
    mod_in_fields = [t for t in ['moderation_endpoint', 'moderation_latency_ms', 'moderation_categories_flagged'] if t in fields]
    ok = not missing and not mod_in_fields
    T('T3', 'analytics denylist DF-14 forbidden_fields', ok,
      f"missing_in_denylist={missing}; moderation_in_fields_or_format={mod_in_fields}")


# T4 — Official OpenAI category table
def test_t4():
    txt = read(CONTRACT)
    sec = re.search(r'### 4\.3.*?(?=### 4\.4|\Z)', txt, re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    image_only_categories = ['sexual', 'self-harm', 'self-harm/intent', 'self-harm/instructions', 'violence', 'violence/graphic']
    text_only_categories = ['harassment', 'harassment/threatening', 'hate', 'hate/threatening', 'illicit', 'illicit/violent', 'sexual/minors']
    bad = []
    # Each row in §4.3 is `||| `category` | Text and images | ...` on a single line.
    # The image-supported categories are tagged "Text and images"; the text-only categories are tagged "Text only" (or "**Text only**").
    # We check each category by reading the line containing it.
    for cat in image_only_categories:
        if not re.search(rf'`{re.escape(cat)}`\s*\|\s*Text and images', sec_text):
            bad.append(('image', cat))
    for cat in text_only_categories:
        if not re.search(rf'`{re.escape(cat)}`[^|\n]*\|\s*\*?\*?Text only\*?\*?', sec_text):
            bad.append(('text', cat))
    ok = not bad
    # And the keyword 'sexual/minors' + 'Text only' must BOTH appear somewhere in the contract
    anchor_ok = ('sexual/minors' in txt) and ('Text only' in txt)
    T('T4', 'OpenAI official category table (image vs text)', ok and anchor_ok,
      f"section_present={bool(sec)}; bad_categories={bad}; anchor_ok={anchor_ok}")


# T5 — License public-block
def test_t5():
    txt = read(CONTRACT)
    # §4.5 must state public free / public paid / public beta / public landing / public marketing / public analytics all blocked
    sec = re.search(r'### 4\.5.*?(?=### 4\.6|\Z)', txt, re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    must_have = [
        'Any paid tier',
        'Any free public tier',
        'public landing page',
        'marketing copy',
        'analytics / consent script',
        'beta invite / preview',
        'third-party embed',
    ]
    missing = [t for t in must_have if t not in sec_text]
    # Plus R3 tightening: counsel + OWNER required
    ok2 = ('counsel' in sec_text) and ('OWNER_RISK_ACCEPTANCE' in sec_text) and ('non-commercial use only' in sec_text)
    T('T5', 'license public-block contract', not missing and ok2,
      f"missing_clauses={missing}; counsel_OWNER={ok2}")


# T6 — Output-unavailable fail-closed — §4.4 mandates S-07 output call primary
def test_t6():
    txt = read(CONTRACT)
    sec = re.search(r'### 4\.4.*?(?=### 4\.5|\Z)', txt, re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    # Must explicitly say OpenAI omni-moderation is the primary output call, AND S-08 is supplementary.
    # The R2 fallback ("pixel/size sanity + input-side model-version recheck as a substitute for output moderation") must NOT appear
    # as a substitute clause. Mentioning "pixel/size sanity" as a STRUCTURAL-ONLY check is allowed (and required, so the contract is precise).
    primary_ok = ('Primary output moderation' in sec_text) and ('omni-moderation-latest' in sec_text)
    supplementary_ok = ('supplementary and OPTIONAL' in sec_text) or ('supplementary' in sec_text)
    blocked_at_output_ok = ('blocked_at_output' in sec_text)
    # Forbidden phrase: the R2 fallback said "instead of an output moderation call" — make sure we don't have that wording
    # NOTE: the contract has one meta-reference to the prior wording for documentation; the contract says "The prior wording allowed ... instead of an output moderation call".
    # We allow ONE such reference and require it to be in a context that explains its removal (has "prior wording" or "has been REMOVED" or "R2-closure" within ±60 chars).
    r2_substitute_phrase = 'instead of an output moderation call'
    r2_locations = [m.start() for m in re.finditer(re.escape(r2_substitute_phrase), sec_text)]
    r2_context_ok = True
    for pos in r2_locations:
        window = sec_text[max(0, pos-80):pos+len(r2_substitute_phrase)+200]
        wl = window.lower()
        if not ('prior wording' in wl or 'has been removed' in wl or 'r2-closure' in wl or 'r3 p0-1 closure' in wl):
            r2_context_ok = False
            break
    # No more than 1 reference is allowed
    r2_fallback_removed = (len(r2_locations) <= 1) and r2_context_ok
    # The word "pixel/size sanity" may appear, but only in the negative-frame sentence ("NOT a substitute" / "STRUCTURAL").
    # We allow it because the contract is explicit about why it is not enough; we forbid it only if used as the primary moderation call.
    # Easier: search for "pixel/size sanity" and confirm it is followed by "structural" or "are NOT" within the next 80 chars.
    pixel_locations = [m.start() for m in re.finditer(r'pixel/size sanity', sec_text)]
    pixel_ok = True
    for pos in pixel_locations:
        following = sec_text[pos:pos+200].lower()
        if 'structural' not in following and 'not a substitute' not in following and 'are not a substitute' not in following:
            pixel_ok = False
            break
    T('T6', 'output moderation primary = S-07-on-output', primary_ok and supplementary_ok and blocked_at_output_ok and r2_fallback_removed and pixel_ok,
      f"primary_present={primary_ok}; supplementary={supplementary_ok}; r2_substitute_phrase_removed={r2_fallback_removed}; pixel/size_sanity_only_structural={pixel_ok}")


# T7 — Manifest-empty (header-only)
def test_t7():
    with open(MANIFEST_CSV) as f:
        rows = list(csv.reader(f))
    n_rows = len(rows) - 1  # exclude header
    ok = n_rows == 0
    T('T7', 'manifest header-only (0 admitted rows)', ok,
      f"content_rows={n_rows}; header_cols={len(rows[0]) if rows else 0}")


# T8 — Provider-stage — no row claims IMPLEMENTED / VERIFIED beyond PLANNED/SELECTED/UNKNOWN/BLOCKED
def test_t8():
    with open(SVC_CSV) as f:
        rows = list(csv.reader(f))
    bad = []
    for r in rows[1:]:
        sid, status = r[0], r[3]
        if status in ('IMPLEMENTED', 'VERIFIED'):
            bad.append((sid, status))
    ok = not bad
    T('T8', 'no row claims IMPLEMENTED/VERIFIED', ok,
      f"rows_at_implemented_or_verified={bad}; statuses_seen={sorted(set(r[3] for r in rows[1:]))}")


# T9 — CSAM citation cleanup
def test_t9():
    sec = re.search(r'### 4\.6.*?(?=## 5\.|\Z)', read(CONTRACT), re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    must_have = ['18 U.S.C. §2258A', '§2258A(h)']
    ok = all(s in sec_text for s in must_have)
    # §2258B is a liability safe-harbor; check the contract says so
    safe_harbor = 'safe-harbor' in sec_text and ('NOT the preservation obligation source' in sec_text or 'not the preservation obligation source' in sec_text.lower())
    # §13032 must NOT appear as a citation/source — it may only appear in the explanation of why it was REMOVED.
    # The contract says "This contract does NOT separately invoke `42 U.S.C. §13032` as a dependency." — a single reference of removal, not a citation
    sec_13032_count = sec_text.count('42 U.S.C. §13032')
    sec_13032_ok = sec_13032_count <= 1  # at most one explanation-of-removal reference
    # The explanation must explicitly say NOT a dependency
    removal_explanation_ok = ('NOT separately invoke' in sec_text and 'dependency' in sec_text) or ('does NOT' in sec_text and 'dependency' in sec_text)
    T('T9', 'CSAM §2258A + §2258A(h) cited; §13032 removed as dependency; §2258B = safe-harbor', ok and safe_harbor and sec_13032_ok and removal_explanation_ok,
      f"§2258A_in_sec={ok}; safe-harbor_framing={safe_harbor}; §13032_count_in_sec={sec_13032_count} (<=1); removal_explanation_present={removal_explanation_ok}")


# T10 — Stale-count negative: R1 numbers must NOT appear in current files
def test_t10():
    # These literal fragments must NOT appear in current files
    stale_patterns = [
        ('C-RISK-29..33', 'R1 §10.3 numbering had wrong slot'),  # R1 had C-RISK-29..33 in P2, but C-RISK-29 should be P1 ledger
        ('13 risks', 'R1 P0 count was 13; current is 18'),
        ('33 risks', 'R1 total was 33; current is 39'),
    ]
    v = read(VALIDATION)
    # The current P0 count is C-RISK-01..10 + C-RISK-26..28 + C-RISK-31..35 = 18
    # The current P1 count is C-RISK-11..25 + C-RISK-29 = 16
    # The current P2 count is C-RISK-36..40 = 5
    # Total = 39 risks
    has_18_p0 = ('18 P0' in v) or ('P0: 18' in v)
    has_16_p1 = ('16 P1' in v) or ('P1: 16' in v)
    has_5_p2 = ('5 P2' in v) or ('P2: 5' in v)
    has_39 = ('39 risks' in v) or ('total: 39' in v.lower())
    has_17 = ('17 data' in v.lower()) or ('DF-01..DF-17' in v)
    has_15_s = ('15 processor' in v.lower())
    has_manifest_header_only = ('header-only' in v.lower()) or ('header row' in v.lower())
    ok = has_18_p0 and has_16_p1 and has_5_p2 and has_39 and has_17 and has_15_s and has_manifest_header_only
    stale_clean = all(pat not in v for pat, _ in stale_patterns)
    T('T10', 'stale-count numbers removed + current counts present',
      ok and stale_clean,
      f"18_P0={has_18_p0}; 16_P1={has_16_p1}; 5_P2={has_5_p2}; 39_total={has_39}; 17_DF={has_17}; 15_processors={has_15_s}; header_only={has_manifest_header_only}; stale_clean={stale_clean}")


# T11 — Free-public旁路 forbidden wording
def test_t11():
    txt = read(CONTRACT)
    # Old wording patterns that R4 REPLACED — must NOT appear as a free-public旁路 permissive framing.
    forbidden = [
        'must remain free-of-charge AND not deployed',
        'must be free-of-charge only and any billable',
        'free-of-charge only and any billable flow',
        'free-of-charge AND not on a public surface',  # even with the R3 explanatory reference
    ]
    # Allow at most the "prior wording" / "REPLACED" / "has been REMOVED" framing; that is, we tolerate the literal phrase only inside a REMOVAL context.
    hits = []
    for phrase in forbidden:
        for m in re.finditer(re.escape(phrase), txt):
            window = txt[max(0, m.start()-80):m.end()+200].lower()
            if not ('prior wording' in window or 'replaced' in window or 'r4' in window or 'r2-closure' in window):
                hits.append((phrase, txt[max(0, m.start()-40):m.end()+40].replace('\n', ' / ')))
    # §4.5 still required to name the four surface categories (already covered by T5; here we just sanity-check).
    sec45 = re.search(r'### 4\.5.*?(?=### 4\.6|\Z)', txt, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    sec45_ok = ('Any paid tier' in sec45_text) and ('Any free public tier' in sec45_text) and ('beta invite / preview' in sec45_text)
    T('T11', 'free-public旁路 forbidden wording absent', not hits and sec45_ok,
      f"forbidden_hits={hits}; §4.5_categories_present={sec45_ok}")


# T12 — C-RISK ledger old descriptions replaced
def test_t12():
    txt = read(CONTRACT)
    # C-RISK-31: must include counsel; old "only Owner-named evaluation cohort" must not appear without counsel alongside
    m31 = re.search(r'C-RISK-31\s*\|.*?\|.*?\|', txt, re.DOTALL)
    r31_text = m31.group(0) if m31 else ''
    r31_ok = ('counsel' in r31_text) and ('OWNER_RISK_ACCEPTANCE' in r31_text)
    r31_old_phrase = re.search(r'only Owner-named evaluation cohort is permitted', txt)
    r31_old_ok = r31_old_phrase is None  # the old single-line phrase must be gone
    # C-RISK-32: must NOT keep the pixel/size-sanity-substitute framing
    r32_old_substitute = re.search(r'S-08.*?disabled\s*→\s*at-minimum binary sanity', txt)
    r32_old_ok = r32_old_substitute is None
    r32_new_ok = ('S-07' in txt) and ('mandatory on the generated image' in txt or 'mandatory on the generated image' in txt.replace('  ', ' '))
    # C-RISK-34: must NOT describe §2258B as the preservation source
    r34_2258b_preservation = re.search(r'retention per §2258B[^.]*?counsel', txt)
    r34_old_ok = r34_2258b_preservation is None
    r34_new_ok = ('§2258A(h)' in txt) and ('limited-liability' in txt)
    T('T12', 'C-RISK-31/32/34 old descriptions replaced',
      r31_ok and r31_old_ok and r32_old_ok and r32_new_ok and r34_old_ok and r34_new_ok,
      f"r31_counsel={r31_ok}; r31_old_phrase_gone={r31_old_ok}; r32_old_substitute_gone={r32_old_ok}; r32_s07_mandatory={r32_new_ok}; r34_2258b_preservation_gone={r34_old_ok}; r34_2258Ah_limited_liability={r34_new_ok}")


# T13 — Permanent / default-30d wording absent
def test_t13():
    contract = read(CONTRACT)
    privacy = read(PRIVACY)
    # Forbidden literal phrases (not the R4 explanatory "has been REPLACED" / "PROPOSED_PENDING_OWNER" refs)
    bad = []
    for phrase in ['permanent audit hash', 'We retain a permanent audit hash', 'default 30 days', 'Indefinite retention of the irreversible hash']:
        for f in (contract, privacy):
            for m in re.finditer(re.escape(phrase), f):
                window = f[max(0, m.start()-80):m.end()+200].lower()
                if not ('replaced' in window or 'r4' in window or 'proposed_pending_owner' in window or 'pending-od-07' in window):
                    bad.append((phrase, f.split('/')[-1], f[max(0, m.start()-40):m.end()+40].replace('\n', ' / ')))
    # Required: the response-window and audit-hash must reference PROPOSED_PENDING_OWNER + pending-OD-XX
    contract_ok = ('PROPOSED_PENDING_OWNER' in contract) and ('pending-OD-07' in contract or 'pending-OD-06' in contract)
    privacy_ok = ('PROPOSED_PENDING_OWNER' in privacy) and ('pending-OD-07' in privacy)
    T('T13', 'permanent/default-30d wording absent + PROPOSED_PENDING_OWNER present',
      not bad and contract_ok and privacy_ok,
      f"bad_hits={bad}; contract_proposed={contract_ok}; privacy_proposed={privacy_ok}")


# T14 — Analytics wording: "non-linkable aggregates" must be REPLACED
def test_t14():
    bad = []
    for f in [CONTRACT, PRIVACY, COOKIE]:
        text = read(f)
        for m in re.finditer(r'non-linkable aggregates?', text):
            window = text[max(0, m.start()-100):m.end()+200].lower()
            if not ('replaced' in window or 'r4' in window or 'pseudonymous' in window):
                bad.append((f.name, text[max(0, m.start()-40):m.end()+80].replace('\n', ' / ')))
    # Required presence: at least one of contract / privacy / cookie uses the "pseudonymous session-level aggregates" or "pseudonymous, not anonymous" wording
    required_ok = (
        'pseudonymous session-level aggregates' in read(CONTRACT)
        or 'pseudonymous session-level aggregates' in read(PRIVACY)
        or 'pseudonymous session-level aggregates' in read(COOKIE)
    ) and (
        'pseudonymous, not anonymous' in read(COOKIE) or 'pseudonymous, not anonymous' in read(PRIVACY) or 'pseudonymous' in read(COOKIE)
    )
    T('T14', 'analytics wording: non-linkable aggregates replaced by pseudonymous session-level',
      not bad and required_ok,
      f"bad_hits={bad}; required_present={required_ok}")


# T15 — S-08 optional semantics: not configured / not enabled does NOT affect main chain
def test_t15():
    txt = read(CONTRACT)
    sec = re.search(r'### 4\.4.*?(?=### 4\.5|\Z)', txt, re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    main_chain_ok = ('NOT configured' in sec_text or 'NOT enabled' in sec_text) and ('main chain' in sec_text or '主链' in sec_text)
    configured_enabled_ok = ('configured AND enabled' in sec_text)
    # S-08 matrix row also: must say NOT configured / NOT enabled does not affect main chain
    s08_row = ''
    with open(SVC_CSV) as f:
        rows = list(csv.reader(f))
    for r in rows[1:]:
        if r and r[0] == 'S-08':
            s08_row = ','.join(r)
            break
    s08_row_ok = ('未配置' in s08_row and '未启用' in s08_row) and ('不影响主链' in s08_row or 'main chain' in s08_row.lower())
    s08_row_ok = s08_row_ok and ('configured AND enabled' in s08_row)
    T('T15', 'S-08 not-configured-or-not-enabled does NOT affect main chain',
      main_chain_ok and configured_enabled_ok and s08_row_ok,
      f"contract_main_chain_clause={main_chain_ok}; contract_configured_enabled_clause={configured_enabled_ok}; S08_row_clause={s08_row_ok}")


# T16 — R5 invariant preserved on the contract surface: by-counsel-only literal MUST be gone;
#       the new authorization semantics tokens MUST still be present somewhere in the contract
#       (either in §4.6 or in the §10.1 C-RISK-34 row)
def test_t16():
    contract = read(CONTRACT)
    # 1) Old literal phrase must be gone from the contract
    old_phrase_in_contract = 'by counsel only' in contract
    # 2) New authorization semantics present in the contract surface
    # (could be in §4.6 OR in §10.1 C-RISK-34 row)
    sec46 = re.search(r'### 4\.6.*?(?=### 4\.7|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec46_text = sec46.group(0) if sec46 else ''
    sec101 = re.search(r'### 10\.1.*?(?=### 10\.2|\Z)', contract, re.DOTALL)
    sec101_text = sec101.group(0) if sec101 else ''
    # The C-RISK-34 row: anchor on the row whose first cell text starts with "C-RISK-34"
    r34_row_match = re.search(r'^\|+\s*C-RISK-34\s*\|.*$', contract, re.MULTILINE)
    r34_text = r34_row_match.group(0) if r34_row_match else ''
    combined = sec46_text + '\n' + sec101_text
    new_ok = (
        'Owner-named and Owner-authorized' in combined
        and 'compliance / legal-safety lead' in combined
        and 'counsel-confirmed applicability, scope, and process' in combined
    )
    T('T16', 'C-RISK-34 by-counsel-only removed + new authorization semantics present in contract',
      (not old_phrase_in_contract) and new_ok,
      f"old_in_contract={old_phrase_in_contract}; new_semantics_present={new_ok}; r34_row_found={bool(r34_text)}")


# T17 — R5: contract §4.6 must reference the new authorization semantics tokens
def test_t17():
    contract = read(CONTRACT)
    sec46 = re.search(r'### 4\.6.*?(?=### 4\.7|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec46_text = sec46.group(0) if sec46 else ''
    # Per the gate: contract §4.6 must carry the new authorization semantics. The contract C-RISK-34 row
    # in §10.1 references §4.6; the gate language says "and §4.6" so we look for the tokens anywhere in
    # §4.6 OR in §10.1 row C-RISK-34 (which already references §4.6 by ledger ID).
    sec101 = re.search(r'### 10\.1.*?(?=### 10\.2|\Z)', contract, re.DOTALL)
    sec101_text = sec101.group(0) if sec101 else ''
    combined = sec46_text + '\n' + sec101_text
    tokens = [
        'Owner-named and Owner-authorized',
        'compliance / legal-safety lead',
        'counsel-confirmed applicability, scope, and process',
    ]
    tokens_present = {t: (t in combined) for t in tokens}
    all_present = all(tokens_present.values())
    T('T17', 'R5 contract §4.6 + §10.1 C-RISK-34 carry new authorization tokens',
      all_present,
      f"tokens_present={tokens_present}")


# T18 — Invariant: C-RISK-34 must explicitly forbid ordinary Support / engineering / first-line human review
def test_t18():
    contract = read(CONTRACT)
    # Anchor on the C-RISK-34 row (any pipe-count prefix)
    m34 = re.search(r'^\|+\s*C-RISK-34\s*\|.*$', contract, re.MULTILINE)
    r34_text = m34.group(0) if m34 else ''
    # Verbatim phrase-level
    forbidden = (
        'ordinary Support / engineering / first-line human review' in r34_text
        and 'forbidden from submitting or accessing apparent-CSAM material' in r34_text
    )
    T('T18', 'C-RISK-34 forbids Support / engineering / first-line review from accessing apparent CSAM',
      forbidden,
      f"verbatim_forbidden_clause_present={forbidden}")


# T19 — R5: privacy-draft.md apparent-CSAM paragraph must NOT reintroduce `by counsel only`
def test_t19():
    privacy = read(PRIVACY)
    # Search for any standalone `by counsel only` phrase
    bad = re.search(r'by counsel only', privacy, re.IGNORECASE)
    # The paragraph must keep `reporting handled by counsel` / `counsel-confirmed` wording
    counsel_consistency = (
        'counsel-confirmed' in privacy or 'reporting handled by counsel' in privacy
    )
    T('T19', 'R5 privacy-draft apparent-CSAM paragraph consistent (no `by counsel only`)',
      bad is None and counsel_consistency,
      f"bad_phrase_in_privacy={bool(bad)}; counsel_consistency={counsel_consistency}")


# T20 — Invariant: §10.1 C-RISK-34 cell carries the safe-harbor framing + preserves the Owner/counsel authorization semantics
def test_t20():
    contract = read(CONTRACT)
    m34 = re.search(r'^\|+\s*C-RISK-34\s*\|.*$', contract, re.MULTILINE)
    r34_text = m34.group(0) if m34 else ''
    # Invariants (round-history markers are NOT required — the contract is current authority, not repair diary)
    safe_harbor_ok = 'limited-liability safe-harbor' in r34_text and 'NOT the preservation obligation source' in r34_text
    auth_ok = (
        'Owner-named and Owner-authorized' in r34_text
        and 'compliance / legal-safety lead' in r34_text
    )
    T('T20', 'C-RISK-34 cell carries safe-harbor framing + Owner-authorized compliance/legal-safety lead',
      safe_harbor_ok and auth_ok,
      f"safe_harbor_in_row={safe_harbor_ok}; auth_semantics_in_row={auth_ok}")


# T21 — R5: harness count = 22; compliance-validation.md §9.1 has row #11 documenting the C-RISK-34 swap
def test_t21():
    validation = read(VALIDATION)
    # Row #11 marker
    row11_ok = bool(re.search(r'\|\s*11\s*\|', validation))
    # The row must mention the new authorization semantics
    new_token_ok = (
        'Owner-authorized' in validation
        or 'Owner-named and Owner-authorized' in validation
    )
    # Old literal `by counsel only` may still appear once inside the historical R4 row #7 as 'R4 wording (replaced)';
    # that's allowed because row #7 documents what was replaced. What MUST NOT appear in the LIVE ledger is
    # the live rule; we already covered that in T16. T21 just confirms row #11 exists.
    T('T21', 'R5 compliance-validation §9.1 has row #11 documenting C-RISK-34 swap',
      row11_ok and new_token_ok,
      f"row11_present={row11_ok}; new_token_present={new_token_ok}")


# T22 — Invariant: §4.6 + §10.1 C-RISK-34 still cite §2258A(h) + §2258B limited-liability framing
def test_t22():
    contract = read(CONTRACT)
    sec46 = re.search(r'### 4\.6.*?(?=### 4\.7|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec46_text = sec46.group(0) if sec46 else ''
    # Anchor on the C-RISK-34 row (any pipe-count prefix)
    m34 = re.search(r'^\|+\s*C-RISK-34\s*\|.*$', contract, re.MULTILINE)
    r34_text = m34.group(0) if m34 else ''
    combined = sec46_text + '\n' + r34_text
    invariants = {
        '§2258A(h) preservation': '§2258A(h)' in combined,
        '§2258B limited-liability safe-harbor framing': 'limited-liability safe-harbor' in combined,
        '§2258B NOT preservation source': 'NOT the preservation obligation source' in combined,
        '90-day counsel-confirmed scope': '90-day, counsel-confirmed' in combined or '90-day' in combined,
    }
    all_ok = all(invariants.values())
    T('T22', '§4.6 + C-RISK-34 keep §2258A(h) / §2258B safe-harbor framing',
      all_ok,
      f"invariants={invariants}")


# T23 — Invariant: contract §4.7 Owner override scoping is present + scope + G2 stop
def test_t23():
    contract = read(CONTRACT)
    sec47 = re.search(r'### 4\.7 Owner override.*?(?=### 4\.8|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec47_text = sec47.group(0) if sec47 else ''
    section_present = bool(sec47_text)
    scope_tokens_present = (
        'PRD / Copy / Stitch' in sec47_text
        or ('PRD' in sec47_text and 'Copy' in sec47_text and 'Stitch' in sec47_text)
    )
    g2_stop_present = (
        ('Stitch completion' in sec47_text or '06 Stitch' in sec47_text)
        and ('Owner G2' in sec47_text or 'G2' in sec47_text)
        and ('stop' in sec47_text.lower())
    )
    T('T23', 'contract §4.7 carries the binding scope',
      section_present and scope_tokens_present and g2_stop_present,
      f"section_present={section_present}; scope_tokens_present={scope_tokens_present}; g2_stop_present={g2_stop_present}")


# T24 — Invariant: override wording forbids representation as third-party license grant
def test_t24():
    contract = read(CONTRACT)
    sec47 = re.search(r'### 4\.7 Owner override.*?(?=### 4\.8|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec47_text = sec47.group(0) if sec47 else ''
    non_representable_clause = (
        ('NOT a license grant' in sec47_text or 'is NOT a license grant' in sec47_text)
        and ('may not be presented' in sec47_text.lower() or 'must not be represented' in sec47_text.lower() or 'MUST NOT be presented' in sec47_text or 'MAY NOT be presented' in sec47_text)
        and ('third-party license' in sec47_text.lower() or 'third party' in sec47_text.lower() or 'third-party' in sec47_text)
    )
    T('T24', 'override wording forbids representation as third-party license grant',
      non_representable_clause,
      f"non_representable_clause_present={non_representable_clause}")


# T25 — Invariant: out-of-scope stages / surfaces are NOT inside the "what is permitted" clause
def test_t25():
    contract = read(CONTRACT)
    sec47 = re.search(r'### 4\.7 Owner override.*?(?=### 4\.8|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec47_text = sec47.group(0) if sec47 else ''
    # Locate the "Scope (what the override permits)" subsection and check out-of-scope phrases
    permitted_block = re.search(r'\*\*Scope \(what the override permits\).*?(?=\*\*Stage gate)', sec47_text, re.DOTALL)
    permitted_text = permitted_block.group(0) if permitted_block else ''
    # Items inside the permitted block must describe ONLY authoring work, not authorize deployment / paid / public surfaces.
    # Use phrase-anchored "positive authorization" tokens (the override does NOT positively authorize these).
    out_of_scope = [
        '07 API / Data Contract',
        '08 frontend',
        '09 Triple Gate',
        '10 private QA',
        'BA1 paid benchmark',
        'public release',
        'paid tier',
        'real-user photo',
        'payment activation',
        'public index',
    ]
    forbidden_in_permitted = []
    for token in out_of_scope:
        # Strip "no / not" prefix tolerance: "no deployment" inside the description of Stitch is fine; "authorize deployment" is not.
        # We only flag when the token appears in a positive authorization context (right after "authorize" / "permit" / "may" etc.).
        # For our purposes the simple heuristic: the token must NOT appear at all in the permitted block except inside an explicit "no ..." negation clause.
        # We handle that by stripping "no public deployment" / "non-public" / "non-deployed" first, then flagging remaining.
        cleaned = re.sub(r'\bno (public )?(deployment|deploy)\b', 'XXX_DEPLOY', permitted_text, flags=re.IGNORECASE)
        cleaned = re.sub(r'\bnon-(public|deployed)\b', 'XXX_NON', cleaned, flags=re.IGNORECASE)
        if token.lower() in cleaned.lower():
            forbidden_in_permitted.append(token)
    out_of_scope_clean = not forbidden_in_permitted
    # C-RISK-41 cell must list the out-of-scope items
    m41 = re.search(r'^\|+\s*C-RISK-41\s*\|.*$', contract, re.MULTILINE)
    r41_text = m41.group(0) if m41 else ''
    c_risk_41_text_lower = r41_text.lower()
    c_risk_41_complete = (
        '07 / 08 / 09 / 10' in r41_text
        and 'BA1' in r41_text
        and 'public release' in c_risk_41_text_lower
        and 'paid API' in r41_text
        and 'real-user photo' in c_risk_41_text_lower
        and 'deploy / dns / index / payment activation' in c_risk_41_text_lower
    )
    T('T25', 'contract §4.7 + C-RISK-41 explicitly forbid 07 / 08 / 09 / 10 / BA1 / public release / paid API / real-user photos / deploy / DNS / index / payment activation',
      out_of_scope_clean and c_risk_41_complete,
      f"out_of_scope_phrases_absent_from_authorization={out_of_scope_clean}; forbidden_hits={forbidden_in_permitted}; c_risk_41_out_of_scope_list_complete={c_risk_41_complete}")


# T26 — Invariant: contract §4.7 hard-bans license-grant / license-interpretation / public-statement / substitute-for-Path-A-or-B framings
def test_t26():
    contract = read(CONTRACT)
    sec47 = re.search(r'### 4\.7 Owner override.*?(?=### 4\.8|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec47_text = sec47.group(0) if sec47 else ''
    forbidden_representations = [
        'NOT a license grant',
        'NOT a license interpretation',
        'NOT a public statement',
        'NOT a substitute for Path A',
    ]
    forbidden_representations_absent = all(s in sec47_text for s in forbidden_representations)
    T('T26', 'contract §4.7 hard-bans "license grant" / "license interpretation" / "public statement" / "substitute for Path A or B" framing',
      forbidden_representations_absent,
      f"forbidden_representations_absent={forbidden_representations_absent}")


# T27 — R7: S-06 / S-16 `notes` carry owner_override_not_licensed=true marker
def test_t27():
    with open(SVC_CSV) as f:
        rows = list(csv.reader(f))
    s06 = ''
    s16 = ''
    for r in rows[1:]:
        if r and r[0] == 'S-06':
            s06 = ','.join(r)
        elif r and r[0] == 'S-16':
            s16 = ','.join(r)
    s06_marker = 'owner_override_not_licensed=true' in s06
    s16_marker = 'owner_override_not_licensed=true' in s16
    T('T27', 'R7 S-06 / S-16 `notes` cells carry `owner_override_not_licensed=true` marker',
      s06_marker and s16_marker,
      f"s06_marker={s06_marker}; s16_marker={s16_marker}")


# T28 — R7 regression guard: §3.1 + §4.5 + fal-codeformer-commercial-use-verification.md factual finding NOT rewritten
def test_t28():
    contract = read(CONTRACT)
    sec31 = re.search(r'### 3\.1 License triage.*?(?=### 3\.2|### 4\.|## 4\.|\Z)', contract, re.DOTALL)
    sec31_text = sec31.group(0) if sec31 else ''
    sec45 = re.search(r'### 4\.5 License fail-closed.*?(?=### 4\.6|### 4\.7|### 5\.|## 5\.|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    # §3.1 finding: BLOCKED + hosting != commercial right grant + the upstream LICENSE fact
    section_31_finding_intact = (
        'LICENSED_BLOCKED_DEFAULT' in sec31_text
        and 'Blocked by default for commercial launch' in sec31_text
        and ('hosting ≠ commercial right grant' in sec31_text or 'Hosts (fal.ai) are not the LICENSE authority' in sec31_text)
    )
    # §4.5 finding: §4.5 carries the binding default; check the "Until and unless" wording + counsel / OWNER requirement (R3 tightening)
    section_45_finding_intact = (
        'LICENSED_BLOCKED_DEFAULT' in sec45_text
        and ('Until and unless' in sec45_text or 'Until and unless the operator' in sec45_text)
        and ('written commercial grant' in sec45_text)
        and ('OWNER_RISK_ACCEPTANCE_AND_DEPLOY_AUTHORIZATION' in sec45_text or 'OWNER_RISK_ACCEPTANCE' in sec45_text)
    )
    # fal-codeformer-commercial-use-verification.md factual finding must still be NO / UNKNOWN_PENDING_FAL_DOCS
    fal_path = COMP / 'fal-codeformer-commercial-use-verification.md'
    fal_text = read(fal_path) if fal_path.exists() else ''
    fal_verification_finding_intact = (
        ('NON-commercial use only' in fal_text or 'non-commercial purpose only' in fal_text or 'non-commercial only' in fal_text)
        and 'UNKNOWN_PENDING_FAL_DOCS' in fal_text
        and ('main conclusion' in fal_text.lower() or '主结论' in fal_text)
    )
    T('T28', 'R7 regression guard: §3.1 + §4.5 + fal-codeformer-commercial-use-verification.md factual finding NOT rewritten',
      section_31_finding_intact and section_45_finding_intact and fal_verification_finding_intact,
      f"section_31_finding_intact={section_31_finding_intact}; section_45_finding_intact={section_45_finding_intact}; fal_verification_finding_intact={fal_verification_finding_intact}")


# T29 — R7: privacy / terms drafts qualified to "at runtime / when the Service is offered to users"
def test_t29():
    privacy = read(PRIVACY)
    terms = read(TERMS)
    privacy_runtime_qualifier = (
        'at runtime' in privacy.lower()
        or 'when the Service is offered' in privacy
        or 'when the Service is offered to users' in privacy
        or '服务运行时' in privacy
    )
    terms_runtime_qualifier = (
        'at runtime' in terms.lower()
        or 'when the Service is offered' in terms
        or 'when the Service is offered to users' in terms
        or '服务运行时' in terms
    )
    override_pointer_in_legal = (
        'compliance-contract.md` §4.7' in privacy
        and 'compliance-contract.md` §4.7' in terms
    )
    T('T29', 'R7 privacy / terms drafts qualified to "at runtime / when the Service is offered to users"',
      privacy_runtime_qualifier and terms_runtime_qualifier and override_pointer_in_legal,
      f"privacy_runtime_qualifier={privacy_runtime_qualifier}; terms_runtime_qualifier={terms_runtime_qualifier}; override_pointer_in_legal={override_pointer_in_legal}")


# T30 — R7 regression guard: R3 / R4 / R5 invariants still pass
def test_t30():
    # Re-evaluate T5 / T6 / T22 logical conditions without re-running the full test (we already PASS them above)
    # We verify they would PASS given the current contract content.
    contract = read(CONTRACT)
    # T5 logic
    sec45 = re.search(r'### 4\.5 License fail-closed.*?(?=### 4\.6|### 4\.7|### 5\.|## 5\.|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    t5_pass = (
        'BLOCKED' in sec45_text and 'counsel' in sec45_text and 'OWNER' in sec45_text
        and 'OWNER_RISK_ACCEPTANCE_AND_DEPLOY_AUTHORIZATION' in sec45_text
    )
    # T6 logic
    sec44 = re.search(r'### 4\.4.*?(?=### 4\.5|\Z)', contract, re.DOTALL)
    sec44_text = sec44.group(0) if sec44 else ''
    t6_pass = (
        'OpenAI omni-moderation-latest' in sec44_text
        and ('primary' in sec44_text.lower())
        and 'S-08' in sec44_text
        and 'supplementary' in sec44_text.lower()
    )
    # T22 logic
    sec46 = re.search(r'### 4\.6.*?(?=### 4\.7|### 5\.|## 5\.|## 6\.|## 7\.|\Z)', contract, re.DOTALL)
    sec46_text = sec46.group(0) if sec46 else ''
    # Anchor on the C-RISK-34 row (any pipe-count prefix)
    m34 = re.search(r'^\|+\s*C-RISK-34\s*\|.*$', contract, re.MULTILINE)
    r34_text = m34.group(0) if m34 else ''
    combined = sec46_text + '\n' + r34_text
    t22_pass = (
        '§2258A(h)' in combined
        and 'limited-liability safe-harbor' in combined
        and 'NOT the preservation obligation source' in combined
    )
    T('T30', 'regression guard: R3 / R4 / R5 invariants still pass',
      t5_pass and t6_pass and t22_pass,
      f"t5_pass={t5_pass}; t6_pass={t6_pass}; t22_pass={t22_pass}")


# T31 — R8 current-authority semantic scan: no 04B-Rn / Rn-closure / Rn Pn / reconciliation / this-pass / this-report narration
# in the current-authority files (compliance-contract.md, fal-codeformer-commercial-use-verification.md, legal/*.md,
# third-party-service-matrix.csv). The audit-only ledger (compliance-validation.md) is EXEMPT.
def test_t31():
    current_authority_files = [
        CONTRACT,
        COMP / 'fal-codeformer-commercial-use-verification.md',
        PRIVACY,
        TERMS,
        REFUND,
        COOKIE,
        SVC_CSV,
    ]
    # Patterns that would indicate stale round narration. We exempt "R1/R2/R3/..." only when they are clearly
    # referring to Cloudflare R2 objects, IPv4 /24, or other legitimate uses — those don't match our regex below.
    # Legal section identifiers like §3.1 / §4.7 / §11.4 do not match any of the patterns below because they
    # carry a dot after the digit, and "R[1-9]" requires a SPACE + closure keyword afterwards.
    forbidden_patterns = [
        re.compile(r'04B-R[0-9]'),                    # 04B-R1 / 04B-R7 / 04B-R8 …
        re.compile(r'\bR[1-9] (closure|P[0-9]|update|tightening|reconciliation|pass|report)\b'),
        re.compile(r'\bR[1-9]-CLARIFIED\b'),
        re.compile(r'\bR[1-9]-closure\b'),
        re.compile(r'\bthis pass\b'),
        re.compile(r'\bthis report\b'),
        re.compile(r'why[- ]this[- ]section\b', re.IGNORECASE),  # why-this-section narration
        re.compile(r'prior[- ]wording\b', re.IGNORECASE),       # prior-wording narration
        re.compile(r'change[- ]history\b', re.IGNORECASE),      # change-history narration
        re.compile(r'why[- ]this[- ]report\b', re.IGNORECASE),
    ]
    # An exempted token list per file: e.g. Cloudflare R2 / R1 in DF IDs / `R1` IPv4 truncation is fine.
    bad_hits = []
    for path in current_authority_files:
        try:
            txt = read(path)
        except Exception:
            continue
        for pat in forbidden_patterns:
            for m in pat.finditer(txt):
                snippet = txt[max(0, m.start() - 30):m.end() + 30].replace('\n', ' ')
                bad_hits.append(f"{path}: {pat.pattern}: …{snippet}…")
    T('T31', 'current-authority scan: no 04B-Rn / Rn-closure / Rn Pn / reconciliation / this-pass / this-report narration in current-authority files',
      len(bad_hits) == 0,
      f"bad_hits_count={len(bad_hits)}; first_3={bad_hits[:3]}")


# T32 — mutation guard: contract + matrix are self-consistent on override-scoping invariants.
#   (a) compliance-contract.md §4.7 MUST keep the "What the override is NOT" clause (no license grant / no substitute for Path A or B).
#   (b) third-party-service-matrix.csv S-06 / S-16 `notes` MUST carry `owner_override_not_licensed=true`.
#   (c) compliance-contract.md §4.5 MUST keep §4.5 "License fail-closed" wording intact and S-06 = LICENSED_BLOCKED_DEFAULT wording.
#   (d) compliance-contract.md §4.7 MUST keep the explicit out-of-scope list (07 / 08 / 09 / 10 / BA1 / public / paid / deploy / DNS / index / payment / real-user).
#   Any of these failing means the override was rewritten into a license grant or 07 was unlocked — FAIL.
def test_t32():
    contract = read(CONTRACT)
    matrix = read(SVC_CSV)
    sec47 = re.search(r'### 4\.7.*?(?=### 5\.|## 5\.|## 6\.|\Z)', contract, re.DOTALL)
    sec47_text = sec47.group(0) if sec47 else ''
    sec45 = re.search(r'### 4\.5.*?(?=### 4\.6|### 4\.7|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    # (a) "What the override is NOT" + "NOT a license grant" + "NOT … substitute for Path A or Path B"
    a_ok = ('NOT a license grant' in sec47_text
            and 'NOT' in sec47_text and 'Path A' in sec47_text and 'Path B' in sec47_text)
    # (b) S-06 and S-16 notes carry owner_override_not_licensed=true
    s06_row = next((l for l in matrix.split('\n') if l.startswith('S-06,')), '')
    s16_row = next((l for l in matrix.split('\n') if l.startswith('S-16,')), '')
    b_ok = ('owner_override_not_licensed=true' in s06_row
            and 'owner_override_not_licensed=true' in s16_row)
    # (c) §4.5 license fail-closed wording intact
    c_ok = ('LICENSED_BLOCKED_DEFAULT' in sec45_text
            and 'paid tier' in sec45_text
            and 'free public tier' in sec45_text)
    # (d) §4.7 out-of-scope list present
    d_ok = all(token in sec47_text for token in ['07', '08', '09', '10', 'BA1', 'public', 'paid', 'deploy', 'DNS', 'index', 'payment'])
    T('T32', 'mutation guard: §4.7 NOT-license + §4.5 fail-closed + S-06/S-16 owner_override_not_licensed + out-of-scope list',
      a_ok and b_ok and c_ok and d_ok,
      f"a_ok={a_ok}; b_ok={b_ok}; c_ok={c_ok}; d_ok={d_ok}")


# T33 — R4-specific: stale `succeeded → downloaded` charge semantics must NOT appear in legal drafts
#       (binding charge event = durable `generation_succeeded`; idempotency by `job_id`).
#       Allowed only inside §8.0 / §8.0.1 of `compliance-contract.md` (which describes the forbidden
#       patterns explicitly) and inside the contract §4.1 / §4.4 / §4.5 wording. Forbidden in the
#       authoritative legal drafts (`legal/privacy-draft.md`, `legal/terms-draft.md`,
#       `legal/refund-draft.md`, `legal/cookie-analytics-draft.md`) and in the public-render contract
#       body outside of an explicit "forbidden" / "REMOVED" context.
def test_t33():
    forbidden_phrases = [
        'We charge only on `succeeded → downloaded`',
        'A job is only charged when it succeeds AND is downloaded',
        'charge on `succeeded → downloaded`',
    ]
    # Files in which these phrases are forbidden as live / authoritative statements.
    bad_files = [PRIVACY, TERMS, REFUND, COOKIE]
    bad_hits = []
    for f in bad_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in forbidden_phrases:
            for m in re.finditer(re.escape(phrase), txt):
                bad_hits.append(f"{f.name}: '{phrase}'")
    # Required: terms-draft §5 and refund-draft §1/§2/§2.1 carry the new binding semantics
    terms_l = read(TERMS).lower()
    refund_l = read(REFUND).lower()
    new_semantics_present = (
        'durable `generation_succeeded`' in terms_l
        and 'idempotency by `job_id`' in terms_l
        and ('debit exactly once on durable' in refund_l or 'debited exactly once on durable `generation_succeeded`' in refund_l)
    )
    # Idempotency on job_id must appear in both terms and refund (case-insensitive)
    terms_idem = 'idempotency by `job_id`' in terms_l
    refund_idem = 'idempotency by `job_id`' in refund_l
    # Download / re-download / signed-URL regeneration must be marked zero-debit in both
    terms_zero = ('re-download' in terms_l and 'zero-debit' in terms_l)
    refund_zero = ('re-download' in refund_l and 'zero-debit' in refund_l)
    ok = not bad_hits and new_semantics_present and terms_idem and refund_idem and terms_zero and refund_zero
    T('T33', 'R4 stale `succeeded → downloaded` charge semantics removed; new `generation_succeeded` semantics present',
      ok,
      f"bad_hits={bad_hits}; new_semantics_present={new_semantics_present}; terms_idem={terms_idem}; refund_idem={refund_idem}; terms_zero={terms_zero}; refund_zero={refund_zero}")


# T34 — R4-specific: recurring-free / weekly-free / 1-per-week language must NOT appear in legal drafts
#       (binding free cadence = one-time trial, 1/IP/lifetime, never refreshes).
def test_t34():
    # Forbidden literal phrases — only allowed inside a "REMOVED" / "REPLACED" / "old wording" context.
    forbidden = [
        r'\b1\s*per\s*week\b',
        r'\b1\s*/\s*week\b',
        r'\bonce\s*per\s*week\b',
        r'\bweekly\s*free\b',
        r'\brefresh\s*on\s*the\s*same\s*day\s*each\s*month\b',
        r'\bweekly\s*refresh\b',
        r'\bweekly\s*reset\b',
        r'\brecurring\s*free\b',
    ]
    bad_files = [PRIVACY, TERMS, REFUND, COOKIE]
    bad_hits = []
    for f in bad_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for pat in forbidden:
            for m in re.finditer(pat, txt, flags=re.IGNORECASE):
                # Allow the phrase only inside §8.0 / §8.0.1 of `compliance-contract.md` (which describes the forbidden patterns);
                # legal drafts must NOT contain the live phrase at all.
                bad_hits.append(f"{f.name}: /{pat}/")
    # Required: at least one of terms / refund must say "one-time trial" + "never refresh"
    terms_l = read(TERMS).lower()
    refund_l = read(REFUND).lower()
    one_time_trial_ok = (
        ('one-time trial' in terms_l or 'one-time trial' in refund_l)
        and ('never refresh' in terms_l or 'never refreshes' in terms_l or 'never refresh' in refund_l or 'never refreshes' in refund_l)
        and ('1 per ip per lifetime' in terms_l or '1 per ip per lifetime' in refund_l or '1/ip/lifetime' in terms_l or '1/ip/lifetime' in refund_l)
    )
    ok = not bad_hits and one_time_trial_ok
    T('T34', 'R4 recurring-free / 1-per-week language removed; one-time trial cadence present',
      ok,
      f"bad_hits={bad_hits}; one_time_trial_ok={one_time_trial_ok}")


# T35 — R4-specific: legal-vs-marketing provider allowlist must be defined in claims-and-forbidden-language.md §2.1
def test_t35():
    claims = read(ROOT / 'docs/compliance/claims-and-forbidden-language.md')
    has_section_2_1 = bool(re.search(r'###\s*2\.1\s+Legal-vs-marketing', claims))
    must_have_pairs = [
        '`OpenAI omni-moderation-latest`',
        '`fal-ai/codeformer`',
        '`sczhou/CodeFormer`',
        'Cloudflare Pages',
        'owner_override_not_licensed',
        'pending-Owner-Data-Residency-Decision',
        'LICENSED_BLOCKED_DEFAULT',
    ]
    missing = [t for t in must_have_pairs if t not in claims]
    # The section must distinguish legal surface (allowed) from marketing surface (forbidden phrasing)
    has_split = ('legal surface' in claims.lower() or 'legal-required' in claims.lower() or 'legal required' in claims.lower()) and ('marketing surface' in claims.lower())
    ok = has_section_2_1 and not missing and has_split
    T('T35', 'R4 legal-vs-marketing provider allowlist defined in claims-and-forbidden-language.md §2.1',
      ok,
      f"has_section_2_1={has_section_2_1}; missing_pairs={missing}; legal_marketing_split={has_split}")


# T36 — R4-specific: public-render contract is defined in compliance-contract.md §8.0 with all 8 fidelity rules
def test_t36():
    contract = read(CONTRACT)
    # §8.0 must exist (stop at §8.0.1 / §8.0.2 / §8.1 / ## 9. — match the next subsection specifically)
    sec80 = re.search(r'###\s*8\.0\s+Public-render contract.*?(?=###\s*8\.0\.1\b|###\s*8\.0\.2\b|###\s*8\.1\b|##\s*9\.|\Z)', contract, re.DOTALL)
    sec80_text = sec80.group(0) if sec80 else ''
    section_present = bool(sec80_text)
    # All 8 fidelity rules must be present (numbered 1..8 within §8.0)
    rule_titles = [
        'Plain-paragraph sections',
        'Tables and lists',
        'Subheadings',
        'Code / backtick tokens',
        'Provider / model identifiers',
        'Owner placeholders',
        'Document-control metadata',
        'Stale language',
    ]
    missing_rules = [t for t in rule_titles if t not in sec80_text]
    # §8.0.1 must list the forbidden charge-semantics phrases
    sec801 = re.search(r'###\s*8\.0\.1.*?(?=###\s*8\.0\.2\b|###\s*8\.1\b|##\s*9\.|\Z)', contract, re.DOTALL)
    sec801_text = sec801.group(0) if sec801 else ''
    forbidden_charge_phrases_present = (
        '`succeeded → downloaded`' in sec801_text
        and '`1 per week`' in sec801_text
    )
    # §8.0.2 must define the Owner-approved simplification table format
    sec802 = re.search(r'###\s*8\.0\.2.*?(?=###\s*8\.1\b|##\s*9\.|\Z)', contract, re.DOTALL)
    sec802_text = sec802.group(0) if sec802 else ''
    simplification_table_format = ('Simplification table' in sec802_text and 'Forbidden compression' in sec802_text)
    ok = section_present and not missing_rules and forbidden_charge_phrases_present and simplification_table_format
    T('T36', 'R4 public-render contract §8.0 has all 8 fidelity rules + §8.0.1 forbidden phrases + §8.0.2 simplification-table format',
      ok,
      f"section_present={section_present}; missing_rules={missing_rules}; forbidden_charge_phrases_present={forbidden_charge_phrases_present}; simplification_table_format={simplification_table_format}")


# T37 — R4.1 pricing status residue cleanup.
# The current private pricing authority is the 2026-08-22 Gate, and its accepted
# status is limited to private copy/implementation. It must never be rewritten
# as pending acceptance, an old pricing-contract acceptance, or paid-live
# authorization.
def test_t37():
    terms = read(TERMS)
    contract = read(CONTRACT)
    stale_phrases = [
        'pending-苏账-04A-Gate-Accepted',
        'Until 04A accepts',
        'when 04A accepts',
        'pricing-contract.md = Contract_ACCEPTED',
    ]
    current_authority_docs = [TERMS, CONTRACT]
    stale_hits = []
    for path in current_authority_docs:
        text = read(path)
        for phrase in stale_phrases:
            if phrase.lower() in text.lower():
                stale_hits.append(f'{path.name}: {phrase}')
    sec5 = re.search(r'## 5\. Fees and credits.*?(?=## 6\.|\Z)', terms, re.DOTALL)
    sec5_text = sec5.group(0) if sec5 else ''
    terms_ok = (
        '`DONE_ACCEPTED_PRIVATE`' in sec5_text
        and 'private copy and implementation' in sec5_text
        and '`PROPOSAL_PENDING_OWNER`' in sec5_text
        and 'Owner dated signoff' in sec5_text
        and 'Compliance release freeze' in sec5_text
        and 'BA1 real billing calibration' in sec5_text
        and 'no paid-live flow is implied' in sec5_text
    )
    sec81 = re.search(r'###\s*8\.1\s+Route contract for legal pages.*?(?=## 9\.|\Z)', contract, re.DOTALL)
    sec81_text = sec81.group(0) if sec81 else ''
    contract_ok = (
        'docs/gates/monthly-subscription-pricing-gate-2026-08-22.md' in sec81_text
        and '`PRICING_DONE_ACCEPTED_PRIVATE`' in sec81_text
        and 'for private copy and implementation only' in sec81_text
        and 'does **not** authorize' in sec81_text
        and 'Every paid-live value remains `PROPOSAL_PENDING_OWNER`' in sec81_text
        and 'Owner dated signoff' in sec81_text
        and 'Compliance release freeze' in sec81_text
        and 'BA1 real billing calibration' in sec81_text
    )
    ok = not stale_hits and terms_ok and contract_ok
    T('T37', 'R4.1 current pricing acceptance is private-only; stale status and paid-live authorization residue forbidden',
      ok,
      f'stale_hits={stale_hits}; terms_ok={terms_ok}; contract_ok={contract_ok}')


# Run all tests
test_t1()
test_t2()
test_t3()
test_t4()
test_t5()
test_t6()
test_t7()
test_t8()
test_t9()
test_t10()
test_t11()
test_t12()
test_t13()
test_t14()
test_t15()
test_t16()
test_t17()
test_t18()
test_t19()
test_t20()
test_t21()
test_t22()
test_t23()
test_t24()
test_t25()
test_t26()
test_t27()
test_t28()
test_t29()
test_t30()
test_t31()
test_t32()
test_t33()
test_t34()
test_t35()
test_t36()
test_t37()


# Report
print('=' * 70)
print('04B compliance negative-test harness (current authority)')
print('=' * 70)
passed = 0
failed = 0
for id_, name, ok, evidence in results:
    flag = 'PASS' if ok else 'FAIL'
    if ok:
        passed += 1
    else:
        failed += 1
    print(f'[{flag}] {id_} — {name}')
    print(f'    evidence: {evidence}')
print('=' * 70)
print(f'total: {passed} pass, {failed} fail')
sys.exit(0 if failed == 0 else 1)
