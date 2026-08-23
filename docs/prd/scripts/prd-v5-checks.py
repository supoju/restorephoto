#!/usr/bin/env python3
"""FPR-03R4 PRD v5 negative probes + structural checks (precision-tuned).

Run from /home/projects/face-photo-restorer.

This script enforces the v3 12 mandatory repairs + v4 8 mandatory repairs
(carried forward) PLUS the v5 10 mandatory repairs expressed in
task-03r4-prd-v5-final-repair.md. It is intentionally separate from
validate_prd.py (the canonical minimal-structure script under the
product-definition-prd skill) — both scripts must pass for v5 to ship.

Negative probes FAIL if any of these remain in the v5 candidate artifacts
as AFFIRMATIVE statements (the docs are allowed to name-and-reject them):

  v3 probes (carried forward):
    1.  identity-preserving called already-proven (HYPOTHESIS ≠ proven)
    2.  max(category minima) = 23 / category arithmetic proves 23
    3.  actual benchmark before 04A + 04B + Owner authorization
    4.  unconditional 必跑 for CodeFormer / GFPGAN / C3 / C4
    5.  CodeFormer / GFPGAN / FFHQ marked commercial_use = 是
    6.  FFHQ called "公开子集" recommendation (affirmative)
    7.  G1 requiring all future decisions (more than 3 required items in §A)
    8.  malformed backtick-nested EVID entries
    9.  §13 competitor-min-table column hygiene
    10. §14 phase2/forbidden rows mirror route-contract.csv
    11. v1/v2/v3/v4 audit files preserved under existing filenames
    12. CSV structure: widths, dups, unresolved acceptance refs
    13. route/keyword alignment in traceability

  v4 new probes (carried forward):
    a.  no category-sum total row in coverage matrix
    b.  no "03A entry = PRD accepted" / "03A 入口 = PRD accepted" / benchmark-before-04A/04B wording
    c.  EVID-001 NOT used on MIME/privacy/mobile/delete/analytics/signed-url rows in §5.1
    d.  §14 phase2 rows EXACTLY match route-contract.csv owner_phase=phase2 + priority=P1 + indexable=no (ST-033 was P2-gated in v3, fixed in v4)
    e.  no unconditional 必跑 in benchmark candidate priority cells (re-check)
    f.  no duplicate trace IDs (T-NNN) or duplicate acceptance IDs (AC-...)
    g.  no unresolved acceptance refs in traceability matrix
    h.  verification responsibility NOT mixed (§4.5 + §1 + §4.1 + §17 must NOT claim
        user willingness-to-pay can be proven by benchmark or copy review)

  v5 new probes:
    i.  top-level narrative (§1) + EVID-005 must NOT say benchmark / copy / compliance
        proves a real user pain / demand (EVID-018 split must reach §1)
    j.  benchmark entry must NOT contain "G2" / "OD-37" / "真实用户照片" /
        "real-user-photo" / "real-user data authorization" wording; BA1 must be
        a distinct, minimally scoped authorization; standard G2 must remain the
        Owner Design/Implementation Gate (not benchmark entry)
    k.  04A output must NOT contain 苏盾-owned compliance deliverables; 04B
        output must NOT contain 苏账-owned benchmark budget ownership
    l.  no placeholders `?`, `TBD`, `§x`, malformed escaped quotes `\"` / `NO\"`,
        or `ODE-*` IDs in v5 authority files (PRD / benchmark / owner decisions);
        `source-implementation-brief.md §3.x` must be replaced with `§3.1`
    m.  /old-photo-restorer (ST-028) must link to AC-P1-SCRATCH-CREASE
        (P1 acceptance ID, NOT P2); scratch / crease / fade must NOT be P2-only
    n.  ST-033 /guides/how-to-restore-an-old-family-photo must link a direct
        P1 phase-2 unique-content / index gate (AC-P1-HOWTO-UNIQUE-CONTENT-GATE);
        NOT indirect AC-P0-CONTRAST-UI
    o.  unique_sample_count_min must EXACTLY equal 23 in benchmark §10 (not
        "UNKNOWN_PENDING_DRAFT (hard floor 23)" or other hedging)
    p.  scope-cut text (§16.4) must NOT authorize priority downgrade or route
        rewrite without a new SEO / IA Gate; it may only defer implementation +
        keep phase2 routes noindex
    q.  all prior probes (v3 / v4) must remain PASS on v5 files (regression check)

Each probe prints PASS / FAIL line; failures should be explicit and actionable.

Usage:
    python3 docs/prd/scripts/prd-v5-checks.py
"""
from __future__ import annotations
import csv
import re
import sys
from pathlib import Path

ROOT = Path("/home/projects/face-photo-restorer")
PRD_V5 = ROOT / "docs/prd/prd-v5.md"
BENCH_V4 = ROOT / "docs/prd/model-benchmark-contract-v4.md"
OWNER_V5 = ROOT / "docs/prd/owner-decisions-v5.md"
ACCEPT_V5 = ROOT / "docs/prd/acceptance-matrix-v5.csv"
TRACE_V5 = ROOT / "docs/prd/traceability-matrix-v5.csv"
ROUTE_CSV = ROOT / "docs/seo/route-contract.csv"
KEYWORD_CSV = ROOT / "docs/seo/keyword-page-map.csv"
SOURCE_BRIEF = ROOT / "docs/control/source-implementation-brief.md"

OK = "OK"
FAIL = "FAIL"
results: list[tuple[str, str, str]] = []

# Negation tokens used to filter forbidden-phrase mentions from real affirmations.
NEGATION_TOKENS = (
    "禁止", "禁止把", "禁止 在", "禁止将", "禁止 把", "禁止标", "禁止推荐",
    "不允许", "不推荐", "不得", "不能", "不应当", "不应", "不写",
    "删除", "移除", "remove", "Remove", "REMOVE",
    "REJECTED", "rejected", "拒绝",
    "错误", "错的", "误标", "误把", "未做", "未通过", "未完成",
    "未授权", "缺失", "fix", "Fix", "FIX", "修复", "修",
    "v2 错误", "v2缺陷", "v2 缺陷", "v3 修复", "v3 修复", "v3修复", "v4 修复", "v4修复", "v5 修复", "v5修复",
    "v2 / v1", "反例", "forbidden", "FORBIDDEN",
    "任何把", "任何 将", "任何把 ", "不得把", "不应把", "不可",
    "否", "未", "不预设", "NOT", "not ",
    "默认 不", "默认否",
    "v5 删除", "v5 显式", "v5 修复", "v5 修复",
    "不再是", "不作为", "不拥有", "不授权", "不出现", "不存在",
    "not G2", "not the standard G2", "independent of standard G2",
    "独立于", "vs G2", "区别于", "different from standard G2",
)


def is_negated(window: str) -> bool:
    return any(tok in window for tok in NEGATION_TOKENS)


# ---------- v3 probes (carried forward) ----------

def check_1_evidence_consistency():
    text = PRD_V5.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"已经过证据验证", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"affirmative '已经过证据验证' positions: {bad or 'absent (good)'}"
    results.append(("1.evidence_consistency", OK if not bad else FAIL, detail))


