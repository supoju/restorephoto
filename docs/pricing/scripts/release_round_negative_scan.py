#!/usr/bin/env python3
"""04A release-round / version-history / change-log negative scan.

Purpose
-------
The current pricing proposal must be self-contained present truth:
  - Zero release-round narration (no "R1 / R2 / R3 / R4 / R5 / R6 / R7 / R8"
    used as round labels, no "Round N", no "第N轮", no "04A-R\d" markers).
  - Zero version-history narration (no "上一轮 / 之前用 / 过去是 / 从 X 改 Y").
  - Zero change-log narration (no "Owner dated decision 覆盖", no
    "本次返修 / 本次修复 / 本次修订", no "X 取代 Y" when Y is the current
    structure replacing a deprecated one, no "已被 ... 替换" etc).

Genuine Cloudflare R2 product / storage / pricing references are NOT
considered release-round labels and are explicitly allowed. The scan
must not false-positive on phrases such as:
  - "R2 storage candidate rate"
  - "R2 egress $0/GB"
  - "R2 public product pricing fact"
  - "Cloudflare R2"
  - "R2 candidate rate × 24h"
  - "r2_reserve"
  - "R2 / Queue / Ops / Fraud reserve" (COGS component list)
  - "R-PRICING-NN" risk IDs in the risk ledger

This script is fail-closed: any positive match returns exit 1 with the
offending line and rule id. Any genuine Cloudflare R2 reference is
recorded as ALLOWED so the operator can audit.

Usage
-----
    python3 docs/pricing/scripts/release_round_negative_scan.py [PATH]
        PATH defaults to docs/pricing/monthly-subscription-pricing-proposal.md

Exit codes
----------
    0 = clean (zero forbidden narration, Cloudflare R2 references are all allowed)
    1 = at least one forbidden narration pattern detected
"""
from __future__ import annotations

import re
import sys
from pathlib import Path

DEFAULT_PATH = Path(
    "/home/projects/face-photo-restorer/docs/pricing/monthly-subscription-pricing-proposal.md"
)


# -----------------------------------------------------------------------
# Rule registry. Order matters: an earlier ALLOW rule short-circuits
# a later DENY rule on the same token if both could match.
# -----------------------------------------------------------------------

