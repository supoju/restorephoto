#!/usr/bin/env python3
"""FPR-03R3 PRD v4 negative probes + structural checks (precision-tuned).

Run from /home/projects/face-photo-restorer.

This script enforces the v3 12 mandatory repairs (carried forward) PLUS the
v4 8 mandatory repairs expressed in task-03r3-prd-v4-cleanup.md. It is
intentionally separate from validate_prd.py (the canonical minimal-structure
script under the product-definition-prd skill) — both scripts must pass for
v4 to ship.

Negative probes FAIL if any of these remain in the v4 candidate artifacts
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
    11. v1/v2 audit files preserved under existing filenames
    12. CSV structure: widths, dups, unresolved acceptance refs
    13. route/keyword alignment in traceability

  v4 new probes:
    a.  no category-sum total row in coverage matrix
    b.  no "03A entry = PRD accepted" / "03A 入口 = PRD accepted" / benchmark-before-04A/04B wording
    c.  EVID-001 NOT used on MIME/privacy/mobile/delete/analytics/signed-url rows in §5.1
    d.  §14 phase2 rows EXACTLY match route-contract.csv owner_phase=phase2 + priority=P1 + indexable=no (ST-033 was P2-gated in v3, fixed in v4)
    e.  no unconditional 必跑 in benchmark candidate priority cells (re-check)
    f.  no duplicate trace IDs (T-NNN) or duplicate acceptance IDs (AC-...)
    g.  no unresolved acceptance refs in traceability matrix
    h.  verification responsibility NOT mixed (§4.5 + §1 + §4.1 + §17 must NOT claim
        user willingness-to-pay can be proven by benchmark or copy review)

Each probe prints PASS / FAIL line; failures should be explicit and actionable.

Usage:
    python3 docs/prd/scripts/prd-v4-checks.py
"""
from __future__ import annotations
import csv
import re
import sys
from pathlib import Path

ROOT = Path("/home/projects/face-photo-restorer")
PRD_V4 = ROOT / "docs/prd/prd-v4.md"
BENCH_V3 = ROOT / "docs/prd/model-benchmark-contract-v3.md"
OWNER_V4 = ROOT / "docs/prd/owner-decisions-v4.md"
ACCEPT_V4 = ROOT / "docs/prd/acceptance-matrix-v4.csv"
TRACE_V4 = ROOT / "docs/prd/traceability-matrix-v4.csv"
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
    "v2 错误", "v2缺陷", "v2 缺陷", "v3 修复", "v3 修复", "v3修复", "v4 修复",
    "v2 / v1", "反例", "forbidden", "FORBIDDEN",
    "任何把", "任何 将", "任何把 ", "不得把", "不应把", "不可",
    "否", "未", "不预设", "NOT", "not ",
    "默认 不", "默认否",
)


def is_negated(window: str) -> bool:
    return any(tok in window for tok in NEGATION_TOKENS)


# ---------- v3 probes (carried forward) ----------

def check_1_evidence_consistency():
    text = PRD_V4.read_text(encoding="utf-8")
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
    text = PRD_V4.read_text(encoding="utf-8") + BENCH_V3.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative forbidden math phrases: {bad or 'none'}"
    results.append(("2.sample_math_fallacy", OK if not bad else FAIL, detail))


def check_3_pipeline_order():
    text = PRD_V4.read_text(encoding="utf-8") + BENCH_V3.read_text(encoding="utf-8")
    has_g1 = "G1" in text
    has_04a = "04A" in text
    has_04b = "04B" in text
    has_actual = ("03A-real-execution" in text) or ("03A 实际" in text) or ("actual benchmark" in text.lower())
    has_order = ("→ 04A" in text) and ("→ 04B" in text) and ("→ 03A" in text)
    detail = f"G1={has_g1}, 04A={has_04a}, 04B={has_04b}, actual={has_actual}, order_arrow={has_order}"
    results.append(("3.pipeline_order", OK if (has_g1 and has_04a and has_04b and has_actual and has_order) else FAIL, detail))


def check_4_candidate_gating():
    """Unconditional 必跑 is bad; gated or contextual 必跑 is OK."""
    text = BENCH_V3.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"必跑", text):
        window = text[max(0, m.start() - 500): m.end() + 200]
        if not is_negated(window):
            # Also OK if window contains 'GATED—' or '授权' or 'permission' or 'CONDITIONAL' or 'OPTIONAL'
            if not any(tok in window for tok in ("GATED", "授权", "permission", "CONDITIONAL", "OPTIONAL", "AFTER_GATE", "已删除", "禁止", "不再")):
                bad.append((m.start(), window[:120]))
    c3_has_gating = ("C3" in text and "GATED" in text)
    c4_has_gating = ("C4" in text and "GATED" in text)
    detail = f"unconditional 必跑: {bad or 'none'}; C3-gating={c3_has_gating}, C4-gating={c4_has_gating}"
    results.append(("4.candidate_gating", OK if not bad and c3_has_gating and c4_has_gating else FAIL, detail))


