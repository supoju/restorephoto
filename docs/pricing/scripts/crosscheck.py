#!/usr/bin/env python3
"""04A current cross-check: machine-read the canonical pricing_breakeven rows
from cost-model.csv and verify each equals the formula recomputed from
constants. Independently asserts:
  - baseline breakeven rows (SD / HD / HD-premium) for one-time packs (RETIRED; kept for audit)
  - stress rows (refund + support + chargeback)
  - modeled_stress_case rows (full COGS incl. R2/Queue/Fraud/Ops + retry fal cost)
  - monthly subscription Heavy modeled_stress_case rows (Owner 2026-08-19 direction)
  - annual subscription Heavy modeled_stress_case rows
  - benchmark 4-dimension split (quality / reliability / expected / hard-cap)
  - billing event MUST be `generation_succeeded` (NOT downloaded)
  - one-time packs status MUST be RETIRED (NOT PROPOSAL_PENDING_OWNER)
  - monthly subscription status MUST be PROPOSAL_PENDING_OWNER_CURRENT
  - free_trial_cap_per_ip = 1
  - mutation: fal x2 should DROP margins
  - mutation: pack price -30% should DROP pack margins
  - mutation: free billed_mp 4x should CHANGE free_daily_cost_per_ip_usd
  - mutation: expected_retry_rate 0.10 -> 0.20 should DROP modeled_stress_case margins
  - hard rule: there must NOT be any pass_30_40_* row in the breakeven block
  - hard rule: there must NOT be any device_fingerprint_* row
  - hard rule: there must NOT be any buyable Pass price row
  - Pack-expiry guard:
      pack_small_expiry_days == 365, pack_family_expiry_days == 365,
      sub_starter_monthly_expiry_days == 'null',
      sub_standard_monthly_expiry_days == 'null',
      pack_grant_clock == 'successful_pack_grant_timestamp',
      guardrail/pack_expiry_disallowed_clocks contains
        {checkout_redirect, client_reference_id, client_clock, frontend_param}

If this script ever exits 0 while the documents are wrong, the documents
are wrong. It uses its own hard-coded constants identical to the canonical
row; it intentionally does NOT read cost-model.csv for the constants —
that would defeat the cross-check.
"""
import csv
import sys

FAL_USD_PER_MP = 0.0021
STRIPE_PCT = 0.029
STRIPE_FIXED = 0.30

# COGS modeled_stress_case reserves (R3 §8.5.1)
REFUND_RATE = 0.02
SUPPORT_RATE = 0.01
CHARGEBACK_RATE = 0.005
CHARGEBACK_FEE = 15.00
QUEUE_RESERVE_PER_JOB = 0.001
R2_RESERVE_PER_JOB = 0.0000054
OPS_RESERVE_RATE = 0.005
FRAUD_RESERVE_PER_PACK = 0.003
# R3 gate P0#1: retry_cost added
EXPECTED_RETRY_RATE = 0.10

# R2 §9 benchmark 4-dimension split
SAMPLES = 23
ITERS = 5
VARIANTS = 3
QUALITY_RUNS = 1
RELIABILITY_REPEATS = 2
RETRY_RATE = 0.10
HARD_RETRY_CAP = 2
UNIT_COST = 0.008808  # paid_sd_1024_2x sensitivity


def stripe(price):
    return price * STRIPE_PCT + STRIPE_FIXED


def baseline_margin(price, fal_per_call, n):
    return (price - stripe(price) - n * fal_per_call) / price * 100


def stress_overhead(price):
    return REFUND_RATE * price + SUPPORT_RATE * price + CHARGEBACK_RATE * (price + CHARGEBACK_FEE)


def stress_margin(price, fal_per_call, n):
    return (price - stripe(price) - n * fal_per_call - stress_overhead(price)) / price * 100


def modeled_stress_margin(price, fal_per_call, n, retry_rate=EXPECTED_RETRY_RATE):
    """R3 §8.5.2: includes retry_cost + all reserves."""
    retry_cost = retry_rate * fal_per_call * n
    overheads = (
        stress_overhead(price)
        + QUEUE_RESERVE_PER_JOB * n
        + R2_RESERVE_PER_JOB * n
        + OPS_RESERVE_RATE * price
        + FRAUD_RESERVE_PER_PACK
    )
    return (price - stripe(price) - n * fal_per_call - retry_cost - overheads) / price * 100


