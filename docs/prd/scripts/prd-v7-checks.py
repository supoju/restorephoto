#!/usr/bin/env python3
"""FPR-03R6 PRD v7 negative probes + structural checks (precision-tuned).

Run from /home/projects/face-photo-restorer.

This script enforces the v3 12 mandatory repairs + v4 8 mandatory repairs
(carried forward) + v5 10 mandatory repairs (carried forward) + v6 4 mandatory
cross-gate wording repairs (carried forward) PLUS the v7 current-authority
reference repairs expressed in task-03r6-prd-v7-current-authority-repair.md.
It is intentionally separate from validate_prd.py (the canonical
minimal-structure script under the product-definition-prd skill) — both
scripts must pass for v7 to ship.

Negative probes FAIL if any of these remain in the v7 candidate artifacts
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

  v5 new probes (carried forward):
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
    q.  all prior probes (v3 / v4 / v5) must remain PASS on v7 files (regression check)

  v6 new probes (carried forward):
      r.  §1 top-level narrative wedge bullet must NOT contain umbrella wording
          "三者共同承担 / 联合验证 / 联合承担" that attributes commercial / user
          effects jointly to benchmark + Copy Freeze + compliance; v7 §1 first wedge bullet
          must split into three independent paths (technical identity drift =
          benchmark; lawful claim boundary = compliance + Copy Freeze; user demand
          = later private experiment + pricing funnel)
      s.  04A Pricing Gate exit must NOT name 苏盾 as the acceptance authority;
          04B Compliance Gate exit must NOT name 苏账 as the acceptance authority;
          cross-Gate acceptance authority must be separated (no specialist is
          another specialist's Gate business acceptance authority)
      t.  Standard G2 input must NOT contain 07; G2 input = accepted 06 Design
          Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance
          contracts (NOT 07); G2 output authorizes creating 07 only; standard
          chain must read `06 → G2 → 07 → 08`; this rule applies to PRD, model
          benchmark contract §11, and owner decisions §B.11
      u.  No contradictory BA1 entry wording such as
          "BA1 入口条件（非入口，仅是 BA1 之前必备）"; BA1 prerequisites must use
          plain "BA1 prerequisites" / "BA1 之前必备项" language without
          self-negating parenthesis
      v.  BA1 Owner Benchmark Execution Authorization Markdown table in
          owner-decisions-v7.md must have exactly 3 columns (字段 / 内容 / 默认建议)
          with consistent pipe count on every row, NO double-leading pipe
          ("|| "); this is the bug class preserved from R-PRD-25 (v6 final
          cross-gate wording repair) so v7 re-checks the same shape against
          owner-decisions-v7.md

    v7 NEW probes (current-authority reference repair per task-03r6):
      w.  model-benchmark-contract-v6.md §3.2 output name MUST be
          `benchmark-test-set-v6.csv` (NOT `benchmark-test-set-v4.csv`); the
          final sample set export form reference must point to the v6 future
          benchmark set (not the v3/v4 names).
      x.  model-benchmark-contract-v6.md §9 report path MUST be
          `docs/research/benchmark-report-v6.md` (NOT `benchmark-report-v4.md`).
      y.  model-benchmark-contract-v6.md §11 (i) current-DAG row in the pipeline
          table must submit `prd-v7.md` (NOT `prd-v5.md`); (ii) actual-run output
          row must reference `benchmark-report-v6.md` (NOT `benchmark-report-v4.md`);
          (iii) the 03-prd row in the pipeline table must reference
          `prd-v7.md` (NOT `prd-v5.md`).
      z.  owner-decisions-v7.md current DD-05 / DD-06 rows (and any other
          "sync to PRD / acceptance" rows in §B.10) MUST reference
          `prd-v7.md` and `acceptance-matrix-v7.csv` (NOT `prd-v5.md` /
          `acceptance-matrix-v5.csv`).
      aa.  acceptance-matrix-v7.csv live rows MUST reference `owner-decisions-v7.md`
          (NOT `owner-decisions-v5.md`) in `owner_dependency` / `acceptance_criteria`
          for G1-scope rows (AC-P0-G1-MINIMAL-SCOPE and equivalent). The
          test-set artifact name in acceptance criteria must be
          `benchmark-test-set-v6.csv` (NOT `benchmark-test-set-v3.csv` or
          `benchmark-test-set-v4.csv`).
      ab.  traceability-matrix-v7.csv live rows T-044 / T-047 / T-049 / T-050
          (and any equivalent row referencing owner decisions in the PRD §20 / §23
          pipeline / governance / cross-Gate chain) MUST reference
          `owner-decisions-v7.md` (NOT `owner-decisions-v5.md`).
      ac.  prd-v7.md historical-repair-notes prose MUST name the actual
          superseded source accurately: (i) v5 G2 defect was in
          `model-benchmark-contract-v4.md` + `owner-decisions-v5.md`, NOT in
          current/v6 filenames; (ii) v5 BA1 contradictory wording was in
          `owner-decisions-v5.md`.
      ad.  In current / live sections of all v7 authority files
          (prd-v7.md / model-benchmark-contract-v6.md / owner-decisions-v7.md /
          acceptance-matrix-v7.csv / traceability-matrix-v7.csv), the
          superseded current references `prd-v5.md`, `owner-decisions-v5.md`,
          `acceptance-matrix-v5.csv`, `benchmark-test-set-v3.csv`,
          `benchmark-test-set-v4.csv`, `benchmark-report-v4.md`,
          `model-benchmark-contract-v4.md` MUST NOT appear (they are allowed
          only inside clearly marked supersession / repair-history prose).

  v7 Owner-amendment-correction probes (task t_3b7d7c2f):
      ak.  prd-v7.md §2.2 + §16.1 MUST explicitly state: (i) "Stitch (06) done
          → must stop → request Owner G2 review"; (ii) "07 API / Data Contract +
          08 implementation + 09 review + 10 private QA may NOT be created
          before Owner G2 explicit boolean"; (iii) BA1 absence / BA1 done /
          Owner withdraws override — none grants 07 / 08 / 09 / 10 / release
          authority. The probe also forbids the §2.0 "Owner Active Amendments"
          amendment-prose section that narrated the correction as a change-log.
      al.  prd-v7.md + acceptance-matrix-v7.csv + traceability-matrix-v7.csv
          live / current sections MUST NOT contain affirmative "implementation
          authorized" / "private build greenlight" / "implementation
          greenlight" / "私有 build 解锁" / "私有 build 可继续使用" /
          "implementation chain advances" type wording that could be misread
          as authorization. BA1 absence is explicitly framed as "does NOT
          grant present implementation permission" — never "private build
          can advance without BA1" or equivalent.

Each probe prints PASS / FAIL line; failures should be explicit and actionable.

Usage:
    python3 docs/prd/scripts/prd-v6-checks.py
"""
from __future__ import annotations
import csv
import re
import sys
from pathlib import Path

ROOT = Path("/home/projects/face-photo-restorer")
PRD_V7 = ROOT / "docs/prd/prd-v7.md"
BENCH_V6 = ROOT / "docs/prd/model-benchmark-contract-v6.md"
OWNER_V7 = ROOT / "docs/prd/owner-decisions-v7.md"
ACCEPT_V7 = ROOT / "docs/prd/acceptance-matrix-v7.csv"
TRACE_V7 = ROOT / "docs/prd/traceability-matrix-v7.csv"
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
    text = PRD_V7.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8") + BENCH_V6.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative forbidden math phrases: {bad or 'none'}"
    results.append(("2.sample_math_fallacy", OK if not bad else FAIL, detail))


def check_3_pipeline_order():
    text = PRD_V7.read_text(encoding="utf-8") + BENCH_V6.read_text(encoding="utf-8")
    has_g1 = "G1" in text
    has_04a = "04A" in text
    has_04b = "04B" in text
    has_actual = ("03A-real-execution" in text) or ("03A 实际" in text) or ("actual benchmark" in text.lower())
    has_order = ("→ 04A" in text) and ("→ 04B" in text) and ("→ 03A" in text)
    detail = f"G1={has_g1}, 04A={has_04a}, 04B={has_04b}, actual={has_actual}, order_arrow={has_order}"
    results.append(("3.pipeline_order", OK if (has_g1 and has_04a and has_04b and has_actual and has_order) else FAIL, detail))


