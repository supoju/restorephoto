#!/usr/bin/env python3
"""04A current unit-economics recomputer (current Owner 2026-08-21 direction).

Re-runs from this file MUST match cost-model.csv `pricing_breakeven` rows
and the numbers in monthly-subscription-pricing-proposal.md. If they do not,
the documents are wrong; do not edit the documents without editing this file.

Current state:
  - Monthly subscription = current Owner direction (Starter/Standard/Family)
  - Annual subscription = current Owner direction (Starter/Standard/Family)
  - One-time packs = RETIRED (kept in CSV for audit + rollback; not in current pricing)
  - Free cadence = 1/IP lifetime (one-time trial; no refresh); 1024² 1x output
  - Debit event = `generation_succeeded` (NOT download); idempotent via job_id
  - Per-image credit debit = 5 / 10 / 20 (SD / HD / HD-premium)

  - Pass = NOT_OFFERED [historical]
  - Failed-retry fal cost explicitly included in modeled_stress_case
  - Benchmark split into quality / reliability / expected / hard-cap
  - OpenAI moderation = $0 (public free tier FACT)
  - R2 storage reserve $0.0000054/job (candidate rate)
  - R2 egress $0/GB = Cloudflare R2 public product fact

Stage 1 (R9 credit-unit repair 2026-09-02):
  - Live Stage 1 plan catalog values: credits_granted = advertised_max_SD_restorations × 5
  - Conservative cost check: every advertised output charged at HD-premium worst-mix
  - Small Pack $4.99 / 3 outputs HD-premium baseline = 88.97%, modeled_stress = 83.13%
  - Family Pack $14.99 / 15 outputs HD-premium baseline = 91.57%, modeled_stress = 86.60%
  - Starter Monthly $7.99/mo / 12 outputs HD-premium baseline = 88.05%, modeled_stress = 82.40%
  - Standard Monthly $14.99/mo / 50 outputs HD-premium baseline = 83.35%, modeled_stress = 77.32%
"""
import sys

# ----------------- constants
FAL_USD_PER_MP = 0.0021
STRIPE_PCT = 0.029
STRIPE_FIXED_USD = 0.30

# COGS reserves
REFUND_RATE_ASSUMED = 0.02
SUPPORT_RATE_ASSUMED = 0.01
CHARGEBACK_RATE_ASSUMED = 0.005
CHARGEBACK_FEE_USD = 15.00
QUEUE_RESERVE_PER_JOB = 0.001
R2_RESERVE_PER_JOB = 0.0000054
OPS_RESERVE_RATE = 0.005
FRAUD_RESERVE_PER_PACK = 0.003

# benchmark 4-dimension split
SAMPLES = 23
ITERS = 5
VARIANTS = 3
QUALITY_RUNS = 1
RELIABILITY_REPEATS = 2
EXPECTED_RETRY_RATE = 0.10
HARD_RETRY_CAP = 2
UNIT_COST = 0.008808  # paid_sd_1024_2x sensitivity

# One-time packs (RETIRED; retained for audit + rollback)
PACKS = {
    "small_3":  {"credits": 3,  "price_usd": 2.99},
    "medium_12": {"credits": 12, "price_usd": 7.99},
    "family_35": {"credits": 35, "price_usd": 19.99},
}

# Monthly subscription tiers (current Owner direction)
MONTHLY = {
    "starter_monthly":  {"display_credits": 100, "price_usd": 4.99,  "period_days": 30},
    "standard_monthly": {"display_credits": 250, "price_usd": 9.99,  "period_days": 30},
    "family_monthly":   {"display_credits": 800, "price_usd": 19.99, "period_days": 30},
}

# Annual subscription tiers (current Owner direction; 17% off = 10 months for 12 months)
ANNUAL = {
    "starter_annual":  {"display_credits": 1200, "price_usd": 49.99,  "period_days": 365},
    "standard_annual": {"display_credits": 3000, "price_usd": 99.99,  "period_days": 365},
    "family_annual":   {"display_credits": 9600, "price_usd": 199.99, "period_days": 365},
}

# Per-image credit debit (successful generation only)
CREDIT_DEBIT = {
    "sd":         5,   # SD 2048² = 5 display credits (1x baseline)
    "hd":         10,  # HD 2048² = 10 display credits (2x baseline)
    "hd_premium": 20,  # HD-premium 4096² = 20 display credits (4x baseline)
}