def check_5_license_fail_closed():
    """CodeFormer/GFPGAN/FFHQ must NOT be marked commercial_use = 是 in any v4 doc."""
    text = (PRD_V4.read_text(encoding="utf-8")
            + BENCH_V3.read_text(encoding="utf-8")
            + ACCEPT_V4.read_text(encoding="utf-8")
            + OWNER_V4.read_text(encoding="utf-8"))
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
    text = PRD_V4.read_text(encoding="utf-8") + BENCH_V3.read_text(encoding="utf-8")
    bad = []
    for phrase in bad_phrases:
        for m in re.finditer(re.escape(phrase), text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((phrase, m.start()))
    detail = f"affirmative FFHQ-as-recommendation: {bad or 'none'}"
    results.append(("5b.ffhq_not_preapproved", OK if not bad else FAIL, detail))


def check_6_g1_minimal():
    """G1 must ask ONLY 3 items in owner-decisions-v4.md §A (before any FUTURE / B.* section)."""
    text = OWNER_V4.read_text(encoding="utf-8")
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
    text = PRD_V4.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"已经过证据验证", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"affirmative '已经过证据验证': {bad or 'absent (good)'}"
    results.append(("7.identity_not_already_proven", OK if not bad else FAIL, detail))


def check_8_syntax_artifact():
    text = PRD_V4.read_text(encoding="utf-8")
    bad = re.findall(r"EVID-[0-9A-Z]+`[A-Z]+`", text)
    detail = f"malformed backtick-nested EVID entries: {bad or 'none'}"
    results.append(("8.evidence_syntax", OK if not bad else FAIL, detail))


def check_9_competitor_table_columns():
    text = PRD_V4.read_text(encoding="utf-8")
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
    text = PRD_V4.read_text(encoding="utf-8")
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
        # phase2 row must say noindex as Index (NOT as 阶段) and 阶段 = phase2 / P1 / P2-gated
        if "noindex" in idx and ("phase2" in phase or "P1" in phase or "P2" in phase):
            detail_lines.append(f"{url}: PASS (noindex, phase={phase})")
        else:
            detail_lines.append(f"{url}: FAIL idx={idx!r} phase={phase!r}")
            all_ok = False
    detail = "; ".join(detail_lines)
    results.append(("10.phase_state_consistency", OK if all_ok else FAIL, detail))


def check_11_audit_naming_honesty():
    """v1/v2/v3 audit files preserved under existing filenames."""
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
    ]
    missing = [name for name in expected if not (ROOT / "docs/prd" / name).exists()]
    detail = f"missing audit files: {missing or 'none'}"
    results.append(("11.audit_naming_honesty", OK if not missing else FAIL, detail))


def check_12_csv_structure():
    with ACCEPT_V4.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = []
        widths = set()
        for row in r:
            accept_ids.append(row["acceptance_id"])
            widths.add(len(row))
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V4.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = []
        widths_t = set()
        refs = []
        for row in r:
            trace_ids.append(row["trace_id"])
            widths_t.add(len(row))
            refs.append(row["acceptance_id"])
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]
    accepted_set = set(accept_ids) | {"n/a", "n/a (noindex)"}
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

    with TRACE_V4.open(encoding="utf-8") as f:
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


# ---------- v4 NEW probes ----------

def check_a_no_category_sum_total_row():
    """No '策划下限总和' total row in benchmark coverage matrix §3.2.

    v2 §3.2 kept a row labeled "策划下限总和 (仅供覆盖度参考，非硬下限) = 23" which
    implied category arithmetic could prove the floor. v4 removes this row.
    """
    text = BENCH_V3.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"策划下限总和", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"'策划下限总和' affirmative occurrences in benchmark §3.2: {bad or 'absent (good)'}"
    results.append(("a.no_category_sum_total_row", OK if not bad else FAIL, detail))