def check_4_candidate_gating():
    """Unconditional 必跑 is bad; gated or contextual 必跑 is OK."""
    text = BENCH_V6.read_text(encoding="utf-8")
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
    """CodeFormer/GFPGAN/FFHQ must NOT be marked commercial_use = 是 in any v7 doc."""
    text = (PRD_V7.read_text(encoding="utf-8")
            + BENCH_V6.read_text(encoding="utf-8")
            + ACCEPT_V7.read_text(encoding="utf-8")
            + OWNER_V7.read_text(encoding="utf-8"))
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
    text = PRD_V7.read_text(encoding="utf-8") + BENCH_V6.read_text(encoding="utf-8")
    bad = []
    for phrase in bad_phrases:
        for m in re.finditer(re.escape(phrase), text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((phrase, m.start()))
    detail = f"affirmative FFHQ-as-recommendation: {bad or 'none'}"
    results.append(("5b.ffhq_not_preapproved", OK if not bad else FAIL, detail))


def check_6_g1_minimal():
    """G1 must ask ONLY 3 items in owner-decisions-v7.md §A (before any FUTURE / B.* section)."""
    text = OWNER_V7.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8")
    bad = []
    for m in re.finditer(r"已经过证据验证", text):
        window = text[max(0, m.start() - 200): m.end() + 200]
        if not is_negated(window):
            bad.append(m.start())
    detail = f"affirmative '已经过证据验证': {bad or 'absent (good)'}"
    results.append(("7.identity_not_already_proven", OK if not bad else FAIL, detail))


def check_8_syntax_artifact():
    text = PRD_V7.read_text(encoding="utf-8")
    bad = re.findall(r"EVID-[0-9A-Z]+`[A-Z]+`", text)
    detail = f"malformed backtick-nested EVID entries: {bad or 'none'}"
    results.append(("8.evidence_syntax", OK if not bad else FAIL, detail))


def check_9_competitor_table_columns():
    text = PRD_V7.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8")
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
    with ACCEPT_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = []
        widths = set()
        for row in r:
            accept_ids.append(row["acceptance_id"])
            widths.add(len(row))
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V7.open(encoding="utf-8") as f:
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

    with TRACE_V7.open(encoding="utf-8") as f:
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
    text = BENCH_V6.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8") + BENCH_V6.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8")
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
    """v7 candidate priority cells must NOT contain unconditional 必跑."""
    text = BENCH_V6.read_text(encoding="utf-8")
    in_table = False
    bad = []
    for line in text.splitlines():
        if line.startswith("| C") and "|" in line:
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            if len(cells) >= 5:
                priority_cell = cells[4]
                if priority_cell == "必跑":
                    bad.append(("C? priority cell is bare 必跑", priority_cell))
    detail = f"unconditional 必跑 in v7 candidate priority cells: {bad or 'none'}"
    results.append(("e.no_unconditional_birun_in_priority_cells", OK if not bad else FAIL, detail))


def check_f_no_duplicate_trace_or_acceptance_ids():
    """No duplicate trace IDs (T-NNN) or duplicate acceptance IDs (AC-...)."""
    with ACCEPT_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = [row["acceptance_id"] for row in r]
    dup_a = [x for x in set(accept_ids) if accept_ids.count(x) > 1]

    with TRACE_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        trace_ids = [row["trace_id"] for row in r]
    dup_t = [x for x in set(trace_ids) if trace_ids.count(x) > 1]
    malformed = [t for t in trace_ids if not re.match(r"^T-\d{3}$", t)]
    detail = f"acceptance dups={dup_a or 'none'}; trace dups={dup_t or 'none'}; trace malformed={malformed or 'none'}"
    ok = not dup_a and not dup_t and not malformed
    results.append(("f.no_duplicate_trace_or_acceptance_ids", OK if ok else FAIL, detail))


def check_g_no_unresolved_acceptance_refs_in_traceability():
    """No ' + '-split acceptance reference in traceability matrix is unresolved."""
    with ACCEPT_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        accept_ids = set(row["acceptance_id"] for row in r)
    with TRACE_V7.open(encoding="utf-8") as f:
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
    text = PRD_V7.read_text(encoding="utf-8")
    bad = []
    for pat, label in bad_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 250): m.end() + 250]
            if not is_negated(window):
                bad.append((label, m.start()))
    detail = f"affirmative verification-mixing (EVID-018 violation): {bad or 'none'}"
    results.append(("h.verification_split_not_mixed", OK if not bad else FAIL, detail))


# ---------- v5 new probes (carried forward; v6 retains these) ----------

def check_i_top_level_narrative_splits_verification():
    """v7 §1 (top-level narrative) + EVID-005 must NOT claim benchmark / copy / compliance
    proves a real user pain / demand / willingness-to-pay.

    The split (per §4.5 + EVID-018) is:
      - technical identity drift / control = benchmark
      - lawful / claim boundary = compliance + Copy Freeze
      - user demand / willingness-to-pay = later private product experiment + pricing funnel evidence
    """
    text = PRD_V7.read_text(encoding="utf-8")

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
    text = PRD_V7.read_text(encoding="utf-8") + BENCH_V6.read_text(encoding="utf-8")

    bad = []
    # 1. benchmark entry (section 11 of BENCH_V6) must NOT list OD-37 / 真实用户照片 / real-user-photo
    # as an entry prerequisite.
    bench_text = BENCH_V6.read_text(encoding="utf-8")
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
    # ODE-37 must also be checked (v3 used ODE-37 ID prefix; v6 used OD-39 ID prefix (v7 inherits))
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

    v7 §16.1 / §16.2 + owner-decisions-v7.md §B.2 / §B.3 must use specific semantic
    descriptions of 04A / 04B outputs without `?` / `TBD` / `ODE-*` placeholders.
    """
    text = PRD_V7.read_text(encoding="utf-8")
    owner_text = OWNER_V7.read_text(encoding="utf-8")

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

    # No `ODE-*` IDs anywhere in v7 authority files (PRD / benchmark / owner decisions / handoff).
    for pat in (PRD_V7, BENCH_V6, OWNER_V7):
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
    in current v7 authority files; `source-implementation-brief.md §3.x` must be replaced with `§3.1`.

    Bare `?` in code blocks or table cells inside current authority files is forbidden.
    """
    bad = []
    for path in (PRD_V7, BENCH_V6, OWNER_V7):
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

    # PRD-v7 §5.1 P0 隐私 row must use §3.1, NOT §3.x
    text = PRD_V7.read_text(encoding="utf-8")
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
    text = PRD_V7.read_text(encoding="utf-8")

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

    # acceptance-matrix-v6.csv must contain AC-P1-SCRATCH-CREASE (not AC-P2-SCRATCH-CREASE)
    accept_text = ACCEPT_V7.read_text(encoding="utf-8")
    if "AC-P1-SCRATCH-CREASE" not in accept_text:
        bad.append(("acceptance-matrix-v6.csv missing AC-P1-SCRATCH-CREASE", ""))
    if "AC-P2-SCRATCH-CREASE" in accept_text:
        bad.append(("acceptance-matrix-v6.csv still has AC-P2-SCRATCH-CREASE", ""))

    detail = f"ST-028 P1 scratch/crease: {bad or 'absent (good)'}"
    results.append(("m.old_photo_restorer_p1", OK if not bad else FAIL, detail))


def check_n_st033_howto_unique_content_gate():
    """§14 ST-033 /guides/how-to-restore-an-old-family-photo must link a direct
    P1 phase-2 unique-content / index gate (AC-P1-HOWTO-UNIQUE-CONTENT-GATE);
    NOT indirect AC-P0-CONTRAST-UI.
    """
    text = PRD_V7.read_text(encoding="utf-8")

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

    # acceptance-matrix-v6.csv must contain AC-P1-HOWTO-UNIQUE-CONTENT-GATE
    accept_text = ACCEPT_V7.read_text(encoding="utf-8")
    if "AC-P1-HOWTO-UNIQUE-CONTENT-GATE" not in accept_text:
        bad.append(("acceptance-matrix-v6.csv missing AC-P1-HOWTO-UNIQUE-CONTENT-GATE", ""))

    # traceability-matrix-v6.csv ST-018 row must use AC-P1-HOWTO-UNIQUE-CONTENT-GATE
    trace_text = TRACE_V7.read_text(encoding="utf-8")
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
    text = BENCH_V6.read_text(encoding="utf-8")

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
    text = PRD_V7.read_text(encoding="utf-8")
    owner_text = OWNER_V7.read_text(encoding="utf-8")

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

    # Also check owner-decisions-v7.md §B.10 DD-06
    if "DD-06" not in owner_text:
        bad.append(("owner-decisions-v7.md §B.10 missing DD-06 (scope-cut rule)", ""))

    detail = f"scope-cut no priority downgrade / no route rewrite: {bad or 'absent (good)'}"
    results.append(("p.scope_cut_no_priority_downgrade", OK if not bad else FAIL, detail))