# Free cadence (current): one-time trial, 1 per IP lifetime, never refreshes
FREE_TRIAL_CAP_PER_IP = 1
FREE_OUTPUT_MP = 1.049  # 1024² 1x output

# Per-job output-MP scenarios (default 2x upscale from common face inputs).
SCENARIOS = {
    "free_512_input_2x_1024_output": {"input_px": 512,  "upscale": 2, "output_px": 1024, "billed_mp": 1.049},
    "paid_sd_1024_2x_2048":    {"input_px": 1024, "upscale": 2, "output_px": 2048, "billed_mp": 4.194},
    "paid_hd_1024_2x_2048":    {"input_px": 1024, "upscale": 2, "output_px": 2048, "billed_mp": 4.194},
    "paid_hd_2048_2x_4096":    {"input_px": 2048, "upscale": 2, "output_px": 4096, "billed_mp": 16.777},
    "paid_xhd_2048_4x_8192":   {"input_px": 2048, "upscale": 4, "output_px": 8192, "billed_mp": 67.109},
}


def fal_cost(billed_mp, axis="output_mp"):
    if axis == "input_mp":
        mp = billed_mp / 4.0
    elif axis == "minimum_1mp":
        mp = max(billed_mp, 1.0)
    else:
        mp = billed_mp
    return mp * FAL_USD_PER_MP


def stripe_fee(price_usd):
    return price_usd * STRIPE_PCT + STRIPE_FIXED_USD


def baseline_margin(price_usd, credits, scenario_key, axis="output_mp"):
    sc = SCENARIOS[scenario_key]
    fal_per = fal_cost(sc["billed_mp"], axis=axis)
    return (price_usd - stripe_fee(price_usd) - credits * fal_per) / price_usd * 100


def stress_margin(price_usd, credits, scenario_key, axis="output_mp"):
    sc = SCENARIOS[scenario_key]
    fal_per = fal_cost(sc["billed_mp"], axis=axis)
    overhead = (REFUND_RATE_ASSUMED * price_usd
                + SUPPORT_RATE_ASSUMED * price_usd
                + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD))
    return (price_usd - stripe_fee(price_usd) - credits * fal_per - overhead) / price_usd * 100


# Stage 1 (R9) helpers — conservative HD-premium worst-mix.
# Every advertised output is charged at HD-premium per-output cost.
# This is a lower bound on the realistic margin (SD per-call < HD-premium).
_HD_PREMIUM_PER_OUTPUT = FAL_USD_PER_MP * (4096*4096/1000000)  # 0.0352321536


def baseline_margin_hd_premium(price_usd, n_outputs):
    """Stage 1 baseline: every output charged at HD-premium per-output cost.
    No reserves, no retry cost. Lower bound on realistic margin."""
    fal_total = n_outputs * _HD_PREMIUM_PER_OUTPUT
    return (price_usd - stripe_fee(price_usd) - fal_total) / price_usd * 100


def stress_margin_hd_premium(price_usd, n_outputs):
    """Stage 1 stress: baseline + refund/support/chargeback only (no retry, no other reserves)."""
    fal_total = n_outputs * _HD_PREMIUM_PER_OUTPUT
    overhead = (REFUND_RATE_ASSUMED * price_usd
                + SUPPORT_RATE_ASSUMED * price_usd
                + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD))
    return (price_usd - stripe_fee(price_usd) - fal_total - overhead) / price_usd * 100


def modeled_stress_margin_hd_premium(price_usd, n_outputs, retry_rate=0.10):
    """Stage 1 modeled_stress_case: baseline + retry_cost + full reserves.
    retry_cost = n_outputs * HD-premium per-call * retry_rate (since every
    advertised output is conservatively charged at HD-premium cost)."""
    fal_total = n_outputs * _HD_PREMIUM_PER_OUTPUT
    retry_cost = retry_rate * fal_total
    overheads = (
        REFUND_RATE_ASSUMED * price_usd
        + SUPPORT_RATE_ASSUMED * price_usd
        + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD)
        + QUEUE_RESERVE_PER_JOB * n_outputs
        + R2_RESERVE_PER_JOB * n_outputs
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe_fee(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def modeled_stress_margin(price_usd, credits, scenario_key, retry_rate=0.10):
    """modeled_stress_case = retry fal cost + reserves."""
    sc = SCENARIOS[scenario_key]
    fal_per = fal_cost(sc["billed_mp"])
    retry_cost = retry_rate * fal_per * credits
    overheads = (
        REFUND_RATE_ASSUMED * price_usd
        + SUPPORT_RATE_ASSUMED * price_usd
        + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD)
        + QUEUE_RESERVE_PER_JOB * credits
        + R2_RESERVE_PER_JOB * credits
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe_fee(price_usd) - credits * fal_per - retry_cost - overheads) / price_usd * 100


