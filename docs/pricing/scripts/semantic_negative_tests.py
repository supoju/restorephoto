#!/usr/bin/env python3
"""04A semantic negative tests for the current pricing gates.

Each test reads the markdown / CSV and asserts the OPPOSITE of the gate.
That is: this script's exit code is 0 ONLY if the gates are satisfied.
Any single test failing = the corresponding fix has regressed.

Gates covered (current / Owner 2026-08-21 direction: one-time free trial):
  CURRENT-#1 — billing event for charge MUST be `generation_succeeded`
               (NOT downloaded / signed_url / preview_started);
               download_clicked is analytics only;
               re-download / signed URL regeneration debit zero;
               idempotent via job_id.
  CURRENT-#2 — One-time packs = RETIRED; monthly subscription = current direction
  CURRENT-#3 — Pass = NOT_OFFERED everywhere
  CURRENT-#4 — One-time free trial: 1/IP lifetime (no refresh), 1024² 1x output,
               watermark; only durable generation_succeeded counts once per IP.
  CURRENT-#5 — Credit debit table = 5/10/20 (SD/HD/HD-premium) on generation_succeeded
  CURRENT-#6 — Heavy modeled_stress_case margins ≥ 70% (monthly + annual)
  CURRENT-#7 — fal billing_axis = UNKNOWN (BA1 deferred)
  CURRENT-#8 — Device fingerprint banned; only short-lived HttpOnly abuse token
  CURRENT-#9 — Free one-time trial only counts generation_succeeded
  CURRENT-#10 — failed/timed_out/rejected/moderation-rejected = zero debit + zero free quota
  CURRENT-#11 — Cross-doc number drift (monthly + annual Heavy modeled stress margins)
  CURRENT-#12 — benchmark 4-dim split (quality/reliability/expected/hard-cap)
  CURRENT-#13 — (R6 closeout) IP rotation = operator-side exposure + abuse controls
              (NOT attacker-pays-fal / NOT attacker marginal cost > trial value)
  CURRENT-#14 — (R6 closeout) trial vs 1/week reduction = 98.08% (NOT 77%)
              + unit_econ/trial_vs_one_per_week_reduction_pct row present
  CURRENT-#15 — (R6 closeout) 1M IPs dimensional math: 3/day = $201,025/month
              1M IPs (NOT $314k/month)

  Pack expiry authority: both one-time Packs are 365 days, subscriptions
        are null, the durable server-side grant clock is required, and purchase
        disclosure plus pre-expiry notice are required.

If the document regresses (e.g. someone reintroduces `billing_event_for_charge=downloaded`,
`pack_status=PROPOSAL_PENDING_OWNER`, or `1/week/IP` weekly cadence), this script
exits non-zero with the failing test name.
"""
import csv
import re
import sys

CONTRACT_PATH = "/home/projects/face-photo-restorer/docs/pricing/pricing-contract.md"
MONTHLY_PATH = "/home/projects/face-photo-restorer/docs/pricing/monthly-subscription-pricing-proposal.md"
CSV_PATH = "/home/projects/face-photo-restorer/docs/pricing/cost-model.csv"
PRICING_VALIDATION_PATH = "/home/projects/face-photo-restorer/docs/pricing/pricing-validation.md"
STAGE1_CONTRACT_PATH = "/home/projects/face-photo-restorer/docs/pricing/stage-1-pricing-and-entitlement-contract.md"

failures = []
passed_subchecks = 0
total_subchecks = 0


def check(name, cond, msg):
    global passed_subchecks, total_subchecks
    total_subchecks += 1
    if cond:
        passed_subchecks += 1
        print(f"  OK    {name}")
    else:
        print(f"  FAIL  {name}: {msg}")
        failures.append(name)


def load_path(path):
    with open(path) as f:
        return f.read()



def load_contract():
    return load_path(CONTRACT_PATH)


def load_stage1_contract():
    return load_path(STAGE1_CONTRACT_PATH)


def load_csv_rows():
    rows = []
    with open(CSV_PATH, newline="") as f:
        rdr = csv.reader(f)
        HEADER = next(rdr)
        for r in rdr:
            rows.append(dict(zip(HEADER, r)))
    return rows