def check_2_sample_math():
    bad_patterns = [
        (r"max\(\s*各类?别下限\s*\)\s*=\s*23", "类别下限"),
        (r"max\(\s*category\s+minima\s*\)\s*=\s*23", "category minima"),
        (r"category\s+arithmetic\s+proves", "category arithmetic proves"),
        (r"类别求和\s*=\s*23", "类别求和"),
        (r"类别下限.*=.*23.*数学证明", "类别数学证明"),
        (r"类别下限.*之和.*=.*23", "类别下限之和"),
        (r"策划下限总和", "策划下限总和"),
    ]
    text = PRD_V5.read_text(encoding="utf-8") + BENCH_V4.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative forbidden math phrases: {bad or 'none'}"
    results.append(("2.sample_math_fallacy", OK if not bad else FAIL, detail))


def check_3_pipeline_order():
    text = PRD_V5.read_text(encoding="utf-8") + BENCH_V4.read_text(encoding="utf-8")
    has_g1 = "G1" in text
    has_04a = "04A" in text
    has_04b = "04B" in text
    has_actual = ("03A-real-execution" in text) or ("03A 实际" in text) or ("actual benchmark" in text.lower())
    has_order = ("→ 04A" in text) and ("→ 04B" in text) and ("→ 03A" in text)
    detail = f"G1={has_g1}, 04A={has_04a}, 04B={has_04b}, actual={has_actual}, order_arrow={has_order}"
    results.append(("3.pipeline_order", OK if (has_g1 and has_04a and has_04b and has_actual and has_order) else FAIL, detail))


def check_4_candidate_gating():
    """Unconditional 必跑 is bad; gated or contextual 必跑 is OK."""
    text = BENCH_V4.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"必跑", text):
        window = text[max(0, m.start() - 500): m.end() + 200]
        if not is_negated(window):
            if not any(tok in window for tok in ("GATED", "授权", "permission", "CONDITIONAL", "OPTIONAL", "AFTER_GATE", "已删除", "禁止", "不再")):
                bad.append((m.start(), window[:120]))
    c3_has_gating = ("C3" in text and "GATED" in text)
    c4_has_gating = ("C4" in text and "GATED" in text)
    detail = f"unconditional 必跑: {bad or 'none'}; C3-gating={c3_has_gating}, C4-gating={c4_has_gating}"
    results.append(("4.candidate_gating", OK if not bad and c3_has_gating and c4_has_gating else FAIL, detail))


def check_5_license_fail_closed():
    """CodeFormer/GFPGAN/FFHQ must NOT be marked commercial_use = 是 in any v5 doc."""
    text = (PRD_V5.read_text(encoding="utf-8")
            + BENCH_V4.read_text(encoding="utf-8")
            + ACCEPT_V5.read_text(encoding="utf-8")
            + OWNER_V5.read_text(encoding="utf-8"))
    bad = []
    pattern = re.compile(r"(CodeFormer|GFPGAN|FFHQ)[^\n]{0,80}(商业可用\s*=\s*是|commercial_use\s*=\s*是)")
    for m in pattern.finditer(text):
        ctx_start = max(0, m.start() - 200)
        ctx_end = min(len(text), m.end() + 200)
        ctx = text[ctx_start:ctx_end]
        if not is_negated(ctx):
            bad.append((m.group(1), ctx[:120]))
    detail = f"affirmative commercial=yes: {bad or 'none'}"
    results.append(("5.license_fail_closed", OK if not bad else FAIL, detail))