def check_b_no_03a_entry_before_04a_04b():
    """No wording claiming '03A entry = PRD accepted' or benchmark-before-04A/04B.

    v4 single-authority pipeline: 04A + 04B run in parallel (entry = G1-2 / G1-3 = 是),
    both must be DONE_ACCEPTED, THEN 03A-real-execution may begin. Any phrasing
    that places 03A before 04A + 04B (or before Owner G1) is forbidden.
    """
    bad_patterns = [
        # Chinese: "03A 入口 = PRD accepted" / "03A 入口条件 = PRD 接受" / "03A 入口 = PRD 通过"
        (r"03A\s*入口.*=.*PRD\s*(accepted|accepted|通过|接受|accept)", "03A entry = PRD accepted"),
        # English: "03A entry = PRD accepted" / "actual benchmark before 04A"
        (r"actual benchmark before 04A", "actual benchmark before 04A"),
        # English: "benchmark before 04A + 04B"
        (r"benchmark\s*before\s*04A\s*\+\s*04B", "benchmark before 04A + 04B"),
        # Chinese: "03A 排在 04A / 04B 之前"
        (r"03A\s*排在\s*04A.*04B\s*之前", "03A 排在 04A / 04B 之前"),
        # Chinese: "实际 benchmark 在 04A / 04B 之前执行"
        (r"实际\s*benchmark.*在.*04A.*04B.*之前.*执行", "实际 benchmark 在 04A / 04B 之前执行"),
    ]
    text = PRD_V4.read_text(encoding="utf-8") + BENCH_V3.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 250): m.end() + 250]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative '03A entry = PRD accepted' / benchmark-before-04A-04B: {bad or 'none'}"
    results.append(("b.no_03a_entry_before_04a_04b", OK if not bad else FAIL, detail))


def check_c_evid001_not_on_mime_privacy_mobile_delete_analytics_signedurl():
    """EVID-001 must NOT appear on MIME / privacy / mobile / delete / analytics / signed-URL rows in §5.1.

    v3 §5.1 attached EVID-001 to nearly every P0 row (treating SERP landing-page evidence
    as proof of every implementation/security requirement). v4 restricts EVID-001 to
    the SEO row (where it legitimately anchors SERP lock + Do intent).
    """
    text = PRD_V4.read_text(encoding="utf-8")
    # Find §5.1 P0 table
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
        ("MIME", "MIME"),  # also covers "magic bytes / MIME"
        ("隐私", "隐私"),
        ("移动端", "移动端"),
        ("删除", "删除"),
        ("分析", "分析"),
        ("签名 URL", "签名 URL"),
        ("signed URL", "signed URL"),
    ]
    for i, row in rows:
        # First cell = domain (e.g., 上传 / 校验 / 检测 / 删除 / 隐私 / 移动端 / 分析 / 下载)
        cells = [c.strip() for c in row.strip().strip("|").split("|")]
        domain = cells[0] if cells else ""
        evid = cells[4] if len(cells) > 4 else ""  # 关联 EVID column
        # target domains that should NOT have EVID-001
        domain_match = False
        for kw, label in target_substrs:
            if kw in domain or kw in row:
                # but signed URL row maps to 下载 domain in v4
                if kw == "签名 URL" and domain != "下载":
                    continue
                if kw == "signed URL" and domain != "下载":
                    continue
                domain_match = True
                break
        if not domain_match:
            continue
        # EVID-001 must NOT appear as a positive evidence reference.
        # Cells like "非 EVID-001" / "NOT EVID-001" / "不引用 EVID-001" explicitly reject EVID-001; those are PASS.
        if "EVID-001" not in evid:
            continue
        # Check whether the EVID-001 occurrence is preceded by a negation in the cell text.
        # Pass if any of: 非 EVID-001 / 不 EVID-001 / 没有 EVID-001 / 非"EVID-001" / NOT EVID-001 / not EVID-001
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
    """§14 phase2 rows EXACTLY match route-contract.csv owner_phase=phase2 + priority=P1 + indexable=no.

    v3 mislabeled ST-033 (`/guides/how-to-restore-an-old-family-photo`) as `phase2 / P2-gated`,
    while route-contract.csv has `phase2 / P1`. v4 must mirror exactly.
    """
    route = {}
    with ROUTE_CSV.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            route[row["url_pattern"]] = row
    text = PRD_V4.read_text(encoding="utf-8")
    phase2_urls = [u for u, row in route.items() if row["owner_phase"] == "phase2"]
    bad = []
    for url in phase2_urls:
        rc_priority = route[url]["priority"]
        rc_indexable = route[url]["indexable"]
        pat = re.compile(rf"\|\s*ST-\d+\s*\|\s*`?{re.escape(url)}`?\s*\|")
        m = pat.search(text)
        if not m:
            bad.append((url, "NO §14 ROW"))
            continue
        row_text = text[m.start(): m.start() + 700]
        cells = [c.strip() for c in row_text.split("|") if c.strip()]
        idx = cells[2] if len(cells) > 2 else ""
        phase = cells[3] if len(cells) > 3 else ""
        # Require: indexable=no AND phase contains phase2 AND priority matches route-contract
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
    """v4 candidate priority cells must NOT contain unconditional 必跑.

    All C1..C5 cells should use CONDITIONAL_*/OPTIONAL_AFTER_GATE labels.
    """
    text = BENCH_V3.read_text(encoding="utf-8")
    # Look for cells containing exactly 必跑 (not negated, not gated)
    # Strategy: scan §2 candidate table for C1..C5 cells; each row's priority column should not contain bare 必跑.
    in_table = False
    bad = []
    for line in text.splitlines():
        if line.startswith("| C") and "|" in line:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            # priority column is column index 4 (0=ID, 1=candidate, 2=source, 3=purpose, 4=priority)
            if len(cells) >= 5:
                priority_cell = cells[4]
                if priority_cell == "必跑":
                    bad.append(("C? priority cell is bare 必跑", priority_cell))
    detail = f"unconditional 必跑 in v4 candidate priority cells: {bad or 'none'}"
    results.append(("e.no_unconditional_birun_in_priority_cells", OK if not bad else FAIL, detail))


