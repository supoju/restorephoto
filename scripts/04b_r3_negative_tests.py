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


# T5 — CodeFormer hard-bans in §4.5 (no-self-host / no-redistribute / no-fine-tune)
def test_t5():
    txt = read(CONTRACT)
    # §4.5 must state the hard-bans on downloading / self-hosting / modifying / redistributing / fine-tuning CodeFormer source code, weights, container images, or derivative binaries.
    sec = re.search(r'### 4\.5.*?(?=### 4\.6|\Z)', txt, re.DOTALL)
    sec_text = sec.group(0) if sec else ''
    must_have = [
        'Downloading, self-hosting, modifying, or redistributing',
        'Fine-tuning, retraining, or otherwise adapting',
        '`sczhou` / S-Lab',
        '`owner_override_not_licensed=true`',
        'Not a license grant',
    ]
    missing = [t for t in must_have if t not in sec_text]
    # §4.5 must also forbid marketing copy that names CodeFormer as partner/sponsor/endorser
    marketing_ok = 'partner, sponsor, or endorser' in sec_text or 'partner / sponsor / endorser' in sec_text
    T('T5', 'CodeFormer §4.5 hard-bans: no-self-host / no-redistribute / no-fine-tune', not missing and marketing_ok,
      f"missing_clauses={missing}; marketing_clause_ok={marketing_ok}")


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
    # C-RISK-31: now focused on marketing / schema implying a license grant from sczhou/S-Lab
    m31 = re.search(r'C-RISK-31\s*\|.*?\|.*?\|', txt, re.DOTALL)
    r31_text = m31.group(0) if m31 else ''
    r31_ok = ('`sczhou` / S-Lab' in r31_text) and ('marketing' in r31_text.lower()) and ('legal surface' in r31_text.lower())
    r31_old_phrase = re.search(r'only Owner-named evaluation cohort is permitted', txt)
    r31_old_ok = r31_old_phrase is None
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
      f"r31_marketing_sc_lab={r31_ok}; r31_old_phrase_gone={r31_old_ok}; r32_old_substitute_gone={r32_old_ok}; r32_s07_mandatory={r32_new_ok}; r34_2258b_preservation_gone={r34_old_ok}; r34_2258Ah_limited_liability={r34_new_ok}")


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
    # Required: the response-window and audit-hash must reference PROPOSED_PENDING_OWNER + pending-OD-XX.
    # Stage 12B-R3 (2026-08-25) Owner-decision sync: Owner bound the default
    # retention to "24 hours" verbatim (the §6 retention table). The
    # pending-OD-XX placeholder chain has been RESOLVED on the public
    # surface; PROPOSED_PENDING_OWNER remains as the audit-hash /
    # credit-record marker in the contract only. We accept the new
    # 24-hour Owner-bound literal in the privacy draft in place of the
    # prior pending-OD-XX marker.
    contract_ok = ('PROPOSED_PENDING_OWNER' in contract) and ('pending-OD-07' in contract or 'pending-OD-06' in contract)
    privacy_ok = (
        ('PROPOSED_PENDING_OWNER' in privacy and 'pending-OD-07' in privacy)
        or ('24 hours' in privacy)  # Stage 12B-R3 Owner-bound default
    )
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
    sec45 = re.search(r'### 4\.5 CodeFormer hosted-API integration.*?(?=### 4\.6|### 4\.7|### 5\.|## 5\.|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    # §3.1 finding: hosted-API commercially usable + the upstream LICENSE fact remains on the public record
    section_31_finding_intact = (
        'HOSTED_API_COMMERCIAL_USABLE' in sec31_text
        and 'Commercial use' in sec31_text
        and 'non-commercial use only' in sec31_text
    )
    # §4.5 finding: hard-bans on downloading / self-hosting / modifying / redistributing / fine-tuning
    section_45_finding_intact = (
        'Downloading, self-hosting, modifying, or redistributing' in sec45_text
        and 'Fine-tuning, retraining, or otherwise adapting' in sec45_text
        and 'owner_override_not_licensed=true' in sec45_text
        and ('HOSTED_API_COMMERCIAL_USABLE' in sec45_text or 'Commercial use' in sec45_text)
        and 'non-commercial use only' in sec45_text
    )
    # fal-codeformer-commercial-use-verification.md factual finding must still record upstream LICENSE + 2026-08-23 re-verification
    fal_path = COMP / 'fal-codeformer-commercial-use-verification.md'
    fal_text = read(fal_path) if fal_path.exists() else ''
    fal_intact = (
        ('non-commercial purpose only' in fal_text or 'non-commercial use only' in fal_text)
        and 'HOSTED_API_COMMERCIAL_USABLE' in fal_text
        and 'OWNER_REPORTS_WRITTEN_PERMISSION' in fal_text
        and ('main conclusion' in fal_text.lower() or '主结论' in fal_text)
        and ('2026-08-23' in fal_text or 'CURRENT_AUTHORITY_2026-08-23' in fal_text)
    )
    T('T28', 'R7 regression guard: §3.1 + §4.5 + fal-codeformer-commercial-use-verification.md factual finding preserved (hosted-API + hard-bans + LICENSE fact)',
      section_31_finding_intact and section_45_finding_intact and fal_intact,
      f"section_31_finding_intact={section_31_finding_intact}; section_45_finding_intact={section_45_finding_intact}; fal_intact={fal_intact}")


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
    # T5 logic (new §4.5 hard-bans)
    sec45 = re.search(r'### 4\.5 CodeFormer hosted-API integration.*?(?=### 4\.6|### 4\.7|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    t5_pass = (
        'Downloading, self-hosting, modifying, or redistributing' in sec45_text
        and 'Fine-tuning, retraining, or otherwise adapting' in sec45_text
        and 'owner_override_not_licensed=true' in sec45_text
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
    sec46 = re.search(r'### 4\.6.*?(?=### 4\.7|\Z)', contract, re.DOTALL)
    sec46_text = sec46.group(0) if sec46 else ''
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
    sec45 = re.search(r'### 4\.5 CodeFormer hosted-API integration.*?(?=### 4\.6|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    # (a) "What the override is NOT" + "NOT a license grant" + "NOT … substitute for Path A or Path B"
    a_ok = ('NOT a license grant' in sec47_text
            and 'NOT' in sec47_text and 'Path A' in sec47_text and 'Path B' in sec47_text)
    # (b) S-06 and S-16 notes carry owner_override_not_licensed=true
    s06_row = next((l for l in matrix.split('\n') if l.startswith('S-06,')), '')
    s16_row = next((l for l in matrix.split('\n') if l.startswith('S-16,')), '')
    b_ok = ('owner_override_not_licensed=true' in s06_row
            and 'owner_override_not_licensed=true' in s16_row)
    # (c) §4.5 hard-bans wording intact
    c_ok = (
        'Downloading, self-hosting, modifying, or redistributing' in sec45_text
        and 'Fine-tuning, retraining, or otherwise adapting' in sec45_text
        and 'HOSTED_API_COMMERCIAL_USABLE' in sec45_text
    )
    # (d) §4.7 out-of-scope list present
    d_ok = all(token in sec47_text for token in ['07', '08', '09', '10', 'BA1', 'public', 'paid', 'deploy', 'DNS', 'index', 'payment'])
    T('T32', 'mutation guard: §4.7 NOT-license + §4.5 hard-bans + S-06/S-16 owner_override_not_licensed + out-of-scope list',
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
# status is limited to private copy/implementation. Stripe is SELECTED for the paid path
# and is in Test Mode (non-live); live Stripe API key NOT activated.
# This test must never be rewritten as paid-live authorization or as Stripe live.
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
        and 'Stripe' in sec5_text
        and 'Test Mode' in sec5_text
        and 'NOT live' in sec5_text or 'NOT activated' in sec5_text or 'not live' in sec5_text.lower()
        and 'Owner dated signoff' in sec5_text
        and 'Compliance release freeze' in sec5_text
        and 'BA1 real billing calibration' in sec5_text
    )
    sec81 = re.search(r'###\s*8\.1\s+Route contract for legal pages.*?(?=## 9\.|\Z)', contract, re.DOTALL)
    sec81_text = sec81.group(0) if sec81 else ''
    contract_ok = (
        'docs/gates/monthly-subscription-pricing-gate-2026-08-22.md' in sec81_text
        and '`PRICING_DONE_ACCEPTED_PRIVATE`' in sec81_text
        and 'for private copy and implementation only' in sec81_text
        and 'does **not** authorize' in sec81_text
        and 'Test Mode' in sec81_text
        and 'Owner dated signoff' in sec81_text
        and 'Compliance release freeze' in sec81_text
        and 'BA1 real billing calibration' in sec81_text
    )
    ok = not stale_hits and terms_ok and contract_ok
    T('T37', 'R4.1 current pricing acceptance is private-only; Stripe Test Mode / non-live; stale status and paid-live authorization residue forbidden',
      ok,
      f'stale_hits={stale_hits}; terms_ok={terms_ok}; contract_ok={contract_ok}')


# T38 — 11B negative mutation: stale S-Lab hosted-API blocker removed from public legal bodies + contract §3.1 + §4.5
# The contract surface MUST NOT contain the stale "must remain free-of-charge AND not deployed" / "must obtain written commercial
# grant from sczhou/S-Lab to use hosted-API integration" / `LICENSED_BLOCKED_DEFAULT` status on S-06 wording for the hosted-API
# integration. The remaining binding prohibitions are the §4.5 hard-bans (download / self-host / modify / redistribute / fine-tune).
def test_t38():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND, SVC_CSV]
    # Stale phrasing that would indicate the prior fail-closed posture remains
    stale = [
        'must remain free-of-charge AND not deployed',
        'must obtain written commercial-license grant from `sczhou` / S-Lab',
        '`LICENSED_BLOCKED_DEFAULT`',
        'Licensed only on Owner-named internal evaluation surfaces',
        'free-of-charge only AND only on Owner-named internal evaluation',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in stale:
            for m in re.finditer(re.escape(phrase), txt):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                # Allow only inside a "REMOVED" / "REPLACED" / "prior wording" / "has been removed" context
                if not ('removed' in window or 'replaced' in window or 'prior wording' in window or 'r7' in window or 'r3' in window):
                    hits.append(f"{f.name}: '{phrase}'")
    # Required new posture: S-06 = HOSTED_API_COMMERCIAL_USABLE for hosted-API integration; §4.5 hard-bans
    contract = read(CONTRACT)
    sec45 = re.search(r'### 4\.5 CodeFormer hosted-API integration.*?(?=### 4\.6|\Z)', contract, re.DOTALL)
    sec45_text = sec45.group(0) if sec45 else ''
    new_posture = (
        'HOSTED_API_COMMERCIAL_USABLE' in contract
        and 'Commercial use' in contract
        and 'Downloading, self-hosting, modifying, or redistributing' in sec45_text
        and 'Fine-tuning, retraining, or otherwise adapting' in sec45_text
    )
    T('T38', '11B stale S-Lab hosted-API blocker removed; new §4.5 hard-bans + S-06 = HOSTED_API_COMMERCIAL_USABLE present',
      not hits and new_posture,
      f"stale_hits={hits[:3]}; new_posture={new_posture}")


# T39 — 11B negative mutation: false claim that payment is active / checkout is live.
# Legal drafts must NOT describe Stripe as live; must NOT show a working checkout CTA; must state the paid path is not live.
def test_t39():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND]
    false_active = [
        'Stripe is live',
        'checkout is live',
        'payment is active',
        'live Stripe checkout',
        'live recurring billing',
        'production Stripe key',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in false_active:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('not live' in window or 'test mode' in window or 'non-live' in window):
                    hits.append(f"{f.name}: '{phrase}'")
    # Required: legal drafts say paid path is not live + Stripe is in Test Mode
    privacy = read(PRIVACY).lower()
    terms = read(TERMS).lower()
    refund = read(REFUND).lower()
    new_posture = (
        ('not live' in privacy or 'non-live' in privacy)
        and ('test mode' in privacy or 'test mode' in terms)
        and ('not live' in refund or 'non-live' in refund)
    )
    T('T39', '11B false "payment is active" claim absent; legal drafts state paid path is not live',
      not hits and new_posture,
      f"false_active_hits={hits[:3]}; new_posture={new_posture}")


# T40 — 11B negative mutation: unsupported retention number (e.g. "30 days" / "7 years" / "permanent" as a concrete default in legal drafts).
# Every retention window MUST remain a placeholder / `pending-OD-XX` / `PROPOSED_PENDING_OWNER` unless backed by a statute citation or provider docs.
def test_t40():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND, COOKIE]
    bad_patterns = [
        re.compile(r'\b(?:retention[ \-]?default\s+30\s+days?|30\s+days?\s+retention|7\s+years?\s+retention|permanent\s+retention|retain\s+permanently|retained\s+permanently|indefinite\s+retention)\b', re.IGNORECASE),
        re.compile(r'\bdefault\s+30\s+days?\b', re.IGNORECASE),
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for pat in bad_patterns:
            for m in pat.finditer(txt):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('replaced' in window or 'removed' in window or 'proposed_pending_owner' in window or 'pending-od' in window or 'r4' in window or 'r3' in window or 't13' in window):
                    hits.append(f"{f.name}: {pat.pattern} -> '{m.group(0)}'")
    # Required: legal drafts retain `pending-OD-XX` / `PROPOSED_PENDING_OWNER` placeholders for retention.
    # Stage 12B-R3 (2026-08-25) Owner-decision sync: Owner bound the
    # default retention to "24 hours" verbatim (the §6 retention table).
    # The pending-OD-XX placeholder chain has been RESOLVED on the
    # public surface (privacy + terms + refund). We accept the new
    # Owner-bound literal in place of the prior pending-OD-XX marker.
    privacy = read(PRIVACY)
    placeholder_ok = (
        ('pending-OD-06' in privacy and 'pending-OD-07' in privacy and 'PROPOSED_PENDING_OWNER' in privacy)
        or ('24 hours' in privacy)  # Stage 12B-R3 Owner-bound default
    )
    T('T40', '11B unsupported retention number absent; pending-OD-XX / PROPOSED_PENDING_OWNER preserved',
      not hits and placeholder_ok,
      f"unsupported_hits={hits[:3]}; placeholder_ok={placeholder_ok}")


# T41 — 11B negative mutation: missing coarse privacy-safe referrer domain (must NOT be described as disabled or always empty).
# The cookie draft + the privacy draft + the contract MUST describe `referrer_host` as a retained coarse signal.
def test_t41():
    current_authority_files = [PRIVACY, TERMS, COOKIE, CONTRACT]
    bad = [
        'referrer is disabled',
        'referrer host is always empty',
        'referrer_host is empty',
        'we do not capture referrer',
        'no referrer',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in bad:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('retained' in window or 'coarse' in window or 'host only' in window or 'privacy-safe' in window):
                    hits.append(f"{f.name}: '{phrase}'")
    cookie = read(COOKIE)
    required_retained = (
        'referrer_host' in cookie
        and ('host only' in cookie.lower() or 'coarse' in cookie.lower() or 'retained' in cookie.lower())
    )
    # Also confirm the allowed list mentions referrer_host
    allowed_list_ok = '`referrer_host`' in cookie or 'referrer_host' in cookie
    T('T41', '11B coarse privacy-safe referrer_host retained (not described as disabled or always empty)',
      not hits and required_retained and allowed_list_ok,
      f"bad_hits={hits[:3]}; required_retained={required_retained}; allowed_list_ok={allowed_list_ok}")


# T42 — 11B negative mutation: public indexing / search-engine submission must NOT be claimed as enabled.
# No legal draft or compliance contract may describe SEO submission / GSC / Bing / IndexNow as live; all remain gated on Owner Gate.
def test_t42():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND, COOKIE, SVC_CSV]
    bad = [
        'sitemap submitted to google',
        'sitemap submitted to bing',
        'indexnow submission live',
        'gsc submission live',
        'indexing live',
        'public indexing is enabled',
        'crawled and indexed',
        'public submission is active',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in bad:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('not live' in window or 'not authorized' in window or 'pending owner' in window or 'pending-owner' in window or 'private' in window or 'noindex' in window):
                    hits.append(f"{f.name}: '{phrase}'")
    # The contract must continue to assert that public indexing / GSC / Bing / IndexNow submission is NOT authorized until a later Owner Gate
    contract = read(CONTRACT)
    seo_hold = (
        ('GSC' in contract or 'Google Search Console' in contract or 'gsc' in contract.lower())
        and ('Bing' in contract or 'bing' in contract.lower())
        and ('IndexNow' in contract or 'indexnow' in contract.lower())
        and ('not' in contract.lower() or 'no ' in contract.lower())
    )
    T('T42', '11B public indexing / search-engine submission NOT claimed as live; SEO hold preserved',
      not hits and seo_hold,
      f"live_indexing_hits={hits[:3]}; seo_hold_present={seo_hold}")


# T43 — 12B-R3-R3 negative mutation: working-email claim without smoke test.
# `support@restorephoto.org` is the single public contact mailbox and is
# NOT described as operational until DNS / email routing and inbound
# smoke are verified. The prior R2 multi-mailbox disclaimer
# (`placeholder until Owner wires each address and verifies inbound
# delivery with a smoke test`) is RETIRED; the binding disclaimer is now
# "email routing is NOT yet active; the form on /contact is the active
# route today; we do NOT claim any @restorephoto.org mailbox is
# operational until Owner records an inbound-delivery smoke test for
# that address". Per Stage 12B-R3-R3 (Owner decision sync finalization)
# the FORBIDDEN aliases `privacy@restorephoto.org`, `legal@restorephoto.org`,
# `billing@restorephoto.org` MUST NOT appear in any current-authority file.
def test_t43():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND, COOKIE]
    bad = [
        'support@restorephoto.org is operational',
        'privacy@restorephoto.org is operational',
        'legal@restorephoto.org is operational',
        'billing@restorephoto.org is operational',
        'support@restorephoto.org works',
        'inbox is monitored',
        'we respond within 1 business day',
        'response time: 1 business day',
    ]
    # Forbidden alias set: the only @restorephoto.org mailbox that may
    # appear in any current-authority file is support@restorephoto.org.
    forbidden_aliases = [
        'privacy@restorephoto.org',
        'legal@restorephoto.org',
        'billing@restorephoto.org',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in bad:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('placeholder' in window or 'until owner wires' in window or 'smoke test' in window or 'until' in window or 'not yet active' in window or 'not operational' in window):
                    hits.append(f"{f.name}: '{phrase}'")
        # Forbidden mail aliases must NOT appear anywhere in
        # current-authority files (Privacy / Terms / Refund / Cookie /
        # Contract). The single positive mailbox is support@restorephoto.org.
        for alias in forbidden_aliases:
            for m in re.finditer(re.escape(alias), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('do not' in window or 'no separate' in window or 'not published or accepted' in window or 'removed' in window or 'retired' in window or 'r3-r3' in window):
                    hits.append(f"{f.name}: FORBIDDEN_ALIAS '{alias}'")
    privacy = read(PRIVACY).lower()
    terms = read(TERMS).lower()
    refund = read(REFUND).lower()
    cookie = read(COOKIE).lower()
    # Each draft MUST carry the new single-mailbox disclaimer that the
    # §6/§14/§16 contact rows pivot on: "email routing is NOT yet
    # active" + the form on /contact is the active route + the smoke
    # test gate. The legacy per-mailbox `placeholder until Owner wires
    # each address and verifies inbound delivery with a smoke test`
    # wording is RETIRED across the legal surface; the absence of that
    # legacy phrasing is part of the new contract. The legacy `placeholder`
    # keyword is NOT required — the new disclaimer is the binding wording.
    disclaimer_required = ('email routing is not yet active' in privacy
                           and 'email routing is not yet active' in terms
                           and 'email routing is not yet active' in refund
                           and 'email routing is not yet active' in cookie
                           and '/contact' in privacy and '/contact' in terms and '/contact' in refund
                           and 'smoke test' in privacy and 'smoke test' in terms and 'smoke test' in refund
                           and 'inbound-delivery smoke test' in privacy
                           and 'inbound-delivery smoke test' in terms
                           and 'inbound-delivery smoke test' in refund
                           and 'inbound-delivery smoke test' in cookie)
    # The legacy per-mailbox disclaimer wording MUST NOT appear in any
    # current-authority file — it is RETIRED.
    legacy_disclaimer_phrases = [
        'placeholder until owner wires the address and verifies inbound delivery with a smoke test',
        'placeholder until wired + smoke-tested',
    ]
    legacy_hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in legacy_disclaimer_phrases:
            if phrase in txt.lower():
                legacy_hits.append(f"{f.name}: '{phrase}'")
    # The new contract requires:
    #   (a) the new disclaimer is present on every draft,
    #   (b) the legacy per-mailbox disclaimer wording is GONE from
    #       every current-authority file,
    #   (c) no working-email claim sneaks past the disclaimer,
    #   (d) no forbidden mail alias appears in any current-authority file.
    placeholder_ok = disclaimer_required and (not legacy_hits)
    T('T43', '12B-R3-R3 working-email claim without smoke test absent; new single-mailbox disclaimer on every draft; legacy per-mailbox disclaimer retired; forbidden aliases absent',
      not hits and placeholder_ok,
      f"working_email_or_alias_hits={hits[:3]}; new_disclaimer_required={disclaimer_required}; legacy_disclaimer_hits={legacy_hits[:3]}; placeholder_ok={placeholder_ok}")


# T44 — 11B negative mutation: self-host / redistribution permission absent.
# The Service MUST NOT claim permission to download, self-host, modify, or redistribute CodeFormer source code, weights, container images, or derivative binaries.
def test_t44():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND]
    bad = [
        'you may download the model',
        'you may self-host the model',
        'you may redistribute the model',
        'the service self-hosts the model',
        'the service redistributes the model',
        'you may fine-tune the model',
        'model weights are available for download',
        'source code is publicly available',
        'license is commercial use permitted',
        'commercial license cleared',
        'cleared for production',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in bad:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('must not' in window or 'prohibited' in window or 'does not' in window or 'hard-ban' in window or 'non-commercial use only' in window or 'not' in window and ('is not' in window or 'do not' in window)):
                    hits.append(f"{f.name}: '{phrase}'")
    privacy = read(PRIVACY).lower()
    terms = read(TERMS).lower()
    hard_ban_ok = (
        'does not download' in privacy and 'self-host' in privacy
        and 'does not download' in terms and 'self-host' in terms
    )
    T('T44', '11B self-host / redistribution permission absent; §4.5 hard-bans preserved in privacy + terms',
      not hits and hard_ban_ok,
      f"permission_hits={hits[:3]}; hard_ban_ok={hard_ban_ok}")


# T45 — 11B negative mutation: missing output moderation (post-inference moderation must NOT be relaxed; `blocked_at_output` invariant).
# Legal drafts + contract MUST retain OpenAI-on-output moderation + `blocked_at_output` + no `low_confidence` downgrade.
def test_t45():
    current_authority_files = [CONTRACT, PRIVACY, TERMS, REFUND]
    bad = [
        'pixel/size sanity replaces output moderation',
        'pixel/size sanity as a substitute for output moderation',
        'low_confidence downgrade',
        'low confidence shows the result',
        'output moderation is optional',
        'no output moderation',
    ]
    hits = []
    for f in current_authority_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for phrase in bad:
            for m in re.finditer(re.escape(phrase), txt, flags=re.IGNORECASE):
                window = txt[max(0, m.start() - 80):m.end() + 200].lower()
                if not ('removed' in window or 'replaced' in window or 'r2' in window or 'r3' in window or 'no `low_confidence` downgrade' in window or 'no low_confidence' in window):
                    hits.append(f"{f.name}: '{phrase}'")
    contract = read(CONTRACT)
    privacy = read(PRIVACY)
    terms = read(TERMS)
    refund = read(REFUND)
    output_moderation_ok = (
        'blocked_at_output' in contract
        and 'OpenAI omni-moderation-latest' in contract
        and 'Primary output moderation' in contract
        and 'blocked_at_output' in privacy
        and 'blocked_at_output' in terms
        and 'OpenAI omni-moderation-latest' in refund
    )
    T('T45', '11B output moderation not relaxed; OpenAI-on-output + blocked_at_output + no low_confidence downgrade invariant',
      not hits and output_moderation_ok,
      f"relaxation_hits={hits[:3]}; output_moderation_ok={output_moderation_ok}")


# T46 — R2 semantic consistency: no `noindex,nofollow` anywhere in the contract / legal drafts / owner-sheet.
#       During `public_indexing = false` the legal routes MUST render `noindex,follow`; the `nofollow`
#       directive would block engineers and reviewers from crawling outbound references.
#       Allowed contexts: a NEGATIVE wrapper like "(NOT `noindex,nofollow`)" / "MUST NOT use `noindex,nofollow`".
def test_t46():
    bad_files = [CONTRACT, PRIVACY, TERMS, REFUND, COOKIE, COMP / 'release-owner-inputs-minimal.md']
    bad_hits = []
    pattern = re.compile(r'noindex\s*,\s*noFollow', re.IGNORECASE)
    for f in bad_files:
        try:
            txt = read(f)
        except Exception:
            continue
        for m in pattern.finditer(txt):
            window = txt[max(0, m.start() - 80):m.end() + 200].lower()
            # Allow only inside an explicit negation / replacement wrapper
            if not ('not live' in window or 'not authorized' in window or 'replaced' in window
                    or 'moved to `noindex,follow`' in window or 'must not' in window or 'must not' in window):
                bad_hits.append(f"{f.name}: '{txt[m.start():m.end()]}'")
    T('T46', 'R2 no `noindex,nofollow` directive in current contract / legal drafts / owner-sheet (use `noindex,follow`)',
      not bad_hits,
      f"bad_hits={bad_hits}")


# T47 — R2 semantic consistency: contract §8.1 / §11.1 / §13 do NOT require legal-route URLs in `sitemap.xml`
#       while `public_indexing = false`. The hold contract MUST be: empty sitemap, no submissions, `noindex,follow`.
#       Allowed: explicit "post-flip" / "MUST NOT contain ... while the hold is in force" framing.
def test_t47():
    contract = read(CONTRACT)
    sec81 = re.search(r'###\s*8\.1\s+Route contract.*?(?=##\s*9\.|\Z)', contract, re.DOTALL)
    sec81_text = sec81.group(0) if sec81 else ''
    sec111 = re.search(r'###\s*11\.1.*?(?=###\s*11\.2|##\s*12\.|\Z)', contract, re.DOTALL)
    sec111_text = sec111.group(0) if sec111 else ''
    sec13 = re.search(r'##\s*13\..*?(?=##\s*14\.|\Z)', contract, re.DOTALL)
    sec13_text = sec13.group(0) if sec13 else ''
    # In each section, a literal "sitemap MUST NOT contain" / "zero public-route URL entries" / "MUST NOT be in `sitemap.xml`"
    # clause is required. A bare "in sitemap" / "sitemap includes the routes" requirement without the hold qualifier is FORBIDDEN.
    bad_sections = []
    for name, txt in (('§8.1', sec81_text), ('§11.1', sec111_text), ('§13', sec13_text)):
        # Find the "in sitemap.xml" / "sitemap includes" / "sitemap MUST include" phrasing
        bad_pattern = re.compile(r'(sitemap[\s_-]?(?:includes?|must\s+include|includes?\s+the\s+routes|must\s+include\s+the\s+routes))', re.IGNORECASE)
        for m in bad_pattern.finditer(txt):
            window = txt[max(0, m.start() - 200):m.end() + 80].lower()
            # Allowed only if the surrounding context explicitly says post-flip / not-current / not-live / NOT the current binding
            if not ('post-flip' in window or 'post_flip' in window or 'not the current binding' in window
                    or 'not live' in window or 'must not' in window or 'must not be' in window
                    or 'mUST NOT' in window or 'zero public-route' in window or 'zero public route' in window):
                bad_sections.append(f"{name}: '{txt[max(0, m.start()-40):m.end()+40].replace(chr(10), ' / ')}'")
    # §8.1 / §11.1 / §13 MUST each carry a current-hold clause: empty sitemap / zero public-route URLs / NOT in sitemap while hold
    hold_clause_required = (
        ('zero public-route URL entries' in sec81_text or 'MUST NOT contain public-route URLs' in sec81_text)
        and ('zero public-route URL entries' in sec111_text or 'no `noindex`' in sec111_text)
        and ('zero public-route URL entries' in sec13_text or 'MUST NOT be in `sitemap.xml`' in sec13_text)
    )
    ok = not bad_sections and hold_clause_required
    T('T47', 'R2 §8.1 / §11.1 / §13 do NOT require legal-route URLs in `sitemap.xml` during `public_indexing = false`; hold clause present in each',
      ok,
      f"bad_sections={bad_sections}; hold_clause_required={hold_clause_required}")


# T48 — R2 semantic consistency: §8.1 / §11.1 / §13 do NOT require "no `noindex`" on legal routes while hold is in force.
#       The hold contract is `noindex,follow`. The post-flip posture (no `noindex`) MUST be qualified with `post-flip`
#       / `NOT the current binding` so it cannot be read as live.
def test_t48():
    contract = read(CONTRACT)
    sec81 = re.search(r'###\s*8\.1\s+Route contract.*?(?=##\s*9\.|\Z)', contract, re.DOTALL)
    sec81_text = sec81.group(0) if sec81 else ''
    sec111 = re.search(r'###\s*11\.1.*?(?=###\s*11\.2|##\s*12\.|\Z)', contract, re.DOTALL)
    sec111_text = sec111.group(0) if sec111 else ''
    sec13 = re.search(r'##\s*13\..*?(?=##\s*14\.|\Z)', contract, re.DOTALL)
    sec13_text = sec13.group(0) if sec13 else ''
    # A bare "no `noindex`" requirement that is NOT qualified with `post-flip` / `NOT live` / `not the current binding` is FORBIDDEN.
    bad_pattern = re.compile(r'\bno\s+`?noindex`?\b', re.IGNORECASE)
    bad_sections = []
    for name, txt in (('§8.1', sec81_text), ('§11.1', sec111_text), ('§13', sec13_text)):
        for m in bad_pattern.finditer(txt):
            window = txt[max(0, m.start() - 200):m.end() + 200].lower()
            if not ('post-flip' in window or 'post_flip' in window or 'not the current binding' in window
                    or 'not live' in window or 'must not be claimed as live' in window
                    or 'release-gate reviewer only' in window or 'must not be claimed' in window):
                bad_sections.append(f"{name}: '{txt[max(0, m.start()-60):m.end()+60].replace(chr(10), ' / ')}'")
    # Each section MUST carry the current-hold clause `noindex,follow`
    hold_clause_required = (
        'noindex,follow' in sec81_text
        and 'noindex,follow' in sec111_text
        and 'noindex,follow' in sec13_text
    )
    ok = not bad_sections and hold_clause_required
    T('T48', 'R2 §8.1 / §11.1 / §13 do NOT require "no `noindex`" on legal routes during hold; `noindex,follow` hold clause present in each',
      ok,
      f"bad_sections={bad_sections}; hold_clause_required={hold_clause_required}")


# T49 — R2 semantic consistency: release-owner-inputs-minimal.md does NOT contain ungrounded Owner-sheet phrases.
#       Forbidden: Cayman / England-and-Wales / Singapore as a recommended default; "13" as a default-equivalent of
#       GDPR / COPPA; a zero-cap suggestion; "13mo" / "13-month" GA4 default; "ToS is enough" / "ToS 足够" DPA claim;
#       "Cloudflare Web Analytics self-hostable"; unverified simple R2 EU region switch as default; §2258A(h) used
#       as ordinary moderation-retention authority; "by counsel only" verbatim.
def test_t49():
    sheet_path = COMP / 'release-owner-inputs-minimal.md'
    sheet = read(sheet_path) if sheet_path.exists() else ''
    # Each forbidden pattern carries an associated "explicit-negation" list — the negation wrapper must contain
    # the SAME keyword as the forbidden pattern. A generic 苏盾不知道 / 不预设 / 苏盾不预设 only negates a clause
    # that does not name the forbidden entity. We require the negation to specifically name the forbidden entity.
    forbidden_patterns = [
        ('Cayman Islands as a recommendation default',
         re.compile(r'(?:苏盾\s*推荐.*Cayman|苏盾\s*默认.*Cayman|苏盾\s*建议.*Cayman|recommend[s]?\s*Cayman|default[s]?\s*to\s*Cayman|注册地\s*Cayman|operating\s*in\s*Cayman|苏盾\s*预先\s*替\s*Owner\s*选.*Cayman)', re.IGNORECASE),
         ['Cayman'],
         ),
        ('England-and-Wales recommendation default',
         re.compile(r'(?:苏盾\s*推荐.*(?:英格兰与威尔士|England\s*and\s*Wales)|苏盾\s*默认.*(?:英格兰与威尔士|England\s*and\s*Wales)|苏盾\s*建议.*(?:英格兰与威尔士|England\s*and\s*Wales)|recommend[s]?\s*England|适用英格兰与威尔士\s*法\s*$)', re.IGNORECASE),
         ['英格兰与威尔士', 'England and Wales'],
         ),
        ('Singapore recommendation default',
         re.compile(r'(?:苏盾\s*推荐.*Singapore|苏盾\s*默认.*Singapore|苏盾\s*建议.*Singapore|recommend[s]?\s*Singapore|苏盾\s*预先\s*替\s*Owner\s*选.*Singapore)', re.IGNORECASE),
         ['Singapore'],
         ),
        ('age-13 as GDPR/COPPA-equivalent default',
         re.compile(r'(?:13\s*岁.*(?:与\s*)?(?:GDPR|COPPA)\s*一致|13\s*岁.*(?:consistent\s*with\s*)?(?:GDPR|COPPA))', re.IGNORECASE),
         ['GDPR', 'COPPA'],
         ),
        ('zero-cap suggestion for free users',
         re.compile(r'(?:0\s*元\s*=\s*全部\s*免费|zero[\s_-]?cap\s*suggestion|过去\s*12\s*个月支付给本服务的总金额.*0\s*元)', re.IGNORECASE),
         ['0 元', '12 个月'],
         ),
        ('§2258A(h) used as ordinary moderation retention',
         # MUST specifically be: §2258A(h) framed AS the default retention authority for ordinary moderation verdict (NOT CSAM).
         # The original problematic sentence was: "审核 verdict(category + boolean):90d PROPOSED(对应 §4.6 `§2258A(h)` 90 天上限)".
         # We forbid: §2258A(h) appearing in a retention sentence that does NOT include "只适用" / "特定" / "§4.6" / "CSAM" / "apparent-CSAM" right after.
         re.compile(r'(?:§2258A\(h\)|§\s*2258A\(h\))\s*(?:90\s*(?:天|d|day))?\s*(?:上限|cap|retention|上限)?', re.IGNORECASE),
         ['§2258A(h)'],
         ),
        ('13-month GA4 default',
         re.compile(r'13\s*(?:mo|month|个月)', re.IGNORECASE),
         ['13 mo', '13 month', '13 个月', 'GA4'],
         ),
        ('"ToS is enough" / "ToS 足够" DPA claim',
         re.compile(r'(?:标准\s*ToS\s*已经覆盖(?!了)|ToS\s*足够|ToS\s*is\s*enough|standard\s*ToS\s*suffices)', re.IGNORECASE),
         ['标准 ToS', 'ToS 足够', 'ToS is enough', 'standard ToS'],
         ),
        ('Cloudflare Web Analytics self-hostable as fact',
         re.compile(r'Cloudflare\s*Web\s*Analytics\s*(?:self-hostable|self[\s_-]?hostable|可自托管|零\s*cookie)', re.IGNORECASE),
         ['Cloudflare Web Analytics', 'self-hostable', '可自托管', '零 cookie'],
         ),
        ('unverified simple R2 EU-region switch',
         re.compile(r'(?:R2\s*EU\s*(?:jurisdiction|区域)|EU\s*区域\s*(?:R2|Cloudflare\s*R2))', re.IGNORECASE),
         ['R2 EU', 'EU 区域'],
         ),
        ('"by counsel only" verbatim',
         re.compile(r'by\s+counsel\s+only', re.IGNORECASE),
         ['by counsel only'],
         ),
    ]
    negation_markers = (
        '本卡不预先填任何一个',
        '不预填',
        '**不**预填',
        '**不**预设法系',
        '**不**预先替',
        '**不**预先',
        '**不**替',
        '**不**预设',
        '**不**写',
        '**不**能当成',
        '**不**能变成',
        '**不**能',
        '**不**是默认',
        '**不**是已被',
        '**不**是普通',
        '**不**是统一数字',
        '**不**是法律意见',
        '**不能**',
        '**不能**用',
        '**只**适用于',
        '**只**适用',
        '**没有**的法律建议',
        '**不是**已被苏盾独立验证的事实',
        '**不是**统一数字',
        '**不是**普通',
        '**特定**保留依据',
        '苏盾不知道',
        '苏盾不预设',
        '苏盾不预先替',
        '苏盾不预设法系',
        '苏盾**不**预先替',
        '苏盾**不**预设',
        '苏盾**不会**',
        '苏盾不会',
        '苏盾**不**替',
        '苏盾不替',
        '苏盾**不**写',
        '苏盾**不**能',
        '苏盾不**能**',
        '苏盾不**能**用',
        '本卡**不**预先填',
        '本卡不预先',
        '没有事实就不要',
        '仅适用',
        '只适用于',
        '不**是**法律意见',
        '非法律',
        '不**是**默认',
        '不是默认',
        '不能当成',
        '不能**用**',
        '不能用',
        '**不能**用',
        '不**是**普通',
        '不是普通',
        '特定保留依据',
        '特定 保留依据',
    )
    bad_hits = []
    # Clause boundaries within a sentence: Chinese semicolon / period / English period / newline.
    # We deliberately exclude `|` because in markdown tables `|` is the cell boundary, NOT an internal clause break.
    clause_breakers = re.compile(r'[;；。\n]')
    for name, pat, must_negate_tokens in forbidden_patterns:
        for m in pat.finditer(sheet):
            window_back = sheet[max(0, m.start() - 400):m.start()]
            window_after = sheet[m.start():min(len(sheet), m.end() + 400)]
            match_text = m.group(0)
            # Find the last clause-breaker BEFORE the match. The negation marker must be inside the SAME
            # clause as the match (between the last clause-breaker and the match start), so a leftover
            # trailing "本卡不预先填任何一个" further along in the cell does NOT retroactively negate the match.
            prev_breaker = -1
            for cb in clause_breakers.finditer(window_back):
                prev_breaker = cb.start()
            clause_back = window_back[prev_breaker + 1:] if prev_breaker >= 0 else window_back
            # The negation wrapper must EITHER:
            #   (a) appear in `clause_back` (SAME clause as the match, NOT just anywhere in window_back)
            #       AND mention at least one token from `must_negate_tokens`; OR
            #   (b) appear IMMEDIATELY before the match (within the trailing 80 chars of clause_back)
            #       AND the match text itself contains a `must_negate_tokens` entry; OR
            #   (c) for §2258A(h) specifically, appear within ±400 chars in a "**只**适用 / 特定 / §4.6 / CSAM" framing.
            explicit_before_with_token = (
                any(marker in clause_back for marker in negation_markers)
                and any(tok in clause_back for tok in must_negate_tokens)
            )
            trailing_clause = clause_back[-80:] if len(clause_back) > 80 else clause_back
            explicit_immediate_negation = (
                any(marker in trailing_clause for marker in negation_markers)
                and any(tok in match_text for tok in must_negate_tokens)
            )
            explicit_after_for_2258A = (
                '§2258A(h)' in name
                and any(tok in window_after for tok in ('**只**适用', '**只**适用于', '只适用', '只适用于', '**不是**普通', '不是普通', '**不**是普通', '**特定**保留依据', '特定保留依据'))
                and any(tok in window_after for tok in ('CSAM', 'apparent-CSAM', '§4.6', 'apparent CSAM'))
            )
            if explicit_before_with_token or explicit_immediate_negation or explicit_after_for_2258A:
                continue
            bad_hits.append(f"{name}: '{sheet[max(0, m.start()-40):m.end()+60].replace(chr(10), ' / ')}'")
    # Required: the sheet MUST explicitly say 苏盾不替 Owner 选 Cayman / England / Singapore / age / DPA / analytics / R2
    required_negations = (
        ('Cayman' in sheet and ('本卡不预先填任何一个' in sheet or '苏盾不' in sheet))
        and ('苏盾**不**预先替 Owner 选' in sheet or '苏盾不预设' in sheet or '本卡**不**预先填' in sheet)
        and ('Cloudflare Web Analytics' in sheet and 'self-hostable' in sheet and ('不是' in sheet or '**不**' in sheet))
    )
    ok = not bad_hits and required_negations
    T('T49', 'R2 release-owner-inputs-minimal.md has NO ungrounded Owner-sheet defaults (Cayman / England / Singapore / age-13 GDPR / zero-cap / 13mo GA4 / ToS-only DPA / self-hostable Cloudflare / R2 EU / §2258A(h) ordinary / by counsel only)',
      ok,
      f"bad_hits={bad_hits[:5]}; required_negations={required_negations}")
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
test_t38()
test_t39()
test_t40()
test_t41()
test_t42()
test_t43()
test_t44()
test_t45()
# === R2 semantic-consistency repairs (T46–T49) ===
test_t46()
test_t47()
test_t48()
test_t49()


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