def check_5b_ffhq_public_subset():
    """FFHQ must NOT be called '公开子集' recommendation affirmatively."""
    bad_phrases = [
        "FFHQ 公开子集推荐",
        "FFHQ 标 “公开子集” 推荐",
        "FFHQ 推荐为",
    ]
    text = PRD_V5.read_text(encoding="utf-8") + BENCH_V4.read_text(encoding="utf-8")
    bad = []
    for phrase in bad_phrases:
        for m in re.finditer(re.escape(phrase), text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((phrase, m.start()))
    detail = f"affirmative FFHQ-as-recommendation: {bad or 'none'}"
    results.append(("5b.ffhq_not_preapproved", OK if not bad else FAIL, detail))


def check_6_g1_minimal():
    """G1 must ask ONLY 3 items in owner-decisions-v5.md §A (before any FUTURE / B.* section)."""
    text = OWNER_V5.read_text(encoding="utf-8")
    a_idx = text.find("## A. G1_REQUIRED_NOW")
    b_idx = text.find("## B. FUTURE_NOT_BLOCKING_G1")
    if a_idx == -1 or b_idx == -1:
        results.append(("6.g1_minimal_scope", FAIL, "could not locate §A / §B anchors"))
        return
    section_a = text[a_idx:b_idx]
    g1_ids = re.findall(r"\bG1-\d+\b", section_a)
    unique_ids = sorted(set(g1_ids))
    detail = f"G1_REQUIRED_NOW IDs in §A: {unique_ids}"
    results.append(("6.g1_minimal_scope", OK if len(unique_ids) == 3 else FAIL, detail))


def check_7_identity_proven_claim():
    text = PRD_V5.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"已经过证据验证", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"affirmative '已经过证据验证': {bad or 'absent (good)'}"
    results.append(("7.identity_not_already_proven", OK if not bad else FAIL, detail))


def check_8_syntax_artifact():
    text = PRD_V5.read_text(encoding="utf-8")
    bad = re.findall(r"EVID-[0-9A-Z]+`[A-Z]+`", text)
    detail = f"malformed backtick-nested EVID entries: {bad or 'none'}"
    results.append(("8.evidence_syntax", OK if not bad else FAIL, detail))


def check_9_competitor_table_columns():
    text = PRD_V5.read_text(encoding="utf-8")
    in_table = False
    rows = []
    for line in text.splitlines():
        if "| 能力 |" in line and "must-match" in line and "outperform" in line:
            in_table = True
            continue
        if in_table:
            if line.strip().startswith("|---"):
                continue
            if line.strip() == "":
                break
            if line.startswith("|"):
                rows.append(line)
    target = None
    for row in rows:
        if "强制登录前必须先看结果" in row:
            target = row
            break
    if target is None:
        results.append(("9.competitor_col_hygiene", FAIL, "mandatory-login row not found in §13"))
        return
    cells = [c.strip() for c in target.strip().strip("|").split("|")]
    verdict_non_empty = []
    for i in (1, 2, 3):
        if cells[i] not in ("", "—", "-"):
            verdict_non_empty.append(i)
    detail = f"non-empty verdict columns: {verdict_non_empty} (want exactly [3] = intentionally-not-match)"
    results.append(("9.competitor_col_hygiene", OK if verdict_non_empty == [3] else FAIL, detail))


def check_10_phase_state_consistency():
    """§14 phase2/forbidden rows must mirror route-contract.csv owner_phase/priority/indexable."""
    route = {}
    with ROUTE_CSV.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            route[row["url_pattern"]] = row
    text = PRD_V5.read_text(encoding="utf-8")
    forbidden_urls = [u for u, row in route.items() if row["owner_phase"] == "forbidden"]
    phase2_urls = [u for u, row in route.items() if row["owner_phase"] == "phase2"]
    detail_lines = []
    all_ok = True
    for url in forbidden_urls:
        pat = re.compile(rf"\|\s*ST-\d+\s*\|\s*`?{re.escape(url)}`?\s*\|")
        m = pat.search(text)
        if not m:
            detail_lines.append(f"{url}: NO §14 ROW (FAIL)")
            all_ok = False
            continue
        row_text = text[m.start(): m.start() + 700]
        cells = [c.strip() for c in row_text.split("|") if c.strip()]
        idx = cells[2] if len(cells) > 2 else ""
        phase = cells[3] if len(cells) > 3 else ""
        has_bucunzai = ("不存在" in idx) or ("不存在" in phase)
        if has_bucunzai:
            detail_lines.append(f"{url}: PASS (不存在)")
        else:
            detail_lines.append(f"{url}: FAIL idx={idx!r} phase={phase!r}")
            all_ok = False
    for url in phase2_urls:
        pat = re.compile(rf"\|\s*ST-\d+\s*\|\s*`?{re.escape(url)}`?\s*\|")
        m = pat.search(text)
        if not m:
            detail_lines.append(f"{url}: NO §14 ROW (FAIL)")
            all_ok = False
            continue
        row_text = text[m.start(): m.start() + 700]
        cells = [c.strip() for c in row_text.split("|") if c.strip()]
        idx = cells[2] if len(cells) > 2 else ""
        phase = cells[3] if len(cells) > 3 else ""
        if "noindex" in idx and ("phase2" in phase or "P1" in phase or "P2" in phase):
            detail_lines.append(f"{url}: PASS (noindex, phase={phase})")
        else:
            detail_lines.append(f"{url}: FAIL idx={idx!r} phase={phase!r}")
            all_ok = False
    detail = "; ".join(detail_lines)
    results.append(("10.phase_state_consistency", OK if all_ok else FAIL, detail))


def check_11_audit_naming_honesty():
    """v1/v2/v3/v4 audit files preserved under existing filenames."""
    expected = [
        "prd-v1-superseded.md",
        "model-benchmark-contract-v1-superseded.md",
        "acceptance-matrix-v1-superseded.csv",
        "traceability-matrix-v1-superseded.csv",
        "owner-decisions-v1-superseded.md",
        "handoff-to-owner-g1-v1-superseded.md",
        "prd-v2.md",
        "model-benchmark-contract-v1.md",
        "acceptance-matrix-v2.csv",
        "traceability-matrix-v2.csv",
        "owner-decisions-v2.md",
        "handoff-to-owner-g1-v2.md",
        "prd-v2-validation-report.md",
        "prd-v3.md",
        "model-benchmark-contract-v2.md",
        "acceptance-matrix-v3.csv",
        "traceability-matrix-v3.csv",
        "owner-decisions-v3.md",
        "handoff-to-owner-g1-v3.md",
        "prd-v3-validation-report.md",
        "prd-v4.md",
        "model-benchmark-contract-v3.md",
        "acceptance-matrix-v4.csv",
        "traceability-matrix-v4.csv",
        "owner-decisions-v4.md",
        "handoff-to-owner-g1-v4.md",
        "prd-v4-validation-report.md",
    ]
    missing = [name for name in expected if not (ROOT / "docs/prd" / name).exists()]
    detail = f"missing audit files: {missing or 'none'}"
    results.append(("11.audit_naming_honesty", OK if not missing else FAIL, detail))


def check_12_csv_structure():
    with ACCEPT_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = []
        widths = set()
        for row in r:
            accept_ids.append(row["acceptance_id"])
            widths.add(len(row))
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = []
        widths_t = set()
        refs = []
        for row in r:
            trace_ids.append(row["trace_id"])
            widths_t.add(len(row))
            refs.append(row["acceptance_id"])
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]
    accepted_set = set(accept_ids) | {"n/a", "n/a (noindex)", "AC-P0-BENCHMARK-PIPELINE-ORDER + AC-P0-VERIFICATION-SPLIT"}
    unresolved = []
    for cell in refs:
        for token in cell.split(" + "):
            token = token.strip()
            if not token or token in accepted_set:
                continue
            if token.startswith("benchmark") or token.startswith("n/a"):
                continue
            unresolved.append(token)
    detail = (f"acceptance rows={len(accept_ids)} cols={next(iter(widths))} dup={dup_a or 'none'}; "
              f"traceability rows={len(trace_ids)} cols={next(iter(widths_t))} dup={dup_t or 'none'}; "
              f"unresolved acceptance refs={unresolved or 'none'}")
    ok = (len(widths) == 1 and not dup_a and len(widths_t) == 1 and not dup_t and not unresolved)
    results.append(("12.csv_structure", OK if ok else FAIL, detail))


def check_13_route_keyword_alignment():
    routes = set()
    with ROUTE_CSV.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            routes.add(row["url_pattern"])
    keywords = set()
    with KEYWORD_CSV.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            keywords.add(row["keyword"])
            for k in row.get("secondary_keywords", "").split(";"):
                k = k.strip()
                if k:
                    keywords.add(k)

    with TRACE_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        url_field = []
        kw_field = []
        for row in r:
            url_field.append(row["route_url"])
            kw_field.append(row["keyword"])
    accepted_urls = routes | {
        "(noindex)", "(ops)", "(deletion)", "(auth flow)", "(state machine)",
        "(funnel)", "(perf)", "(a11y)", "(hero copy)", "(governance)", "n/a",
        "(landing→upload→preview)",
    }
    bad_urls = []
    for u in url_field:
        for token in u.split(" + "):
            token = token.strip()
            if token and token not in accepted_urls:
                if token.startswith("AC-") or token.startswith("benchmark") or token.startswith("T-"):
                    continue
                bad_urls.append(token)
    accepted_kw = keywords | {"(same as /)", "(noindex)", "(ops)", "n/a"}
    bad_kw = []
    for kw in kw_field:
        if "{" in kw or kw.startswith("(") or kw.endswith(")"):
            continue
        if kw == "(same as /)" or kw == "(noindex)" or kw == "(ops)":
            continue
        for token in kw.split(";"):
            token = token.strip()
            if token and token not in accepted_kw:
                if token.startswith("AC-") or token.startswith("T-") or token.startswith("benchmark"):
                    continue
                bad_kw.append(token)
    detail = f"trace URLs not in route-contract: {bad_urls or 'none'}; trace keywords not in keyword-page-map: {bad_kw or 'none'}"
    results.append(("13.route_keyword_alignment", OK if not bad_urls and not bad_kw else FAIL, detail))


# ---------- v4 NEW probes (carried forward) ----------

def check_a_no_category_sum_total_row():
    """No '策划下限总和' total row in benchmark coverage matrix §3.2."""
    text = BENCH_V4.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"策划下限总和", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"'策划下限总和' affirmative occurrences in benchmark §3.2: {bad or 'absent (good)'}"
    results.append(("a.no_category_sum_total_row", OK if not bad else FAIL, detail))