def monthly_heavy_modeled_stress(price_usd, display_credits, retry_rate=0.10):
    """Monthly subscription Heavy HD-premium 100% utilization modeled_stress_case.

    Heavy assumption: user consumes 100% of display credits and ALL on HD-premium (worst case COGS).
    n_premium = display_credits // 20 (each HD-premium successful generation = 20 credits)
    Fal cost per HD-premium = $0.035232 (4096² 2x = 16.777 MP)
    """
    fal_per_hd_premium = fal_cost(SCENARIOS["paid_hd_2048_2x_4096"]["billed_mp"])
    n_premium = display_credits // CREDIT_DEBIT["hd_premium"]
    fal_total = n_premium * fal_per_hd_premium
    retry_cost = retry_rate * fal_total
    overheads = (
        REFUND_RATE_ASSUMED * price_usd
        + SUPPORT_RATE_ASSUMED * price_usd
        + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD)
        + QUEUE_RESERVE_PER_JOB * n_premium
        + R2_RESERVE_PER_JOB * n_premium
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe_fee(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def annual_heavy_modeled_stress(price_usd, display_credits, retry_rate=0.10):
    """Annual subscription Heavy HD-premium 100% utilization modeled_stress_case.

    Stripe fee charged once (1 transaction/year).
    Annual display credits / 12 months = monthly heavy premium downloads.
    """
    fal_per_hd_premium = fal_cost(SCENARIOS["paid_hd_2048_2x_4096"]["billed_mp"])
    monthly_premium = display_credits // 12 // CREDIT_DEBIT["hd_premium"]
    annual_premium = monthly_premium * 12
    fal_total = annual_premium * fal_per_hd_premium
    retry_cost = retry_rate * fal_total
    overheads = (
        REFUND_RATE_ASSUMED * price_usd
        + SUPPORT_RATE_ASSUMED * price_usd
        + CHARGEBACK_RATE_ASSUMED * (price_usd + CHARGEBACK_FEE_USD)
        + QUEUE_RESERVE_PER_JOB * annual_premium
        + R2_RESERVE_PER_JOB * annual_premium
        + OPS_RESERVE_RATE * price_usd
        + FRAUD_RESERVE_PER_PACK
    )
    return (price_usd - stripe_fee(price_usd) - fal_total - retry_cost - overheads) / price_usd * 100


def main():
    print("=" * 78)
    print("face-photo-restorer 04A current unit-economics recompute")
    print("=" * 78)
    print()

    # free preview cost (current cadence = 1/IP lifetime, one-time trial, no refresh)
    free_per_call = fal_cost(SCENARIOS["free_512_input_2x_1024_output"]["billed_mp"])
    print(f"FREE per-call model cost                : ${free_per_call:.6f}")
    print(f"FREE trial cost per IP (one-time)       : ${1 * free_per_call:.6f}")
    print(f"FREE trial lifetime cost per IP         : ${1 * free_per_call:.6f}  (no recurring refresh; same as one-time)")
    print(f"FREE 1M IPs lifetime abuse ceiling      : ${1000000 * free_per_call:.2f}  (one-shot total; no monthly recurrence)")
    print()

    # one-time packs (RETIRED; kept for audit + rollback)
    print("---- one-time packs (RETIRED; baseline / stress / modeled_stress_case) ----")
    for pack_id, p in PACKS.items():
        for sc in ["paid_sd_1024_2x_2048", "paid_hd_1024_2x_2048", "paid_hd_2048_2x_4096"]:
            m = baseline_margin(p["price_usd"], p["credits"], sc)
            print(f"  baseline  {pack_id:12s} {sc:32s} margin {m:>6.2f}%")
    for pack_id, p in PACKS.items():
        sc = "paid_hd_2048_2x_4096"
        m = stress_margin(p["price_usd"], p["credits"], sc)
        print(f"  stress    {pack_id:12s} {sc:32s} margin {m:>6.2f}%")
    for pack_id, p in PACKS.items():
        sc = "paid_hd_2048_2x_4096"
        m = modeled_stress_margin(p["price_usd"], p["credits"], sc)
        print(f"  modeled   {pack_id:12s} {sc:32s} margin {m:>6.2f}%")
    print()

    # monthly subscription Heavy modeled_stress_case (current Owner direction)
    print("---- monthly subscription Heavy modeled_stress_case (current Owner direction) ----")
    for tier_id, t in MONTHLY.items():
        m = monthly_heavy_modeled_stress(t["price_usd"], t["display_credits"])
        print(f"  {tier_id:24s} ${t['price_usd']:>6.2f}/mo {t['display_credits']:>4d} credits  margin {m:>6.2f}%")
    print()

    # annual subscription Heavy modeled_stress_case (current Owner direction)
    print("---- annual subscription Heavy modeled_stress_case (current Owner direction) ----")
    for tier_id, t in ANNUAL.items():
        m = annual_heavy_modeled_stress(t["price_usd"], t["display_credits"])
        print(f"  {tier_id:24s} ${t['price_usd']:>6.2f}/yr {t['display_credits']:>5d} credits  margin {m:>6.2f}%")
    print()

    # Stage 1 (R9 credit-unit repair 2026-09-02): conservative HD-premium worst-mix.
    # Every advertised output charged at HD-premium per-output cost ($0.035232).
    # This is a lower bound on realistic margin (SD per-call $0.008808 < HD-premium).
    print("---- Stage 1 conservative HD-premium worst-mix (R9) ----")
    # n_outputs = advertised_max_SD_restorations (all-SD ceiling).
    STAGE1_PLANS = [
        ("pack_small",               4.99,  3,  "Small Pack $4.99 / up to 3 SD = 15 credits"),
        ("pack_family",             14.99, 15,  "Family Pack $14.99 / up to 15 SD = 75 credits"),
        ("sub_starter_monthly",      7.99, 12,  "Starter Monthly $7.99/mo / up to 12 SD = 60 credits"),
        ("sub_standard_monthly",    14.99, 50,  "Standard Monthly $14.99/mo / up to 50 SD = 250 credits"),
    ]
    for plan_id, price, n_outputs, note in STAGE1_PLANS:
        b = baseline_margin_hd_premium(price, n_outputs)
        s = stress_margin_hd_premium(price, n_outputs)
        m = modeled_stress_margin_hd_premium(price, n_outputs)
        print(f"  {plan_id:24s} ${price:>6.2f}  n_outputs={n_outputs:>2d}  baseline={b:>6.2f}%  stress={s:>6.2f}%  modeled_stress={m:>6.2f}%  -- {note}")
    print()

    # benchmark 4-dimension split
    print("---- benchmark 4-dimension split ----")
    quality_total = SAMPLES * ITERS * VARIANTS * QUALITY_RUNS
    reliability_total = quality_total * RELIABILITY_REPEATS
    quality_cost = quality_total * UNIT_COST
    reliability_cost = reliability_total * UNIT_COST
    expected_budget = reliability_cost * (1 + EXPECTED_RETRY_RATE)
    hard_cap_budget = reliability_total * (1 + HARD_RETRY_CAP) * UNIT_COST
    print(f"  samples            = {SAMPLES}")
    print(f"  iters              = {ITERS}")
    print(f"  variants           = {VARIANTS}")
    print(f"  quality_runs       = {QUALITY_RUNS}")
    print(f"  reliability_repeats= {RELIABILITY_REPEATS}")
    print(f"  expected_retry_rate= {EXPECTED_RETRY_RATE}")
    print(f"  hard_retry_cap     = {HARD_RETRY_CAP}")
    print(f"  unit_cost          = ${UNIT_COST:.6f}")
    print(f"  quality_total      = {quality_total} calls = ${quality_cost:.2f}")
    print(f"  reliability_total  = {reliability_total} calls = ${reliability_cost:.2f}")
    print(f"  expected_budget    = ${expected_budget:.2f}")
    print(f"  hard_cap_budget    = ${hard_cap_budget:.2f}")
    print()

    # Pass NOT_OFFERED print
    print("---- Pass = NOT_OFFERED (removed; one-time packs = RETIRED) ----")
    print("  Pass rows intentionally absent; one-time packs retained for audit only.")
    print()

    print("=" * 78)
    print("end of recompute; this output is the source of truth for §7 / §8 numbers")
    print("=" * 78)
    sys.exit(0)


if __name__ == "__main__":
    main()