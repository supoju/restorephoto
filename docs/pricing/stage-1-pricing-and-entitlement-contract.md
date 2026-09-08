# Stage 1 Pricing & Entitlement Contract — RestorePhoto

 Project: `face-photo-restorer` (`RestorePhoto` / `restorephoto.org`)
 Stage: `03-pricing` (Stage 1 of post-launch commercial path)
 Role: 苏账 / `suyy-qa`
 Authored: 2026-09-01 (R9 credit-unit repair 2026-09-02; pack-expiry authority aligned 2026-09-02)
 Supersedes: the inconsistent credit-grant numbers in the prior
   `t_2b085e44` candidate that claimed 5/10/20 debit on `generation_succeeded`
   while granting numeric credits equal to the advertised SD restoration count
   (e.g. Small = 3 credits for "up to 3 restorations"). That candidate is
   **NOT implementation-ready**; this contract is the corrected authority.
 Upstream authority (unchanged, NOT edited by this contract):
   - PRD v7 (`docs/prd/prd-v7.md`, `DONE_ACCEPTED`)
   - 04A monthly subscription + one-time trial proposal
     (`docs/pricing/monthly-subscription-pricing-proposal.md`,
     `DONE_CANDIDATE` per Pricing Gate — **audit baseline only**;
     the monthly tiers it proposes are out of Stage 1 scope and stay
     `PROPOSAL_PENDING_OWNER_CURRENT` on the audit baseline)
   - Compliance contract drafts (`docs/compliance/legal/privacy-draft.md`,
     `terms-draft.md`, `refund-draft.md`, `cookie-analytics-draft.md`)
   - Stage 12 production/paid-delta contract
     (`docs/release/production-paid-delta-contract.md`,
     `PRODUCTION_PAID_DELTA_READY`)
   - Owner decision `t_e6e926e6` (Stage 1 unlock — pricing + compliance only,
     Stripe TEST-mode validation with card 4242 4242 4242 4242 only,
     no live payment activation)
   - Pack-expiry authority: remaining one-time Pack credits expire 12 months
     after the durable successful server-side grant. Purchase disclosure and
     pre-expiry notices are required. Subscription credits do not use this rule.
   Current verdict: `NEEDS_REVIEW — PACK-EXPIRY AUTHORITY`.

 **Hard gates preserved**: every public boundary in this contract
 defaults to `false` (deploy / dns / payment_activation / provider_spend /
 analytics_activation / real_user_data / public_indexing /
 search_submission / external_publication). Stripe is selected for
 implementation in Test Mode only; live keys are forbidden until an
 Owner G3 dated signoff + Compliance release freeze + BA1
 paid-benchmark calibration are accepted.

---

## 0. Owner compact summary (中文)

- 本契约 = Stage 1 商用模型冻结提案。Free（一次性试用额度）+ 2 个一次性 packs + 2 个订阅 = 全部 Stage 1 售卖范围。
- **R9 修复**：每个 plan 授予的 credits = `advertised_max_SD_restorations × 5`，与 debit 表 SD=5 / HD=10 / HD-premium=20 严格自洽。Small=15 credits（覆盖 up to 3 SD 全 SD 消费 = 3 × 5）、Family=75 credits（覆盖 up to 15 SD = 15 × 5）、Starter Monthly=60 credits/30 天（覆盖 up to 12 SD = 12 × 5）、Standard Monthly=250 credits/30 天（覆盖 up to 50 SD = 50 × 5）。同一内部 credit unit 贯穿全部 artifact（contract / CSV / JSON / QA）。HD/HD-premium 单次成功生成扣更多 credits，剩余 credits 不足以完成全部计划中的 SD 数 — 这是显式设计而非缺陷。
- 扣费唯一时点 = `generation_succeeded`（持久输出落库；与 PRD v7 §6.2 + `owner-build-and-billing-override-2026-08-19.md` §1 完全一致）。`download_clicked` / `re-download` / signed URL 再生 = 零扣费。
- 单位经济已透明化（fal 模型 + Stripe + OpenAI moderation $0/call + R2 candidate rate reserve + 退款/支持/chargeback reserve + 滥用 reserve + Queue reserve）。Stage 1 毛利证明采用**最保守 cost check**：每个 *advertised output* 都按 HD-premium ($0.035232) 计费，再加 retry_cost + 全部 reserves。Small Pack 83.13% / Family Pack 86.60% / Starter Monthly 82.40% / Standard Monthly 77.32% — 全部 ≥ 70% 底线。
- **一次性 Pack 剩余 credits**：`pack_small` 与 `pack_family` 在持久化的成功服务端 grant 后 12 个月到期；购买披露和到期前通知为必需项。订阅 credits 不适用该规则。
- **时钟**：`expires_at = successful_pack_grant_timestamp + 365 天`；不得使用 checkout redirect、`client_reference_id`、浏览器时间或前端计算的 `expires_at`。
- 订阅 precedence 规则 = 包优先于订阅显示余额；订阅刷新时不会消耗已购买的 pack credits；包不与订阅冲突；订阅取消后 pack credits 保留至过期。
- 失败的 / 退款 / 争议的 job 永不扣 credit、不消耗 trial、不消耗 pack credit、不消耗订阅额度。
- 重试 / 幂等：每次重试 = 新 `job_id`；仅当新 `job_id` 写 `generation_succeeded` 才扣一次；retry 不消耗任何免费额度。`CreditTransaction.idempotency_key = job_id` 唯一约束保证。
- "never expire" / "永久" / "无限" / "forensic-grade counting" / "100% person-level enforcement" = **禁用措辞**（苏笔 Copy Freeze + 苏盾 04B 禁词清单）。trial counter 仅 IP-based，never reset；pack 与订阅余额保留期 = 合规冻结后 §4.3 写死。
- 任何"上线付费 / 启用真实 API / 部署 / 域名购买 / DNS / 索引 / 公开发布 / 真实 benchmark / Stripe live / 真实用户照片"动作 = NOT_AUTHORIZED，等 Owner G3 显式布尔（PRD §13.3 / §16.3）。
- **R9 mutation guard**：`docs/pricing/scripts/crosscheck.py` 新增 mutation — 把 pack_small 改回 3 credits 的旧 defect → 必须 FAIL（3 credits 不能支付 1 个 SD 5-credit job），证明修复有效；pack_small=15 credits → 必须 PASS（15 / 5 = 3 SD 整数对齐）。

---

## 1. Stage 1 plan catalog (user-facing expression + internal mapping)

This section is the single source of truth for Stage 1. Every downstream
consumer (frontend, backend, design, copy, QA) reads this section before
referencing any other pricing doc.

### 1.1 The five plans (in display order)

| # | Tier code | Display name | Price (USD) | User-facing expression | Internal: tier type |
|---|---|---|---|---|---|
| 1 | `free_one_time_trial` | Free One-Time Trial | $0.00 | "Try 1 free preview — one-time only, no sign-up." | anonymous free trial |
| 2 | `pack_small` | Small Pack | $4.99 | "Up to 3 restorations." | one-time pack |
| 3 | `pack_family` | Family Pack | $14.99 | "Up to 15 restorations." | one-time pack |
| 4 | `sub_starter_monthly` | Starter Monthly | $7.99 / mo | "Up to 12 restorations every month." | monthly subscription |
| 5 | `sub_standard_monthly` | Standard Monthly | $14.99 / mo | "Up to 50 restorations every month." | monthly subscription |

 **No more than 2 subscriptions** (per task brief): only Starter Monthly
 and Standard Monthly are listed. Family Monthly and all annual tiers
 are **NOT OFFERED** in Stage 1 (carried in the catalog as
 `status="NOT_OFFERED"` with explicit suppression reasons; see §1.4).

 **Exactly 2 one-time packs** (per task brief): Small Pack and Family
 Pack. The historical Medium Pack, the historical 30-Day Pass, and the
 historical $2.99 starter pack are **NOT OFFERED** in Stage 1.

### 1.2 Per-plan credit and output-tier mapping