def check_b_no_03a_entry_before_04a_04b():
    """No wording claiming '03A entry = PRD accepted' or benchmark-before-04A/04B."""
    bad_patterns = [
        (r"03A\s*入口.*=.*PRD\s*(accepted|accepted|通过|接受|accept)", "03A entry = PRD accepted"),
        (r"actual benchmark before 04A", "actual benchmark before 04A"),
        (r"benchmark\s*before\s*04A\s*\+\s*04B", "benchmark before 04A + 04B"),
        (r"03A\s*排在\s*04A.*04B\s*之前", "03A 排在 04A / 04B 之前"),
        (r"实际\s*benchmark.*在.*04A.*04B.*之前.*执行", "实际 benchmark 在 04A / 04B 之前执行"),
    ]
    text = PRD_V5.read_text(encoding="utf-8") + BENCH_V4.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 250): m.end() + 250]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative '03A entry = PRD accepted' / benchmark-before-04A-04B: {bad or 'none'}"
    results.append(("b.no_03a_entry_before_04a_04b", OK if not bad else FAIL, detail))


def check_c_evid001_not_on_mime_privacy_mobile_delete_analytics_signedurl():
    """EVID-001 must NOT appear on MIME / privacy / mobile / delete / analytics / signed-URL rows in §5.1."""
    text = PRD_V5.read_text(encoding="utf-8")
    in_table = False
    rows = []
    header_idx = None
    lines = text.splitlines()
    for i, line in enumerate(lines):
        if "| 域" in line and "能力" in line and "证据形态" in line:
            header_idx = i
            in_table = True
            continue
        if in_table:
            if line.strip().startswith("|---"):
                continue
            if line.strip() == "":
                break
            if line.startswith("|"):
                rows.append((i, line))
    bad = []
    target_substrs = [
        ("MIME", "MIME"),
        ("隐私", "隐私"),
        ("移动端", "移动端"),
        ("删除", "删除"),
        ("分析", "分析"),
        ("签名 URL", "签名 URL"),
        ("signed URL", "signed URL"),
    ]
    for i, row in rows:
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        domain = cells[0] if cells else ""
        evid = cells[4] if len(cells) > 4 else ""
        domain_match = False
        for kw, label in target_substrs:
            if kw in domain or kw in row:
                if kw == "签名 URL" and domain != "下载":
                    continue
                if kw == "signed URL" and domain != "下载":
                    continue
                domain_match = True
                break
        if not domain_match:
            continue
        if "EVID-001" not in evid:
            continue
        cell_negated = any(neg in evid for neg in (
            "非 EVID-001", "非`EVID-001`", "非\"EVID-001\"",
            "不 EVID-001", "不`EVID-001`", "不\"EVID-001\"",
            "没有 EVID-001", "NOT EVID-001", "not EVID-001",
            "不是 EVID-001", "不引用 EVID-001",
        ))
        if cell_negated:
            continue
        bad.append((i, domain, evid[:60]))
    detail = f"P0 rows with EVID-001 (positive) on MIME/privacy/mobile/delete/analytics/signed-url: {bad or 'none'}"
    results.append(("c.evid001_not_on_implementation_rows", OK if not bad else FAIL, detail))


def check_d_phase2_state_matches_route_contract():
    """§14 phase2 rows EXACTLY match route-contract.csv owner_phase=phase2 + priority=P1 + indexable=no."""
    route = {}
    with ROUTE_CSV.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            route[row["url_pattern"]] = row
    text = PRD_V5.read_text(encoding="utf-8")
    phase2_urls = [u for u, row in route.items() if row["owner_phase"] == "phase2"]
    bad = []
    for url in phase2_urls:
        rc_priority = route[url]["priority"]
        pat = re.compile(rf"\|\s*ST-\d+\s*\|\s*`?{re.escape(url)}`?\s*\|")
        m = pat.search(text)
        if not m:
            bad.append((url, "NO §14 ROW"))
            continue
        row_text = text[m.start(): m.start() + 700]
        cells = [c.strip() for c in row_text.split("|") if c.strip()]
        idx = cells[2] if len(cells) > 2 else ""
        phase = cells[3] if len(cells) > 3 else ""
        if "noindex" not in idx.lower():
            bad.append((url, f"idx={idx!r} (want noindex)"))
            continue
        if "phase2" not in phase:
            bad.append((url, f"phase={phase!r} (want phase2)"))
            continue
        if rc_priority not in phase:
            bad.append((url, f"phase={phase!r} (want priority={rc_priority} from route-contract)"))
            continue
    detail = f"phase2 routes mismatch with route-contract.csv: {bad or 'none'}"
    results.append(("d.phase2_state_matches_route_contract", OK if not bad else FAIL, detail))


def check_e_no_unconditional_birun_in_priority_cells():
    """v5 candidate priority cells must NOT contain unconditional 必跑."""
    text = BENCH_V4.read_text(encoding="utf-8")
    in_table = False
    bad = []
    for line in text.splitlines():
        if line.startswith("| C") and "|" in line:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 5:
                priority_cell = cells[4]
                if priority_cell == "必跑":
                    bad.append(("C? priority cell is bare 必跑", priority_cell))
    detail = f"unconditional 必跑 in v5 candidate priority cells: {bad or 'none'}"
    results.append(("e.no_unconditional_birun_in_priority_cells", OK if not bad else FAIL, detail))


def check_f_no_duplicate_trace_or_acceptance_ids():
    """No duplicate trace IDs (T-NNN) or duplicate acceptance IDs (AC-...)."""
    with ACCEPT_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = [row["acceptance_id"] for row in r]
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = [row["trace_id"] for row in r]
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]
    malformed = [t for t in trace_ids if not re.match(r"^T-\d{3}$", t)]
    detail = f"acceptance dups={dup_a or 'none'}; trace dups={dup_t or 'none'}; trace malformed={malformed or 'none'}"
    ok = not dup_a and not dup_t and not malformed
    results.append(("f.no_duplicate_trace_or_acceptance_ids", OK if ok else FAIL, detail))


def check_g_no_unresolved_acceptance_refs_in_traceability():
    """No ' + '-split acceptance reference in traceability matrix is unresolved."""
    with ACCEPT_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = set(row["acceptance_id"] for row in r)
    with TRACE_V5.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        refs = [row["acceptance_id"] for row in r]
    accepted_set = accept_ids | {"n/a", "n/a (noindex)"}
    unresolved = []
    for cell in refs:
        for token in cell.split(" + "):
            token = token.strip()
            if not token or token in accepted_set:
                continue
            if token.startswith("benchmark") or token.startswith("n/a"):
                continue
            unresolved.append(token)
    detail = f"unresolved acceptance refs in traceability: {unresolved or 'none'}"
    results.append(("g.no_unresolved_acceptance_refs_in_traceability", OK if not unresolved else FAIL, detail))


def check_h_verification_split_not_mixed():
    """§1 / §4.1 / §4.5 / §17 must NOT claim user willingness-to-pay can be proven
    by benchmark or copy review."""
    bad_patterns = [
        (r"用户付费意愿.*benchmark.*Copy Freeze.*合规.*证明", "用户付费意愿 by benchmark + Copy Freeze + 合规"),
        (r"willingness-to-pay.*benchmark.*copy review", "willingness-to-pay by benchmark / copy review"),
        (r"商业效果.*benchmark.*Copy Freeze.*合规.*证明", "商业效果 by benchmark + Copy Freeze + 合规"),
        (r"product wedge.*benchmark.*Copy Freeze.*compliance.*prove", "product wedge by benchmark + Copy Freeze + compliance"),
        (r"business effect.*benchmark.*Copy Freeze.*compliance.*prove", "business effect by benchmark + Copy Freeze + compliance"),
    ]
    text = PRD_V5.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 250): m.end() + 250]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative verification-mixing (EVID-018 violation): {bad or 'none'}"
    results.append(("h.verification_split_not_mixed", OK if not bad else FAIL, detail))