def main():
    contract = load_contract()
    monthly = load_path(MONTHLY_PATH)
    pricing_validation = load_path(PRICING_VALIDATION_PATH)
    stage1 = load_stage1_contract()
    rows = load_csv_rows()
    csv_by_var = {(r["section"], r["variable_name"]): r for r in rows}
    combined = contract + "\n" + monthly

    print("=" * 78)
    print("04A current pricing semantic negative tests (15 gates)")
    print("=" * 78)
    print()

    # CURRENT-#1: billing event MUST be `generation_succeeded` — NOT downloaded/signed_url/preview_started
    # Per Owner 2026-08-19 direction + PRD v7 §6.2 + owner-build-and-billing-override-2026-08-19.md §1.
    print("[CURRENT-#1] billing event for charge = generation_succeeded (NOT downloaded)")
    check("CURRENT-#1.a combined doc explicitly lists `generation_succeeded` as the only charge trigger",
          "generation_succeeded" in combined and ("扣减" in combined or "扣费" in combined)
          and ("唯一扣减" in combined or "唯一扣费" in combined),
          "monthly proposal / contract must call out `generation_succeeded` as the only charge trigger")
    check("CURRENT-#1.b combined doc forbids charging at download/re-download/signed URL/preview_started",
          "download_clicked" in combined and "signed_url" in combined and "preview_started" in combined
          and ("零扣费" in combined or "zero credit" in combined.lower() or "zero debit" in combined.lower()),
          "must list download_clicked / signed_url_ready / preview_started as zero-debit")
    check("CURRENT-#1.c CSV input/billing_event_for_charge = generation_succeeded",
          csv_by_var.get(("input", "billing_event_for_charge"), {}).get("value") == "generation_succeeded",
          "input/billing_event_for_charge must be 'generation_succeeded'")
    check("CURRENT-#1.d CSV guardrail billing_event_for_charge = generation_succeeded",
          csv_by_var.get(("guardrail", "billing_event_for_charge"), {}).get("value") == "generation_succeeded",
          "guardrail/billing_event_for_charge must be 'generation_succeeded'")
    check("CURRENT-#1.e CSV guardrail/debit_trigger_event = generation_succeeded",
          csv_by_var.get(("guardrail", "debit_trigger_event"), {}).get("value") == "generation_succeeded",
          "guardrail/debit_trigger_event must be 'generation_succeeded'")
    check("CURRENT-#1.f CSV input/debit_idempotency_key = job_id",
          csv_by_var.get(("input", "debit_idempotency_key"), {}).get("value") == "job_id",
          "input/debit_idempotency_key must be 'job_id' for one-shot idempotent debit")
    print()

    # CURRENT-#2: one-time packs = RETIRED; monthly subscription = current direction
    print("[CURRENT-#2] one-time packs = RETIRED; monthly = current direction")
    check("CURRENT-#2.a monthly proposal states 'monthly subscription = current Owner direction'",
          "current Owner direction" in monthly or "月订阅" in monthly,
          "monthly proposal must present monthly subscription as the current direction")
    check("CURRENT-#2.b monthly proposal marks one-time packs as RETIRED",
          "RETIRED" in monthly and "一次性" in monthly,
          "monthly proposal must mark one-time packs as RETIRED")
    check("CURRENT-#2.c CSV pricing_tier/packs/pack_status = RETIRED",
          csv_by_var.get(("pricing_tier", "pack_status"), {}).get("value") == "RETIRED",
          "pricing_tier/packs/pack_status must be RETIRED (Owner 2026-08-19 direction)")
    check("CURRENT-#2.d CSV guardrail/one_time_packs_status = RETIRED",
          csv_by_var.get(("guardrail", "one_time_packs_status"), {}).get("value") == "RETIRED",
          "guardrail/one_time_packs_status must be RETIRED")
    check("CURRENT-#2.e CSV guardrail/monthly_subscription_status = PROPOSAL_PENDING_OWNER_CURRENT",
          csv_by_var.get(("guardrail", "monthly_subscription_status"), {}).get("value")
          == "PROPOSAL_PENDING_OWNER_CURRENT",
          "guardrail/monthly_subscription_status must be PROPOSAL_PENDING_OWNER_CURRENT")
    print()

    # CURRENT-#3: Pass = NOT_OFFERED everywhere
    print("[CURRENT-#3] Pass = NOT_OFFERED (no buyable Pass)")
    check("CURRENT-#3.a combined doc says Pass = NOT_OFFERED",
          re.search(r"Pass.{0,50}NOT_OFFERED", combined) is not None,
          "must explicitly mark Pass as NOT_OFFERED")
    check("CURRENT-#3.b CSV pricing_tier/pass_status = NOT_OFFERED",
          csv_by_var.get(("pricing_tier", "pass_status"), {}).get("value") == "NOT_OFFERED",
          "pricing_tier/pass_status must be NOT_OFFERED")
    check("CURRENT-#3.c NO pass_30_40_* margin rows in CSV",
          all(not v.startswith("pass_30_40") for v in (r["variable_name"] for r in rows)),
          "Pass margin rows must be removed")
    check("CURRENT-#3.d pass rows absent in monthly_tier section (Pass schema must not exist)",
          not any(r["section"] == "monthly_tier" and "pass" in r["variable_name"] for r in rows),
          "monthly_tier section must NOT contain any pass_* variables")
    check("CURRENT-#3.e Pass pricing rows (pass_price_*/pass_credits_*) must not exist",
          not any(r["section"] == "pricing_tier" and (
              r["variable_name"].startswith("pass_price_")
              or r["variable_name"].startswith("pass_credits_")
              or r["variable_name"].startswith("pass_period_")
          ) for r in rows),
          "pricing_tier must NOT contain buyable Pass price/credits/period rows; only pass_status sentinel row allowed")
    print()

    # CURRENT-#4: One-time free trial cadence = 1/IP lifetime (no refresh) + 1024² 1x output + watermark
    print("[CURRENT-#4] one-time free trial: 1/IP lifetime (no refresh) + 1024² 1x + watermark")
    check("CURRENT-#4.a CSV input/free_trial_cap_per_ip = 1",
          csv_by_var.get(("input", "free_trial_cap_per_ip"), {}).get("value") == "1",
          "input/free_trial_cap_per_ip must be 1 (Owner 2026-08-21 one-time trial)")
    check("CURRENT-#4.b CSV input/free_output_max_dim_px = 1024",
          csv_by_var.get(("input", "free_output_max_dim_px"), {}).get("value") == "1024",
          "input/free_output_max_dim_px must be 1024")
    check("CURRENT-#4.c CSV guardrail/watermark_policy = free_only",
          csv_by_var.get(("guardrail", "watermark_policy"), {}).get("value") == "free_only",
          "watermark_policy must be free_only")
    check("CURRENT-#4.d monthly proposal states the one-time trial cadence (1/IP lifetime, never refresh)",
          ("1 张" in monthly or "one-time" in monthly.lower() or "一次性" in monthly)
          and not re.search(r"1\s*张\s*/\s*周\s*/\s*IP|1\s*张\s*每周|1\s*次\s*每周|1\s*per\s*week", monthly, re.I),
          "monthly proposal must explicitly state one-time trial cadence and NOT 1/week/IP")
    check("CURRENT-#4.e monthly proposal explicitly forbids weekly / monthly / recurring refresh on free trial",
          re.search(r"(?:no|never|not)\s+(?:weekly|monthly|recurring)\s+refresh|不刷新|不重置|不恢复", monthly, re.I)
          is not None,
          "monthly proposal must explicitly say the one-time trial does not refresh (weekly/monthly/recurring)")
    print()

    # CURRENT-#5: Credit debit table = 5/10/20 on generation_succeeded
    print("[CURRENT-#5] credit debit table = 5/10/20 (SD/HD/HD-premium) on generation_succeeded")
    check("CURRENT-#5.a CSV monthly_tier/credit_debit_sd = 5",
          csv_by_var.get(("monthly_tier", "credit_debit_sd"), {}).get("value") == "5",
          "monthly_tier/credit_debit_sd must be 5")
    check("CURRENT-#5.b CSV monthly_tier/credit_debit_hd = 10",
          csv_by_var.get(("monthly_tier", "credit_debit_hd"), {}).get("value") == "10",
          "monthly_tier/credit_debit_hd must be 10")
    check("CURRENT-#5.c CSV monthly_tier/credit_debit_hd_premium = 20",
          csv_by_var.get(("monthly_tier", "credit_debit_hd_premium"), {}).get("value") == "20",
          "monthly_tier/credit_debit_hd_premium must be 20")
    check("CURRENT-#5.d monthly proposal ties debit to generation_succeeded, NOT download",
          ("generation_succeeded" in monthly and "5 / 10 / 20" in monthly)
          and ("download_clicked" in monthly and ("零扣费" in monthly or "不写 `CreditTransaction`" in monthly)),
          "monthly proposal must bind 5/10/20 debit to generation_succeeded and explicitly exclude download")
    print()

    # CURRENT-#6: Heavy modeled_stress_case margins ≥ 70% (monthly + annual)
    print("[CURRENT-#6] Heavy modeled_stress_case ≥ 70% (monthly + annual)")
    required_modeled = [
        ("starter_monthly_modeled_stress_margin_pct", 81.54),
        ("standard_monthly_modeled_stress_margin_pct", 84.54),
        ("family_monthly_modeled_stress_margin_pct", 83.25),
        ("starter_annual_modeled_stress_margin_pct", 87.57),
        ("standard_annual_modeled_stress_margin_pct", 87.00),
        ("family_annual_modeled_stress_margin_pct", 83.37),
    ]
    for var, expected in required_modeled:
        csv_val = float(csv_by_var.get(("pricing_breakeven", var), {}).get("value", "0"))
        check(f"CURRENT-#6.{var}", csv_val >= 70.0 and abs(csv_val - expected) < 0.01,
              f"pricing_breakeven/{var} = {csv_val} but expected {expected} (must be ≥70%)")
    print()

    # CURRENT-#7: fal billing_axis = UNKNOWN (BA1 deferred)
    print("[CURRENT-#7] fal billing_axis = UNKNOWN (BA1 deferred)")
    check("CURRENT-#7.a input/billing_axis = UNKNOWN",
          csv_by_var.get(("input", "billing_axis"), {}).get("value") == "UNKNOWN",
          "input/billing_axis must remain UNKNOWN")
    check("CURRENT-#7.b combined doc labels MP axis as sensitivity only",
          re.search(r"sensitivity only|敏感性.{0,30}不冒充.{0,15}计费事实|敏感矩阵", combined, re.I)
          is not None,
          "must label MP axis as sensitivity (not user billing fact)")
    check("CURRENT-#7.c combined doc forbids user-facing `按 MP 计费`",
          re.search(r"不冒充.{0,15}计费事实|不是用户计费事实|sensitivity.{0,30}not.{0,15}billing", combined, re.I)
          is not None,
          "must forbid presenting MP axis as user billing fact")
    check("CURRENT-#7.d BA1 = NOT_AUTHORIZED (Owner 2026-08-19)",
          "NOT_AUTHORIZED" in combined and "BA1" in combined,
          "BA1 paid benchmark must be NOT_AUTHORIZED")
    print()

    # CURRENT-#8: Device fingerprint banned; only short-lived HttpOnly abuse token
    print("[CURRENT-#8] device fingerprint banned; abuse_token exists")
    check("CURRENT-#8.a NO device_fingerprint_* input rows",
          not any(r["section"] == "input" and r["variable_name"].startswith("device_fingerprint") for r in rows),
          "input section must NOT contain device_fingerprint_* rows")
    check("CURRENT-#8.b abuse_token_ttl_seconds row exists",
          ("input", "abuse_token_ttl_seconds") in csv_by_var,
          "input/abuse_token_ttl_seconds must exist")
    check("CURRENT-#8.c monthly proposal has 3-layer abuse token wording",
          "三层 abuse token" in monthly or "abuse token" in monthly.lower(),
          "monthly proposal must describe the 3-layer abuse token (replacing device fingerprint)")
    check("CURRENT-#8.d monthly proposal forbids persistent device fingerprint",
          "不持久化客户端设备指纹" in monthly or "无持久化指纹" in monthly,
          "monthly proposal must forbid long-lived / cross-session fingerprint")
    print()

    # CURRENT-#9: One-time free trial only counts generation_succeeded (no refresh)
    print("[CURRENT-#9] one-time free trial only counts generation_succeeded")
    check("CURRENT-#9.a CSV free_quota_counter_field = free_trial_succeeded_total",
          csv_by_var.get(("pricing_tier", "free_quota_counter_field"), {}).get("value")
          == "free_trial_succeeded_total",
          "pricing_tier/free_quota_counter_field must be free_trial_succeeded_total")
    check("CURRENT-#9.b monthly proposal says preview_started does NOT count",
          "preview_started" in monthly and ("不预扣" in monthly or "不计入" in monthly or "永不计" in monthly),
          "monthly proposal must say preview_started does not consume quota")
    check("CURRENT-#9.c monthly proposal says generation_succeeded is the only one-time trial counter increment",
          "generation_succeeded 才计" in monthly or "唯一免费额度扣减点" in monthly
          or "generation_succeeded 是唯一扣减时点" in monthly,
          "monthly proposal must say generation_succeeded is the only one-time trial counter increment")
    print()

    # CURRENT-#10: failed/timed_out/rejected/moderation-rejected = zero debit + zero free quota
    print("[CURRENT-#10] failed/timed_out/rejected/moderation-rejected = zero debit + zero free quota")
    check("CURRENT-#10.a CSV guardrail/job_fail_no_charge = TRUE",
          csv_by_var.get(("guardrail", "job_fail_no_charge"), {}).get("value") == "TRUE",
          "guardrail/job_fail_no_charge must be TRUE")
    check("CURRENT-#10.b CSV guardrail/zero_debit_states covers all four states",
          csv_by_var.get(("guardrail", "zero_debit_states"), {}).get("value")
          == "failed_or_timed_out_or_rejected_or_moderation_rejected",
          "guardrail/zero_debit_states must enumerate all four zero-debit states")
    check("CURRENT-#10.c monthly proposal lists all four zero-debit states",
          all(s in monthly for s in ["failed", "timed_out", "rejected", "moderation-rejected"]),
          "monthly proposal must list failed/timed_out/rejected/moderation-rejected as zero-debit")
    check("CURRENT-#10.d monthly proposal forbids counting zero-debit states against free quota",
          ("free 额度" in monthly or "免费额度" in monthly)
          and ("不计入" in monthly or "永不计" in monthly or "永不消耗" in monthly),
          "monthly proposal must say zero-debit states do not consume free quota")
    print()

    # CURRENT-#11: Cross-doc number drift (monthly + annual Heavy modeled stress margins)
    print("[CURRENT-#11] cross-doc number drift (monthly + annual Heavy modeled stress margins)")
    expected_drift = {
        "81.54": "starter_monthly_modeled_stress_margin_pct",
        "84.54": "standard_monthly_modeled_stress_margin_pct",
        "83.25": "family_monthly_modeled_stress_margin_pct",
        "87.57": "starter_annual_modeled_stress_margin_pct",
        "87.00": "standard_annual_modeled_stress_margin_pct",
        "83.37": "family_annual_modeled_stress_margin_pct",
    }
    for value, var in expected_drift.items():
        check(f"CURRENT-#11.{var}={value}", value in monthly,
              f"monthly proposal must contain the Heavy modeled stress margin {value} ({var})")
    print()

    # CURRENT-#12: benchmark 4-dim split (quality/reliability/expected/hard-cap)
    print("[CURRENT-#12] benchmark 4-dimension split (quality / reliability / expected / hard-cap)")
    required = [
        "quality_total_calls",
        "quality_cost_usd",
        "reliability_total_calls",
        "reliability_cost_usd",
        "expected_budget_usd",
        "hard_cap_budget_usd",
    ]
    for var in required:
        check(f"CURRENT-#12.{var}", ("benchmark", var) in csv_by_var, f"benchmark/{var} missing")
    check("CURRENT-#12 contract §9 lists 4 dimensions",
          all(x in combined for x in ["quality_runs", "reliability_repeats", "expected_retry_rate", "hard_retry_cap_per_call"]),
          "contract §9 must name all four benchmark dimensions")
    print()

    # CURRENT-#13 (R6 closeout): IP rotation must NOT be framed as attacker paying fal / attacker marginal cost exceeding trial value.
    # Real defence = operator-side rate-limit + challenge + abuse token, NOT "attacker has to pay".
    print("[CURRENT-#13] IP rotation = operator-side exposure + abuse controls (NOT attacker-pays-fal)")
    check("CURRENT-#13.a proposal does NOT claim attacker marginal cost exceeds trial value",
          not re.search(r"攻击者.{0,40}边际成本.{0,40}超过|attacker.{0,40}边际成本|attacker.{0,40}cost.{0,40}exceed.{0,40}trial",
                        monthly, re.I),
          "monthly proposal must NOT frame IP rotation as attacker-pays-fal / attacker marginal cost > trial value")
    check("CURRENT-#13.b proposal does NOT claim fal-side price floor inherently suppresses abuse",
          not re.search(r"fal-side.{0,40}单价门槛.{0,40}天然抑制|fal.{0,40}price.{0,40}floor.{0,40}suppress",
                        monthly, re.I),
          "monthly proposal must NOT claim fal pricing floor inherently suppresses abuse (R6 closeout)")
    check("CURRENT-#13.c proposal frames IP rotation as operator-side fal exposure",
          ("运营侧暴露" in monthly or "operator-side exposure" in monthly.lower() or "我方 fal 账户" in monthly),
          "monthly proposal must frame IP rotation as operator-side fal exposure, not attacker-side cost")
    check("CURRENT-#13.d proposal ties actual abuse defence to rate-limit + challenge + abuse token",
          ("rate-limit" in monthly.lower() or "rate limit" in monthly.lower())
          and ("challenge" in monthly.lower() or "Turnstile" in monthly)
          and ("abuse token" in monthly.lower() or "三层 abuse token" in monthly),
          "monthly proposal must tie actual abuse defence to rate-limit + challenge + abuse token (not attacker-pays)")
    print()

    # CURRENT-#14 (R6 closeout): trial vs 1/week reduction MUST be 98.08% (NOT 77%).
    print("[CURRENT-#14] trial_vs_one_per_week_reduction_pct = 98.08 (R6 closeout)")
    check("CURRENT-#14.a CSV unit_econ/trial_vs_one_per_week_reduction_pct = 98.08",
          abs(float(csv_by_var.get(("unit_econ", "trial_vs_one_per_week_reduction_pct"), {}).get("value", "0")) - 98.08) < 0.02,
          "unit_econ/trial_vs_one_per_week_reduction_pct must equal 98.08 (= (0.1146-0.002203)/0.1146 * 100)")
    check("CURRENT-#14.b CSV reduction formula must reference (0.1146-0.002203)/0.1146",
          "0.1146-0.002203" in csv_by_var.get(("unit_econ", "trial_vs_one_per_week_reduction_pct"), {}).get("formula", ""),
          "formula must explicitly use the 0.002203 vs 0.1146 pair (R6 closeout)")
    check("CURRENT-#14.c monthly proposal states 98.08% reduction vs 1/week (NOT 77%)",
          ("98.08%" in monthly or "98.08 %" in monthly)
          and not re.search(r"比\s*1/周\s*降\s*77%|比\s*1\s*[*/]\s*周\s*降\s*77%|vs\s*1\s*[*/]\s*week\s*77%", monthly),
          "monthly proposal must state 98.08% reduction vs 1/week (NOT 77%)")
    check("CURRENT-#14.d validation report states 98.08% reduction vs 1/week (NOT 77%)",
          "98.08%" in pricing_validation
          and not re.search(r"比\s*1/周\s*降\s*77%|比\s*1\s*[*/]\s*周\s*降\s*77%", pricing_validation),
          "pricing-validation must state 98.08% reduction vs 1/week (NOT 77%)")
    print()

    # CURRENT-#15 (R6 closeout): 1M IP dimensional math — 3/day = $201,025/month 1M IPs (NOT $314k/month).
    # Recurring daily = 365 * 3 calls/IP/year * 1M IPs * $0.002203 = $2,412,300/year = $201,025/month.
    print("[CURRENT-#15] 1M IPs dimensional math (R6 closeout)")
    check("CURRENT-#15.a monthly proposal states 3/day 1M IPs = $201,025/month (NOT $314k)",
          "$201,025" in monthly and "$201,025/月" in monthly
          and not re.search(r"3\s*/\s*日.{0,60}\$314k", monthly),
          "monthly proposal must state 3/day 1M IPs = $201,025/month (NOT $314k/month)")
    check("CURRENT-#15.b validation report states 3/day 1M IPs = $201,025/month (NOT $314k)",
          "$201,025" in pricing_validation
          and not re.search(r"3\s*/\s*日.{0,60}\$314k", pricing_validation),
          "pricing-validation must state 3/day 1M IPs = $201,025/month (NOT $314k/month)")
    check("CURRENT-#15.c CSV note for free_trial_cost_1m_ips_monthly_usd lists $201,025/month (NOT $314k)",
          "$201,025/month" in csv_by_var.get(("unit_econ", "free_trial_cost_1m_ips_monthly_usd"), {}).get("notes", ""),
          "CSV note must list $201,025/month for 3/day comparison (NOT $314k/month)")
    print()

    # R9 (04A-R9): Stage 1 credit-unit repair. The R7/R8 pricing audit baseline remains
    # month-only (monthly-subscription-pricing-proposal.md). Stage 1 adds an explicit
    # contract (stage-1-pricing-and-entitlement-contract.md) that supersedes the
    # t_2b085e44 candidate. These assertions pin the new R9 invariants.
    print("[R9] Stage 1 credit-unit repair (t_61d3b3c1)")
    check("R9.a stage-1 contract exists and is non-empty",
          bool(stage1) and len(stage1) > 1000,
          "stage-1-pricing-and-entitlement-contract.md must exist and contain the full R9 contract")
    check("R9.b stage-1 contract states credit_grant_rule = advertised_max_SD_restorations × 5",
          "advertised_max_SD" in stage1 and "× 5" in stage1 or "* 5" in stage1,
          "stage-1 contract must state the R9 credit-unit rule explicitly")
    check("R9.c stage-1 contract lists Small=15 credits, Family=75, Starter=60, Standard=250",
          all(s in stage1 for s in ["15 credits", "75 credits", "60 credits", "250 credits"]),
          "stage-1 contract must list the corrected credit grants for every paid plan")
    check("R9.d stage-1 contract keeps debit_table = 5 / 10 / 20 SD / HD / HD-premium",
          "5 / 10 / 20" in stage1 or "5/10/20" in stage1,
          "stage-1 contract must keep the unchanged 5/10/20 debit table on generation_succeeded")
    check("R9.e stage-1 contract explicitly supersedes the t_2b085e44 candidate",
          "t_2b085e44" in stage1 and "supersede" in stage1.lower(),
          "stage-1 contract must include the supersession notice for t_2b085e44")
    check("R9.f CSV pricing_tier/pack_small_credits_granted = 15 (R9 credit-unit rule)",
          csv_by_var.get(("pricing_tier", "pack_small_credits_granted"), {}).get("value") == "15",
          "CSV must carry the corrected 15-credit Small Pack under pricing_tier (R9)")
    check("R9.g CSV pricing_tier/pack_family_credits_granted = 75 (R9 credit-unit rule)",
          csv_by_var.get(("pricing_tier", "pack_family_credits_granted"), {}).get("value") == "75",
          "CSV must carry the corrected 75-credit Family Pack under pricing_tier (R9)")
    check("R9.h CSV pricing_tier/sub_starter_monthly_credits_granted = 60 (R9 credit-unit rule)",
          csv_by_var.get(("pricing_tier", "sub_starter_monthly_credits_granted"), {}).get("value") == "60",
          "CSV must carry the corrected 60-credit Starter Monthly under pricing_tier (R9)")
    check("R9.i CSV pricing_tier/sub_standard_monthly_credits_granted = 250 (R9 credit-unit rule)",
          csv_by_var.get(("pricing_tier", "sub_standard_monthly_credits_granted"), {}).get("value") == "250",
          "CSV must carry the corrected 250-credit Standard Monthly under pricing_tier (R9)")
    check("R9.j CSV pricing_tier/r9_pack_small_credits_expected sentinel = 15",
          csv_by_var.get(("pricing_tier", "r9_pack_small_credits_expected"), {}).get("value") == "15",
          "CSV must carry the R9 mutation-guard sentinel row r9_pack_small_credits_expected=15")
    check("R9.k CSV pricing_tier/r9_pack_small_advertised_max_SD sentinel = 3",
          csv_by_var.get(("pricing_tier", "r9_pack_small_advertised_max_SD"), {}).get("value") == "3",
          "CSV must carry the R9 mutation-guard sentinel row r9_pack_small_advertised_max_SD=3")
    check("R9.l CSV stage1_* modeled_stress_case margins all >= 70% floor",
          all(
              float(csv_by_var.get(("pricing_breakeven", k), {}).get("value", "0")) >= 70.0
              for k in [
                  "stage1_small_3_pack_modeled_stress_margin_pct",
                  "stage1_family_15_pack_modeled_stress_margin_pct",
                  "stage1_starter_12_monthly_modeled_stress_margin_pct",
                  "stage1_standard_50_monthly_modeled_stress_margin_pct",
              ]
          ),
          "all four Stage 1 modeled_stress_case margins must be >= 70% floor (conservative HD-premium worst-mix)")
    print()

    # Pack-expiry authority invariants.
    print("[PACK-EXPIRY] authority")
    check("PACK-EXPIRY.a CSV pack_small_expiry_days == 365",
          csv_by_var.get(("pricing_tier", "pack_small_expiry_days"), {}).get("value") == "365",
          "pricing_tier/pack_small_expiry_days must be 365")
    check("PACK-EXPIRY.a purchase disclosure states the authority",
          "Purchase disclosure is required" in stage1 and "expire 12 months after the durable successful server-side grant" in stage1,
          "stage-1 contract §4.3 must state the Pack expiry authority")
    # pack_family 365 + same disclosure present
    check("PACK-EXPIRY.b CSV pack_family_expiry_days == 365",
          csv_by_var.get(("pricing_tier", "pack_family_expiry_days"), {}).get("value") == "365",
          "pricing_tier/pack_family_expiry_days must be 365")
    check("PACK-EXPIRY.b contract applies disclosure to both Packs",
          "Small Pack and Family Pack" in stage1,
          "stage-1 contract must explicitly apply the R10 disclosure to Family Pack")
    # subscriptions do not use the Pack rule
    check("PACK-EXPIRY.c CSV sub_starter_monthly_expiry_days == 'null'",
          csv_by_var.get(("pricing_tier", "sub_starter_monthly_expiry_days"), {}).get("value") == "null",
          "pricing_tier/sub_starter_monthly_expiry_days must be 'null' (subscription MUST NOT carry 12-month expiry)")
    check("PACK-EXPIRY.c CSV sub_standard_monthly_expiry_days == 'null'",
          csv_by_var.get(("pricing_tier", "sub_standard_monthly_expiry_days"), {}).get("value") == "null",
          "pricing_tier/sub_standard_monthly_expiry_days must be 'null' (subscription MUST NOT carry 12-month expiry)")
    check("PACK-EXPIRY.c contract excludes subscription credits",
          "Subscription credits do not use this" in stage1,
          "stage-1 contract §4.1 must exclude subscription credits")
    check("PACK-EXPIRY.c contract subs JSON entries carry expiry_days: null sentinel",
          re.search(r'"id"\s*:\s*"sub_starter_monthly"', stage1) is not None
          and re.search(r'"expiry_days"\s*:\s*null', re.sub(r'\s+', ' ', stage1)) is not None,
          "stage-1 contract JSON sub_starter_monthly MUST carry expiry_days: null")
    check("PACK-EXPIRY.d CSV pack_grant_clock == 'successful_pack_grant_timestamp'",
          csv_by_var.get(("pricing_tier", "pack_grant_clock"), {}).get("value") == "successful_pack_grant_timestamp",
          "pricing_tier/pack_grant_clock must be 'successful_pack_grant_timestamp'")
    check("PACK-EXPIRY.d contract §4.2 forbids redirect / client_reference_id as grant clock",
          "client_reference_id" in stage1
          and "MUST\nNOT use a checkout redirect" in stage1,
          "stage-1 contract §4.2 must forbid Stripe Checkout redirect / client_reference_id as grant clock")
    check("PACK-EXPIRY.d contract §4.2 forbids browser and frontend clocks",
          "browser time" in stage1 and "frontend-computed" in stage1,
          "stage-1 contract §4.2 must forbid browser and frontend clocks")
    check("PACK-EXPIRY.e Pack policy status is specified",
          csv_by_var.get(("pricing_tier", "pack_small_expiry_policy_status"), {}).get("value") == "PACK_EXPIRY_SPECIFIED"
          and csv_by_var.get(("pricing_tier", "pack_family_expiry_policy_status"), {}).get("value") == "PACK_EXPIRY_SPECIFIED",
          "both Pack policy rows must identify the authority")
    check("PACK-EXPIRY.f pre-expiry notice is required",
          csv_by_var.get(("pricing_tier", "pack_pre_expiry_notice_required"), {}).get("value") == "TRUE"
          and "A pre-expiry notice is required" in stage1,
          "CSV and contract must require the notice")
    print()

    # Final report
    print("=" * 78)
    if not failures:
        print(f"OK  all 15 current gates + R9 + pack-expiry authority satisfied "
              f"({passed_subchecks}/{total_subchecks} sub-checks passed)")
        sys.exit(0)
    print(f"FAIL  {len(failures)} of {total_subchecks} sub-checks failed: {failures}")
    sys.exit(1)


if __name__ == "__main__":
    main()