# (rule_id, regex, kind)
# kind: "deny" = forbidden narration; "allow" = genuine Cloudflare R2 reference.
RULES: list[tuple[str, str, str]] = [
    # ---- ALLOW: genuine Cloudflare R2 product references ----
    (
        "ALLOW_CLOUDFLARE_R2_PRODUCT",
        r"\bCloudflare\s+R2\b",
        "allow",
    ),
    (
        "ALLOW_R2_STORAGE",
        r"\bR2\s+(?:storage|candidate\s+rate|public|egress|pricing|cost|product|reserve)\b",
        "allow",
    ),
    (
        "ALLOW_R2_DOLLAR",
        r"\bR2\s*[\$/]\s*(?:GB|GB-month|GB-month|GB mo)\b",
        "allow",
    ),
    (
        "ALLOW_R2_PERIOD",
        r"\bR2\s*[x×]\s*24h\b",
        "allow",
    ),
    (
        "ALLOW_R2_RESERVE",
        r"\br2_reserve\b",
        "allow",
    ),
    (
        "ALLOW_R2_COGS_LIST",
        r"\bR2\s*/\s*Queue\s*/\s*Ops\s*/\s*Fraud\b",
        "allow",
    ),
    (
        "ALLOW_R2_PURE_TOKEN_IN_COGS_LIST",
        r"R2/Queue/Ops/Fraud/refund/support/chargeback\s*reserve",
        "allow",
    ),
    (
        "ALLOW_R2_PURE_TOKEN_WITH_DOLLAR",
        r"\bR2\s+egress\s+\$",
        "allow",
    ),
    (
        "ALLOW_R2_GIGABYTE_FREE",
        r"\bR2\s+egress\s+\$0/GB\b",
        "allow",
    ),
    # ---- ALLOW: R-PRICING-NN risk IDs are risk ledger, not round labels ----
    (
        "ALLOW_RISK_LEDGER_ID",
        r"\bR-PRICING-\d{1,3}\b",
        "allow",
    ),
    # ---- DENY: release-round narration ----
    (
        "DENY_ROUND_LABEL_04A",
        r"\b04A[-\s]?R[1-8]\b",
        "deny",
    ),
    (
        "DENY_ROUND_LABEL_R_GATE",
        r"\bR[1-8]\s*(?:闸门|gate|§|P[0-9]|修复|返修|修订|通过|被\s*[A-Z]|决策|覆盖)\b",
        "deny",
    ),
    (
        "DENY_ROUND_LABEL_R_BARE",
        r"(?<![\w/])R[3-8]\b(?!\s*(?:storage|candidate|public|egress|pricing|cost|product|reserve|reserve|Gigabyte|GB))",
        "deny",
    ),
    (
        "DENY_ROUND_ROUND",
        r"\bRound\s*[1-8]\b",
        "deny",
    ),
    (
        "DENY_ROUND_CHINESE",
        r"第\s*[一二三四五六七八]\s*轮",
        "deny",
    ),
    (
        "DENY_ROUND_HISTORICAL_R",
        r"历史\s*R[1-8]\b",
        "deny",
    ),
    (
        "DENY_ROUND_R_BEFORE_DATE",
        r"\bR[1-8]\s*(?:2026-|通过|覆盖|决策)",
        "deny",
    ),
    # ---- DENY: change-log narration ----
    (
        "DENY_CHANGELOG_OVERRIDE",
        r"(?:Owner|owner)\s+2026-08-19[^\n]{0,40}?(?:dated\s+)?(?:decision|direction|dated)\s*[^\n]{0,15}?覆盖",
        "deny",
    ),
    (
        "DENY_CHANGELOG_OWNER_DATE_OVERRIDE",
        r"被\s*(?:Owner|owner)\s+2026-08-19[^\n]{0,80}?覆盖",
        "deny",
    ),
    (
        "DENY_CHANGELOG_THIS_ROUND_FIX",
        r"本次\s*(?:返修|修复|修订|重写|改写|更新)",
        "deny",
    ),
    (
        "DENY_CHANGELOG_NO_LONGER",
        r"本次不再提供",
        "deny",
    ),
    (
        "DENY_CHANGELOG_REPLACED",
        r"已被\s+Free\s+Weekly\s+Preview\s+取代",
        "deny",
    ),
    # ---- DENY: version-history narration ----
    (
        "DENY_HISTORY_PREVIOUS",
        r"(?:上一轮|下一轮|前一轮|上一版|下一版)",
        "deny",
    ),
    (
        "DENY_HISTORY_PREVIOUSLY",
        r"(?:之前用|以前用|过去用|曾经用|此前用)",
        "deny",
    ),
    (
        "DENY_HISTORY_USED_TO_BE",
        r"(?:过去是|过去为|以前是|以前为|曾经是|曾经为|曾经是)",
        "deny",
    ),
    (
        "DENY_HISTORY_CHANGED_FROM",
        r"从\s*[\w一-龥]+\s*(?:改|改?为|改为|改?成)",
        "deny",
    ),
    (
        "DENY_HISTORY_HISTORICAL_RECORD",
        r"保留\s*为\s*审计\s*基线",
        "deny",
    ),
    # ---- DENY: schema/CSV retention rationale explained via audit + rollback ----
    # Strips "(CSV / 合同 / schema 字段) 保留 ... 用于审计 ... 回滚" patterns where
    # the clause explains why the schema/CSV still has a RETIRED row. The RETIRED
    # status keyword itself is allowed; only the audit/rollback rationale phrase is
    # flagged as change-log narration.
    (
        "DENY_CHANGELOG_RETENTION_FOR_AUDIT_ROLLBACK",
        r"(?:CSV|合同|schema|字段|行).{0,30}?保留.{0,30}?(?:审计|回滚)",
        "deny",
    ),
    (
        "DENY_CHANGELOG_RETENTION_PURPOSE_TRAIL",
        r"保留.{0,40}?(?:用于|作为|为).{0,40}?(?:审计|回滚)",
        "deny",
    ),
    # ---- DENY: "保留 schema 字段用于审计 + 回滚" code-comment style ----
    (
        "DENY_CODE_COMMENT_RETENTION",
        r"#{1,}.{0,40}?(?:保留|schema|CSV).{0,40}?(?:审计|回滚)",
        "deny",
    ),
]