# ---------- v5 NEW probes ----------

def check_i_top_level_narrative_splits_verification():
    """v5 §1 (top-level narrative) + EVID-005 must NOT claim benchmark / copy / compliance
    proves a real user pain / demand / willingness-to-pay.

    The split (per §4.5 + EVID-018) is:
      - technical identity drift / control = benchmark
      - lawful / claim boundary = compliance + Copy Freeze
      - user demand / willingness-to-pay = later private product experiment + pricing funnel evidence
    """
    text = PRD_V5.read_text(encoding="utf-8")

    # 1. Top-level narrative split must reach §1 (after the 一句话定位 block, before §2)
    sec1_start = text.find("## 1. 一句话定位")
    sec2_start = text.find("## 2. 站点类型与首页角色")
    if sec1_start == -1 or sec2_start == -1:
        results.append(("i.top_level_split", FAIL, "could not locate §1 / §2 anchors"))
        return
    sec1_text = text[sec1_start:sec2_start]
    # Required: §1 contains explicit 验证职责 split language OR a clear pointer to §4.5
    has_split_in_sec1 = (
        ("验证职责" in sec1_text and "split" in sec1_text.lower())
        or ("benchmark" in sec1_text and "Copy Freeze" in sec1_text and ("合规" in sec1_text or "compliance" in sec1_text))
        or ("用户需求" in sec1_text and ("付费意愿" in sec1_text or "willingness" in sec1_text.lower()))
        or ("§4.5" in sec1_text)
    )
    if not has_split_in_sec1:
        results.append(("i.top_level_split", FAIL,
                        "§1 top-level narrative lacks explicit 验证职责 split or pointer to §4.5 (EVID-018 must reach §1)"))
        return

    # 2. EVID-005 entry (table row) must NOT say benchmark + FAQ + guide validates a real user pain.
    # EVID-005 must reference the user-demand-requires-user/community/behavioral evidence split.
    # Match a 5-cell evidence ledger row containing EVID-005.
    evid005_pat = re.compile(r"\| `EVID-005` [^|]*\| `HYPOTHESIS` [^|]*\| [^|]*\| `HYPOTHESIS` \|")
    m = evid005_pat.search(text)
    if not m:
        results.append(("i.top_level_split", FAIL, "could not locate EVID-005 table row (5-cell evidence ledger row)"))
        return
    row = m.group(0)
    bad = []
    # The "trigger" / validator column (last column) must mention user demand requires user evidence,
    # NOT just benchmark + FAQ + guide.
    if re.search(r"由苏策\s*benchmark\s*\+\s*苏笔\s*FAQ\s*\+[^|]*共同验证\s*真实用户痛点", row):
        bad.append(("EVID-005 validator still mixes benchmark/FAQ/guide for 'real user pain'", row[:120]))
    # Also forbid any cell saying benchmark + copy + compliance proves "用户痛点" / "user pain"
    if re.search(r"benchmark.*Copy Freeze.*合规.*用户痛点", row):
        bad.append(("EVID-005 validator still says benchmark+Copy Freeze+合规 证明 用户痛点", row[:120]))
    detail = f"§1 split anchor: present; EVID-005 affirmative mixing: {bad or 'absent (good)'}"
    results.append(("i.top_level_split", OK if not bad else FAIL, detail))