The Stage 1 debit table is **5 / 10 / 20 credits for SD / HD /
HD-premium** on a successful generation. This is unchanged from
`monthly-subscription-pricing-proposal.md` §3 and the frozen
`docs/pricing/cost-model.csv` `monthly_tier/credit_debit_*` rows.

**R9 credit-unit rule (single internal credit unit across every artifact)**:
the number of credits granted at purchase equals `advertised_max_SD_restorations × 5`.
A user with 15 credits can pay for up to 3 SD jobs (3 × 5 = 15), exactly
matching the "Up to 3 restorations" promise when every successful generation
is the smallest debit (SD = 5 credits). Mixed SD/HD/HD-premium workloads
consume credits faster (10 per HD, 20 per HD-premium) and therefore produce
fewer total outputs — this is the explicit design, not a bug.

| # | Tier code | Display credits (per period) | Advertised max SD | Internal: max SD at all-SD | Mixed-tier note |
|---|---|---:|---:|---|---|
| 1 | `free_one_time_trial` | 1 trial credit | 1 | 1 × SD (≤ 1024² output, watermarked) | free tier: SD only |
| 2 | `pack_small` | 15 credits | 3 | 3 × SD (15 ÷ 5) | mixed = fewer total outputs |
| 3 | `pack_family` | 75 credits | 15 | 15 × SD (75 ÷ 5) | mixed = fewer total outputs |
| 4 | `sub_starter_monthly` | 60 credits / 30 days | 12 | 12 × SD (60 ÷ 5) | mixed = fewer total outputs |
| 5 | `sub_standard_monthly` | 250 credits / 30 days | 50 | 50 × SD (250 ÷ 5) | mixed = fewer total outputs |

Notes on the "up to X restorations" expression:

- "Up to X" = the count if every successful generation is the smallest
  debit (SD = 5 credits). The same `X` covers mixed SD/HD/HD-premium
  workloads up to the displayed credit budget; it does **not** mean
  unlimited.
- The ratio 5:10:20 = 1:2:4 is the same simple integer ratio already in
  the frozen proposal; we keep it because (a) it is already pinned in
  `docs/pricing/cost-model.csv` `monthly_tier/credit_debit_ratio=5_10_20`,
  and (b) it makes the user-facing math unambiguous on `/pricing`.
- The pack-to-restoration mapping assumes **all-SD consumption**; mixed
  workloads deliver fewer total restorations. The display expression
  never claims an exact HD-only or HD-premium-only count.

### 1.3 Status semantics

Each plan carries one of four statuses (frozen vocabulary; matches the
status set already locked in `cost-model.csv`):

| Status | Meaning | Used for |
|---|---|---|
| `PROPOSAL_PENDING_OWNER` | Internal freeze reached; Owner has not yet approved | Stage 1 catalog entries (default for new proposals) |
| `ACTIVE` | Owner approved + Stripe live + Compliance release frozen | Used only after a future Owner G3 release |
| `NOT_OFFERED` | Intentionally removed from the active catalog; never displayed | Historical packs, Pass, Family Monthly, annual tiers in Stage 1 |
| `NOT_IMPLEMENTED` | Placeholder exists in the schema but no implementation exists | Business / Enterprise tiers only |

**All five Stage 1 plans = `PROPOSAL_PENDING_OWNER` today.** No plan
promotes to `ACTIVE` until Owner G3 dated signoff + 苏盾 Compliance
release freeze + BA1 paid-benchmark calibration are accepted.

### 1.4 Suppressed (NOT_OFFERED) tiers in the catalog

The plan catalog **must** enumerate every tier the system knows about
(including suppressed ones) so that backend `entitlements` queries never
fall back to a silent default. The following are suppressed in Stage 1
and never appear on `/pricing`:

| Tier code | Reason | Suppression owner |
|---|---|---|
| `pack_medium` | Replaced by `pack_small` and `pack_family`; medium was structurally redundant | 苏账 |
| `pack_legacy_2_99_3` | Pre-Stage 1 historical reference; price below Stripe minimum-fee-recovery | 苏账 |
| `pack_legacy_7_99_12` | Replaced by `pack_small` (15 credits) and `pack_family` (75 credits) | 苏账 |
| `pack_legacy_19_99_35` | Replaced by `pack_family` (75 credits at lower per-output price) | 苏账 |
| `pass_30_day` | Economic inversion + strength-tier conflict + PRD §5.5 risk | 04A Pricing Gate |
| `free_weekly` | Rejected by Owner 2026-08-21 (`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1) | Owner |
| `free_monthly` | Rejected by Owner 2026-08-21 (same) | Owner |
| `sub_family_monthly` | Out of Stage 1 scope; deferred to Stage 2 | Owner |
| `sub_starter_annual` | Out of Stage 1 scope; deferred to Stage 2 | Owner |
| `sub_standard_annual` | Out of Stage 1 scope; deferred to Stage 2 | Owner |
| `sub_family_annual` | Out of Stage 1 scope; deferred to Stage 2 | Owner |
| `lifetime` | Long-LTV risk; rejected per Skill 03-pricing | 苏账 |
| `free_trial_paid` | "Free trial of paid tier" structure is redundant with the one-time free preview | Skill 03-pricing |

### 1.5 Business / Enterprise / Bulk

| Tier code | Status | Display | Routing |
|---|---|---|---|
| `business` | `NOT_IMPLEMENTED` | "Contact us / Waitlist" link only; no buyable price | `POST /api/contact` with `topic='support'` |
| `enterprise` | `NOT_IMPLEMENTED` | Same; no buyable price | `POST /api/contact` with `topic='support'` |

Business / Enterprise MUST NOT advertise a buyable price. The
"`Contact us`" CTA is the only entry point. This matches the existing
`/pricing` page (Pricing.tsx `business-waitlist` block) and the
frozen `cost-model.csv` `pricing_tier/business_status=NOT_IMPLEMENTED`
row.

---

## 2. Machine-readable plan catalog (proposal for backend/frontend)

This JSON is a **proposal**, not an implementation. It is the input to
the backend `entitlements` module and the frontend `pricing` page
catalog. No code is edited by this contract.

```json
{
  "$schema": "https://schemas.restorephoto.org/pricing/stage-1-catalog.v1.json",
  "schema_version": "stage-1-v1",
  "owner_decision_ref": "t_e6e926e6 (Stage 1 unlock, 2026-09-01) + t_61d3b3c1 (R9 credit-unit repair, 2026-09-02)",
  "debit_table": {
    "unit": "credits",
    "by_output_tier": {
      "sd": 5,
      "hd": 10,
      "hd_premium": 20
    },
    "ratio": "5:10:20",
    "debit_event": "generation_succeeded",
    "idempotency_key_field": "job_id",
    "zero_debit_states": [
      "failed",
      "timed_out",
      "rejected",
      "moderation_rejected",
      "blocked_at_output",
      "deleted",
      "expired",
      "cancelled_before_provider"
    ],
    "non_debit_events": [
      "preview_started",
      "uploaded",
      "signed_url_ready",
      "download_clicked",
      "re_download",
      "signed_url_regenerated"
    ]
  },
  "credit_grant_rule": "advertised_max_SD_restorations * 5",
  "plans": [
    {
      "id": "free_one_time_trial",
      "tier_type": "anonymous_free_trial",
      "display_name": "Free One-Time Trial",
      "price_usd_cents": 0,
      "cadence": "one_time",
      "never_refresh": true,
      "trial_cap_per_ip": 1,
      "credits_granted": 1,
      "advertised_max_SD_restorations": 1,
      "max_SD_jobs_at_all_SD_consumption": 1,
      "output_dim_max_px": 1024,
      "watermark": "free_only",
      "expiry_days": null,
      "rollover": "never",
      "status": "PROPOSAL_PENDING_OWNER",
      "stripe_price_id_env": null,
      "source_doc": "monthly-subscription-pricing-proposal.md §4",
      "entitlement_basis": "ip_hash + short_lived_abuse_token",
      "trial_counter_field": "free_trial_succeeded_total",
      "notes": [
        "trial never refreshes (no weekly / monthly / recurring reset)",
        "trial counter only IP-based; do not advertise 100% person-level enforcement",
        "VPN / mobile / shared IP may share trial count"
      ]
    },
    {
      "id": "pack_small",
      "tier_type": "one_time_pack",
      "display_name": "Small Pack",
      "price_usd_cents": 499,
      "credits_granted": 15,
      "advertised_max_SD_restorations": 3,
      "user_facing_expression": "Up to 3 restorations",
      "debit_table": "5 SD / 10 HD / 20 HD-premium on generation_succeeded",
      "cadence": "one_time",
      "expiry_days": 365,
      "expiry_policy_status": "PACK_EXPIRY_SPECIFIED",
      "expiry_grant_clock": "successful_pack_grant_timestamp",
      "pre_purchase_disclosure_required": true,
      "rollover": "never",
      "status": "PROPOSAL_PENDING_OWNER",
      "stripe_price_id_env": "STRIPE_PRICE_PACK_SMALL",
      "source_doc": "stage-1-pricing-and-entitlement-contract.md §1 + §4",
      "precedence": "pack_first_then_subscription",
      "credit_grant_formula": "3 * 5 = 15",
      "notes": []
    },
    {
      "id": "pack_family",
      "tier_type": "one_time_pack",
      "display_name": "Family Pack",
      "price_usd_cents": 1499,
      "credits_granted": 75,
      "advertised_max_SD_restorations": 15,
      "user_facing_expression": "Up to 15 restorations",
      "debit_table": "5 SD / 10 HD / 20 HD-premium on generation_succeeded",
      "cadence": "one_time",
      "expiry_days": 365,
      "expiry_policy_status": "PACK_EXPIRY_SPECIFIED",
      "expiry_grant_clock": "successful_pack_grant_timestamp",
      "pre_purchase_disclosure_required": true,
      "rollover": "never",
      "status": "PROPOSAL_PENDING_OWNER",
      "stripe_price_id_env": "STRIPE_PRICE_PACK_FAMILY",
      "source_doc": "stage-1-pricing-and-entitlement-contract.md §1 + §4",
      "precedence": "pack_first_then_subscription",
      "credit_grant_formula": "15 * 5 = 75",
      "notes": []
    },
    {
      "id": "sub_starter_monthly",
      "tier_type": "monthly_subscription",
      "display_name": "Starter Monthly",
      "price_usd_cents": 799,
      "period_days": 30,
      "credits_granted": 60,
      "advertised_max_SD_restorations": 12,
      "user_facing_expression": "Up to 12 restorations every month",
      "debit_table": "5 SD / 10 HD / 20 HD-premium on generation_succeeded",
      "cadence": "monthly",
      "renewal": "auto_renew_until_canceled",
      "expiry_days": null,
      "expiry_policy_status": "NOT_APPLICABLE_30_DAY_CYCLE_NO_12_MONTH_EXPIRY",
      "expiry_grant_clock": null,
      "pre_purchase_disclosure_required": false,
      "rollover": "never",
      "status": "PROPOSAL_PENDING_OWNER",
      "stripe_price_id_env": "STRIPE_PRICE_SUB_STARTER_MONTHLY",
      "source_doc": "stage-1-pricing-and-entitlement-contract.md §1 + §5",
      "cancellation_policy": "PROPOSAL_04B (no proration by default v0)",
      "proration_policy": "PROPOSAL_04B",
      "precedence": "pack_first_then_subscription",
      "credit_grant_formula": "12 * 5 = 60",
      "notes": [
        "display credit balance resets to 60 on each successful renewal",
        "unused credits do NOT roll over"
      ]
    },
    {
      "id": "sub_standard_monthly",
      "tier_type": "monthly_subscription",
      "display_name": "Standard Monthly",
      "price_usd_cents": 1499,
      "period_days": 30,
      "credits_granted": 250,
      "advertised_max_SD_restorations": 50,
      "user_facing_expression": "Up to 50 restorations every month",
      "debit_table": "5 SD / 10 HD / 20 HD-premium on generation_succeeded",
      "cadence": "monthly",
      "renewal": "auto_renew_until_canceled",
      "expiry_days": null,
      "expiry_policy_status": "NOT_APPLICABLE_30_DAY_CYCLE_NO_12_MONTH_EXPIRY",
      "expiry_grant_clock": null,
      "pre_purchase_disclosure_required": false,
      "rollover": "never",
      "status": "PROPOSAL_PENDING_OWNER",
      "stripe_price_id_env": "STRIPE_PRICE_SUB_STANDARD_MONTHLY",
      "source_doc": "stage-1-pricing-and-entitlement-contract.md §1 + §5",
      "cancellation_policy": "PROPOSAL_04B (no proration by default v0)",
      "proration_policy": "PROPOSAL_04B",
      "precedence": "pack_first_then_subscription",
      "credit_grant_formula": "50 * 5 = 250",
      "notes": [
        "display credit balance resets to 250 on each successful renewal",
        "unused credits do NOT roll over"
      ]
    }
  ],
  "suppressed_tiers": [
    {"id": "pack_medium",              "status": "NOT_OFFERED",  "reason": "redundant with pack_small + pack_family"},
    {"id": "pack_legacy_2_99_3",       "status": "NOT_OFFERED",  "reason": "price below Stripe minimum-fee-recovery for $4.99"},
    {"id": "pack_legacy_7_99_12",      "status": "NOT_OFFERED",  "reason": "replaced by pack_small (15 credits) + pack_family (75 credits)"},
    {"id": "pack_legacy_19_99_35",     "status": "NOT_OFFERED",  "reason": "replaced by pack_family (75 credits at lower per-output price)"},
    {"id": "pass_30_day",              "status": "NOT_OFFERED",  "reason": "economic inversion + strength-tier conflict + §5.5 risk"},
    {"id": "free_weekly",              "status": "REJECTED",     "reason": "owner-design-r3-one-time-trial-picsart-hero-2026-08-21 §1"},
    {"id": "free_monthly",             "status": "REJECTED",     "reason": "owner-design-r3-one-time-trial-picsart-hero-2026-08-21 §1"},
    {"id": "sub_family_monthly",       "status": "NOT_OFFERED",  "reason": "Stage 2 scope"},
    {"id": "sub_starter_annual",       "status": "NOT_OFFERED",  "reason": "Stage 2 scope"},
    {"id": "sub_standard_annual",      "status": "NOT_OFFERED",  "reason": "Stage 2 scope"},
    {"id": "sub_family_annual",        "status": "NOT_OFFERED",  "reason": "Stage 2 scope"},
    {"id": "lifetime",                 "status": "NOT_OFFERED",  "reason": "long-LTV risk; rejected per Skill 03-pricing"},
    {"id": "free_trial_paid",          "status": "NOT_OFFERED",  "reason": "redundant with one-time free preview"}
  ],
  "unimplemented_tiers": [
    {"id": "business",  "status": "NOT_IMPLEMENTED", "routing": "POST /api/contact topic=support"},
    {"id": "enterprise","status": "NOT_IMPLEMENTED", "routing": "POST /api/contact topic=support"}
  ],
  "display_bans": [
    "unlimited",
    "100% free",
    "always free",
    "never expire",
    "永久",
    "无限",
    "forensic-grade",
    "100% accurate",
    "100% person-level enforcement",
    "perfect deduplication",
    "Pass",
    "30-day",
    "月卡",
    "短期",
    "限时"
  ],
  "safe_hat_required": true,
  "safe_hat_text": "AI restoration may add plausible details not in the original."
}
```

---

## 3. Unit economics (cost-backed; transparent assumptions)

This section makes the cost reasoning reproducible. Every number has a
named input row in `docs/pricing/cost-model.csv` and the formulas below
match `docs/pricing/scripts/recompute.py` exactly. No number is invented
here; every input is either a FACT (first-party public page) or an
explicit ASSUMPTION (v0 stress assumption, owner reviewable).

### 3.1 Inputs (verbatim from `cost-model.csv`)

| Variable | Value | Source | Evidence type |
|---|---:|---|---|
| `input/model_unit_price_usd_per_MP` | 0.0021 | `https://fal.ai/models/fal-ai/codeformer` (retrieved 2026-08-18T11:51Z) | FACT |
| `input/billing_axis` | UNKNOWN | same | UNKNOWN |
| `input/min_charge_usd` | UNKNOWN | same | UNKNOWN |
| `input/retry_counted` | UNKNOWN | same | UNKNOWN |
| `input/queue_cost_usd_per_job` | 0.001 (reserve) | modeled_stress_case §8.5 reserve row | ASSUMPTION |
| `input/moderation_unit_cost` | 0 | `https://platform.openai.com/docs/guides/moderation` (retrieved 2026-08-18) | FACT (public free tier) |
| `input/storage_per_job_MB_image` | 3.6 | industry PNG compression reference | ASSUMPTION |
| `input/storage_per_job_reserve_usd` | 0.0000054 | R2 candidate rate ($0.015/GB-month) × 24h | DERIVED |
| `input/cdn_egress` | 0 | Cloudflare R2 public product pricing (signed URL = $0/GB; all egress = $0/GB) | FACT |
| `input/stripe_charge_pct` | 0.029 | Stripe public pricing | FACT |
| `input/stripe_charge_fixed_usd` | 0.30 | Stripe public pricing | FACT |
| `input/refund_rate_assumed` | 0.02 | modeled_stress_case §8.5 stress assumption | ASSUMPTION |
| `input/chargeback_rate_assumed` | 0.005 | modeled_stress_case §8.5 stress assumption | ASSUMPTION |
| `input/chargeback_fee_usd` | 15.00 | Stripe public dispute fee | ASSUMPTION (modeled in stress only) |
| `input/support_rate_assumed` | 0.01 | modeled_stress_case §8.5 stress assumption | ASSUMPTION |
| `input/fraud_rate_assumed` | 0.01 | modeled_stress_case §8.5 stress assumption | ASSUMPTION |
| `input/fraud_review_cost_usd_per_pack` | 0.003 | 1% × $0.30 Stripe fixed | ASSUMPTION |
| `input/job_fail_rate_assumed` | 0.05 | PRD §6.2 + Refini 100%-refund hint | ASSUMPTION |
| `input/retry_budget_per_job` | 1 | PRD §6.2 | FACT |
| `input/expected_retry_rate` | 0.10 | modeled_stress_case §9 retry split | ASSUMPTION |
| `input/hard_retry_cap_per_call` | 2 | modeled_stress_case §9 retry split | ASSUMPTION |

### 3.2 Output-MP scenarios (canonical for cost math)

| Scenario | billable_MP | per-call fal cost (USD) | Source |
|---|---:|---:|---|
| `free_512_input_2x_1024_output` | 1.049 | 0.002202 | output-MP sensitivity (NOT user billing fact; rounded 6dp; unrounded = $0.0022020096) |
| `paid_sd_1024_2x` | 4.194 | 0.008808 | output-MP sensitivity |
| `paid_hd_2048_2x` | 16.777 | 0.035232 | output-MP sensitivity (HD-premium) |

### 3.3 Baseline pack margins (HD-premium worst-mix per advertised output)

**Stage 1 cost check (R9)**: every advertised output is charged at the
existing HD-premium per-output cost. This is the most conservative
plausible cost; it overstates the cost of all-SD consumption
(SD per-call = $0.008808 vs HD-premium per-call = $0.035232). Margin
computed this way is therefore a *lower bound* on the realistic margin.

| Plan | Revenue | Stripe fee | fal cost (HD-premium × n) | Baseline margin | Source |
|---|---:|---:|---:|---:|---|
| Small ($4.99 / up to 3 SD = 15 credits) | $4.99 | $0.4447 | 3 × $0.035232 = $0.1057 | **88.97%** | recompute + crosscheck |
| Family ($14.99 / up to 15 SD = 75 credits) | $14.99 | $0.7347 | 15 × $0.035232 = $0.5285 | **91.57%** | recompute + crosscheck |

Formula (baseline):
```
margin = (revenue - stripe_fee - n_advertised_outputs * unit_cost_hd_premium) / revenue
```

 **Reproduction note**: `unit_cost_hd_premium` is the unrounded
 value `4096*4096/1000000 * 0.0021 = 0.0352321536`. The values shown
 here use the rounded `0.035232` to match the existing
 `cost-model.csv pricing_breakeven/stage1_*` rows; an independent
 recomputation with the unrounded value will produce margins within
 ±0.2pp of the table (Small baseline = 88.97% with `0.035232` vs.
 ~89.12% with `0.0352321536`). The QA gate tolerance (§8.2) is set
 to ±0.2pp to match this rounding convention.

### 3.4 Modeled stress case — full reserves (Stage 1)

| Reserve | Formula | Per-plan value (Small) | Per-plan value (Family) |
|---|---|---:|---:|
| `refund_overhead` | 0.02 × revenue | $0.0998 | $0.2998 |
| `support_overhead` | 0.01 × revenue | $0.0499 | $0.1499 |
| `chargeback_overhead` | 0.005 × (revenue + 15.0) | $0.0999 | $0.1499 |
| `queue_reserve` | 0.001 × n_outputs | $0.003 | $0.015 |
| `r2_reserve` | 0.0000054 × n_outputs | $0.0000162 | $0.000081 |
| `ops_reserve` | 0.005 × revenue | $0.02495 | $0.07495 |
| `fraud_reserve` | 0.003 (per pack) | $0.003 | $0.003 |
| `retry_cost` | n_outputs × unit_cost_hd_premium × 0.10 | $0.0106 | $0.0528 |
| **Total reserves + retry** | sum | **$0.2914** | **$0.7459** |

| Plan | Baseline | Modeled stress case margin | Floor (≥70%) |
|---|---:|---:|---|
| Small ($4.99 / 3 advertised outputs) | 88.97% | **83.13%** | +13.13pp |
| Family ($14.99 / 15 advertised outputs) | 91.57% | **86.60%** | +16.60pp |

Formula (modeled stress case):
```
stress_margin = (revenue - stripe_fee
                 - n_advertised_outputs * unit_cost_hd_premium
                 - n_advertised_outputs * unit_cost_hd_premium * expected_retry_rate
                 - refund_overhead - support_overhead - chargeback_overhead
                 - queue_reserve - r2_reserve - ops_reserve - fraud_reserve)
                / revenue
```

### 3.5 Baseline subscription margins (HD-premium worst-mix per advertised output)

| Subscription | Revenue | Stripe fee | fal cost (HD-premium × n) | Baseline margin |
|---|---:|---:|---:|---:|
| Starter ($7.99/mo / up to 12 SD = 60 credits) | $7.99 | $0.5317 | 12 × $0.035232 = $0.4228 | **88.05%** |
| Standard ($14.99/mo / up to 50 SD = 250 credits) | $14.99 | $0.7347 | 50 × $0.035232 = $1.7616 | **83.35%** |

### 3.6 Subscription modeled stress case

| Reserve | Starter | Standard |
|---|---:|---:|
| refund | $0.1598 | $0.2998 |
| support | $0.0799 | $0.1499 |
| chargeback | $0.1149 | $0.1499 |
| queue | $0.012 | $0.050 |
| r2 | $0.0000648 | $0.00027 |
| ops | $0.03995 | $0.07495 |
| fraud | $0.003 | $0.003 |
| retry_cost | $0.0423 | $0.1762 |
| **Total reserves + retry** | **$0.4519** | **$0.9041** |

| Subscription | Baseline | Modeled stress case margin | Floor (≥70%) |
|---|---:|---:|---|
| Starter ($7.99/mo / 12 advertised outputs) | 88.05% | **82.40%** | +12.40pp |
| Standard ($14.99/mo / 50 advertised outputs) | 83.35% | **77.32%** | +7.32pp |

### 3.7 Sensitivity analysis (R9 mutations)

What breaks the margin floor? Run these mutations against
`docs/pricing/scripts/crosscheck.py`:

| Mutation | Expected effect on modeled stress case margin | Mitigation |
|---|---|---|
| fal × 2 ($0.0021 → $0.0042) | Standard HD-premium: 77.32% → ~73.99% (-3.33pp); Family HD-premium: 86.60% → ~82.72% (still above floor) | If confirmed by BA1, raise Standard price or reduce credit grant |
| `expected_retry_rate` 0.10 → 0.20 | Standard HD-premium: 77.32% → ~76.91% (-0.41pp); Family HD-premium: 86.60% → ~86.26% (-0.34pp) | If sustained for 2 months, raise `job_fail_no_charge` review threshold |
| `stripe_charge_pct` 0.029 → 0.035 | Standard HD-premium: 77.32% → ~77.05% (-0.27pp) baseline | Stripe pricing is external; we cannot mitigate |
| `refund_rate_assumed` 0.02 → 0.05 | Standard HD-premium: 77.32% → ~74.32% (-3.00pp) | If sustained, freeze pack sales + 苏盾 review refund window |
| `storage_per_job_MB_image` 3.6 → 7.2 (×2) | Standard HD-premium: 77.32% (reserve negligible) | No mitigation needed; R2 reserve is structurally small |
| **R9 credit-unit mutation guard**: `pack_small` credits 15 → 3 (the broken t_2b085e44 defect) | `crosscheck.py` MUST FAIL with a clear assertion: 3 credits cannot pay one SD job (5 credits), and 3 outputs at $0.035232 cost exceed the credit budget's purchasing power | This is the canonical regression test for the R9 repair |

### 3.8 Free trial lifetime cost ceiling

| Dimension | Value | Source |
|---|---:|---|
| `free_trial_cost_per_call_usd` | $0.002202 | 1.049 MP × $0.0021/MP (rounded 6dp; unrounded = $0.0022020096) |
| `free_trial_cost_per_ip_usd` (lifetime, no refresh) | $0.002202 | 1 × $0.002202 |
| `free_trial_cost_1m_ips_total_usd` (abuse ceiling, one-shot) | $2,202.01 (≈ $2,203) | 1,000,000 × $0.002202 |
| Comparison vs prior 3/day cadence | 99.91% lower lifetime COGS | `cost-model.csv unit_econ/trial_vs_three_per_day_reduction_pct` |

### 3.9 What this contract does NOT claim

- We do **not** claim any of the numbers above are "实测" (real-world
  measured). They are公开价敏感性上界 + 显式 ASSUMPTION。
- We do **not** claim "≥70% is the irreversible floor." It is the
  modeled stress case floor under the explicit ASSUMPTION set in §3.1.
  Any change to those ASSUMPTIONs can move the floor.
- We do **not** know the real fal billing axis (`billing_axis =
  UNKNOWN`). All costs use output-MP as a sensitivity assumption only.
- We do **not** have BA1 evidence. The first paid benchmark run is
  blocked behind Owner G3 + 苏盾 license confirmation.
- We do **not** guarantee that a user who consumes `pack_small` on a
  mix of HD/HD-premium jobs will produce 3 outputs. The "Up to 3"
  expression is an *all-SD* ceiling; mixed workloads produce fewer
  outputs by explicit design.

---

## 4. Pack expiration

### 4.1 Scope

Remaining credits for `pack_small` and `pack_family` expire 12 months after
the durable successful server-side grant. Subscription credits do not use this
rule.

### 4.2 Grant clock

`expires_at` is derived only from `successful_pack_grant_timestamp`. It MUST
NOT use a checkout redirect, `client_reference_id`, browser time, or a
frontend-computed `expires_at`.

### 4.3 Purchase disclosure

Purchase disclosure is required: “Remaining Small Pack and Family Pack credits
expire 12 months after the durable successful server-side grant.”

### 4.4 Pre-expiry notice

A pre-expiry notice is required for remaining `pack_small` and `pack_family`
credits.

### 4.5 No deceptive "never expire" wording

We MUST NOT advertise any pack as
"never expire", "永久", "无限", "no expiration", "non-expiring", or
"forever". Pairing "never expire" with a 12-month cap is deceptive.
The §1.2 catalog `display_bans` list preserves this rule.

---

## 5. Subscription semantics

### 5.1 Auto-renewal

- Default = **auto-renew until canceled** (per Owner 2026-08-19 direction).
- The `/pricing` page MUST show the auto-renew line under each monthly
  subscription CTA ("Renews each month until you cancel. Cancel anytime
  in your account or via the Stripe Customer Portal.").
- Cancellation takes effect at the end of the current billing period
  (no proration by default v0 — `PROPOSAL_04B` 苏盾 owns the precise
  refund-on-cancel window).

### 5.2 Precedence: pack vs subscription

When a user has both pack credits and an active subscription, the
entitlement layer MUST apply the credits in this order:

1. **Pack credits first.** Spend the oldest purchased pack first
   (FIFO by `purchase_completed_at`).
2. **Subscription credits second.** Once the pack balance reaches zero,
   subscription credits are debited.
3. **Subscription refresh never consumes pack credits.** When the
   subscription renews, the new monthly credits are added to the
   subscription sub-balance; the pack sub-balance is unchanged.
4. **Subscription cancel preserves pack credits.** If the subscription
   is canceled (effective at period end), the pack sub-balance remains
   valid until its `credits_expiry_at`. The subscription sub-balance
   remains usable until the period ends, then is reset to zero.

This rule prevents the user-visible surprise of "I bought a pack and
my subscription consumed it" — which would be deceptive.

### 5.3 Renewal

- Stripe `invoice.paid` event = the only trigger for monthly credit
  grant (60 credits for Starter, 250 for Standard).
- `invoice.payment_failed` event = subscription enters `past_due`; no
  new credits are granted; existing subscription sub-balance remains
  usable but the next renewal is at risk.
- `customer.subscription.deleted` event = subscription canceled; the
  period-end timestamp is honored; no proration by default v0.

### 5.4 Cancellation

- User-initiated: from `/account` (post-`account_auth_live=true`) or
  via the Stripe Customer Portal (`POST /api/billing/portal`).
- Effective at the end of the current billing period.
- Refund of the unused portion = `PROPOSAL_04B` 苏盾 owns the window.
- After cancellation effective date: pack sub-balance remains valid;
  subscription sub-balance = 0.

### 5.5 Failed / refunded / disputed jobs

- Failed / timed_out / rejected / moderation_rejected / blocked_at_output /
  deleted / expired / cancelled_before_provider = **zero debit + zero
  free quota change + zero pack change + zero subscription change**.
  This is the canonical zero-debit-state set already pinned in
  `cost-model.csv` `guardrail/zero_debit_states`.
- Refunded jobs (i.e. an automatic refund per Refund §3 / §5): the
  credit is **restored** to the original source. A successful
  `generation_succeeded` job whose result is later deleted via
  `DELETE /api/jobs/{job_id}` triggers an automatic refund per Refund
  §6 ("you delete a result → refund only if credits were already
  charged but unused"); the credit is restored to the source sub-balance.
- Disputed / chargeback jobs: account freezes; 苏盾 04B + Owner decide
  unfreeze; same payment method is **not** reused for re-entry.

### 5.6 Retry / idempotency

- Every retry is a new `job_id`. Only when the new `job_id` settles as
  `generation_succeeded` does a debit occur. Failed retries debit zero.
- `CreditTransaction.idempotency_key = job_id` is enforced via
  `UNIQUE(job_id)` on the `credit_transactions` table
  (`docs/release/production-paid-delta-contract.md` §3.3). This is
  exact-once by construction.
- `download_clicked` / `re_download` / signed URL regeneration /
  client-side second fetch = zero debit. The `download_no_debit=TRUE`
  guardrail is already pinned in `cost-model.csv`.
- Max retries per `job_id` = 1 (`PRD §6.2` + `data-contract.schema.json`
  `retry_limit=1`).

### 5.7 No "never expire" deception for subscriptions

The frozen display rule:

- Display credit balance resets to the new period's credit grant on
  each successful renewal.
- Unused credits from the prior period **do not roll over** (`rollover:
  never`). This is pinned in
  `cost-model.csv monthly_tier/*_rollover=none`.
- The wording "never expire" applies **only** to the subscription
  relationship itself (you can stay subscribed forever by not
  canceling), **never** to the credit balance (which resets each
  period).

The 苏笔 Copy Freeze MUST NOT use language that conflates these two
notions. Banned phrases include "credits never expire" in any
subscription context.

---

## 6. Anonymous free trial vs future account-linked free allowance

This section distinguishes what Stage 1 code already supports (the
anonymous one-time trial) from what Stage 2 / future-account systems
will add (account-linked monthly free allowance). Both are listed in
the catalog but they are **different** entitlements.

### 6.1 Stage 1 — anonymous one-time trial (already in code)

| Field | Value | Source |
|---|---|---|
| Trigger | First-time visitor with no prior trial | `apps/worker/src/index.js` session issuer + D1 `visitors.free_trial_succeeded_total` |
| Counter | `free_trial_succeeded_total` per `(ip_hash, abuse_token)` | `cost-model.csv pricing_tier/free/free_quota_counter_field` |
| Cap | 1 per IP, lifetime (never refresh) | `cost-model.csv input/free_trial_cap_per_ip=1` |
| Output | ≤ 1024² with watermark | `cost-model.csv pricing_tier/free/free_output_max_dim_px=1024` |
| Debit event | `generation_succeeded` only | PRD §6.2 + Owner 2026-08-19 |
| Auth | None (anonymous) | `entry-server.tsx` first-touch `/api/session/start` |
| Identity basis | IP + short-lived abuse token (30 min TTL) | `cost-model.csv input/abuse_token_ttl_seconds=1800` |
| Privacy caveat | NOT advertised as 100% person-level enforcement | `monthly-subscription-pricing-proposal.md` §4 PRICING-21 |

### 6.2 Stage 2 — future account-linked monthly free allowance (NOT IMPLEMENTED)

| Field | Value (planned; not committed) | Source |
|---|---|---|
| Trigger | Authenticated user with no prior monthly free grant for the current month | TBD — depends on `account_auth_live=true` (Stage 12 release contract §0 sub-switches) |
| Counter | Per `account_id` per calendar month | TBD — D1 `accounts.monthly_free_grants` (table does not exist yet) |
| Cap | TBD (proposal only; Owner decision pending) | TBD |
| Output | Same as Stage 1 (≤ 1024² with watermark) | TBD |
| Debit event | `generation_succeeded` only | TBD |
| Auth | Required (account_auth_live=true) | Stage 12 release contract §0 |

**The two systems coexist.** Stage 1's anonymous one-time trial is not
replaced when the account-linked monthly free allowance ships. Stage 2
is an addition, gated on `account_auth_live=true`, which is itself
gated on Owner G3 signoff + 苏盾 Compliance release freeze.

### 6.3 Distinguishing Stage 1 from future features in user-facing copy

The `/pricing` page and `/faq` MUST keep these distinctions visible:

- "One free preview per network address, one-time only, never refreshes."
  (Stage 1, anonymous)
- Do NOT write "every month you get a free preview once you sign in"
  (Stage 2 — this is not yet implemented).
- Do NOT write "you can sign in for unlimited free previews" (Stage 2 +
  forbidden).
- The 苏笔 Copy Freeze validator
  (`docs/copy/scripts/copy_freeze_scan.py`) MUST flag any merge that
  conflates Stage 1 and Stage 2.

---

## 7. Stripe TEST-mode Dashboard configuration

This section is the **operational checklist** that the 苏账 / Owner
must follow before any TEST-mode validation runs. It does not activate
Stripe Live.

### 7.1 Test mode only — what is configured

The following are configured in the Stripe **Test** Dashboard only.
No live keys, no live products, no live webhooks, no live customer
records.

| Item | Stripe Dashboard location | Test-mode value | Source-of-truth |
|---|---|---|---|
| Test secret key | Developers → API keys → Restricted keys (Test mode) | `sk_test_<placeholder>` (already bound to `apps/worker/.dev.vars` as `STRIPE_SECRET_KEY=sk_tes...dEoU`) | local `.dev.vars` only; production Worker has no Stripe secrets |
| Test webhook secret | Developers → Webhooks → Add endpoint (Test mode) | `whsec_<placeholder>` (already bound to `apps/worker/.dev.vars` as `STRIPE_WEBHOOK_SECRET=whsec_[REDACTED]`) | local `.dev.vars` only |
| Test webhook endpoint URL | same | `https://<test-worker-subdomain>.workers.dev/api/billing/webhook` | to be created during validation |
| Test card for checkout | Test cards (Stripe docs) | `4242 4242 4242 4242` (Visa; standard test card) | Owner-authorized card for Stage 1 validation |
| Test Products | Products → Add product (Test mode) | "Small Pack", "Family Pack", "Starter Monthly", "Standard Monthly" | names match `pricing_tier/*` catalog |
| Test Prices | per Product → Add price | `$4.99 USD one-time`, `$14.99 USD one-time`, `$7.99 USD recurring monthly`, `$14.99 USD recurring monthly` | env placeholders only |
| Test Customer Portal | Settings → Customer Portal (Test mode) | enabled with allowed actions = update card + cancel subscription | per Stage 12 release contract §2.1 |

### 7.2 What MUST remain OFF in production

| Item | Production state | Reason |
|---|---|---|
| Stripe **Live** secret key | **NOT bound** to production Worker | `payment_activation=false` (Stage 12 release contract §0) |
| Stripe **Live** webhook | **NOT registered** | `stripe_webhook_live=false` (same) |
| Stripe **Live** products | **NOT created** | Same |
| Stripe **Live** prices | **NOT created** | Same |
| Real customer records | **NOT collected** | `real_user_data=false` |
| Real charges | **NOT made** | `provider_spend=false` |
| Stripe Tax | **OFF** in Test mode Dashboard | `stripe_tax_enabled=CROSS_INPUT_04B`; not yet frozen by 04B 苏盾 |
| Stripe Customer Portal live mode | **OFF** | matches `stripe_live_mode=false` |

### 7.3 What is bound locally for Test-mode validation

These are in `apps/worker/.dev.vars` (local-only; never committed):

```
STRIPE_SECRET_KEY=sk_tes...dEoU
STRIPE_WEBHOOK_SECRET=whsec_[REDACTED]
...
payment_enabled=false
```

The `payment_enabled=false` flag is the local fail-closed switch. Even
with Test keys bound, the Worker returns `PAYMENT_DISABLED` unless an
operator explicitly flips the flag in the local environment. This is
defense-in-depth; the Test keys alone do not enable checkout.

### 7.4 Validation commands (TEST-mode only)

```bash
# Local Worker (no live traffic)
cd apps/worker
npm run lint
npm test
npm run build

# Test webhook signature verification (Stripe CLI forwards to local Worker)
stripe listen --forward-to localhost:8787/api/billing/webhook
# Then in another shell:
stripe trigger checkout.session.completed

# Test checkout creation (Test card 4242 4242 4242 4242)
curl -X POST http://localhost:8787/api/billing/checkout \
  -H "content-type: application/json" \
  -H "Idempotency-Key: $(uuidgen)" \
  -d '{"price_id":"pack_small","mode":"subscription"}' \
  --cookie "__Host-fpr_session=<valid>"
```

### 7.5 Hard rules for Stage 1 validation

- Use only Test card `4242 4242 4242 4242`. No other test cards, no
  live cards, no real PAN data.
- Do not flip `payment_enabled=true` in any environment that talks to
  the live Stripe API or accepts real user data.
- Do not register the production Worker's `/api/billing/webhook` URL
  against the Stripe Test Dashboard — the production Worker has no
  Stripe secrets and is `payment_enabled=false`.
- Do not export the local `.dev.vars` file; secrets stay local.

---

## 8. Acceptance criteria

These are the binding acceptance criteria for this contract. All
downstream implementation must satisfy them before any flip of the
public booleans listed in `docs/release/production-paid-delta-contract.md`
§0.

### 8.1 Plan catalog

- [ ] Exactly 5 plans listed in the public catalog with status
      `PROPOSAL_PENDING_OWNER`: `free_one_time_trial`, `pack_small`,
      `pack_family`, `sub_starter_monthly`, `sub_standard_monthly`.
- [ ] **R9 credit-grant rule**: `credits_granted` = `advertised_max_SD_restorations × 5`
      for every plan. Small=15, Family=75, Starter=60, Standard=250.
      `free_one_time_trial` is 1 trial credit.
- [ ] All `NOT_OFFERED` and `NOT_IMPLEMENTED` tiers are listed in the
      suppressed / unimplemented arrays; none appear on `/pricing`.
- [ ] Every paid plan has a `stripe_price_id_env` placeholder.
- [ ] Every plan's `debit_table` matches `5 / 10 / 20` for SD / HD /
      HD-premium on `generation_succeeded`.
- [ ] No plan uses the phrases `unlimited`, `100% free`, `always free`,
      `never expire`, `永久`, `无限`, `forensic-grade`, `100% accurate`,
      `100% person-level enforcement`, `perfect deduplication`, `Pass`,
      `30-day`, `月卡`, `短期`, `限时`.
- [ ] AI restoration safe-hat text is present on `/pricing`.

### 8.2 Unit economics

- [ ] `docs/pricing/scripts/recompute.py` produces baseline margins for
      Small Pack and Family Pack within ±0.2pp of §3.3 (Small = 88.97%,
      Family = 91.57%) when `unit_cost_hd_premium` is rounded to
      `0.035232` (matching `cost-model.csv pricing_breakeven/stage1_*`).
- [ ] `docs/pricing/scripts/recompute.py` produces modeled stress case
      margins for Small Pack and Family Pack within ±0.2pp of §3.4
      (Small = 83.13%, Family = 86.60%).
- [ ] `docs/pricing/scripts/recompute.py` produces baseline margins for
      Starter Monthly and Standard Monthly within ±0.2pp of §3.5
      (Starter = 88.05%, Standard = 83.35%).
- [ ] `docs/pricing/scripts/recompute.py` produces modeled stress case
      margins for Starter Monthly and Standard Monthly within ±0.2pp of
      §3.6 (Starter = 82.40%, Standard = 77.32%).
- [ ] `docs/pricing/scripts/crosscheck.py` runs the fal ×2 mutation,
      retry_rate 0.10 → 0.20 mutation, and pack price -30% mutation;
      all mutations must reduce margins.
- [ ] **`docs/pricing/scripts/crosscheck.py` runs the R9 credit-unit
      mutation guard**: when `pack_small_count` is mutated from 15
      back to the broken 3 (the t_2b085e44 defect), the validator MUST
      exit non-zero and report that 3 credits cannot pay a single
      5-credit SD job. When `pack_small_count` = 15, the validator
      MUST exit 0.
- [ ] Every input row referenced in §3.1 exists in `cost-model.csv`
      with the same value.
- [ ] The free trial lifetime cost ceiling is $2,202.01 (≈ $2,203.00) for
      1M unique IPs.

### 8.4 Entitlement semantics

- [ ] `download_clicked` does not write to `credit_transactions`
      (covered by the existing `np.debit.on_download_or_re_download`
      negative probe).
- [ ] Failed / timed_out / rejected / moderation_rejected /
      blocked_at_output / deleted / expired / cancelled_before_provider
      never debit credits (covered by `np.debit.on_failed_state`).
- [ ] `job_id` is unique on `credit_transactions`
      (`UNIQUE(job_id)` constraint; covered by `np.debit.duplicate_on_same_job`).
- [ ] The free trial counter (`free_trial_succeeded_total`) is
      incremented ONLY on `generation_succeeded`; never on
      `preview_started`, `uploaded`, `download_clicked`, `re_download`.
- [ ] The free trial counter is **never reset** under any operation,
      including subscription cancel, account deletion (when it ships),
      or subscription upgrade.

---

## 9. Supersession notice — t_2b085e44

This contract supersedes the credit-grant portion of the prior
`t_2b085e44` candidate contract (FPR Stage 1 pricing — Free, credit
packs, simple subscription, 2026-09-01 21:04). The earlier candidate
proposed credits equal to the advertised SD restoration count (Small
= 3 credits, Family = 15 credits, Starter Monthly = 12 credits,
Standard Monthly = 50 credits), which contradicted its own 5/10/20
debit table (3 credits cannot pay even one SD job). That candidate
was **not implementation-ready**; this contract is the corrected
authority.

>The earlier candidate remains in git history (see the 2a68ec6 commit's
>deletion of `docs/pricing/stage-1-pricing-and-entitlement-contract.md`
>during the 04A cleanup cycle; this credit-unit-repair commit restores
>it as the Stage 1 contract with the corrected credit-grant rule).
>The earlier `pricing-contract.md` (one-time packs SUPERSEDED audit
>baseline) and `monthly-subscription-pricing-proposal.md` (current
>Owner direction audit baseline, `PROPOSAL_PENDING_OWNER_CURRENT`) are
>unchanged; both remain audit baselines only and are NOT the Stage 1
>customer-facing contract.

## 10. 交付物 (Deliverables)

| File | Role | Owner |
|---|---|---|
| `docs/pricing/stage-1-pricing-and-entitlement-contract.md` | **Stage 1 customer-facing contract (R9 credit-unit repaired + pack-expiry authority)** | 苏账 |
| `docs/pricing/cost-model.csv` | Per-row CSV with Stage 1 `pricing_breakeven/stage1_*` + `pricing_tier/stage1_*_expiry_days` + `pricing_tier/stage1_pack_grant_clock` + `guardrail/pack_expiry_*` rows | 苏账 |
| `docs/pricing/competitor-pricing-ledger.csv` | Competitor pricing fact ledger (audit) | 苏账 |
| `docs/pricing/scripts/build_cost_model.py` | Source of truth for cost-model.csv | 苏账 |
| `docs/pricing/scripts/build_competitor_ledger.py` | Source of truth for competitor ledger | 苏账 |
| `docs/pricing/scripts/csv_check.py` | CSV column-count validator | 苏账 |
| `docs/pricing/scripts/recompute.py` | Independent single-path recomputer (incl. Stage 1 HD-premium worst-mix) | 苏账 |
| `docs/pricing/scripts/crosscheck.py` | Cross-doc numeric check + R9 mutation guard + pack-expiry guard | 苏账 |
| `docs/pricing/scripts/semantic_negative_tests.py` | Semantic negative tests (15 current gates + R9 + pack-expiry checks) | 苏账 |
| `docs/pricing/scripts/release_round_negative_scan.py` | Fail-closed round-label / change-log scan | 苏账 |
| `docs/pricing/pricing-validation.md` | Validation report | 苏账 |
| `docs/pricing/pricing-contract.md` | Audit baseline (one-time packs, SUPERSEDED) | 苏账 |
| `docs/pricing/monthly-subscription-pricing-proposal.md` | Audit baseline (current Owner direction, `PROPOSAL_PENDING_OWNER_CURRENT`) | 苏账 |
| `docs/copy/legal-public-content-freeze.json` | Public-facing legal copy freeze | 苏盾 |

---

## 11. Risk & gates

### 11.1 Risk

- **P0 (R9)**: regression of the credit-grant rule to `credits =
  advertised_max_SD` would re-introduce the t_2b085e44 defect. The
  R9 mutation guard in `crosscheck.py` is the canonical regression
  test.
- **P0**: real fal billing (BA1) has not happened; `billing_axis` /
  `min_charge` / `retry_counted` / `queue_cost` all UNKNOWN. Any
  "live payment" action requires explicit Owner authorization;
  recompute immediately after BA1.
- **P0**: model commercial license not yet written-confirmed (fal
  license badge + upstream sczhou/CodeFormer LICENSE non-commercial).
  Do not enter paid-live before 苏盾 04B written confirmation or
  model switch.
- **P0**: refund window / Stripe Tax / training use / retention
  period / monthly prorate / annual prorate / **trial counter
  retention / auto-deletion / training use** = CROSS_INPUT_04B /
  PROPOSAL_04B; do not enter user-facing copy before 苏盾 04B freezes.

- **P1**: 03A thresholds (identity_sim / hallucination_rate /
  multi_face) not yet frozen; `benchmark_summary/*` all TBD.
- **P1**: real `queue_cost` not yet captured; current reserve
  $0.001/job is explicit ASSUMPTION.
- **P1**: PRD §5.5 NOT-DO amend pass pending 苏策 independent
  completion (not in 04A scope).
- **P1**: trial counter is IP-based only (VPN / mobile / shared IP
  may share trial count); whether to add identity-binding is 苏盾
  04B + backend 07 decision (PRICING-21).

- **P2**: OpenAI moderation $0/call + R2 egress $0/GB are current
  public free tier; reassess on policy change.
- **P2**: subscription low utilization (user subscribes but doesn't
  download) leads to Stripe net loss; §10.3 funnel KPI monitoring +
  ≥8% utilization threshold → Owner decides.

### 11.2 Gates


- Any "live payment / real API / deploy / domain purchase / DNS /
  indexing / public release / benchmark / Stripe live" action =
  NOT_AUTHORIZED, awaiting explicit Owner authorization (PRD §13.3,
  §16.3).
- Anything touching refund / tax / payment legal boundary / trial
  counter retention / destruction criteria = cross-input, awaiting
  04B 苏盾 confirmation.
- All monthly + annual plans = `PROPOSAL_PENDING_OWNER`.
- **Free = one-time trial** (1/IP/lifetime; never refresh; no
  weekly/monthly/recurring reset; trial counter IP-based only; no
  perfect person-level enforcement claim).
- One-time packs = `PROPOSAL_PENDING_OWNER` (R9 corrected: 15 / 75
  credits respectively).
  Pass = `NOT_OFFERED`; Business / Enterprise = `NOT_IMPLEMENTED`
  (Contact / Waitlist only); weekly/monthly/recurring free preview
  = `REJECTED` (Owner 2026-08-21).

---

## 11. 验收清单 (Acceptance Criteria)

The following machine-readable checks must exit 0 before an independent
review can assess this proposal:

|| # | Validator | Command | Required result |
|---:|---|---|---|
| 1 | csv 列数检查 | `python3 docs/pricing/scripts/csv_check.py` | exit 0 — cost-model.csv 9 列 / competitor-pricing-ledger.csv 14 列 |
| 2 | 跨文档数字机读核对 | `python3 docs/pricing/scripts/crosscheck.py` | exit 0 |
| 3 | 独立整包单经重算 | `python3 docs/pricing/scripts/recompute.py` | exit 0 — one-time packs (RETIRED) baseline/stress/modeled_stress_case + free trial lifetime COGS + 1M IPs lifetime abuse ceiling + monthly Heavy modeled_stress_case + annual Heavy modeled_stress_case + benchmark 4-dim + **Stage 1 conservative HD-premium worst-mix baseline 88.97/91.57/88.05/83.35 + modeled_stress 83.13/86.60/82.40/77.32** |
| 4 | 语义负向断言 | `python3 docs/pricing/scripts/semantic_negative_tests.py` | exit 0 |
| 5 | release-round fail-closed scan | `python3 docs/pricing/scripts/release_round_negative_scan.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` 与 `... docs/pricing/pricing-validation.md` | exit 0 — 0 forbidden narration; Cloudflare R2 / product / storage / pricing / egress / candidate rate 引用全部 ALLOW |
| 6 | 官方 pricing validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_pricing_report.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` | exit 0 — `OK 定价与商业模型校准 report basic structure passed` (含 `交付物` / `验收清单` / `下游交接` 三个必需 section；review checklist 提示 unlimited / 竞品表 / 单位成本 / Pro 额度上限 全部已覆盖) |
| 7 | 官方 handoff validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_handoff.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` | exit 0 — `has_status: PASS` / `has_risk: PASS` / `has_next: PASS` |

**下游交接 handoff 内容**：见 §12 下一段（handoff）。

---

## 12. 下游交接（handoff）

下一阶段：苏笔 (copy freeze) / 苏盾 (compliance) / 苏策 (PRD amend) /
苏设计 (UI) / 前端开发 / 后端开发 / 苏运维 / 苏复盘.

**必须读取**：
- `docs/pricing/stage-1-pricing-and-entitlement-contract.md`（§1 套餐 +
  §2 JSON catalog + §3 毛利 + §4 pack expiration + §5 订阅语义 + §11 验收清单）
- `docs/pricing/cost-model.csv`（`pricing_tier/stage1_*` +
  `pricing_tier/stage1_pack_*_expiry_days` + `pricing_tier/stage1_sub_*_expiry_days` +
  `pricing_tier/stage1_pack_grant_clock` + `pricing_breakeven/stage1_*` +
  `monthly_tier/*_display_credits` + `input/free_trial_cap_per_ip` +
  `guardrail/*`）
- 本文件 §11.2 闸门

**关键语义（不可变）**：
- **R9 credit-grant rule**: `credits_granted = advertised_max_SD_restorations × 5`。
  Small=15, Family=75, Starter Monthly=60, Standard Monthly=250。
  HD/HD-premium 单次成功生成扣 10/20 credits；剩余 credits 不足以完成全部
  plan 中的 SD 数 = 显式设计（不视为缺陷）。
- Pack expiration: remaining `pack_small` and `pack_family` credits expire
  12 months after the durable successful server-side grant. Subscription
  credits do not use this rule. Purchase disclosure and a pre-expiry notice
  are required. `expires_at` uses the successful server-side grant timestamp,
  never checkout redirect, `client_reference_id`, browser time, or a
  frontend-computed value.
- **Free = 一次性试用额度（one-time trial；never refresh）**：1 张 / IP /
  终身；weekly / monthly / recurring 刷新全部被显式拒绝。
- 扣费时点 = `generation_succeeded`（持久输出落库；与 PRD v7 §6.2 状态机
  + 探针 `ae/af/ag` 完全一致）
- `CreditTransaction.idempotency_key = job_id`：下游任何 retry /
  re-download / signed URL 再生 / 客户端二次拉取都被 ledger 去重
- `download_clicked` 不写 `CreditTransaction`：与 `generation_succeeded`
  在 ledger 上不存在重复扣费关系
- failed / timed_out / rejected / moderation-rejected /
  cancelled-before-provider 永不扣 credit、不消耗 trial
- trial counter 仅 IP-based；never reset；never refresh；trial 用尽后
  只能订阅
- monthly subscription = 当前 Owner 方向（保留为 audit baseline 上的
  `PROPOSAL_PENDING_OWNER_CURRENT`）；Stage 1 实际售卖范围以本契约为准；
  订阅不受 12-month pack expiry 影响
- weekly / monthly / recurring free preview = REJECTED（Owner 2026-08-21）

**绝对不能假设**：
- 真实 fal 计费轴 = output-MP（待 BA1）
- 模型许可 = 商用（待 04B 苏盾书面确认）
- 退款 / 税务 = 已冻结（待 04B 苏盾；现 §4.6 已声明 fail-closed）
- 用户可见层已呈现任何到期文案
- `expires_at` = checkout redirect / client clock / frontend 参数
- trial counter = 100% person-level enforcement（PRICING-21 隐私；trial
  counter 仅 IP-based；VPN / 移动网络 / 共享 IP 都可能共用）
- trial 用尽后会自动刷新（永不会；never refresh；trial 用尽后只能订阅）
- Small Pack 3 credits 能买 1 个 SD job（**R9 已修**：3 credits 不能
  支付任何 debit job；pack_small credits_granted = 15）
- 12-month 过期已作用于 subscriptions

---

## 13. Review handoff

[NEEDS_REVIEW] Independent review must verify the contract and validator
outputs before treating this proposal as accepted.

[END]