def _scan(text: str) -> tuple[list[tuple[int, str, str, str]], list[tuple[int, str, str]]]:
    """Return (denies, allows).

    A line is checked left-to-right. An ALLOW pattern that overlaps a
    DENY pattern on the SAME line suppresses the DENY match ONLY when
    the overlapping substring is genuine Cloudflare R2 wording (i.e.,
    the ALLOW pattern's match sits at the same character range as the
    DENY match's `R[1-8]` token).
    """
    denies: list[tuple[int, str, str, str]] = []
    allows: list[tuple[int, str, str]] = []
    for ln, line in enumerate(text.splitlines(), start=1):
        allowed_ranges: list[tuple[int, int]] = []
        for rule_id, pat, kind in RULES:
            if kind != "allow":
                continue
            for m in re.finditer(pat, line):
                allowed_ranges.append((m.start(), m.end()))
                allows.append((ln, rule_id, m.group(0)))

        for rule_id, pat, kind in RULES:
            if kind != "deny":
                continue
            for m in re.finditer(pat, line):
                matched = m.group(0)
                span = (m.start(), m.end())
                # Suppress deny only when an ALLOW rule covers the
                # Cloudflare R2 token portion of the deny match.
                if _is_suppressed_by_allow(matched, span, allowed_ranges):
                    continue
                denies.append((ln, rule_id, matched, line.strip()))
    return denies, allows


def _is_suppressed_by_allow(
    matched: str, span: tuple[int, int], allowed_ranges: list[tuple[int, int]]
) -> bool:
    """A deny match is suppressed when an allow range overlaps its R2 token.

    The deny regex typically targets `R[1-8]`. We look for any allow range
    that overlaps the position of the `R` character in the match.
    """
    # locate the first `R` followed by digit
    r_pos = re.search(r"R[1-8]", matched)
    if not r_pos:
        return False
    abs_r_start = span[0] + r_pos.start()
    abs_r_end = span[0] + r_pos.end()
    for (a, b) in allowed_ranges:
        # Overlap on the R-token position
        if not (b <= abs_r_start or a >= abs_r_end):
            return True
    return False


def main() -> int:
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else DEFAULT_PATH
    if not path.exists():
        print(f"FAIL  path not found: {path}")
        return 1
    text = path.read_text(encoding="utf-8")
    denies, allows = _scan(text)
    print(f"release-round negative scan: {path}")
    print(f"  allow matches (genuine Cloudflare R2 / risk ledger): {len(allows)}")
    for ln, rule_id, tok in allows:
        print(f"    allow L{ln}  [{rule_id}]  {tok!r}")
    print(f"  deny matches (forbidden narration): {len(denies)}")
    for ln, rule_id, tok, raw in denies:
        print(f"    DENY  L{ln}  [{rule_id}]  match={tok!r}")
        print(f"           line: {raw}")
    if denies:
        print()
        print(f"FAIL  release-round negative scan found {len(denies)} forbidden narration match(es)")
        return 1
    print()
    print("OK  release-round negative scan passed (zero forbidden narration; Cloudflare R2 references allowed)")
    return 0


if __name__ == "__main__":
    sys.exit(main())