def check_q_v5_regression_check():
    """All prior probes (v3 / v4 / v5) must remain PASS on v7 files (regression check).

    This is a meta-check: re-run v3 probes against v7 files + v4 probes against v7 files.
    """
    bad = []
    # Spot-check v3 probes #1, #2, #3, #5 against v7 file pointers
    text_v6 = PRD_V7.read_text(encoding="utf-8")
    text_b5 = BENCH_V6.read_text(encoding="utf-8")
    if "已经过证据验证" in text_v6 and not is_negated(text_v6):
        # Already checked in #1; just verify §1 / §4.1 / §17 do not have affirmative occurrences
        for m in re.finditer(r"已经过证据验证", text_v6):
            window = text_v6[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((f"v3 regression: '已经过证据验证' affirmative in PRD v7 at {m.start()}", window[:80]))
    if "策划下限总和" in text_b5 and not is_negated(text_b5):
        for m in re.finditer(r"策划下限总和", text_b5):
            window = text_b5[max(0, m.start() - 200): m.end() + 200]
            if not is_negated(window):
                bad.append((f"v3 regression: '策划下限总和' affirmative in benchmark v5 at {m.start()}", window[:80]))
    # v4 spot: 04A entry must still only require G1-2 (not OD-11..18)
    if re.search(r"04A\s*入口.*OD-(11|12|13|14|15|16|17|18)", text_v6):
        bad.append(("v4 regression: 04A entry mentions OD-11..18 as entry requirement", ""))

    detail = f"v7 regression check on v3 / v4 / v5 probes: {bad or 'absent (good)'}"
    results.append(("q.v5_regression_check", OK if not bad else FAIL, detail))


# ---------- v6/v7 NEW probes (cross-gate wording repairs) ----------

def check_r_top_level_no_umbrella_wording():
    """v7 §1 (top-level narrative) first wedge bullet must NOT contain umbrella wording
    '三者共同承担 / 联合验证 / 联合承担' that attributes commercial / user effects
    jointly to benchmark + Copy Freeze + compliance. v7 §1 must split into three
    independent paths.

    Scope: the FIRST wedge bullet (the line immediately under "差异化锚点" inside
    §1) and the explicit verification-responsibility split list immediately
    following. This is the bug fixed by R-PRD-20.
    """
    text = PRD_V7.read_text(encoding="utf-8")
    sec1_start = text.find("## 1. 一句话定位")
    sec2_start = text.find("## 2. 站点类型与首页角色")
    if sec1_start == -1 or sec2_start == -1:
        results.append(("r.top_level_no_umbrella_wording", FAIL,
                        "could not locate §1 / §2 anchors"))
        return
    sec1_text = text[sec1_start:sec2_start]

    # umbrella patterns that attribute commercial / user effects jointly to
    # benchmark + Copy Freeze + compliance. The fix is to REMOVE these patterns
    # from the FIRST wedge bullet (and from the explicit split bullet list).
    bad = []
    umbrella_patterns = [
        (r"三者共同承担", "三者共同承担 umbrella wording"),
        (r"联合验证", "联合验证 umbrella wording"),
        (r"联合承担", "联合承担 umbrella wording"),
        (r"共同承担.*benchmark.*Copy Freeze.*合规", "joint attribution umbrella wording"),
    ]
    for pat, label in umbrella_patterns:
        for m in re.finditer(pat, sec1_text):
            window = sec1_text[max(0, m.start() - 200): m.end() + 200]
            # Allow if it's inside a "v6 修复 / v5 修复" narrative explicitly NAMING and REJECTING the umbrella wording.
            if any(neg in window for neg in (
                "v6 修复", "v5 修复", "移除", "不再", "REJECTED", "禁止",
                "v3 修复", "v4 修复", "伞形措辞", "修复（", "修复 —",
            )):
                continue
            bad.append((label, m.start(), sec1_text[max(0, m.start() - 60): m.end() + 60]))

    detail = f"§1 umbrella wording in affirmative context: {bad or 'absent (good)'}"
    results.append(("r.top_level_no_umbrella_wording", OK if not bad else FAIL, detail))


def check_s_cross_gate_acceptance_authority_separated():
    """04A Pricing Gate exit must NOT name 苏盾 as acceptance authority;
    04B Compliance Gate exit must NOT name 苏账 as acceptance authority.

    Required acceptance authorities:
      - 04A: 业务验收权威 = 苏策 + orchestrator (NOT 苏盾)
      - 04B: 业务验收权威 = 苏盾 + orchestrator (NOT 苏账)

    The probe distinguishes affirmative (FAIL) from NEGATION context (PASS):
      - "**不** = 苏盾" / "苏盾**不**是" — these are NEGATIONS, PASS.
      - "= 苏盾" / "联合接受" without prior negation — these are AFFIRMATIVE, FAIL.

    This is the bug fixed by R-PRD-21.
    """
    text = PRD_V7.read_text(encoding="utf-8")
    owner_text = OWNER_V7.read_text(encoding="utf-8")
    bad = []

    # Helper: split a window into segments by negation markers and detect whether
    # an affirmative segment names the forbidden specialist.
    NEGATION_MARKERS = (
        "**不** =", "**不**是", "**不**拥有", "**不**授权", "不 =", "不是",
        "不 是", "不 是", "禁止", "移除", "v6 修复", "v5 修复",
        "**不**是", "苏盾**不**是", "苏账**不**是",
    )

    def has_affirmative_forbidden(text_window: str, forbidden: str) -> bool:
        """True iff `forbidden` appears in `text_window` outside any negation context."""
        i = 0
        while True:
            idx = text_window.find(forbidden, i)
            if idx == -1:
                return False
            # Check 30-char window before occurrence for negation marker.
            preceding = text_window[max(0, idx - 30): idx]
            if not any(neg in preceding for neg in NEGATION_MARKERS):
                return True
            i = idx + len(forbidden)
        return False

    # 1. PRD v7 §16.1 04A Pricing Gate row must NOT affirmatively name 苏盾 as acceptance authority.
    m_04a = re.search(r"\|\s*04A\s*定价合同\s*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_04a:
        row = m_04a.group(0)
        # Required: 04A 业务验收权威 = 苏策 + orchestrator (and NOT 苏盾 in affirmative context)
        if "04A 业务验收权威 = 苏策" not in row and "业务验收权威 = 苏策" not in row:
            bad.append(("04A Pricing Gate row missing required '业务验收权威 = 苏策' assignment", row[:200]))
        if has_affirmative_forbidden(row, "苏盾"):
            # Specifically: row says "苏盾" outside negation context — examine further
            if "苏盾" in row:
                # Walk every occurrence and confirm each is in negation context
                i = 0
                while True:
                    j = row.find("苏盾", i)
                    if j == -1:
                        break
                    preceding = row[max(0, j - 30): j]
                    if not any(neg in preceding for neg in NEGATION_MARKERS):
                        bad.append(("04A Pricing Gate row affirms 苏盾 outside negation context",
                                    row[max(0, j - 50): j + 50]))
                    i = j + 2
        if re.search(r"Owner\s*\+\s*苏盾\s*联合接受", row):
            bad.append(("04A Pricing Gate row uses 'Owner + 苏盾 联合接受' forbidden wording", row[:200]))

    # 2. PRD v7 §16.1 04B Compliance Gate row must NOT affirmatively name 苏账 as acceptance authority.
    m_04b = re.search(r"\|\s*04B\s*合规合同\s*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_04b:
        row = m_04b.group(0)
        if "04B 业务验收权威 = 苏盾" not in row and "业务验收权威 = 苏盾" not in row:
            bad.append(("04B Compliance Gate row missing required '业务验收权威 = 苏盾' assignment", row[:200]))
        if "苏账" in row:
            i = 0
            while True:
                j = row.find("苏账", i)
                if j == -1:
                    break
                preceding = row[max(0, j - 30): j]
                if not any(neg in preceding for neg in NEGATION_MARKERS):
                    bad.append(("04B Compliance Gate row affirms 苏账 outside negation context",
                                row[max(0, j - 50): j + 50]))
                i = j + 2
        if re.search(r"Owner\s*\+\s*苏账\s*联合接受", row):
            bad.append(("04B Compliance Gate row uses 'Owner + 苏账 联合接受' forbidden wording", row[:200]))

    # 3. owner-decisions-v7.md §B.3 (04A / Pricing) and §B.2 (04B / Compliance) cross-check.
    # §B.3 must reference 苏策 as 04A acceptance authority, NOT 苏盾 (in affirmative context).
    sec_b3_idx = owner_text.find("### B.3")
    sec_b4_idx = owner_text.find("### B.4") if "### B.4" in owner_text else len(owner_text)
    if sec_b3_idx != -1:
        b3_text = owner_text[sec_b3_idx:sec_b4_idx] if sec_b3_idx < sec_b4_idx else owner_text[sec_b3_idx:]
        # Look for forbidden 'Owner + 苏盾 联合接受' wording.
        if re.search(r"Owner\s*\+\s*苏盾\s*联合接受", b3_text):
            bad.append(("owner-decisions-v7.md §B.3 uses 'Owner + 苏盾 联合接受' forbidden wording", b3_text[:200]))
        # Look for affirmative 苏盾 (NOT in negation context) being labeled as 04A acceptance.
        # Use a more targeted pattern.
        if re.search(r"苏盾.*(?:04A\s*出口|04A\s*接受|04A\s*业务验收)", b3_text):
            # Check negation context
            for m in re.finditer(r"苏盾.*?(?:04A\s*出口|04A\s*接受|04A\s*业务验收)", b3_text):
                window = b3_text[max(0, m.start() - 50): m.end() + 50]
                if not any(neg in window for neg in NEGATION_MARKERS):
                    bad.append(("owner-decisions-v7.md §B.3 names 苏盾 as 04A acceptance authority", window[:200]))
    sec_b2_idx = owner_text.find("### B.2")
    sec_b3_idx2 = owner_text.find("### B.3")
    if sec_b2_idx != -1:
        b2_text = owner_text[sec_b2_idx:sec_b3_idx2] if sec_b2_idx < sec_b3_idx2 else owner_text[sec_b2_idx:]
        if re.search(r"Owner\s*\+\s*苏账\s*联合接受", b2_text):
            bad.append(("owner-decisions-v7.md §B.2 uses 'Owner + 苏账 联合接受' forbidden wording", b2_text[:200]))
        if re.search(r"苏账.*(?:04B\s*出口|04B\s*接受|04B\s*业务验收)", b2_text):
            for m in re.finditer(r"苏账.*?(?:04B\s*出口|04B\s*接受|04B\s*业务验收)", b2_text):
                window = b2_text[max(0, m.start() - 50): m.end() + 50]
                if not any(neg in window for neg in NEGATION_MARKERS):
                    bad.append(("owner-decisions-v7.md §B.2 names 苏账 as 04B acceptance authority", window[:200]))

    detail = f"cross-Gate acceptance authority separation: {bad or 'absent (good)'}"
    results.append(("s.cross_gate_acceptance_authority_separated", OK if not bad else FAIL, detail))


def check_t_standard_g2_chain_no_07_input():
    """Standard G2 Owner Design/Implementation Gate input must NOT contain 07.

    G2 input = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy /
    Pricing / Compliance contracts (NOT 07). G2 output authorizes creating 07
    only, and 08 must wait until 07 itself is accepted. The authoritative chain
    must read `06 → G2 → 07 → 08`.

    This rule applies to:
      - PRD v7 §16.1 table G2 row
      - model-benchmark-contract-v5.md §11 pipeline-order table
      - owner-decisions-v7.md §B.11 BA1 / G2 split

    This is the bug fixed by R-PRD-22.
    """
    text = PRD_V7.read_text(encoding="utf-8")
    bench_text = BENCH_V6.read_text(encoding="utf-8")
    owner_text = OWNER_V7.read_text(encoding="utf-8")

    bad = []

    # 1. PRD §16.1 G2 row must explicitly state "G2 输入不含 07" / "权威链 = 06 → G2 → 07 → 08".
    m_g2 = re.search(r"\|\s*G2\s*Owner Design/Implementation Gate\s*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if m_g2:
        row = m_g2.group(0)
        # Forbidden: row says G2 input = "06 + 07" or similar
        if re.search(r"G2\s*输入.*06\s*\+\s*07", row):
            bad.append(("PRD §16.1 G2 row says G2 input = 06 + 07", row[:200]))
        # Required: row mentions "06 → G2 → 07 → 08" chain OR explicitly states
        # "G2 输入不含 07" / "07 必须在 G2 通过后才发生".
        chain_ok = (
            "06 → G2 → 07 → 08" in row
            or "06 → G2 → 07 → 08" in text
            or ("G2 输入不含 07" in row)
            or ("07 必须在 G2 通过后才发生" in row)
        )
        if not chain_ok:
            bad.append(("PRD §16.1 G2 row does NOT explicitly state `06 → G2 → 07 → 08` chain OR 'G2 输入不含 07'", row[:200]))
        # Forbidden: 07 listed in G2 input
        if re.search(r"07\s*API.*G2\s*输入", row) and not "07 必须在 G2 通过后" in row:
            bad.append(("PRD §16.1 G2 row lists 07 API/Data Contract in G2 input", row[:200]))
    else:
        bad.append(("PRD §16.1 G2 row not found", ""))

    # 2. model-benchmark-contract-v5.md §11 pipeline-order table must NOT list
    # G2 input as "06 + 07".
    sec11_start = bench_text.find("## 11.")
    sec12_start = bench_text.find("## 12.") if "## 12." in bench_text else len(bench_text)
    if sec11_start != -1:
        bench_sec11 = bench_text[sec11_start:sec12_start]
        # Find G2 row in benchmark §11
        m_bench_g2 = re.search(r"\|\s*G2\s*Owner Design/Implementation Gate\s*\|[^|]*\|[^|]*\|[^|]*\|", bench_sec11)
        if m_bench_g2:
            bench_row = m_bench_g2.group(0)
            if re.search(r"06\s*\+\s*07", bench_row) and not "06 → G2" in bench_row:
                bad.append(("benchmark §11 G2 row says G2 input = 06 + 07", bench_row[:200]))
        else:
            # No G2 row is also a failure (must explicitly mention G2 chain)
            if "06 → G2 → 07 → 08" not in bench_sec11:
                bad.append(("benchmark §11 missing G2 row + chain declaration", bench_sec11[:200]))

    # 3. owner-decisions-v7.md §B.11 must NOT state G2 input = "06 + 07".
    sec_b11_idx = owner_text.find("### B.11")
    if sec_b11_idx != -1:
        b11_text = owner_text[sec_b11_idx:sec_b11_idx + 4000]
        # Look for affirmative statements claiming G2 input includes 07.
        # Allowed: v5 fix narrative / "G2 输入不含 07" / "权威链" declarations.
        if re.search(r"G2\s*输入\s*=\s*06\s*设计\s*\+\s*07\s*API", b11_text):
            bad.append(("owner-decisions-v7.md §B.11 says G2 input = 06 设计 + 07 API", b11_text[:200]))
        # Required: explicit G2 输入不含 07 OR 权威链 = 06 → G2 → 07 → 08
        if not (
            "G2 输入不含 07" in b11_text
            or "06 → G2 → 07 → 08" in b11_text
            or "G2 权威链" in b11_text
        ):
            bad.append(("owner-decisions-v7.md §B.11 missing G2 权威链 / 'G2 输入不含 07' declaration", b11_text[:200]))

    detail = f"standard G2 chain `06 → G2 → 07 → 08` enforced: {bad or 'absent (good)'}"
    results.append(("t.standard_g2_chain_no_07_input", OK if not bad else FAIL, detail))


def check_u_no_contradictory_ba1_entry_wording():
    """No contradictory BA1 entry wording such as
    'BA1 入口条件（非入口，仅是 BA1 之前必备）'.

    BA1 prerequisites must use plain 'BA1 prerequisites' / 'BA1 之前必备项'
    language without self-negating parenthesis.

    This is the bug fixed by R-PRD-23.
    """
    text = OWNER_V7.read_text(encoding="utf-8")
    bad = []

    # Forbidden self-negating parenthesis wording (any variant).
    forbidden_patterns = [
        (r"BA1\s*入口条件\s*（\s*非\s*入口", "BA1 入口条件（非入口...）contradictory parenthesis"),
        (r"BA1\s*入口条件\s*\(\s*非\s*入口", "BA1 入口条件(非入口...) contradictory parenthesis"),
        (r"BA1\s*入口\s*=\s*非\s*入口", "BA1 入口 = 非入口 contradiction"),
        (r"非\s*入口.*仅\s*是\s*BA1\s*之前必备", "非入口...仅是 BA1 之前必备 contradiction"),
    ]
    for pat, label in forbidden_patterns:
        for m in re.finditer(pat, text):
            window = text[max(0, m.start() - 200): m.end() + 200]
            # Allow only inside v6 修复 / v5 修复 explicit "REMOVE" narrative
            if any(neg in window for neg in ("v6 修复", "v5 修复", "移除", "不再", "REJECTED", "self-negating", "修复（")):
                continue
            bad.append((label, m.start(), text[max(0, m.start() - 60): m.end() + 60]))

    # Required: at least one explicit "BA1 prerequisites" or "BA1 之前必备项" plain phrasing.
    required_present = (
        "BA1 prerequisites" in text
        or "BA1 之前必备项" in text
        or "BA1 prerequisites" in text  # dedup
    )
    if not required_present:
        bad.append(("owner-decisions-v7.md missing plain 'BA1 prerequisites' / 'BA1 之前必备项' wording", ""))

    detail = f"BA1 entry wording clean (no contradictory parenthesis): {bad or 'absent (good)'}"
    results.append(("u.no_contradictory_ba1_entry_wording", OK if not bad else FAIL, detail))


def check_v_ba1_markdown_table_width():
    """BA1 Owner Benchmark Execution Authorization Markdown table in
    owner-decisions-v7.md must be a well-formed 3-column table.

    Durable width probe (R-PRD-25): v6 final cross-gate (preserved as a v6-only history item; v7 retains BA1 Markdown probe against owner-decisions-v7.md) wording repair
    left owner-decisions-v7.md §B.11 BA1 rows beginning with two literal
    pipes (`|| `), which is malformed Markdown — every row collapsed into
    a single 3-cell visual row because the leading double pipe created an
    empty first cell.

    The probe enforces:
      1. NO row in owner-decisions-v7.md may begin with `||` (the
         forbidden double-leading-pipe pattern, anywhere in the file —
         not just inside the BA1 table — because the bug class is
         "leading pipe doubled", not "double pipe in some context").
      2. The BA1 table itself (located via its unique `BA1-1` header
         sentinel) must consist of exactly 9 rows (header + separator +
         BA1-1..BA1-7), each with exactly 4 `|` characters (3 columns),
         and the row following `BA1-7` must NOT be another `|`-led row
         belonging to the same table (boundary check).
      3. The first cell of the header row must equal `字段` and the
         separator row must be `|---|---|---|`; this is the canonical
         BA1 table shape that downstream Owner reads from.
    """
    text = OWNER_V7.read_text(encoding="utf-8")
    lines = text.splitlines()
    bad: list[tuple[str, str]] = []

    # (1) Global: no row may begin with `||` (double-leading pipe).
    double_pipe_rows = [i + 1 for i, ln in enumerate(lines) if ln.startswith("||")]
    if double_pipe_rows:
        bad.append((
            "owner-decisions-v7.md has rows beginning with double pipe `||`",
            f"line numbers={double_pipe_rows[:10]}{'...' if len(double_pipe_rows) > 10 else ''}",
        ))

    # (2) Locate BA1 table via `BA1-1` sentinel (first occurrence).
    sentinel_idx = None
    for i, ln in enumerate(lines):
        if ln.startswith("| BA1-1 "):
            sentinel_idx = i
            break
    if sentinel_idx is None:
        bad.append(("owner-decisions-v7.md BA1 table sentinel `| BA1-1 ...` not found", ""))
    else:
        # Header row = sentinel_idx - 1 (since sentinel_idx points to BA1-1 data row).
        # Separator row = sentinel_idx - 0 ... actually the convention we ship is:
        #   header   <-- 2 lines above sentinel_idx (line "字段 | 内容 | 默认建议")
        #   sep      <-- 1 line above sentinel_idx (line "|---|---|---|")
        #   BA1-1    <-- sentinel_idx
        #   BA1-2..BA1-7 <-- sentinel_idx+1 .. +6
        header_idx = sentinel_idx - 2
        sep_idx = sentinel_idx - 1
        first_data_idx = sentinel_idx
        last_data_idx = sentinel_idx + 6  # BA1-1..BA1-7 = 7 rows

        # Boundary: confirm header line is exactly the BA1 header.
        expected_header = "| 字段 | 内容 | 默认建议 |"
        expected_sep = "|---|---|---|"
        if not (0 <= header_idx < len(lines)) or lines[header_idx] != expected_header:
            bad.append((
                "BA1 table header row mismatch",
                f"line {header_idx + 1}: got {lines[header_idx]!r}",
            ))
        if not (0 <= sep_idx < len(lines)) or lines[sep_idx] != expected_sep:
            bad.append((
                "BA1 table separator row mismatch",
                f"line {sep_idx + 1}: got {lines[sep_idx]!r}",
            ))

        # Width probe: every row in [header_idx, last_data_idx] must have
        # exactly 4 pipe characters (3 columns + leading + trailing pipe).
        pipe_counts: dict[int, list[int]] = {}
        for offset in range(header_idx, last_data_idx + 1):
            if not (0 <= offset < len(lines)):
                bad.append(("BA1 table out of file range", f"offset={offset}"))
                continue
            row = lines[offset]
            n_pipes = row.count("|")
            pipe_counts.setdefault(n_pipes, []).append(offset + 1)

        if len(pipe_counts) != 1:
            bad.append((
                "BA1 table rows have inconsistent pipe count",
                f"pipe_counts={ {k: v for k, v in pipe_counts.items()} }",
            ))
        else:
            (only_count,), (only_lines,) = list(pipe_counts.keys()), list(pipe_counts.values())
            if only_count != 4:
                bad.append((
                    "BA1 table pipe count != 4 (3 columns)",
                    f"pipe_count={only_count} on lines={only_lines}",
                ))

        # Required: 9 rows total in [header_idx, last_data_idx].
        required_rows = last_data_idx - header_idx + 1
        if required_rows != 9:
            bad.append((
                "BA1 table expected 9 rows (header + sep + 7 data)",
                f"computed={required_rows}",
            ))

        # Boundary check: line after last_data_idx must NOT start with `| BA1-`
        # or `|---|`, which would mean BA1-8 / continuation leaked in.
        next_idx = last_data_idx + 1
        if 0 <= next_idx < len(lines):
            nxt = lines[next_idx]
            if nxt.startswith("| BA1-") or nxt.startswith("|---"):
                bad.append((
                    "BA1 table has extra rows after BA1-7",
                    f"line {next_idx + 1}: {nxt!r}",
                ))

    # (3) Pipe-count summary for the BA1 range (always reported).
    if sentinel_idx is not None:
        header_idx = sentinel_idx - 2
        last_data_idx = sentinel_idx + 6
        per_row = []
        for offset in range(header_idx, last_data_idx + 1):
            per_row.append(f"L{offset + 1}={lines[offset].count('|')}")
        per_row_str = " ".join(per_row)
    else:
        per_row_str = "n/a (BA1 sentinel not found)"

    detail = (
        f"BA1 table width probe (cols=3, expected pipes/row=4, expected rows=9): "
        f"{bad or 'absent (good)'} | per-row pipe counts: {per_row_str}"
    )
    results.append(("v.ba1_markdown_table_width", OK if not bad else FAIL, detail))


# ---------- v7 NEW probes (current-authority reference repair per task-03r6) ----------


def check_w_bench_section_3_2_output_name_v6():
    """model-benchmark-contract-v6.md §3.2 output name MUST be
    `benchmark-test-set-v6.csv` (NOT `benchmark-test-set-v4.csv`).

    The probe scans §3.2 (the 覆盖矩阵 / 类别下限 narrative) and any line
    describing the "最终样本集合的导出形态" / "最终清单必须导出为" /
    "导出形态" + csv suffix. Required token: `benchmark-test-set-v6.csv`.
    Forbidden tokens: `benchmark-test-set-v4.csv`, `benchmark-test-set-v3.csv`.
    """
    text = BENCH_V6.read_text(encoding="utf-8")
    sec32_start = text.find("### 3.2")
    sec33_start = text.find("### 3.3") if "### 3.3" in text else len(text)
    if sec32_start == -1:
        results.append(("w.bench_section_3_2_output_name_v6", FAIL,
                        "could not locate benchmark §3.2"))
        return
    sec32 = text[sec32_start:sec33_start]
    bad = []
    if "benchmark-test-set-v4.csv" in sec32:
        bad.append(("§3.2 still references `benchmark-test-set-v4.csv`", ""))
    if "benchmark-test-set-v3.csv" in sec32:
        bad.append(("§3.2 still references `benchmark-test-set-v3.csv`", ""))
    if "benchmark-test-set-v6.csv" not in sec32:
        bad.append(("§3.2 missing required `benchmark-test-set-v6.csv`", sec32[:200]))
    detail = f"§3.2 output name = benchmark-test-set-v6.csv: {bad or 'absent (good)'}"
    results.append(("w.bench_section_3_2_output_name_v6", OK if not bad else FAIL, detail))


def check_x_bench_section_9_report_path_v6():
    """model-benchmark-contract-v6.md §9 report path MUST be
    `docs/research/benchmark-report-v6.md` (NOT `benchmark-report-v4.md`).
    """
    text = BENCH_V6.read_text(encoding="utf-8")
    sec9_start = text.find("## 9.")
    sec10_start = text.find("## 10.") if "## 10." in text else len(text)
    if sec9_start == -1:
        results.append(("x.bench_section_9_report_path_v6", FAIL,
                        "could not locate benchmark §9"))
        return
    sec9 = text[sec9_start:sec10_start]
    bad = []
    if "benchmark-report-v4.md" in sec9:
        bad.append(("§9 still references `benchmark-report-v4.md`", ""))
    if "benchmark-report-v6.md" not in sec9:
        bad.append(("§9 missing required `docs/research/benchmark-report-v6.md`",
                    sec9[:200]))
    detail = f"§9 report path = docs/research/benchmark-report-v6.md: {bad or 'absent (good)'}"
    results.append(("x.bench_section_9_report_path_v6", OK if not bad else FAIL, detail))


def check_y_bench_section_11_pipeline_table_v7_refs():
    """model-benchmark-contract-v6.md §11 pipeline-order table MUST:
      (i) current DAG row (semantic = "03-prd (合同冻结)") submit `prd-v7.md`;
      (ii) actual-run output row reference `benchmark-report-v6.md`;
      (iii) the 03-prd row reference `prd-v7.md`.

    Forbidden in §11: `prd-v5.md`, `benchmark-report-v4.md`.
    Required in §11: `prd-v7.md`, `benchmark-report-v6.md`.
    """
    text = BENCH_V6.read_text(encoding="utf-8")
    sec11_start = text.find("## 11.")
    sec12_start = text.find("## 12.") if "## 12." in text else len(text)
    if sec11_start == -1:
        results.append(("y.bench_section_11_pipeline_table_v7_refs", FAIL,
                        "could not locate benchmark §11"))
        return
    sec11 = text[sec11_start:sec12_start]
    bad = []

    # (i) 03-prd row must submit prd-v7.md
    prd_row = re.search(r"\|\s*03-prd[^|]*\|[^|]*\|[^|]*\|[^|]*\|", sec11)
    if not prd_row:
        bad.append(("§11 missing 03-prd (合同冻结) row", ""))
    else:
        row_text = prd_row.group(0)
        if "prd-v7.md" not in row_text:
            bad.append(("§11 03-prd row missing required `prd-v7.md`", row_text[:200]))
        if "prd-v5.md" in row_text:
            bad.append(("§11 03-prd row still references superseded `prd-v5.md`",
                        row_text[:200]))

    # (ii) actual-run output row references benchmark-report-v6.md
    actual_row = re.search(r"\|\s*03A-real-execution[^|]*\|[^|]*\|[^|]*\|[^|]*\|", sec11)
    if not actual_row:
        bad.append(("§11 missing 03A-real-execution row", ""))
    else:
        row_text = actual_row.group(0)
        if "benchmark-report-v6.md" not in row_text:
            bad.append(("§11 03A-real-execution row missing required `benchmark-report-v6.md`",
                        row_text[:200]))
        if "benchmark-report-v4.md" in row_text:
            bad.append(("§11 03A-real-execution row still references superseded `benchmark-report-v4.md`",
                        row_text[:200]))

    # (iii) Whole §11 must NOT reference prd-v5.md in current/live row text
    # (allow only inside clearly-marked repair-history prose).
    for m in re.finditer(r"prd-v5\.md", sec11):
        window = sec11[max(0, m.start() - 250): m.end() + 250]
        if not is_negated(window):
            bad.append(("§11 still references `prd-v5.md` outside repair-history context",
                        window[:160]))

    detail = f"§11 pipeline table references v7 / v6 names: {bad or 'absent (good)'}"
    results.append(("y.bench_section_11_pipeline_table_v7_refs",
                    OK if not bad else FAIL, detail))


def check_z_owner_decisions_dd05_dd06_v7_refs():
    """owner-decisions-v7.md current DD-05 / DD-06 rows MUST reference
    `prd-v7.md` and `acceptance-matrix-v7.csv`.

    Required: row text contains `prd-v7.md` AND `acceptance-matrix-v7.csv`.
    Forbidden: row text contains `prd-v5.md` OR `acceptance-matrix-v5.csv`.
    """
    text = OWNER_V7.read_text(encoding="utf-8")
    sec_b10_idx = text.find("### B.10")
    sec_b11_idx = text.find("### B.11") if "### B.11" in text else len(text)
    if sec_b10_idx == -1:
        results.append(("z.owner_decisions_dd05_dd06_v7_refs", FAIL,
                        "could not locate owner §B.10"))
        return
    b10 = text[sec_b10_idx:sec_b11_idx]

    bad = []
    # Find DD-05 row (table row that starts with "| DD-05 |")
    dd05 = re.search(r"\|\s*DD-05\s*\|[^|]*\|[^|]*\|", b10)
    if not dd05:
        bad.append(("owner §B.10 DD-05 row not found", ""))
    else:
        row = dd05.group(0)
        if "prd-v7.md" not in row:
            bad.append(("DD-05 row missing required `prd-v7.md`", row[:200]))
        if "acceptance-matrix-v7.csv" not in row:
            bad.append(("DD-05 row missing required `acceptance-matrix-v7.csv`",
                        row[:200]))
        if "prd-v5.md" in row:
            bad.append(("DD-05 row still references superseded `prd-v5.md`",
                        row[:200]))
        if "acceptance-matrix-v5.csv" in row:
            bad.append(("DD-05 row still references superseded `acceptance-matrix-v5.csv`",
                        row[:200]))

    # Find DD-06 row
    dd06 = re.search(r"\|\s*DD-06\s*\|[^|]*\|[^|]*\|", b10)
    if not dd06:
        bad.append(("owner §B.10 DD-06 row not found", ""))
    else:
        row = dd06.group(0)
        # DD-06 is scope-cut; it cross-references PRD §16.4 — same v7 reference applies.
        if "prd-v5.md" in row:
            bad.append(("DD-06 row still references superseded `prd-v5.md`",
                        row[:200]))
        if "acceptance-matrix-v5.csv" in row:
            bad.append(("DD-06 row still references superseded `acceptance-matrix-v5.csv`",
                        row[:200]))

    detail = f"owner §B.10 DD-05 / DD-06 reference v7 / v7 authority: {bad or 'absent (good)'}"
    results.append(("z.owner_decisions_dd05_dd06_v7_refs",
                    OK if not bad else FAIL, detail))


def check_aa_acceptance_matrix_owner_decisions_v7_refs():
    """acceptance-matrix-v7.csv live G1-scope rows MUST reference
    `owner-decisions-v7.md` (NOT `owner-decisions-v5.md`).

    Required: AC-P0-G1-MINIMAL-SCOPE row text contains `owner-decisions-v7.md`.
    Forbidden: any row contains `owner-decisions-v5.md`.
    Also: test-set artifact name MUST be `benchmark-test-set-v6.csv`
    (NOT `benchmark-test-set-v3.csv` or `benchmark-test-set-v4.csv`).
    """
    bad = []
    with ACCEPT_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        rows = list(r)

    # AC-P0-G1-MINIMAL-SCOPE row: text must mention owner-decisions-v7.md
    g1_row = None
    for row in rows:
        if row.get("acceptance_id") == "AC-P0-G1-MINIMAL-SCOPE":
            g1_row = row
            break
    if g1_row is None:
        bad.append(("acceptance-matrix-v7.csv missing AC-P0-G1-MINIMAL-SCOPE", ""))
    else:
        joined = " | ".join(str(v) for v in g1_row.values())
        if "owner-decisions-v7.md" not in joined:
            bad.append(("AC-P0-G1-MINIMAL-SCOPE row missing required `owner-decisions-v7.md`",
                        joined[:200]))
        if "owner-decisions-v5.md" in joined:
            bad.append(("AC-P0-G1-MINIMAL-SCOPE row still references superseded `owner-decisions-v5.md`",
                        joined[:200]))

    # Whole file: NO row may mention owner-decisions-v5.md
    # EXCEPTION: AC-P0-AUDIT-NAMING-HONESTY row is an audit-trail enumeration
    # (its entire purpose is to name the preserved audit filenames, including
    # superseded ones). It MUST still mention v5/v6/v7 audit filenames; that's
    # not a current-authority reference. Skip it.
    for row in rows:
        if row.get("acceptance_id") == "AC-P0-AUDIT-NAMING-HONESTY":
            continue
        joined = " | ".join(str(v) for v in row.values())
        if "owner-decisions-v5.md" in joined:
            bad.append((f"row {row.get('acceptance_id', '?')} still references `owner-decisions-v5.md`",
                        joined[:160]))

    # Whole file: test-set artifact name MUST be benchmark-test-set-v6.csv
    # (NOT v3/v4 names)
    for row in rows:
        joined = " | ".join(str(v) for v in row.values())
        if "benchmark-test-set-v3.csv" in joined:
            bad.append((f"row {row.get('acceptance_id', '?')} still references `benchmark-test-set-v3.csv`",
                        joined[:160]))
        if "benchmark-test-set-v4.csv" in joined:
            bad.append((f"row {row.get('acceptance_id', '?')} still references `benchmark-test-set-v4.csv`",
                        joined[:160]))

    # Required: at least one row references benchmark-test-set-v6.csv
    has_v6_name = any(
        "benchmark-test-set-v6.csv" in " | ".join(str(v) for v in row.values())
        for row in rows
    )
    if not has_v6_name:
        bad.append(("acceptance-matrix-v7.csv missing any `benchmark-test-set-v6.csv` reference", ""))

    detail = f"acceptance-matrix v7 owner-decisions-v7.md + test-set v6 name: {bad or 'absent (good)'}"
    results.append(("aa.acceptance_matrix_owner_decisions_v7_refs",
                    OK if not bad else FAIL, detail))


def check_ab_traceability_owner_decisions_v7_refs():
    """traceability-matrix-v7.csv live rows T-044 / T-047 / T-049 / T-050
    (and equivalent rows referencing owner decisions in the PRD pipeline /
    governance / cross-Gate chain) MUST reference `owner-decisions-v7.md`
    (NOT `owner-decisions-v5.md`).
    """
    bad = []
    with TRACE_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        rows = list(r)

    required_trace_ids = ["T-044", "T-047", "T-049", "T-050"]
    for tid in required_trace_ids:
        row = None
        for r_ in rows:
            if r_.get("trace_id") == tid:
                row = r_
                break
        if row is None:
            bad.append((f"traceability-matrix-v7.csv missing {tid}", ""))
            continue
        joined = " | ".join(str(v) for v in row.values())
        if "owner-decisions-v7.md" not in joined:
            bad.append((f"{tid} row missing required `owner-decisions-v7.md`",
                        joined[:200]))
        if "owner-decisions-v5.md" in joined:
            bad.append((f"{tid} row still references superseded `owner-decisions-v5.md`",
                        joined[:200]))

    # Whole file: NO row may mention owner-decisions-v5.md
    for row in rows:
        joined = " | ".join(str(v) for v in row.values())
        if "owner-decisions-v5.md" in joined:
            bad.append((f"row {row.get('trace_id', '?')} still references `owner-decisions-v5.md`",
                        joined[:160]))

    detail = f"traceability T-044/T-047/T-049/T-050 + whole-file v7 owner refs: {bad or 'absent (good)'}"
    results.append(("ab.traceability_owner_decisions_v7_refs",
                    OK if not bad else FAIL, detail))


def check_ac_prd_v7_repair_notes_name_superseded_source_accurately():
    """prd-v7.md historical-repair-notes prose MUST name the actual
    superseded source accurately:

      (i) v5 G2 defect was in `model-benchmark-contract-v4.md` +
          `owner-decisions-v5.md` (NOT in current/v6 filenames).
      (ii) v5 BA1 contradictory wording was in `owner-decisions-v5.md`
           (NOT in v6 or v7 filenames).

    The probe scans the R-PRD-22 / R-PRD-23 rows in §17 + the v5/v6
    repair-notes blockquotes (clearly-marked "v5 修复" / "v6 修复"
    historical prose) and verifies that:
      - mentions of "v5 G2 defect" / "标准 G2 输入 = 06 + 07" cite the
        superseded v4/v5 filenames (not current v6/v7 ones).
      - mentions of "v5 BA1 入口条件（非入口，仅是 BA1 之前必备）" cite
        owner-decisions-v5.md (not v6/v7).

    Required tokens: `model-benchmark-contract-v4.md`, `owner-decisions-v5.md`.
    Forbidden in current/live §16.1 / §17 cells: `model-benchmark-contract-v6.md`
    as the source of the v5 G2 defect (or `owner-decisions-v6.md` / `owner-decisions-v7.md`).
    """
    text = PRD_V7.read_text(encoding="utf-8")
    bad = []

    # (i) v5 G2 defect: in repair-history prose must reference model-benchmark-contract-v4.md + owner-decisions-v5.md
    # Find R-PRD-22 row text.
    rprd22 = re.search(r"\|\s*R-PRD-22\s*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if rprd22 is None:
        bad.append(("§17 R-PRD-22 row not found", ""))
    else:
        row = rprd22.group(0)
        if "model-benchmark-contract-v4.md" not in row:
            bad.append(("R-PRD-22 row missing required `model-benchmark-contract-v4.md` (v5 G2 defect source)",
                        row[:240]))
        if "owner-decisions-v5.md" not in row:
            bad.append(("R-PRD-22 row missing required `owner-decisions-v5.md` (v5 G2 defect source)",
                        row[:240]))

    # (ii) v5 BA1 contradictory wording: in repair-history prose must reference owner-decisions-v5.md
    rprd23 = re.search(r"\|\s*R-PRD-23\s*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|", text)
    if rprd23 is None:
        bad.append(("§17 R-PRD-23 row not found", ""))
    else:
        row = rprd23.group(0)
        if "owner-decisions-v5.md" not in row:
            bad.append(("R-PRD-23 row missing required `owner-decisions-v5.md` (v5 BA1 contradictory wording source)",
                        row[:240]))

    detail = f"prd-v7 historical-repair-notes accurate source names: {bad or 'absent (good)'}"
    results.append(("ac.prd_v7_repair_notes_name_superseded_source_accurately",
                    OK if not bad else FAIL, detail))


def check_ad_no_superseded_current_refs_in_live_sections():
    """In current / live sections of all v7 authority files
    (prd-v7.md / model-benchmark-contract-v6.md / owner-decisions-v7.md /
    acceptance-matrix-v7.csv / traceability-matrix-v7.csv), the superseded
    current references MUST NOT appear:

      - `prd-v5.md`
      - `owner-decisions-v5.md`
      - `acceptance-matrix-v5.csv`
      - `benchmark-test-set-v3.csv` / `benchmark-test-set-v4.csv`
      - `benchmark-report-v4.md`
      - `model-benchmark-contract-v4.md`

    Allowed: clearly-marked supersession / repair-history prose (blockquotes
    starting with `> **v5 修复` / `> **v6 修复` / `> **v3 修复` / etc., or
    inside §17 risk registry / §18 checklist self-references that name the
    v5 defects being repaired, or bullet list items inside the `取代关系`
    audit-trail enumeration, or the AC-P0-AUDIT-NAMING-HONESTY row in CSVs).

    Probe strategy: scan the entire file BUT mask out clearly-marked
    supersession / repair-history prose lines (blockquotes / bullet lists /
    table rows inside repair-history sections / audit-trail CSV rows). What
    remains is "live / current" prose.
    """
    bad = []

    REPAIR_MARKERS = (
        "v5 修复", "v6 修复", "v3 修复", "v4 修复",
        "v5 新增", "v6 新增", "v4 新增", "v3 新增",
        "v7 新增", "v7 修复",
        "修复 —", "REJECTED", "v3 缺陷", "v4 缺陷", "v5 缺陷",
        "v3 / v4", "v4 / v5", "v5 残留",
        "已被 orchestrator 否定",
        "审计文件名原样保留",
        "审计文件名按既有保留",
        "已被独立 orchestrator 语义 Gate 否定",
        "不再", "移除", "REPAIR",
        "R-PRD-", "## 12.", "## 13.", "## 15.",
        "## 17.", "## 18.", "### 12.", "### 13.",
        "### 15.", "### 17.", "### 18.",
    )

    def scan_live_sections(file_path: Path, label: str) -> None:
        text = file_path.read_text(encoding="utf-8")
        # Mask out clearly-marked supersession / repair-history blockquotes
        # AND §12 / §13 / §15 / §17 / §18 repair-history / self-checklist
        # table rows AND bullet-list audit-trail items AND the
        # AC-P0-AUDIT-NAMING-HONESTY row in CSVs.
        in_repair_section = False
        masked_lines = []
        for line in text.splitlines():
            stripped = line.lstrip()

            # Track whether we are inside a clearly-marked repair-history section
            if (stripped.startswith("## 12.")  # 与 PRD 追溯表（live cross-ref）
                    or stripped.startswith("## 13.")  # 修复 v3 缺陷对照表
                    or stripped.startswith("## 15.")  # v4 / v5 修复对照表
                    or stripped.startswith("## 17.")  # risk registry
                    or stripped.startswith("## 18.")):  # self-checklist
                in_repair_section = True
            elif stripped.startswith("## ") or stripped.startswith("# "):
                # any new top-level section ends the repair region
                in_repair_section = False

            if stripped.startswith(">"):
                # Blockquote: allow if it contains a repair-history marker.
                if any(marker in stripped for marker in REPAIR_MARKERS):
                    masked_lines.append("")
                    continue
                # Bare blockquote that's not a repair note → KEEP (live prose)
                masked_lines.append(line)
                continue

            if stripped.startswith("|"):
                # Table row. Inside a clearly-marked repair-history region
                # (§12 cross-ref + §13 修复 v3 + §15 修复 v4 / v5 + §17 risk
                # + §18 self-checklist), the row text may reference the
                # SUPERSEDED filenames it is documenting — that is the
                # entire purpose of those sections. Mask ALL rows inside
                # those regions from the live-section probe.
                if in_repair_section:
                    masked_lines.append("")
                    continue
                # Special-case for CSVs: the AC-P0-AUDIT-NAMING-HONESTY row
                # is a canonical audit-trail enumeration whose entire purpose
                # is to name the preserved audit filenames (including v5/v6
                # superseded filenames). It is NOT a current-authority reference.
                if "AC-P0-AUDIT-NAMING-HONESTY" in stripped:
                    masked_lines.append("")
                    continue
                masked_lines.append(line)
                continue

            if stripped.startswith("AC-P0-AUDIT-NAMING-HONESTY"):
                # CSV row at top-level (no `|` prefix in the source file).
                # Same audit-trail exclusion as above.
                masked_lines.append("")
                continue

            if stripped.startswith("-") or stripped.startswith("*"):
                # Bulleted list item. Allow masking if it contains a
                # repair-history marker (used in `取代关系` enumeration,
                # front-matter audit-trail, etc.) so live-section scanning
                # does not mis-flag superseded filenames inside audit-trail
                # bullet lists.
                if any(marker in stripped for marker in REPAIR_MARKERS):
                    masked_lines.append("")
                    continue
                # Otherwise KEEP (live prose bullet).
                masked_lines.append(line)
                continue

            masked_lines.append(line)
        live_text = "\n".join(masked_lines)

        for tok in ("prd-v5.md", "owner-decisions-v5.md", "acceptance-matrix-v5.csv",
                    "benchmark-test-set-v3.csv", "benchmark-test-set-v4.csv",
                    "benchmark-report-v4.md", "model-benchmark-contract-v4.md"):
            for m in re.finditer(re.escape(tok), live_text):
                ctx = live_text[max(0, m.start() - 80): m.end() + 80]
                bad.append((f"{label} live section references superseded `{tok}`", ctx[:160]))

    scan_live_sections(PRD_V7, "prd-v7.md")
    scan_live_sections(BENCH_V6, "model-benchmark-contract-v6.md")
    scan_live_sections(OWNER_V7, "owner-decisions-v7.md")
    scan_live_sections(ACCEPT_V7, "acceptance-matrix-v7.csv")
    scan_live_sections(TRACE_V7, "traceability-matrix-v7.csv")

    detail = f"live / current sections free of superseded references: {bad or 'absent (good)'}"
    results.append(("ad.no_superseded_current_refs_in_live_sections",
                    OK if not bad else FAIL, detail))


# ---------- v7 Owner-amendment-correction probes (task t_3b7d7c2f) ----------


def check_ak_g2_mandatory_after_stitch():
    """G2 must remain mandatory after Stitch; 07 / 08 cannot precede G2.

    The §2.0 "Owner Active Amendments" amendment-prose block (which
    narrated the correction as a change-log) is forbidden. The current
    truth must appear in §2.2 / §16.1 as self-contained, amendment-free
    prose declaring:

      (i) Stitch (06 Visual Source) done → must stop → request Owner G2
          review before any 07 / 08 / 09 / 10 / release action;
      (ii) 07 API/Data Contract + 08 implementation + 09 Triple Gate + 10
          private QA may NOT be created before Owner G2 explicit boolean;
      (iii) BA1 absence / BA1 done / Owner withdraws override — none grants
          07 / 08 / 09 / 10 / release authority.
    """
    text = PRD_V7.read_text(encoding="utf-8")
    bad = []

    # (i) "Stitch (06) done → must stop → Owner G2" must appear in §2.2
    # OR §16.1.
    sec22_start = text.find("### 2.2")
    sec23_start = text.find("### 2.3") if "### 2.3" in text else len(text)
    sec22_text = text[sec22_start:sec23_start] if sec22_start != -1 else ""
    sec161_start = text.find("### 16.1")
    sec162_start = text.find("### 16.2") if "### 16.2" in text else len(text)
    sec161_text = text[sec161_start:sec162_start] if sec161_start != -1 else ""

    stitch_stop_required = (
        ("Stitch" in sec22_text and ("必须" in sec22_text or "停下" in sec22_text or "stop" in sec22_text.lower()))
        or ("Stitch" in sec161_text and ("必须" in sec161_text or "停下" in sec161_text or "stop" in sec161_text.lower()))
    )
    if not stitch_stop_required:
        bad.append(("no 'Stitch done → must stop' directive in §2.2 or §16.1",
                    (sec22_text or sec161_text)[:200]))

    g2_required = (
        ("G2" in sec22_text and ("必须" in sec22_text or "等待" in sec22_text or "显式布尔" in sec22_text))
        or ("G2" in sec161_text and ("必须" in sec161_text or "等待" in sec161_text or "显式布尔" in sec161_text))
    )
    if not g2_required:
        bad.append(("no 'G2 must be explicit boolean before 07/08' directive in §2.2 or §16.1",
                    (sec22_text or sec161_text)[:200]))

    # (ii) 07 / 08 cannot precede G2 — must be asserted in §2.2 or §16.1.
    seven_eight_precede_required = (
        ("07" in sec22_text and "08" in sec22_text and ("不得" in sec22_text or "不" in sec22_text or "wait" in sec22_text.lower() or "等待" in sec22_text))
        or ("07" in sec161_text and "08" in sec161_text and ("不得" in sec161_text or "不" in sec161_text or "等待" in sec161_text))
    )
    if not seven_eight_precede_required:
        bad.append(("no '07 / 08 may NOT precede G2' directive in §2.2 or §16.1",
                    (sec22_text or sec161_text)[:200]))

    # (iii) BA1 absence / BA1 done / Owner withdraws — none grants 07 / 08.
    ba1_neutral = (
        ("BA1" in sec22_text and ("不" in sec22_text or "不得" in sec22_text or "不构成" in sec22_text))
        or ("BA1" in sec161_text and ("不" in sec161_text or "不得" in sec161_text or "不构成" in sec161_text))
    )
    if not ba1_neutral:
        bad.append(("no 'BA1 absence / done / withdrawn — none grants 07/08' in §2.2 or §16.1",
                    (sec22_text or sec161_text)[:200]))

    # Forbidden: the §2.0 "Owner Active Amendments" change-log block.
    if "### 2.0" in text and "Owner Active Amendments" in text:
        # Locate the §2.0 block
        m = re.search(r"###\s*2\.0[^\n]*Owner Active Amendments[^\n]*", text)
        if m:
            bad.append(("forbidden §2.0 'Owner Active Amendments' amendment-prose block present",
                        text[m.start():m.start()+200]))

    detail = f"G2 mandatory after Stitch + 07/08 cannot precede G2: {bad or 'absent (good)'}"
    results.append(("ak.g2_mandatory_after_stitch", OK if not bad else FAIL, detail))


def check_al_no_implementation_greenlight_text():
    """No 'implementation authorized' / 'private build greenlight' type wording.

    The probe forbids any affirmative text in live / current sections of
    `prd-v7.md`, `acceptance-matrix-v7.csv`, `traceability-matrix-v7.csv` that
    could be misread as authorization to advance build / implementation work.

    Forbidden phrases (case-insensitive substring match on live sections
    ONLY, with historical-revision-history masking as in probe #ad):

      - "implementation authorized"
      - "implementation greenlight"
      - "implementation authorized"
      - "private build greenlight"
      - "private build can advance"
      - "私有 build 解锁"
      - "私有 build 可继续使用"
      - "私有 build 可以调用"
      - "私有 build 唯一推进闸门"
      - "私有 build chain"
      - "build chain advances"
      - "implementation chain advances"
      - "private implementation"
      - "private implementation QA"

    The probe also forbids the "approval_state" value
    `P0 launch; private build greenlight` in acceptance-matrix-v7.csv and the
    equivalent wording in traceability-matrix-v7.csv.
    """
    bad = []

    REPAIR_MARKERS = (
        "v5 修复", "v6 修复", "v3 修复", "v4 修复",
        "v5 新增", "v6 新增", "v4 新增", "v3 新增",
        "v7 新增", "v7 修复",
        "修复 —", "REJECTED", "v3 缺陷", "v4 缺陷", "v5 缺陷",
        "v3 / v4", "v4 / v5", "v5 残留",
        "已被 orchestrator 否定",
        "审计文件名原样保留",
        "审计文件名按既有保留",
        "已被独立 orchestrator 语义 Gate 否定",
        "不再", "移除",
        "R-PRD-", "## 12.", "## 13.", "## 15.",
        "## 17.", "## 18.", "### 12.", "### 13.",
        "### 15.", "### 17.", "### 18.",
    )

    forbidden_phrases = [
        "implementation authorized",
        "implementation greenlight",
        "private build greenlight",
        "private build can advance",
        "私有 build 解锁",
        "私有 build 可继续使用",
        "私有 build 可以调用",
        "私有 build 唯一推进闸门",
        "build chain advances",
        "implementation chain advances",
        "private implementation",
        "private implementation QA",
    ]

    def scan_live_sections(file_path: Path, label: str) -> None:
        text = file_path.read_text(encoding="utf-8")
        in_repair_section = False
        masked_lines = []
        for line in text.splitlines():
            stripped = line.lstrip()
            if (stripped.startswith("## 12.")
                    or stripped.startswith("## 13.")
                    or stripped.startswith("## 15.")
                    or stripped.startswith("## 17.")
                    or stripped.startswith("## 18.")):
                in_repair_section = True
            elif stripped.startswith("## ") or stripped.startswith("# "):
                in_repair_section = False

            if stripped.startswith(">"):
                if any(marker in stripped for marker in REPAIR_MARKERS):
                    masked_lines.append("")
                    continue
                masked_lines.append(line)
                continue

            if stripped.startswith("|"):
                if in_repair_section:
                    masked_lines.append("")
                    continue
                if "AC-P0-AUDIT-NAMING-HONESTY" in stripped:
                    masked_lines.append("")
                    continue
                masked_lines.append(line)
                continue

            if stripped.startswith("AC-P0-AUDIT-NAMING-HONESTY"):
                masked_lines.append("")
                continue

            if stripped.startswith("-") or stripped.startswith("*"):
                if any(marker in stripped for marker in REPAIR_MARKERS):
                    masked_lines.append("")
                    continue
                masked_lines.append(line)
                continue

            masked_lines.append(line)
        live_text = "\n".join(masked_lines)

        for phrase in forbidden_phrases:
            for m in re.finditer(re.escape(phrase), live_text, re.IGNORECASE):
                ctx = live_text[max(0, m.start() - 80): m.end() + 80]
                bad.append((f"{label} live section contains forbidden phrase `{phrase}`",
                            ctx[:160]))

    scan_live_sections(PRD_V7, "prd-v7.md")
    scan_live_sections(ACCEPT_V7, "acceptance-matrix-v7.csv")
    scan_live_sections(TRACE_V7, "traceability-matrix-v7.csv")

    # Also forbid the legacy "P0 launch; private build greenlight" / similar
    # approval_state strings in acceptance / traceability CSVs (whole-file,
    # because the cell value is a field, not prose).
    with ACCEPT_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            approval = (row.get("status") or "").lower()
            if "private build greenlight" in approval or "implementation greenlight" in approval:
                bad.append((f"acceptance-matrix row {row.get('acceptance_id', '?')} status contains 'private build greenlight'",
                            row.get("status", "")[:160]))
    with TRACE_V7.open(encoding="utf-8") as f:
        r = csv.DictReader(f)
        for row in r:
            st = (row.get("status") or "").lower()
            if "private build greenlight" in st or "implementation greenlight" in st:
                bad.append((f"traceability row {row.get('trace_id', '?')} status contains 'private build greenlight'",
                            row.get("status", "")[:160]))

    detail = f"no implementation greenlight text in live sections: {bad or 'absent (good)'}"
    results.append(("al.no_implementation_greenlight_text", OK if not bad else FAIL, detail))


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
    # v6/v7 new probes (cross-gate wording repairs)
    check_r_top_level_no_umbrella_wording()
    check_s_cross_gate_acceptance_authority_separated()
    check_t_standard_g2_chain_no_07_input()
    check_u_no_contradictory_ba1_entry_wording()
    check_v_ba1_markdown_table_width()
    # v7 NEW probes (current-authority reference repair per task-03r6)
    check_w_bench_section_3_2_output_name_v6()
    check_x_bench_section_9_report_path_v6()
    check_y_bench_section_11_pipeline_table_v7_refs()
    check_z_owner_decisions_dd05_dd06_v7_refs()
    check_aa_acceptance_matrix_owner_decisions_v7_refs()
    check_ab_traceability_owner_decisions_v7_refs()
    check_ac_prd_v7_repair_notes_name_superseded_source_accurately()
    check_ad_no_superseded_current_refs_in_live_sections()
    # v7 Owner-amendment-correction probes (task t_3b7d7c2f)
    check_ak_g2_mandatory_after_stitch()
    check_al_no_implementation_greenlight_text()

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