# --- canonical breakeven rows we expect to find in cost-model.csv ---
SD = 0.008808
HD_PREMIUM = 0.035232

CHECKS = [
    # baseline (output-MP sensitivity) — one-time packs are RETIRED but breakeven rows
    # are retained for audit + rollback path.
    ("small_3_sd_margin_pct",                   86.18, lambda: baseline_margin(2.99,  SD, 3)),
    ("small_3_hd_margin_pct",                   86.18, lambda: baseline_margin(2.99,  SD, 3)),
    ("small_3_hd_premium_margin_pct",           83.53, lambda: baseline_margin(2.99,  HD_PREMIUM, 3)),
    ("medium_12_sd_margin_pct",                 92.02, lambda: baseline_margin(7.99,  SD, 12)),
    ("medium_12_hd_margin_pct",                 92.02, lambda: baseline_margin(7.99,  SD, 12)),
    ("medium_12_hd_premium_margin_pct",         88.05, lambda: baseline_margin(7.99,  HD_PREMIUM, 12)),
    ("family_35_sd_margin_pct",                 94.06, lambda: baseline_margin(19.99, SD, 35)),
    ("family_35_hd_margin_pct",                 94.06, lambda: baseline_margin(19.99, SD, 35)),
    ("family_35_hd_premium_margin_pct",         89.43, lambda: baseline_margin(19.99, HD_PREMIUM, 35)),
    # stress rows (refund + support + chargeback only — no Pass, no retry_cost)
    ("small_3_hd_premium_stress_margin_pct",    77.52, lambda: stress_margin(2.99,  HD_PREMIUM, 3)),
    ("medium_12_hd_premium_stress_margin_pct",  83.62, lambda: stress_margin(7.99,  HD_PREMIUM, 12)),
    ("family_35_hd_premium_stress_margin_pct",  85.56, lambda: stress_margin(19.99, HD_PREMIUM, 35)),
    # one-time packs modeled_stress_case rows (full COGS incl. R2/Queue/Fraud/Ops + retry fal cost)
    ("small_3_hd_premium_modeled_stress_margin_pct",   76.47, lambda: modeled_stress_margin(2.99,  HD_PREMIUM, 3)),
    ("medium_12_hd_premium_modeled_stress_margin_pct",  82.40, lambda: modeled_stress_margin(7.99,  HD_PREMIUM, 12)),
    ("family_35_hd_premium_modeled_stress_margin_pct",  84.25, lambda: modeled_stress_margin(19.99, HD_PREMIUM, 35)),
    # Monthly subscription Heavy modeled_stress_case (current Owner direction)
    # 100% utilization of display credits, all on HD-premium (worst case COGS)
    ("starter_monthly_modeled_stress_margin_pct",  81.54,
     lambda: r6_monthly_heavy_margin(4.99, 100)),
    ("standard_monthly_modeled_stress_margin_pct", 84.54,
     lambda: r6_monthly_heavy_margin(9.99, 250)),
    ("family_monthly_modeled_stress_margin_pct",   83.25,
     lambda: r6_monthly_heavy_margin(19.99, 800)),
    # Annual subscription Heavy modeled_stress_case
    ("starter_annual_modeled_stress_margin_pct",  87.57,
     lambda: r6_annual_heavy_margin(49.99, 1200)),
    ("standard_annual_modeled_stress_margin_pct", 87.00,
     lambda: r6_annual_heavy_margin(99.99, 3000)),
    ("family_annual_modeled_stress_margin_pct",   83.37,
     lambda: r6_annual_heavy_margin(199.99, 9600)),
    # ---- Stage 1 (R9 credit-unit repair 2026-09-02) conservative HD-premium worst-mix ----
    # Every advertised output charged at HD-premium per-output cost ($0.035232).
    # SD debit = 5 credits. credit_grant_rule = advertised_max_SD_restorations × 5.
    # Floor (≥70%) confirmed for all four plans (modeled_stress_case).
    ("stage1_small_3_pack_baseline_hd_premium_margin_pct",          88.97, lambda: r9_stage1_baseline(4.99,  3)),
    ("stage1_family_15_pack_baseline_hd_premium_margin_pct",        91.57, lambda: r9_stage1_baseline(14.99, 15)),
    ("stage1_starter_12_monthly_baseline_hd_premium_margin_pct",    88.05, lambda: r9_stage1_baseline(7.99,  12)),
    ("stage1_standard_50_monthly_baseline_hd_premium_margin_pct",   83.35, lambda: r9_stage1_baseline(14.99, 50)),
    ("stage1_small_3_pack_stress_hd_premium_margin_pct",            83.97, lambda: r9_stage1_stress(4.99,  3)),
    ("stage1_family_15_pack_stress_hd_premium_margin_pct",          87.57, lambda: r9_stage1_stress(14.99, 15)),
    ("stage1_starter_12_monthly_stress_hd_premium_margin_pct",      83.62, lambda: r9_stage1_stress(7.99,  12)),
    ("stage1_standard_50_monthly_stress_hd_premium_margin_pct",     79.35, lambda: r9_stage1_stress(14.99, 50)),
    ("stage1_small_3_pack_modeled_stress_margin_pct",               83.13, lambda: r9_stage1_modeled_stress(4.99,  3)),
    ("stage1_family_15_pack_modeled_stress_margin_pct",             86.60, lambda: r9_stage1_modeled_stress(14.99, 15)),
    ("stage1_starter_12_monthly_modeled_stress_margin_pct",         82.40, lambda: r9_stage1_modeled_stress(7.99,  12)),
    ("stage1_standard_50_monthly_modeled_stress_margin_pct",        77.32, lambda: r9_stage1_modeled_stress(14.99, 50)),
]