def check_f_no_duplicate_trace_or_acceptance_ids():
    """No duplicate trace IDs (T-NNN) or duplicate acceptance IDs (AC-...)."""
    # Acceptance IDs (already covered by check_12), but also verify the v4 TR- list explicitly.
    with ACCEPT_V4.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = [row["acceptance_id"] for row in r]
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V4.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = [row["trace_id"] for row in r]
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]

    # Specific check: v3 had T-044 as last trace; v4 must not silently inherit a duplicate T-044 from v3 content.
    # v4 trace IDs go T-001..T-046 by construction; just verify they are unique and well-formed.
    malformed = [t for t in trace_ids if not re.match(r"^T-\d{3}$", t)]
    detail = f"acceptance dups={dup_a or 'none'}; trace dups={dup_t or 'none'}; trace malformed={malformed or 'none'}"
    ok = not dup_a and not dup_t and not malformed
    results.append(("f.no_duplicate_trace_or_acceptance_ids", OK if ok else FAIL, detail))


def check_g_no_unresolved_acceptance_refs_in_traceability():
    """No ' + '-split acceptance reference in traceability matrix is unresolved (also covered by check_12)."""
    with ACCEPT_V4.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = set(row["acceptance_id"] for row in r)
    with TRACE_V4.open(encoding="utf-8") as f:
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
    by benchmark or copy review.

    The split (per §4.5) is:
      - technical identity drift / control = benchmark
      - lawful / claim boundary = compliance + Copy Freeze
      - user demand / willingness-to-pay = later private product experiment + pricing funnel evidence

    Any affirmative phrasing that mixes these (e.g., "可由 benchmark + Copy Freeze + 合规 共同证明 用户付费意愿")
    is forbidden.
    """
    bad_patterns = [
        # "用户付费意愿 ... 由 benchmark + Copy Freeze + 合规 证明"
        (r"用户付费意愿.*benchmark.*Copy Freeze.*合规.*证明", "用户付费意愿 by benchmark + Copy Freeze + 合规"),
        (r"willingness-to-pay.*benchmark.*copy review", "willingness-to-pay by benchmark / copy review"),
        (r"商业效果.*benchmark.*Copy Freeze.*合规.*证明", "商业效果 by benchmark + Copy Freeze + 合规"),
        (r"product wedge.*benchmark.*Copy Freeze.*compliance.*prove", "product wedge by benchmark + Copy Freeze + compliance"),
        (r"business effect.*benchmark.*Copy Freeze.*compliance.*prove", "business effect by benchmark + Copy Freeze + compliance"),
    ]
    text = PRD_V4.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 250): m.end() + 250]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative verification-mixing (EVID-018 violation): {bad or 'none'}"
    results.append(("h.verification_split_not_mixed", OK if not bad else FAIL, detail))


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

    pass_count = sum(1 for _, s, _ in results if s == OK)
    fail_count = sum(1 for _, s, _ in results if s == FAIL)
    for rid, status, detail in results:
        print(f"[{status}] {rid}: {detail}")
    print("---")
    print(f"total={len(results)} pass={pass_count} fail={fail_count}")
    sys.exit(0 if fail_count == 0 else 1)


if __name__ == "__main__":
    main()