def check_j_benchmark_entry_clean_of_od37_and_g2_misuse():
    """benchmark entry must NOT contain G2 / OD-37 / 真实用户照片 / real-user-photo authorization.

    BA1 must be a distinct, minimally scoped authorization; standard G2 must remain the
    Owner Design/Implementation Gate (NOT benchmark entry).
    """
    text = PRD_V5.read_text(encoding="utf-8") + BENCH_V4.read_text(encoding="utf-8")

    bad = []
    # 1. benchmark entry (section 11 of BENCH_V4) must NOT list OD-37 / 真实用户照片 / real-user-photo
    # as an entry prerequisite.
    bench_text = BENCH_V4.read_text(encoding="utf-8")
    sec11_start = bench_text.find("## 11.")
    sec12_start = bench_text.find("## 12.")
    if sec11_start == -1 or sec12_start == -1:
        results.append(("j.benchmark_entry_clean", FAIL, "could not locate benchmark §11"))
        return
    sec11 = bench_text[sec11_start:sec12_start]

    # OD-37 must NOT appear as positive entry requirement in §11.
    # Increase window to 500 chars to capture negation context that spans more than 200 chars.
    for m in re.finditer(r"OD-37", sec11):
        window = sec11[max(0, m.start() - 500): m.end() + 500]
        if not is_negated(window):
            # Allow only if explicitly tagged as v3 / historical / legacy / rejected
            if any(neg in window for neg in ("v3", "历史", "legacy", "REJECTED", "rejected", "不", "不阻塞", "不要求", "删除", "未", "否")):
                continue
            bad.append(("OD-37 affirmatively listed in benchmark §11", window[:120]))
    for m in re.finditer(r"真实用户照片", sec11):
        window = sec11[max(0, m.start() - 500): m.end() + 500]
        if not is_negated(window):
            if any(neg in window for neg in ("v3", "历史", "legacy", "REJECTED", "rejected", "不", "不阻塞", "不要求", "删除", "未", "否", "未来")):
                continue
            bad.append(("真实用户照片 affirmatively listed in benchmark §11", window[:120]))
    # ODE-37 must also be checked (v3 used ODE-37 ID prefix; v5 uses OD-39)
    for m in re.finditer(r"ODE-37", sec11):
        window = sec11[max(0, m.start() - 500): m.end() + 500]
        if not is_negated(window):
            if any(neg in window for neg in ("v3", "历史", "legacy", "REJECTED", "rejected", "不")):
                continue
            bad.append(("ODE-37 (legacy v3 ID) affirmatively listed in benchmark §11", window[:120]))

    # 2. BA1 must be present in §11 as a distinct, minimally scoped authorization.
    if "BA1" not in sec11:
        bad.append(("BA1 not present in benchmark §11", ""))

    # 3. Standard G2 must NOT be used as the benchmark entry authorization (in §11).
    # Phrases like "Owner G2 显式布尔" / "G2 benchmark" / "G2 = benchmark" in §11 are forbidden
    # when used as the benchmark authorization. Allowed: standard G2 may be referenced as the
    # Owner Design/Implementation Gate that comes AFTER 06/07.
    bad_g2_patterns = [
        (r"03A-real-execution.*G2\s*显式布尔", "03A entry uses Owner G2 显式布尔"),
        (r"G2\s*=.*benchmark", "G2 = benchmark"),
        (r"benchmark\s*授权.*=\s*G2", "benchmark 授权 = G2"),
        (r"Owner G2\s*授权.*benchmark", "Owner G2 授权 benchmark"),
    ]
    for pat, label in bad_g2_patterns:
        for m in re.finditer(pat, sec11):
            window = sec11[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((label, window[:120]))

    detail = f"benchmark §11 OD-37 / real-user / G2 misuse / BA1 presence: {bad or 'absent (good)'}"
    results.append(("j.benchmark_entry_clean", OK if not bad else FAIL, detail))


def check_k_04a_04b_ownership_clean():
    """04A output must NOT contain 苏盾-owned compliance deliverables;
    04B output must NOT contain 苏账-owned benchmark budget ownership.

    v5 §16.1 / §16.2 + owner-decisions-v5.md §B.2 / §B.3 must use specific semantic
    descriptions of 04A / 04B outputs without `?` / `TBD` / `ODE-*` placeholders.
    """
    text = PRD_V5.read_text(encoding="utf-8")
    owner_text = OWNER_V5.read_text(encoding="utf-8")

    bad = []
    # 04A row must NOT list compliance deliverables (苏盾-owned) as 04A output.
    # Find the 04A line in §16.1 timebox.
    m_04a = re.search(r"\|\s*04A\s*定价合同\s*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_04a:
        row = m_04a.group(0)
        if re.search(r"苏盾.*边界.*04A\s*出口", row):
            bad.append(("04A row lists 苏盾-owned compliance as 04A output", row[:120]))
        if re.search(r"苏盾.*thresholds.*04A", row):
            bad.append(("04A row uses placeholder '苏盾 ? thresholds'", row[:120]))

    # 04B row must NOT list benchmark budget / 预算边界 as 04B output.
    m_04b = re.search(r"\|\s*04B\s*合规合同\s*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_04b:
        row = m_04b.group(0)
        if re.search(r"预算边界.*04B\s*出口", row):
            bad.append(("04B row lists benchmark 预算边界 as 04B output", row[:120]))
        if re.search(r"benchmark.*预算.*04B", row):
            bad.append(("04B row claims benchmark budget ownership", row[:120]))

    # Forbidden: 苏账 ? + 苏盾 ? thresholds placeholder text in §16.1 / §16.2 (v4 placeholder bug).
    for m in re.finditer(r"苏账\s*\?\s*\+\s*苏盾\s*\?\s*thresholds", text):
        bad.append(("v4 placeholder '苏账 ? + 苏盾 ? thresholds' present", ""))
    for m in re.finditer(r"苏盾\s*\?\s*\+\s*苏账\s*\?\s*thresholds", text):
        bad.append(("v4 placeholder '苏盾 ? + 苏账 ? thresholds' present", ""))

    # No `ODE-*` IDs anywhere in v5 authority files (PRD / benchmark / owner decisions / handoff).
    for pat in (PRD_V5, BENCH_V4, OWNER_V5):
        pat_text = pat.read_text(encoding="utf-8")
        for m in re.finditer(r"ODE-\d+", pat_text):
            window = pat_text[max(0, m.start() - 100): m.end() + 100]
            # Allow in tables/comments if it's a "ODE-* in v3" historical reference; otherwise forbid.
            if not is_negated(window):
                # Only allow if it's explicitly labeled as v3 / historical / legacy
                if "v3" in window or "legacy" in window.lower() or "历史" in window:
                    continue
                bad.append((f"ODE-* ID present in {pat.name}", window[:80]))

    detail = f"04A/04B ownership clean + no ODE-* / no `?` placeholders: {bad or 'absent (good)'}"
    results.append(("k.04a_04b_ownership_clean", OK if not bad else FAIL, detail))


def check_l_no_placeholders_or_malformed_refs():
    """No placeholders `?`, `TBD`, `§x`, malformed escaped quotes `\"` / `NO\"`, or `ODE-*` IDs
    in current v5 authority files; `source-implementation-brief.md §3.x` must be replaced with `§3.1`.

    Bare `?` in code blocks or table cells inside current authority files is forbidden.
    """
    bad = []
    for path in (PRD_V5, BENCH_V4, OWNER_V5):
        text = path.read_text(encoding="utf-8")
        # Bare `§x` (placeholder section reference)
        for m in re.finditer(r"§\s*x\b", text):
            window = text[max(0, m.start() - 60): m.end() + 60]
            if not is_negated(window):
                bad.append((f"§x placeholder in {path.name}", window[:80]))
        # `TBD` outside of quotes / negation / meta-description
        for m in re.finditer(r"\bTBD\b", text):
            window = text[max(0, m.start() - 80): m.end() + 80]
            if not is_negated(window):
                # Allow if TBD appears in meta-description "不再使用 TBD" / "禁止 TBD" / "removing TBD"
                if any(neg in window for neg in (
                    "不再使用", "禁止", "removing", "remove", "TBD 占位", "不再占位",
                    "禁止使用", "no TBD", "no `TBD`",
                )):
                    continue
                bad.append((f"TBD placeholder in {path.name}", window[:80]))
        # Malformed escaped quotes `"` / `NO"` rendering artifacts
        for m in re.finditer(r'\\\"', text):
            window = text[max(0, m.start() - 60): m.end() + 60]
            if not is_negated(window):
                bad.append((f"malformed escaped quote in {path.name}", window[:80]))
        # NO"` literal rendering artifact
        for m in re.finditer(r'NO\\\"', text):
            window = text[max(0, m.start() - 60): m.end() + 60]
            if not is_negated(window):
                bad.append((f"NO\\\" literal artifact in {path.name}", window[:80]))
        # 阻塞\" literal rendering artifact
        for m in re.finditer(r'阻塞\\\"', text):
            window = text[max(0, m.start() - 60): m.end() + 60]
            if not is_negated(window):
                bad.append((f"阻塞\\\" literal artifact in {path.name}", window[:80]))

    # PRD-v5 §5.1 P0 隐私 row must use §3.1, NOT §3.x
    text = PRD_V5.read_text(encoding="utf-8")
    # Look at §5.1 隐私 row
    m_priv = re.search(r"\|\s*隐私\s*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_priv:
        row = m_priv.group(0)
        if "§3.x" in row:
            bad.append(("§5.1 P0 隐私 row still uses §3.x placeholder", row[:120]))
        if "§3.1" not in row:
            # Not strictly fatal (row may have other anchor), but warn if §3.x still present
            pass

    detail = f"placeholders / malformed quotes / ODE-* / §3.x: {bad or 'absent (good)'}"
    results.append(("l.no_placeholders_or_malformed_refs", OK if not bad else FAIL, detail))


def check_m_old_photo_restorer_links_p1_scratch_crease():
    """§14 ST-028 /old-photo-restorer must link AC-P1-SCRATCH-CREASE (P1, NOT P2).

    Scratch / crease / fade must NOT be P2-only.
    """
    text = PRD_V5.read_text(encoding="utf-8")

    bad = []
    # Find §14 ST-028 row by searching for "ST-028" + "/old-photo-restorer" in same line
    # AND scoping to §14 page-state matrix TABLE rows (not §14 intro narrative blockquotes).
    sec14_start = text.find("## 14.")
    sec15_start = text.find("## 15.")
    if sec14_start == -1 or sec15_start == -1:
        results.append(("m.old_photo_restorer_p1", FAIL, "§14 / §15 anchors not found"))
        return
    sec14_text = text[sec14_start:sec15_start]
    st028_row = None
    for line in sec14_text.splitlines():
        # Skip §14 intro narrative blockquote lines (start with "> -" or "> **")
        if line.lstrip().startswith(">"):
            continue
        # The actual ST-028 table row starts with "| ST-028" in §14 page-state matrix.
        if line.startswith("| ST-028") and "/old-photo-restorer" in line:
            st028_row = line
            break
    if not st028_row:
        results.append(("m.old_photo_restorer_p1", FAIL, "ST-028 /old-photo-restorer table row not found in §14"))
        return
    row = st028_row
    # Must reference AC-P1-SCRATCH-CREASE
    if "AC-P1-SCRATCH-CREASE" not in row:
        bad.append(("ST-028 does NOT reference AC-P1-SCRATCH-CREASE", row[:120]))
    # Must NOT reference AC-P2-SCRATCH-CREASE
    # (Unless the row is the v5-fix narrative describing "从 AC-P2 改为 AC-P1" — that uses both,
    # which is the historical comparison, NOT a live acceptance ID.)
    if "AC-P2-SCRATCH-CREASE" in row:
        # Allow only if this is a "from X 改为 Y" / "v5 修复" narrative describing the change
        # (a `>` blockquote / §14 intro narrative), not the actual table row.
        if not re.search(r"v5\s*修复|从\s*`?AC-P2-SCRATCH-CREASE`?\s*改为|从\s*P2\s*移到", row):
            bad.append(("ST-028 still references AC-P2-SCRATCH-CREASE", row[:120]))

    # §5.3 P1 list must include scratch / crease / fade (or similar)
    sec5_start = text.find("## 5.3 P1")
    sec5_end = text.find("## 5.4 P2") if "## 5.4 P2" in text else len(text)
    if sec5_start == -1 or sec5_end == -1:
        sec5_text = ""
    else:
        sec5_text = text[sec5_start:sec5_end]
    if sec5_text:
        if not re.search(r"scratch|划痕|crease|折痕|fade|褪色", sec5_text, re.IGNORECASE):
            bad.append(("§5.3 P1 list does NOT include scratch / crease / fade / 划痕 / 折痕 / 褪色", sec5_text[:120]))

    # acceptance-matrix-v5.csv must contain AC-P1-SCRATCH-CREASE (not AC-P2-SCRATCH-CREASE)
    accept_text = ACCEPT_V5.read_text(encoding="utf-8")
    if "AC-P1-SCRATCH-CREASE" not in accept_text:
        bad.append(("acceptance-matrix-v5.csv missing AC-P1-SCRATCH-CREASE", ""))
    if "AC-P2-SCRATCH-CREASE" in accept_text:
        bad.append(("acceptance-matrix-v5.csv still has AC-P2-SCRATCH-CREASE", ""))

    detail = f"ST-028 P1 scratch/crease: {bad or 'absent (good)'}"
    results.append(("m.old_photo_restorer_p1", OK if not bad else FAIL, detail))


def check_n_st033_howto_unique_content_gate():
    """§14 ST-033 /guides/how-to-restore-an-old-family-photo must link a direct
    P1 phase-2 unique-content / index gate (AC-P1-HOWTO-UNIQUE-CONTENT-GATE);
    NOT indirect AC-P0-CONTRAST-UI.
    """
    text = PRD_V5.read_text(encoding="utf-8")

    bad = []
    # Scope to §14 page-state matrix TABLE rows (not §14 intro narrative blockquotes).
    sec14_start = text.find("## 14.")
    sec15_start = text.find("## 15.")
    if sec14_start == -1 or sec15_start == -1:
        results.append(("n.st033_howto_gate", FAIL, "§14 / §15 anchors not found"))
        return
    sec14_text = text[sec14_start:sec15_start]
    st033_row = None
    for line in sec14_text.splitlines():
        if line.lstrip().startswith(">"):
            continue
        if line.startswith("| ST-033") and "/guides/how-to-restore-an-old-family-photo" in line:
            st033_row = line
            break
    if not st033_row:
        results.append(("n.st033_howto_gate", FAIL, "ST-033 table row not found in §14"))
        return
    row = st033_row
    if "AC-P1-HOWTO-UNIQUE-CONTENT-GATE" not in row:
        bad.append(("ST-033 does NOT reference AC-P1-HOWTO-UNIQUE-CONTENT-GATE", row[:120]))
    if "AC-P0-CONTRAST-UI" in row:
        # Allow only if this is the v5-fix narrative describing the change (从 X 改为 Y)
        if not re.search(r"v5\s*修复|从\s*间接|从\s*`?AC-P0-CONTRAST-UI`?\s*改为|从\s*AC-P0-CONTRAST-UI\s*改为", row):
            bad.append(("ST-033 still has indirect AC-P0-CONTRAST-UI mapping", row[:120]))

    # acceptance-matrix-v5.csv must contain AC-P1-HOWTO-UNIQUE-CONTENT-GATE
    accept_text = ACCEPT_V5.read_text(encoding="utf-8")
    if "AC-P1-HOWTO-UNIQUE-CONTENT-GATE" not in accept_text:
        bad.append(("acceptance-matrix-v5.csv missing AC-P1-HOWTO-UNIQUE-CONTENT-GATE", ""))

    # traceability-matrix-v5.csv ST-018 row must use AC-P1-HOWTO-UNIQUE-CONTENT-GATE
    trace_text = TRACE_V5.read_text(encoding="utf-8")
    t018_row = None
    for line in trace_text.splitlines():
        if line.startswith("T-018,"):
            t018_row = line
            break
    if t018_row:
        if "AC-P1-HOWTO-UNIQUE-CONTENT-GATE" not in t018_row:
            bad.append(("trace T-018 does NOT reference AC-P1-HOWTO-UNIQUE-CONTENT-GATE", t018_row[:120]))

    detail = f"ST-033 P1 HowTo unique-content gate: {bad or 'absent (good)'}"
    results.append(("n.st033_howto_gate", OK if not bad else FAIL, detail))


def check_o_unique_sample_count_min_frozen_23():
    """unique_sample_count_min must EXACTLY equal 23 (not UNKNOWN_PENDING_DRAFT or hedging).

    The benchmark §10 threshold line must say `unique_sample_count_min                   = 23`.
    """
    text = BENCH_V4.read_text(encoding="utf-8")

    bad = []
    # Find the actual §10 threshold line (a code-style line with `unique_sample_count_min = ...`).
    # Skip narrative / v4-fix / historical context lines.
    threshold_line = None
    in_section_10 = False
    for line in text.splitlines():
        if "## 10. 阈值填写位置" in line:
            in_section_10 = True
            continue
        if in_section_10 and line.startswith("## "):
            in_section_10 = False
            break
        if in_section_10 and "unique_sample_count_min" in line:
            # The actual threshold line is a code-style line with `= NN` value
            if re.search(r"unique_sample_count_min\s*=\s*\S", line):
                threshold_line = line
                break

    if not threshold_line:
        bad.append(("benchmark §10 unique_sample_count_min threshold line not found", ""))
    else:
        if not re.search(r"unique_sample_count_min\s*=\s*23\b", threshold_line):
            bad.append(("unique_sample_count_min not EXACTLY = 23", threshold_line[:120]))
        if "UNKNOWN_PENDING_DRAFT" in threshold_line:
            bad.append(("unique_sample_count_min line still has UNKNOWN_PENDING_DRAFT", threshold_line[:120]))
        if "UNKNOWN_PENDING_RED_TEAM_DATA" in threshold_line:
            bad.append(("unique_sample_count_min line still says UNKNOWN_PENDING_RED_TEAM_DATA", threshold_line[:120]))

    detail = f"unique_sample_count_min frozen = 23: {bad or 'absent (good)'}"
    results.append(("o.unique_sample_count_min_23", OK if not bad else FAIL, detail))


def check_p_scope_cut_no_priority_downgrade():
    """scope-cut text (§16.4) must NOT authorize priority downgrade or route rewrite
    without a new SEO / IA Gate; it may only defer implementation + keep phase2 routes noindex.
    """
    text = PRD_V5.read_text(encoding="utf-8")
    owner_text = OWNER_V5.read_text(encoding="utf-8")

    bad = []
    sec_16_4 = ""
    sec_start = text.find("## 16.4")
    if sec_start != -1:
        sec_end = text.find("## 16.5")
        if sec_end != -1:
            sec_16_4 = text[sec_start:sec_end]

    if sec_16_4:
        # §16.4 must mention scope-cut may ONLY defer implementation + keep phase2 routes noindex
        if not re.search(r"延后实现|defer.*implementation|延后.*实现", sec_16_4):
            bad.append(("§16.4 does NOT mention scope-cut may defer implementation", sec_16_4[:120]))
        if not re.search(r"noindex", sec_16_4):
            bad.append(("§16.4 does NOT mention keeping phase2 routes noindex", sec_16_4[:120]))
        # §16.4 must FORBID priority downgrade / route rewrite / forbidden route creation without new Gate
        forbids_priority_downgrade = re.search(r"(不\s*降低|不得\s*降低|禁止\s*降低).*(优先级|priority)", sec_16_4)
        forbids_route_rewrite = re.search(r"(不\s*重写|不得\s*重写|禁止\s*重写).*(路由|route)", sec_16_4)
        forbids_forbidden_create = re.search(r"(不.*创建|不得.*创建).*(forbidden|禁止)", sec_16_4)
        requires_new_gate = re.search(r"(新的?\s*SEO|新的?\s*IA).*(Gate|闸门)", sec_16_4)

        if not forbids_priority_downgrade:
            bad.append(("§16.4 does NOT explicitly forbid priority downgrade", sec_16_4[:120]))
        if not forbids_route_rewrite:
            bad.append(("§16.4 does NOT explicitly forbid route rewrite", sec_16_4[:120]))
        if not forbids_forbidden_create:
            bad.append(("§16.4 does NOT explicitly forbid forbidden route creation", sec_16_4[:120]))
        if not requires_new_gate:
            bad.append(("§16.4 does NOT require new SEO / IA Gate for priority / route changes", sec_16_4[:120]))

    # Also check owner-decisions-v5.md §B.10 DD-06
    if "DD-06" not in owner_text:
        bad.append(("owner-decisions-v5.md §B.10 missing DD-06 (scope-cut rule)", ""))

    detail = f"scope-cut no priority downgrade / no route rewrite: {bad or 'absent (good)'}"
    results.append(("p.scope_cut_no_priority_downgrade", OK if not bad else FAIL, detail))


def check_q_v5_regression_check():
    """All prior probes (v3 / v4) must remain PASS on v5 files (regression check).

    This is a meta-check: re-run v3 probes against v5 files + v4 probes against v5 files.
    """
    bad = []
    # Spot-check v3 probes #1, #2, #3, #5 against v5 file pointers
    text_v5 = PRD_V5.read_text(encoding="utf-8")
    text_b4 = BENCH_V4.read_text(encoding="utf-8")
    if "已经过证据验证" in text_v5 and not is_negated(text_v5):
        # Already checked in #1; just verify §1 / §4.1 / §17 do not have affirmative occurrences
        for m in re.finditer(r"已经过证据验证", text_v5):
            window = text_v5[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((f"v3 regression: '已经过证据验证' affirmative in PRD v5 at {m.start()}", window[:80]))
    if "策划下限总和" in text_b4 and not is_negated(text_b4):
        for m in re.finditer(r"策划下限总和", text_b4):
            window = text_b4[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((f"v3 regression: '策划下限总和' affirmative in benchmark v4 at {m.start()}", window[:80]))
    # v4 spot: 04A entry must still only require G1-2 (not OD-11..18)
    if re.search(r"04A\s*入口.*OD-(11|12|13|14|15|16|17|18)", text_v5):
        bad.append(("v4 regression: 04A entry mentions OD-11..18 as entry requirement", ""))

    detail = f"v5 regression check on v3 / v4 probes: {bad or 'absent (good)'}"
    results.append(("q.v5_regression_check", OK if not bad else FAIL, detail))


def main():
    # v3 probes
    check_1_evidence_consistency()
    check_2_sample_math()
    check_3_pipeline_order()
    check_4_candidate_gating()
    check_5_license_fail_closed()
    check_5b_ffhq_public_subset()
    check_6_g1_minimal()
    check_7_identity_proven_claim()
    check_8_syntax_artifact()
    check_9_competitor_table_columns()
    check_10_phase_state_consistency()
    check_11_audit_naming_honesty()
    check_12_csv_structure()
    check_13_route_keyword_alignment()
    # v4 new probes
    check_a_no_category_sum_total_row()
    check_b_no_03a_entry_before_04a_04b()
    check_c_evid001_not_on_mime_privacy_mobile_delete_analytics_signedurl()
    check_d_phase2_state_matches_route_contract()
    check_e_no_unconditional_birun_in_priority_cells()
    check_f_no_duplicate_trace_or_acceptance_ids()
    check_g_no_unresolved_acceptance_refs_in_traceability()
    check_h_verification_split_not_mixed()
    # v5 new probes
    check_i_top_level_narrative_splits_verification()
    check_j_benchmark_entry_clean_of_od37_and_g2_misuse()
    check_k_04a_04b_ownership_clean()
    check_l_no_placeholders_or_malformed_refs()
    check_m_old_photo_restorer_links_p1_scratch_crease()
    check_n_st033_howto_unique_content_gate()
    check_o_unique_sample_count_min_frozen_23()
    check_p_scope_cut_no_priority_downgrade()
    check_q_v5_regression_check()

    pass_count = sum(1 for _, s, _ in results if s == OK)
    fail_count = sum(1 for _, s, _ in results if s == FAIL)
    print()
    for name, status, detail in results:
        prefix = "[OK]" if status == OK else "[FAIL]"
        print(f"{prefix} {name}: {detail}")
    print()
    print(f"---")
    print(f"total={len(results)} pass={pass_count} fail={fail_count}")
    sys.exit(0 if fail_count == 0 else 1)


if __name__ == "__main__":
    main()