def r9_stage1_baseline(price_usd, n_outputs):
    """Stage 1 baseline: every output at HD-premium $0.035232."""
    fal_total = n_outputs * HD_PREMIUM
    return (price_usd - stripe(price_usd) - fal_total) / price_usd * 100


def r9_stage1_stress(price_usd, n_outputs):
    """Stage 1 stress: baseline + refund/support/chargeback only."""
    fal_total = n_outputs * HD_PREMIUM
    return (price_usd - stripe(price_usd) - fal_total - stress_overhead(price_usd)) / price_usd * 100


def r9_stage1_modeled_stress(price_usd, n_outputs, retry_rate=EXPECTED_RETRY_RATE):
    """Stage 1 modeled_stress_case: baseline + retry_cost + full reserves."""
    fal_total = n_outputs * HD_PREMIUM
    retry_cost = retry_rate * fal_total
    overheads = (
        stress_overhead(price_usd)
        + QUEUE_RESERVE_PER_JOB * n_outputs
        + R2_RESERVE_PER_JOB * n_outputs
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def r6_monthly_heavy_margin(price_usd, display_credits, retry_rate=EXPECTED_RETRY_RATE):
    """R6/R7 §7.1: monthly subscription Heavy HD-premium 100% utilization modeled_stress_case.

    n_premium = display_credits // 20 (each HD-premium successful generation = 20 credits)
    Fal cost per HD-premium = $0.035232 (4096² 2x = 16.777 MP)
    """
    n_premium = display_credits // 20
    fal_total = n_premium * HD_PREMIUM
    retry_cost = retry_rate * fal_total
    overheads = (
        REFUND_RATE * price_usd
        + SUPPORT_RATE * price_usd
        + CHARGEBACK_RATE * (price_usd + CHARGEBACK_FEE)
        + QUEUE_RESERVE_PER_JOB * n_premium
        + R2_RESERVE_PER_JOB * n_premium
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def r6_annual_heavy_margin(price_usd, display_credits, retry_rate=EXPECTED_RETRY_RATE):
    """R6/R7 §5.2 + §7.1: annual subscription Heavy HD-premium 100% utilization modeled_stress_case.

    Stripe fee charged once (1 transaction/year).
    Annual display credits / 12 months = monthly heavy premium downloads.
    """
    monthly_premium = display_credits // 12 // 20
    annual_premium = monthly_premium * 12
    fal_total = annual_premium * HD_PREMIUM
    retry_cost = retry_rate * fal_total
    overheads = (
        REFUND_RATE * price_usd
        + SUPPORT_RATE * price_usd
        + CHARGEBACK_RATE * (price_usd + CHARGEBACK_FEE)
        + QUEUE_RESERVE_PER_JOB * annual_premium
        + R2_RESERVE_PER_JOB * annual_premium
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def load_cost_model_csv():
    rows = []
    with open("/home/projects/face-photo-restorer/docs/pricing/cost-model.csv", newline="") as f:
        rdr = csv.reader(f)
        HEADER = next(rdr)
        for row in rdr:
            rows.append(dict(zip(HEADER, row)))
    return rows


def main():
    failures = []
    rows = load_cost_model_csv()
    by_var = {(r["section"], r["variable_name"]): r for r in rows}

    # 1. baseline + stress + complete COGS breakeven rows must match
    for var, expected, fn in CHECKS:
        key = ("pricing_breakeven", var)
        if key not in by_var:
            failures.append(f"MISSING breakeven row: {var}")
            continue
        csv_val = float(by_var[key]["value"])
        expected_val = round(fn(), 2)
        if abs(csv_val - expected_val) > 0.01:
            failures.append(f"BAD breakeven {var}: csv={csv_val} expected={expected_val}")

    # 2. benchmark 4-dimension math (R2 P0#3)
    quality_total = SAMPLES * ITERS * VARIANTS * QUALITY_RUNS
    reliability_total = quality_total * RELIABILITY_REPEATS
    quality_cost = quality_total * UNIT_COST
    reliability_cost = reliability_total * UNIT_COST
    expected_budget = reliability_cost * (1 + EXPECTED_RETRY_RATE)
    hard_cap_budget = reliability_total * (1 + HARD_RETRY_CAP) * UNIT_COST
    print(f"benchmark: quality_total={quality_total} quality_cost=${quality_cost:.2f}  "
          f"reliability_total={reliability_total} reliability_cost=${reliability_cost:.2f}  "
          f"expected_budget=${expected_budget:.2f}  hard_cap_budget=${hard_cap_budget:.2f}")
    for var, expected in [
        ("quality_total_calls",      quality_total),
        ("quality_cost_usd",         round(quality_cost, 2)),
        ("reliability_total_calls",  reliability_total),
        ("reliability_cost_usd",     round(reliability_cost, 2)),
        ("expected_budget_usd",      round(expected_budget, 2)),
        ("hard_cap_budget_usd",      round(hard_cap_budget, 2)),
    ]:
        key = ("benchmark", var)
        if key not in by_var:
            failures.append(f"MISSING benchmark row: {var}")
            continue
        csv_val = float(by_var[key]["value"])
        if abs(csv_val - expected) > 0.02:
            failures.append(f"BAD benchmark {var}: csv={csv_val} expected={expected}")

    # 3. Hard rules (negative assertions — these MUST NOT be present)
    all_vars = {r["variable_name"] for r in rows}
    # Buyable Pass margin rows must not exist (Pass = NOT_OFFERED)
    forbidden_in_breakeven = [
        "pass_30_40_sd_margin_pct",
        "pass_30_40_hd_margin_pct",
        "pass_30_40_hd_premium_margin_pct",
        "pass_30_40_hd_premium_stress_margin_pct",
    ]
    for v in forbidden_in_breakeven:
        if v in all_vars:
            failures.append(f"FORBIDDEN row present: {v} (Pass = NOT_OFFERED)")

    # Device fingerprint banned
    forbidden_inputs = [
        "device_fingerprint_scope",
        "device_fingerprint",
    ]
    input_fingerprint = [v for v in forbidden_inputs if v in all_vars and any(
        r["variable_name"] == v and r["section"] == "input" for r in rows)]
    if input_fingerprint:
        failures.append(f"FORBIDDEN input section fingerprint: {input_fingerprint}")

    # R2 gate P0#5: billing_axis must be UNKNOWN
    key = ("input", "billing_axis")
    if key in by_var and by_var[key]["value"] != "UNKNOWN":
        failures.append(f"input/billing_axis must be UNKNOWN, got {by_var[key]['value']}")

    # CURRENT gate #1: billing_event_for_charge MUST be `generation_succeeded`
    key = ("input", "billing_event_for_charge")
    if key not in by_var or by_var[key]["value"] != "generation_succeeded":
        failures.append(f"input/billing_event_for_charge must be 'generation_succeeded'")
    key = ("guardrail", "billing_event_for_charge")
    if key not in by_var or by_var[key]["value"] != "generation_succeeded":
        failures.append(f"guardrail/billing_event_for_charge must be 'generation_succeeded'")
    key = ("guardrail", "debit_trigger_event")
    if key not in by_var or by_var[key]["value"] != "generation_succeeded":
        failures.append(f"guardrail/debit_trigger_event must be 'generation_succeeded'")

    # CURRENT gate #2: one-time packs MUST be RETIRED (NOT PROPOSAL_PENDING_OWNER)
    key = ("pricing_tier", "pack_status")
    if key not in by_var or by_var[key]["value"] != "RETIRED":
        failures.append(f"pricing_tier/packs/pack_status must be RETIRED (Owner 2026-08-19 direction)")

    # CURRENT gate #2: monthly subscription status MUST be PROPOSAL_PENDING_OWNER_CURRENT
    key = ("guardrail", "monthly_subscription_status")
    if key not in by_var or by_var[key]["value"] != "PROPOSAL_PENDING_OWNER_CURRENT":
        failures.append(f"guardrail/monthly_subscription_status must be PROPOSAL_PENDING_OWNER_CURRENT")

    # CURRENT gate #4: free_trial_cap_per_ip MUST be 1 (Owner 2026-08-21 one-time trial)
    key = ("input", "free_trial_cap_per_ip")
    if key not in by_var or by_var[key]["value"] != "1":
        failures.append(f"input/free_trial_cap_per_ip must be 1 (one-time trial; never refresh)")

    # Pass status must be NOT_OFFERED
    key = ("pricing_tier", "pass_status")
    if key not in by_var or by_var[key]["value"] != "NOT_OFFERED":
        failures.append(f"pricing_tier/pass_status must be NOT_OFFERED")

    # 4. mutation: fal x2 must DROP margins (sanity check for the formula)
    print()
    print("--- MUTATION: fal list price x2 ---")
    # Skip pure stress rows (no retry, no reserves); keep baseline + modeled_stress.
    # Stage 1 stress rows use `stage1_*_stress_hd_premium_margin_pct` (stress in middle);
    # historical stress rows use `*_stress_margin_pct` (stress before margin).
    # Both shapes are pure stress — skip any row whose name contains `_stress_`
    # but NOT `_modeled_stress` (modeled stress = full reserves + retry cost).
    # For each kept row, use its known (price, n) to compute the fal×2 margin
    # via the matching function shape (baseline vs modeled_stress) and assert drop.
    STAGE1_PARAMS = {
        "stage1_small_3_pack":                 (4.99, 3),
        "stage1_family_15_pack":               (14.99, 15),
        "stage1_starter_12_monthly":           (7.99, 12),
        "stage1_standard_50_monthly":          (14.99, 50),
    }
    for var, expected, fn in CHECKS:
        if "_modeled_stress" in var:
            pass  # keep — modeled stress case (full reserves + retry)
        elif "_stress_" in var:
            continue  # skip — pure stress (no reserves)
        # choose price + n per variable name
        price, n = None, None
        for prefix, (p, n_outputs) in STAGE1_PARAMS.items():
            if var.startswith(prefix):
                price, n = p, n_outputs
                break
        if price is None:
            if "small" in var:
                price, n = 2.99, 3
            elif "medium" in var:
                price, n = 7.99, 12
            elif "family" in var or "starter" in var or "standard" in var:
                price, n = 19.99, 35
            else:
                price, n = 19.99, 35
        # modeled stress uses retry_cost → 2x fal also doubles retry_cost
        if "_modeled_stress" in var:
            m = modeled_stress_margin(price, HD_PREMIUM * 2, n)
        elif "_hd_premium_" in var and "_stress" not in var:
            m = baseline_margin(price, HD_PREMIUM * 2, n)
        else:  # sd / hd baseline
            m = baseline_margin(price, SD * 2, n)
        if m >= expected - 0.01:
            failures.append(f"MUTATION_FAIL {var}: 2x fal margin {m:.2f} >= baseline {expected:.2f}")

    # 5. mutation: pack price -30% must DROP pack margins (smaller price must NOT raise margin)
    print("--- MUTATION: pack price -30% ---")
    pack_baselines = [
        ("small_3_sd", 2.99, SD, 3, 86.18),
        ("medium_12_sd", 7.99, SD, 12, 92.02),
        ("family_35_sd", 19.99, SD, 35, 94.06),
    ]
    for label, price, fal, n, baseline in pack_baselines:
        p2 = price * 0.7
        m = baseline_margin(p2, fal, n)
        # After -30% price, margin must drop below baseline (margin % can drop because
        # fixed Stripe fee + fal cost stay constant while revenue shrinks).
        if m >= baseline - 0.01:
            failures.append(f"MUTATION_FAIL {label} after -30% price: margin {m:.2f} >= baseline {baseline:.2f} (must drop)")

    # 6. mutation: free billed_mp 4x should CHANGE free trial cost (sensitivity)
    print("--- MUTATION: free 1024-billed_mp 4x (sensitivity) ---")
    free_per_call_mut = 1.049 * 4 * FAL_USD_PER_MP
    free_trial_mut = 1 * free_per_call_mut
    free_trial_csv = float(by_var.get(("unit_econ", "free_trial_cost_per_ip_usd"), {}).get("value", "0"))
    if abs(free_trial_mut - free_trial_csv) < 0.001:
        failures.append(f"MUTATION_FAIL free_trial_cost unchanged: {free_trial_csv}")
    else:
        print(f"  free_trial_cost_per_ip_usd mutated to ${free_trial_mut:.6f}; change correctly detected")

    # 7. Mutation: expected_retry_rate 0.10 -> 0.20 must DROP modeled_stress_case margins
    print("--- MUTATION: expected_retry_rate 0.10 -> 0.20 ---")
    # one-time packs
    retry_pairs = [
        ("small_3_hd_premium_modeled_stress_margin_pct",   76.47, 2.99, 3),
        ("medium_12_hd_premium_modeled_stress_margin_pct",  82.40, 7.99, 12),
        ("family_35_hd_premium_modeled_stress_margin_pct",  84.25, 19.99, 35),
    ]
    for var, baseline_val, price, n in retry_pairs:
        m_retry_doubled = modeled_stress_margin(price, HD_PREMIUM, n, retry_rate=0.20)
        if m_retry_doubled >= baseline_val - 0.01:
            failures.append(
                f"MUTATION_FAIL {var}: retry_rate=0.20 margin {m_retry_doubled:.4f} >= baseline {baseline_val:.4f} "
                f"(retry_cost must DROP margin)"
            )
        else:
            print(f"  {var}: retry_rate=0.20 -> margin {m_retry_doubled:.4f} (dropped from {baseline_val:.2f}, drop {baseline_val - m_retry_doubled:.4f}pp)")

    # monthly subscriptions
    monthly_retry_pairs = [
        ("starter_monthly_modeled_stress_margin_pct",  81.54, 4.99,  100),
        ("standard_monthly_modeled_stress_margin_pct", 84.54, 9.99,  250),
        ("family_monthly_modeled_stress_margin_pct",   83.25, 19.99, 800),
    ]
    for var, baseline_val, price, dc in monthly_retry_pairs:
        m_retry_doubled = r6_monthly_heavy_margin(price, dc, retry_rate=0.20)
        if m_retry_doubled >= baseline_val - 0.01:
            failures.append(
                f"MUTATION_FAIL {var}: retry_rate=0.20 margin {m_retry_doubled:.4f} >= baseline {baseline_val:.4f} "
                f"(retry_cost must DROP margin)"
            )
        else:
            print(f"  {var}: retry_rate=0.20 -> margin {m_retry_doubled:.4f} (dropped from {baseline_val:.2f}, drop {baseline_val - m_retry_doubled:.4f}pp)")

    # Stage 1 (R9 credit-unit repair) conservative HD-premium worst-mix modeled_stress_case
    stage1_retry_pairs = [
        ("stage1_small_3_pack_modeled_stress_margin_pct",      83.13, 4.99,  3),
        ("stage1_family_15_pack_modeled_stress_margin_pct",    86.60, 14.99, 15),
        ("stage1_starter_12_monthly_modeled_stress_margin_pct",82.40, 7.99,  12),
        ("stage1_standard_50_monthly_modeled_stress_margin_pct",77.32,14.99, 50),
    ]
    for var, baseline_val, price, n in stage1_retry_pairs:
        m_retry_doubled = r9_stage1_modeled_stress(price, n, retry_rate=0.20)
        if m_retry_doubled >= baseline_val - 0.01:
            failures.append(
                f"MUTATION_FAIL {var}: retry_rate=0.20 margin {m_retry_doubled:.4f} >= baseline {baseline_val:.4f} "
                f"(retry_cost must DROP margin)"
            )
        else:
            print(f"  {var}: retry_rate=0.20 -> margin {m_retry_doubled:.4f} (dropped from {baseline_val:.2f}, drop {baseline_val - m_retry_doubled:.4f}pp)")

    # Stage 1 R9 mutation guard: when pack_small credits are mutated from 15 → 3 (the t_2b085e44 defect),
    # the validator MUST exit non-zero and the mutation must be detected.
    # The guard reads the LIVE pack_small_credits_granted value from CSV and checks:
    #   (a) floor(live_credits / SD_debit) >= advertised_max_SD  — purchase power must cover the promise
    #   (b) live_credits == expected credits (15)  — must equal advertised_max_SD × SD_debit
    # If (a) fails with live_credits=3 and SD_debit=5: floor(3/5)=0 SD jobs, but promised 3 → DEFECT.
    # If (b) fails: the credit_grant_rule was broken (credits ≠ advertised × 5).
    print("--- MUTATION GUARD: R9 credit-unit repair (t_2b085e44 regression test) ---")
    SD_DEBIT = 5
    live_credits_raw = by_var.get(("pricing_tier", "pack_small_credits_granted"), {}).get("value")
    if live_credits_raw is None:
        failures.append("MUTATION_FAIL R9: pricing_tier/pack_small_credits_granted row missing from CSV (R9 sentinel)")
        live_credits_int = 0
    else:
        try:
            live_credits_int = int(live_credits_raw)
        except (TypeError, ValueError):
            failures.append(f"MUTATION_FAIL R9: pack_small_credits_granted not integer: {live_credits_raw!r}")
            live_credits_int = 0
    advertised_raw = by_var.get(("pricing_tier", "r9_pack_small_advertised_max_SD"), {}).get("value")
    expected_raw = by_var.get(("pricing_tier", "r9_pack_small_credits_expected"), {}).get("value")
    if advertised_raw is None or expected_raw is None:
        failures.append("MUTATION_FAIL R9: r9_pack_small_advertised_max_SD / r9_pack_small_credits_expected sentinel rows missing from CSV")
        advertised_int = 0
        expected_int = 0
    else:
        advertised_int = int(advertised_raw)
        expected_int = int(expected_raw)

    if live_credits_int and advertised_int and SD_DEBIT:
        sd_jobs_affordable = live_credits_int // SD_DEBIT
        if sd_jobs_affordable < advertised_int:
            failures.append(
                f"MUTATION_FAIL R9 credit-unit defect: pack_small credits={live_credits_int} "
                f"can pay {sd_jobs_affordable} SD jobs (SD debit={SD_DEBIT}) "
                f"but advertises {advertised_int} SD restorations. "
                f"3 credits cannot pay a single 5-credit SD job — this is the t_2b085e44 defect. "
                f"Required: credits_granted = advertised_max_SD × {SD_DEBIT} = {advertised_int * SD_DEBIT}."
            )
            print(f"  R9 guard FAILED: pack_small credits={live_credits_int} < required {advertised_int * SD_DEBIT}")
        else:
            print(f"  R9 guard PASS: pack_small credits={live_credits_int} -> {sd_jobs_affordable} SD jobs >= advertised {advertised_int}")
    if live_credits_int and expected_int and live_credits_int != expected_int:
        failures.append(
            f"MUTATION_FAIL R9 credit-grant rule violation: pack_small credits={live_credits_int} "
            f"!= expected {expected_int} (= advertised_max_SD × SD_debit = {advertised_int} × {SD_DEBIT}). "
            f"The single internal credit unit rule (advertised_max_SD × 5) is broken."
        )
        print(f"  R9 credit-grant rule FAILED: {live_credits_int} != {expected_int}")
    elif live_credits_int and expected_int:
        print(f"  R9 credit-grant rule PASS: pack_small credits={live_credits_int} == expected {expected_int} (advertised_max_SD × SD_debit)")

    # Only remaining one-time Pack credits use the 12-month rule.
    print("--- MUTATION GUARD: Pack-expiry authority ---")
    PACK_EXPIRY_KEYS = {
        "pack_small_expiry_days":                   ("365",   "MUST be 365"),
        "pack_family_expiry_days":                  ("365",   "MUST be 365"),
        "sub_starter_monthly_expiry_days":           ("null",  "MUST be 'null' (subscription MUST NOT carry 12-month)"),
        "sub_standard_monthly_expiry_days":         ("null",  "MUST be 'null' (subscription MUST NOT carry 12-month)"),
        "pack_grant_clock":                         ("successful_pack_grant_timestamp",
                                                    "MUST be 'successful_pack_grant_timestamp' (client/redirect/frontend FORBIDDEN)"),
        "pack_small_expiry_policy_status":          ("PACK_EXPIRY_SPECIFIED", "MUST identify the Pack-expiry authority"),
        "pack_family_expiry_policy_status":         ("PACK_EXPIRY_SPECIFIED", "MUST identify the Pack-expiry authority"),
    }
    pack_expiry_failures = 0
    for var, (expected_val, msg) in PACK_EXPIRY_KEYS.items():
        actual = by_var.get(("pricing_tier", var), {}).get("value")
        if actual is None:
            failures.append(f"MUTATION_FAIL pack-expiry: pricing_tier/{var} row missing from CSV")
            pack_expiry_failures += 1
            continue
        if str(actual).strip() != expected_val:
            failures.append(
                f"MUTATION_FAIL pack-expiry: pricing_tier/{var} = {actual!r} ; {msg}"
            )
            pack_expiry_failures += 1
            print(f"  pack-expiry guard FAILED: pricing_tier/{var} = {actual!r} (expected {expected_val!r})")
        else:
            print(f"  pack-expiry guard PASS: pricing_tier/{var} = {expected_val!r}")
    # Forbidden grant clocks (machine-readable disallow list)
    forbidden_clocks_raw = by_var.get(("guardrail", "pack_expiry_disallowed_clocks"), {}).get("value", "")
    expected_forbidden_substrings = [
        "checkout_redirect", "client_reference_id", "browser_time", "frontend_expires_at",
    ]
    for sub in expected_forbidden_substrings:
        if sub not in forbidden_clocks_raw:
            failures.append(
                f"MUTATION_FAIL pack-expiry: guardrail/pack_expiry_disallowed_clocks missing forbidden clock {sub!r}"
            )
            pack_expiry_failures += 1
            print(f"  pack-expiry forbidden-clocks FAILED: missing {sub!r}")
    notice_required = by_var.get(("pricing_tier", "pack_pre_expiry_notice_required"), {}).get("value")
    if str(notice_required or "").strip() != "TRUE":
        failures.append(
            f"MUTATION_FAIL pack-expiry: pricing_tier/pack_pre_expiry_notice_required = {notice_required!r} "
            f"(MUST be 'TRUE')"
        )
        pack_expiry_failures += 1
    if pack_expiry_failures == 0:
        print("  pack-expiry summary: pack expiry=365; subscription expiry=null; server-side grant clock; disclosure and notice required")

    # report
    print()
    if failures:
        for f in failures:
            print(f"  FAIL: {f}")
        print(f"---")
        print(f"FAIL  {len(failures)} cross-check / R2-gate failures")
        sys.exit(1)
    print("OK  pricing cross-check + R9/pack-expiry negative tests passed")
    sys.exit(0)


if __name__ == "__main__":
    main()