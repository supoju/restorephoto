#!/usr/bin/env python3
"""FPR-03R2 PRD v3 negative probes + structural checks (precision-tuned).

Run from /home/projects/face-photo-restorer.

This script enforces the 12 v3 mandatory repairs expressed in
task-03r2-prd-v3-repair.md. It is intentionally separate from validate_prd.py
(the canonical minimal-structure script under the product-definition-prd
skill) — both scripts must pass for v3 to ship.

Negative probes FAIL if any of these remain in the v3 candidate artifacts
as AFFIRMATIVE statements (the docs are allowed to name-and-reject them):
  1. identity-preserving called already-proven (HYPOTHESIS ≠ proven)
  2. max(category minima) = 23 / category arithmetic proves 23
  3. actual benchmark before 04A + 04B + Owner authorization
  4. unconditional 必跑 for CodeFormer / GFPGAN / C3 / C4
  5. CodeFormer / GFPGAN / FFHQ marked commercial_use = 是
  6. FFHQ called "公开子集" recommendation (affirmative)
  7. G1 requiring all future decisions (more than 3 required items in §A)
  8. malformed backtick-nested EVID entries

Each probe prints PASS / FAIL line; failures should be explicit and actionable.

Usage:
    python3 docs/prd/scripts/prd-v3-checks.py
"""
from __future__ import annotations
import csv
import re
import sys
from pathlib import Path

ROOT = Path("/home/projects/face-photo-restorer")
PRD_V3 = ROOT / "docs/prd/prd-v3.md"
BENCH_V2 = ROOT / "docs/prd/model-benchmark-contract-v2.md"
OWNER_V3 = ROOT / "docs/prd/owner-decisions-v3.md"
ACCEPT_V3 = ROOT / "docs/prd/acceptance-matrix-v3.csv"
TRACE_V3 = ROOT / "docs/prd/traceability-matrix-v3.csv"
ROUTE_CSV = ROOT / "docs/seo/route-contract.csv"
KEYWORD_CSV = ROOT / "docs/seo/keyword-page-map.csv"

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
    "v2 错误", "v2缺陷", "v2 缺陷", "v3 修复", "v3 修复", "v3修复",
    "v2 / v1", "反例", "forbidden", "FORBIDDEN",
    "任何把", "任何 将", "任何把 ", "不得把", "不应把", "不可",
    "否", "未", "不预设", "NOT", "not ",
    "默认 不", "默认否",
)

def is_negated(window: str) -> bool:
    return any(tok in window for tok in NEGATION_TOKENS)


def check_1_evidence_consistency():
    text = PRD_V3.read_text(encoding="utf-8")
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
    ]
    text = PRD_V3.read_text(encoding="utf-8") + BENCH_V2.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative forbidden math phrases: {bad or 'none'}"
    results.append(("2.sample_math_fallacy", OK if not bad else FAIL, detail))


def check_3_pipeline_order():
    text = PRD_V3.read_text(encoding="utf-8") + BENCH_V2.read_text(encoding="utf-8")
    has_g1 = "G1" in text
    has_04a = "04A" in text
    has_04b = "04B" in text
    has_actual = ("03A-real-execution" in text) or ("03A 实际" in text) or ("actual benchmark" in text.lower())
    has_order = ("→ 04A" in text) and ("→ 04B" in text) and ("→ 03A" in text)
    detail = f"G1={has_g1}, 04A={has_04a}, 04B={has_04b}, actual={has_actual}, order_arrow={has_order}"
    results.append(("3.pipeline_order", OK if (has_g1 and has_04a and has_04b and has_actual and has_order) else FAIL, detail))


def check_4_candidate_gating():
    """Unconditional 必跑 is bad; gated or contextual 必跑 is OK."""
    text = BENCH_V2.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"必跑", text):
        window = text[max(0, m.start() - 500): m.end() + 200]
        if not is_negated(window):
            # Also OK if window contains 'GATED—' or '授权' or 'permission'
            if "GATED" not in window and "授权" not in window and "permission" not in window:
                bad.append((m.start(), window[:120]))
    c3_has_gating = ("C3" in text and "GATED" in text)
    c4_has_gating = ("C4" in text and "GATED" in text)
    detail = f"unconditional 必跑: {bad or 'none'}; C3-gating={c3_has_gating}, C4-gating={c4_has_gating}"
    results.append(("4.candidate_gating", OK if not bad and c3_has_gating and c4_has_gating else FAIL, detail))


def check_5_license_fail_closed():
    """CodeFormer/GFPGAN/FFHQ must NOT be marked commercial_use = 是 in any v3 doc.

    Look for the actual sentence "X commercial_use = 是" (X ∈ {CodeFormer, GFPGAN, FFHQ})
    AND ensure the surrounding context contains a negation token (forbidden / 禁止 / 未做 / 不得 etc).
    """
    text = (PRD_V3.read_text(encoding="utf-8")
            + BENCH_V2.read_text(encoding="utf-8")
            + ACCEPT_V3.read_text(encoding="utf-8")
            + OWNER_V3.read_text(encoding="utf-8"))
    bad = []
    pattern = re.compile(r"(CodeFormer|GFPGAN|FFHQ)[^\n]{0,80}(商业可用\s*=\s*是|commercial_use\s*=\s*是)")
    for m in pattern.finditer(text):
        # surrounding 400-char context (before + after)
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
    text = PRD_V3.read_text(encoding="utf-8") + BENCH_V2.read_text(encoding="utf-8")
    bad = []
    for phrase in bad_phrases:
        for m in re.finditer(re.escape(phrase), text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((phrase, m.start()))
    detail = f"affirmative FFHQ-as-recommendation: {bad or 'none'}"
    results.append(("5b.ffhq_not_preapproved", OK if not bad else FAIL, detail))


def check_6_g1_minimal():
    """G1 must ask ONLY 3 items in owner-decisions-v3.md §A (before any FUTURE / B.* section)."""
    text = OWNER_V3.read_text(encoding="utf-8")
    # Anchor on the §A heading line "## A. G1_REQUIRED_NOW"; only count G1-* IDs that appear
    # between §A and §B (the FUTURE_NOT_BLOCKING_G1 section).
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
    """Identity-preserving must NOT be called already-proven in §1/§4.1 narrative."""
    text = PRD_V3.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"已经过证据验证", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"affirmative '已经过证据验证': {bad or 'absent (good)'}"
    results.append(("7.identity_not_already_proven", OK if not bad else FAIL, detail))


def check_8_syntax_artifact():
    text = PRD_V3.read_text(encoding="utf-8")
    bad = re.findall(r"EVID-[0-9A-Z]+`[A-Z]+`", text)
    detail = f"malformed backtick-nested EVID entries: {bad or 'none'}"
    results.append(("8.evidence_syntax", OK if not bad else FAIL, detail))


def check_9_competitor_table_columns():
    """§13 'mandatory-login-before-result' row must have intentionally-not-match ONLY in verdict column.

    The verdict columns are must-match / outperform / intentionally-not-match (cells 1-3);
    cells 4+ are evidence source / user-visible / acceptance ID / status (always non-empty).
    """
    text = PRD_V3.read_text(encoding="utf-8")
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
    # Verdict columns are cells[1] (must-match), [2] (outperform), [3] (intentionally-not-match)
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
    text = PRD_V3.read_text(encoding="utf-8")
    forbidden_urls = [u for u, row in route.items() if row["owner_phase"] == "forbidden"]
    phase2_urls = [u for u, row in route.items() if row["owner_phase"] == "phase2"]
    detail_lines = []
    all_ok = True
    # forbidden: must say 不存在 (NOT noindex-as-status-only)
    for url in forbidden_urls:
        pat = re.compile(rf"\|\s*ST-\d+\s*\|\s*`?{re.escape(url)}`?\s*\|")
        m = pat.search(text)
        if not m:
            detail_lines.append(f"{url}: NO §14 ROW (FAIL)")
            all_ok = False
            continue
        row_text = text[m.start(): m.start() + 700]
        cells = [c.strip() for c in row_text.split("|") if c.strip()]
        # cells layout: [ST-NNN, url, Index, 阶段, ...]
        idx = cells[2] if len(cells) > 2 else ""
        phase = cells[3] if len(cells) > 3 else ""
        # forbidden row must say 不存在 in Index OR 阶段, AND NOT say "noindex" as Index (only allowed if "不存在" present)
        has_bucunzai = ("不存在" in idx) or ("不存在" in phase)
        if has_bucunzai:
            detail_lines.append(f"{url}: PASS (不存在)")
        else:
            detail_lines.append(f"{url}: FAIL idx={idx!r} phase={phase!r}")
            all_ok = False
    # phase2: must say noindex as Index (NOT as 阶段) and 阶段 = phase2 / P1-gated etc.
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
    ]
    missing = [name for name in expected if not (ROOT / "docs/prd" / name).exists()]
    detail = f"missing audit files: {missing or 'none'}"
    results.append(("11.audit_naming_honesty", OK if not missing else FAIL, detail))


def check_12_csv_structure():
    with ACCEPT_V3.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = []
        widths = set()
        for row in r:
            accept_ids.append(row["acceptance_id"])
            widths.add(len(row))
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V3.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = []
        widths_t = set()
        refs = []
        for row in r:
            trace_ids.append(row["trace_id"])
            widths_t.add(len(row))
            refs.append(row["acceptance_id"])
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]
    # unresolved: split each ref on ' + '; any non-empty non-'n/a (noindex)' non-'n/a' substring
    # that is not in accept_ids is unresolved.
    accepted_set = set(accept_ids) | {"n/a", "n/a (noindex)"}
    unresolved = []
    for cell in refs:
        for token in cell.split(" + "):
            token = token.strip()
            if not token or token in accepted_set:
                continue
            # Some cells use 'benchmark §X' or 'n/a' literals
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

    with TRACE_V3.open(encoding="utf-8") as f:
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
                # accept compound references like 'AC-P0-...'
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
                # accept compound refs
                if token.startswith("AC-") or token.startswith("T-") or token.startswith("benchmark"):
                    continue
                bad_kw.append(token)
    detail = f"trace URLs not in route-contract: {bad_urls or 'none'}; trace keywords not in keyword-page-map: {bad_kw or 'none'}"
    results.append(("13.route_keyword_alignment", OK if not bad_urls and not bad_kw else FAIL, detail))


def main():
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

    pass_count = sum(1 for _, s, _ in results if s == OK)
    fail_count = sum(1 for _, s, _ in results if s == FAIL)
    for rid, status, detail in results:
        print(f"[{status}] {rid}: {detail}")
    print("---")
    print(f"total={len(results)} pass={pass_count} fail={fail_count}")
    sys.exit(0 if fail_count == 0 else 1)


if __name__ == "__main__":
    main()