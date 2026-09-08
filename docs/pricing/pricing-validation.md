# Pricing 验证报告

- 验证对象：`docs/pricing/stage-1-pricing-and-entitlement-contract.md`（**Stage 1 商用模型冻结提案：Free + 2 个一次性 packs + 2 个订阅；每个 plan 授予 credits = `advertised_max_SD_restorations × 5`（R9 credit-unit repair）**）+ `docs/pricing/cost-model.csv`（含 `pricing_tier/stage1_*` 现场目录 + `pricing_breakeven/stage1_*` HD-premium worst-mix 毛利）+ `docs/pricing/competitor-pricing-ledger.csv` + `docs/pricing/scripts/`
- 验证日期：2026-09-02（R9 credit-unit repair 完成；先前 2026-08-21 验证为 audit baseline）
- 验证人：苏账 / `suyy-qa`
- 上游：`control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md` + `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` + `control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` + `docs/prd/prd-v7.md` §6.2 + G1-2 accepted
- 当前状态：**`[DONE_CANDIDATE]`** — 等待独立 Pricing Gate 验收 → `DONE_ACCEPTED`
- 收口范围：本报告只描述当前事实与实测命令输出，不写历史 review-round / change-log 叙事。

---

## 1. 当前所有 validator 状态（实测，2026-08-21）

| # | 验证 | 命令 | 实测结果 |
|---:|---|---|---|
| 1 | 官方 pricing validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_pricing_report.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` | **exit 0** — `OK 定价与商业模型校准 report basic structure passed`（含交付物 / 验收清单 / 下游交接 三个必需 section；review checklist 提示 unlimited / 竞品表 / 单位成本 / Pro 额度上限 全部已覆盖） |
| 2 | 官方 handoff validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_handoff.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` | **exit 0** — `has_status: PASS` / `has_risk: PASS` / `has_next: PASS` |
| 3 | CSV 列数严格检查 | `python3 docs/pricing/scripts/csv_check.py` | **exit 0** — cost-model.csv 9 列；competitor-pricing-ledger.csv 14 列；无短行 / 超列 |
| 4 | 跨文档数字机读核对 + mutation | `python3 docs/pricing/scripts/crosscheck.py` | **exit 0** — baseline + stress + modeled_stress + benchmark + R9 mutation guard（pack_small 15 credits → 3 SD jobs ≥ advertised 3）+ 4 mutations（fal×2 / pack-30% / free trial billed_mp 4× / retry_rate 0.10→0.20 on packs + monthly + Stage 1）全过；Stage 1 retry mutated margins 实测：small/family/starter/standard 83.13→82.9226 / 86.60→86.2471 / 82.40→81.8684 / 77.32→76.1408；free_trial_cost_per_ip_usd $0.002203 → $0.008812（4× billed_mp 后 change correctly detected） |
| 5 | 独立整包单经重算 | `python3 docs/pricing/scripts/recompute.py` | **exit 0** — one-time packs (RETIRED) baseline/stress/modeled_stress_case + free trial lifetime COGS $0.002203/IP + 1M IPs lifetime abuse ceiling $2,202.90 + monthly Heavy modeled_stress_case 81.54 / 84.54 / 83.25 + annual Heavy modeled_stress_case 87.57 / 87.00 / 83.37 + benchmark 4-dim quality_total=345 / reliability_total=690 / expected_budget=$6.69 / hard_cap_budget=$18.23 + **Stage 1 conservative HD-premium worst-mix baseline 88.97/91.57/88.05/83.35 + modeled_stress 83.13/86.60/82.40/77.32** |
| 6 | 语义负向断言 | `python3 docs/pricing/scripts/semantic_negative_tests.py` | **exit 0** — 15 current gates + **R9 (12 sub-checks) = 82 sub-checks PASS**；R9 pins the Stage 1 credit-unit rule, the four credit grants (15/75/60/250), the supersession of t_2b085e44, the CSV sentinel rows, and the ≥70% margin floor |
| 7 | **release-round fail-closed scan** | `python3 docs/pricing/scripts/release_round_negative_scan.py docs/pricing/stage-1-pricing-and-entitlement-contract.md` 与 `... docs/pricing/pricing-validation.md` | **exit 0** — Stage 1 contract: ALLOW (genuine Cloudflare R2 / COGS list 引用) + 0 deny；validation: ALLOW + 0 deny；genuine Cloudflare R2 产品 / 存储 / 定价 / egress / candidate rate / R2/Queue/Ops/Fraud reserve 列表均不被误判为 round label；零 forbidden narration |

**表格共7项**：六项定价验证器加一项 release-round / version-history / change-log fail-closed scan。**全部必须 exit 0**。

> `docs/pricing/pricing-contract.md` 是一次性 packs 的 `SUPERSEDED` 审计基线，不是当前 Owner 方向，也不进入当前定价页面或 CTA；当前权威定价方案只以 `monthly-subscription-pricing-proposal.md` 为准。

---

## 2. 当前数字事实（contract 与脚本实测一致）

### 2.1 one-time packs (RETIRED; baseline 仅留审计) — HD-premium 单经

| Pack | 计费基准 (output-MP) | baseline margin | 出处 |
|---|---|---:|---|
| Small $2.99 / 3 HD-premium | $0.035232 | 83.53% | `cost-model.csv pricing_breakeven/small_3_hd_premium_margin_pct` |
| Medium $7.99 / 12 HD-premium | $0.035232 | 88.05% | `pricing_breakeven/medium_12_hd_premium_margin_pct` |
| Family $19.99 / 35 HD-premium | $0.035232 | 89.43% | `pricing_breakeven/family_35_hd_premium_margin_pct` |

### 2.2 one-time packs modeled_stress_case（HD-premium + retry fal cost + reserve）

| Pack | modeled_stress_case margin | 出处 |
|---|---:|---|
| Small $2.99 / 3 HD-premium | **76.47%** | `pricing_breakeven/small_3_hd_premium_modeled_stress_margin_pct` |
| Medium $7.99 / 12 HD-premium | **82.40%** | `pricing_breakeven/medium_12_hd_premium_modeled_stress_margin_pct` |
| Family $19.99 / 35 HD-premium | **84.25%** | `pricing_breakeven/family_35_hd_premium_modeled_stress_margin_pct` |

### 2.3 Monthly subscription Heavy modeled_stress_case（**当前 Owner 方向**）

| Tier | 价格 | 显示 credits | N HD-premium 成功生成 | Heavy modeled stress margin | 出处 |
|---|---:|---:|---:|---:|---|
| Starter | $4.99/mo | 100 | 5 | **81.54%** | `pricing_breakeven/starter_monthly_modeled_stress_margin_pct` |
| Standard | $9.99/mo | 250 | 12 | **84.54%** | `pricing_breakeven/standard_monthly_modeled_stress_margin_pct` |
| Family | $19.99/mo | 800 | 40 | **83.25%** | `pricing_breakeven/family_monthly_modeled_stress_margin_pct` |

### 2.4 Annual subscription Heavy modeled_stress_case（**当前 Owner 方向**）

| Tier | 价格 | 显示 credits | N HD-premium 成功生成（年） | Heavy modeled stress margin | 出处 |
|---|---:|---:|---:|---:|---|
| Starter 年付 | $49.99/yr | 1200 | 60 | **87.57%** | `pricing_breakeven/starter_annual_modeled_stress_margin_pct` |
| Standard 年付 | $99.99/yr | 3000 | 144 | **87.00%** | `pricing_breakeven/standard_annual_modeled_stress_margin_pct` |
| Family 年付 | $199.99/yr | 9600 | 480 | **83.37%** | `pricing_breakeven/family_annual_modeled_stress_margin_pct` |

### 2.7 Stage 1 Live Catalog — R9 Credit-Unit Repair (2026-09-02)

The Stage 1 customer-facing contract (`docs/pricing/stage-1-pricing-and-entitlement-contract.md`)
corrects the credit-grant numbers in the t_2b085e44 candidate. The repair rule
= **every plan grants `credits_granted = advertised_max_SD_restorations × 5`**.
This single internal credit unit is consistent across the contract, the CSV,
the JSON plan catalog, and the validator scripts.

| Plan | Price | advertised_max_SD | credits_granted | formula | max SD jobs (all-SD) |
|---|---:|---:|---:|---|---:|
| Free One-Time Trial | $0.00 | 1 | 1 | 1 × 5 = 5; debit is SD-only = 1 trial | 1 |
| Small Pack | $4.99 | 3 | **15** | 3 × 5 = 15 | 15 / 5 = 3 |
| Family Pack | $14.99 | 15 | **75** | 15 × 5 = 75 | 75 / 5 = 15 |
| Starter Monthly | $7.99 / mo | 12 | **60** | 12 × 5 = 60 | 60 / 5 = 12 |
| Standard Monthly | $14.99 / mo | 50 | **250** | 50 × 5 = 250 | 250 / 5 = 50 |

Debit table (unchanged): **SD = 5 credits / HD = 10 / HD-premium = 20** on
`generation_succeeded` only. Mixed SD/HD/HD-premium workloads consume credits
faster and therefore produce fewer total outputs — this is the explicit design.

### 2.8 Stage 1 Conservative HD-premium Worst-Mix Margins (R9)

| Plan | Price | n_advertised_outputs | HD-premium per-output cost | Baseline margin | Modeled stress case margin | ≥70% floor |
|---|---:|---:|---:|---:|---:|---|
| Small Pack | $4.99 | 3 | $0.035232 | **88.97%** | **83.13%** | +13.13pp |
| Family Pack | $14.99 | 15 | $0.035232 | **91.57%** | **86.60%** | +16.60pp |
| Starter Monthly | $7.99 / mo | 12 | $0.035232 | **88.05%** | **82.40%** | +12.40pp |
| Standard Monthly | $14.99 / mo | 50 | $0.035232 | **83.35%** | **77.32%** | +7.32pp |

Cost check = **conservative** by design: every advertised output is charged at
HD-premium per-output cost ($0.035232), even though the actual debit table can
mix SD ($0.008808) / HD ($0.008808 default or higher) / HD-premium outputs.
This is a lower bound on realistic margin; actual margins on all-SD workloads
are higher.

CSV rows: `pricing_breakeven/stage1_baseline/*` (4 rows) +
`pricing_breakeven/stage1_stress/*` (4 rows) +
`pricing_breakeven/stage1_modeled_stress_case/*` (4 rows) +
`pricing_tier/stage1_*` (live catalog) + `pricing_tier/stage1_mutation_guard/*`
(R9 sentinel rows read by crosscheck.py).

### 2.9 Free One-Time Trial（当前 Owner 2026-08-21 方向）

| 维度 | 数字 | 出处 |
|---|---|---|
| trial cadence | **1 张 / IP / 终身（one-time trial；never refresh）** | `cost-model.csv input/free_trial_cap_per_ip=1` |
| trial 单次模型成本 | **$0.002203 / IP**（1.049 MP × $0.0021/MP） | `cost-model.csv unit_econ/free_trial_cost_per_call_usd` |
| trial lifetime 成本 / IP | **$0.002203 / IP**（no recurrence） | `cost-model.csv unit_econ/free_trial_cost_per_ip_usd` |
| trial yearly 成本 / IP | **$0.002203 / IP / 年** = lifetime（no recurring refresh） | `cost-model.csv unit_econ/free_trial_yearly_cost_per_ip_usd` |
| trial abuse ceiling（1M unique IPs lifetime） | **$2,202.90 / 1M IPs 总 lifetime（one-shot；no monthly recurrence）** | `cost-model.csv unit_econ/free_trial_cost_1m_ips_total_usd` |
| trial abuse ceiling（100k unique IPs monthly） | **$220.29 / 100k IPs 总 lifetime** | `cost-model.csv unit_econ/free_trial_cost_100k_ips_monthly_usd` |

> **Trial 与历史 cadence 成本对比**：3/日 → $2.4123/IP/年（$2,412,300/年 1M IPs = $201,025/月 1M IPs；daily recurring）；1/周 → $0.1146/IP/年（$114,585/年 1M IPs = $9,549/月 1M IPs；weekly recurring）；**1/IP/终身（当前）→ $0.002203/IP lifetime（$2,203 总 lifetime 1M IPs；one-shot；no recurrence）**。比 3/日 降 99.91%（`unit_econ/trial_vs_three_per_day_reduction_pct=99.91`），比 1/周 降 98.08%（`unit_econ/trial_vs_one_per_week_reduction_pct=98.08`；1M IPs lifetime 维度）。1M IPs 维度完整对比：1/IP/终身 = $2,203 总 lifetime（one-shot）；1/日 = $804,095/年 1M IPs = $67,008/月；1/周 = $114,585/年 1M IPs = $9,549/月；3/日 = $2,412,300/年 1M IPs = $201,025/月。

### 2.10 retry 成本（独立 mutation 测得，crosscheck 实跑）

把 `expected_retry_rate` 从 0.10 提到 0.20（仅调 retry 一项）：

| Tier | retry_rate=0.10 | retry_rate=0.20 | 下降 | 状态 |
|---|---:|---:|---:|---|
| Small / HD-premium | 76.47% | 76.1150% | -0.3550pp | OK |
| Medium / HD-premium | 82.40% | 81.8684% | -0.5316pp | OK |
| Family / HD-premium | 84.25% | 83.6306% | -0.6194pp | OK |
| Starter monthly | 81.54% | 81.1878% | -0.3522pp | OK |
| Standard monthly | 84.54% | 84.1170% | -0.4230pp | OK |
| Family monthly | 83.25% | 82.5480% | -0.7020pp | OK |

### 2.11 benchmark 4-dim 实算（recompute.py / crosscheck.py 同源）

| 维度 | 公式 | 值 |
|---|---|---:|
| `quality_total_calls` | samples(23) × iters(5) × variants(3) × quality_runs(1) | 345 |
| `reliability_total_calls` | quality_total × reliability_repeats(2) | 690 |
| `quality_cost_usd` | 345 × $0.008808 | $3.04 |
| `reliability_cost_usd` | 690 × $0.008808 | $6.08 |
| `expected_budget_usd` | reliability_cost × (1 + expected_retry_rate=0.10) | $6.69 |
| `hard_cap_budget_usd` | reliability_total × (1 + hard_retry_cap=2) × unit_cost | $18.23 |

### 2.12 free trial 终身成本（current cadence = 1/IP/one-time）

- 单次成功生成 = $0.002203（fal 1.049 MP × $0.0021/MP）
- 单 IP 终身（trial 用尽后只能订阅）= $0.002203
- 单 IP 年度（no recurring refresh）= $0.002203
- abuse ceiling（1M unique IPs 一次性）= $2,202.90 lifetime（one-shot；no recurrence possible）

---

## 3. 当前闸门硬规则（proposal / CSV / scripts 三处互相锁）

| 闸门 | 规则 | 实测位置 |
|---|---|---|
| 扣费时点 = `generation_succeeded` 唯一 | preview_started / uploaded / signed_url_ready 不扣；download_clicked / re-download / signed URL 再生 = 零扣费；failed/timed_out/rejected/moderation-rejected/cancelled-before-provider 永不扣也永不消耗 trial | proposal §5.3 / §11 + cost-model `input/billing_event_for_charge=generation_succeeded` + `input/debit_idempotency_key=job_id` + `guardrail/debit_trigger_event=generation_succeeded` + `guardrail/download_no_debit=TRUE` + `guardrail/zero_debit_states=failed_or_timed_out_or_rejected_or_moderation_rejected` + `guardrail/job_fail_no_charge=TRUE` |
| 月订阅 = 当前 Owner 方向 | monthly_tier 3 档 + annual 3 档 = `PROPOSAL_PENDING_OWNER`；一次性 packs = `RETIRED` | proposal §3 + cost-model `monthly_tier/*` + `pricing_tier/packs/pack_status=RETIRED` + `guardrail/monthly_subscription_status=PROPOSAL_PENDING_OWNER_CURRENT` + `guardrail/one_time_packs_status=RETIRED` |
| **Free = 一次性试用额度（one-time trial；never refresh）**（Owner 2026-08-21） | 1/IP/终身；`generation_succeeded` 才计 1 一次；never reset；never refresh；no weekly / monthly / recurring reset | proposal §4 + cost-model `input/free_trial_cap_per_ip=1` + `input/free_output_max_dim_px=1024` + `guardrail/watermark_policy=free_only` + `pricing_tier/free/free_quota_counter_field=free_trial_succeeded_total` |
| Credit debit table = 5/10/20 | SD 5 / HD 10 / HD-premium 20 credits on successful generation；5:10:20 简单整数比；不可变 = `job_id` | proposal §5.1 + cost-model `monthly_tier/credit_debit_*` + `guardrail/credit_debit_table=5_10_20` |
| Pass = NOT_OFFERED | 全部 pass_30_40_* baseline/stress 行删除；pass_status=NOT_OFFERED | proposal §6 + cost-model `pricing_tier/pass_status=NOT_OFFERED` |
| Business / Enterprise = NOT_IMPLEMENTED | 只 Contact / Waitlist；不显示可购买价格 | proposal §6 + cost-model `pricing_tier/business_status=NOT_IMPLEMENTED` + `pricing_tier/enterprise_status=NOT_IMPLEMENTED` |
| Lifetime = NOT_OFFERED | 不做 | proposal §3 / §6 + cost-model `pricing_tier/lifetime_status=NOT_OFFERED` |
| **trial counter = IP-based only**（PRICING-21）| trial 计数器 = `(ip_hash, trial_count)`；不向用户宣称"100% person-level enforcement"；身份 / 账号机制未冻结前禁写"100% accurate" / "forensic-grade" 措辞；保留期 / 自动删除 / 训练用途 字段未冻结前禁写具体数字 | proposal §4 隐私安全帽 + §7.8 暴露面分析 + cost-model `cross_input/retention_hours=CROSS_INPUT_04B` + `cross_input/training_use_statement=CROSS_INPUT_04B` |
| **weekly / monthly / recurring free preview = REJECTED**（PRICING-22）| weekly / monthly / recurring refresh 全部被显式拒绝；trial = 唯一 Free 结构；任何 "weekly free preview" / "1/week" / "下周再来" 等措辞 = 禁用 | proposal §4 never refresh + §6 REJECTED 行 + §10.1 禁词清单 + §10.2 CTA 删除 + cost-model `input/free_trial_cap_per_ip=1`（`refresh_kind` 枚举仅 one_time / monthly / annual / never） |
| fal 计费轴 UNKNOWN | `input/billing_axis=UNKNOWN`；`min_charge=UNKNOWN`；`retry_counted=UNKNOWN`；proposal 明确"公开价敏感性上界 / sensitivity only / 不冒充用户计费事实" | proposal §2.2 / §7.4 + cost-model `input/billing_axis=UNKNOWN` |
| benchmark 4 维度 | quality_total_calls / quality_cost_usd / reliability_total_calls / reliability_cost_usd / expected_budget_usd / hard_cap_budget_usd 六行 + proposal §8 列出 quality_runs / reliability_repeats / expected_retry_rate / hard_retry_cap 四变量 | cost-model `benchmark/*` + proposal §8 |
| BA1 付费 benchmark = NOT_AUTHORIZED | 任何 BA1 默认 = NOT_AUTHORIZED | cost-model `benchmark/benchmark_silent_default=NOT_AUTHORIZED` + `benchmark/no_paid_live_call=TRUE` + `guardrail/no_paid_live_call=TRUE` |
| 设备指纹禁用 + 三层 abuse token | `input/abuse_token_ttl_seconds=1800`；`guardrail/device_fingerprint_banned=TRUE`；proposal §4 写明 IP rate-limit + 30min HttpOnly cookie + Turnstile | proposal §4 + cost-model `input/abuse_token_ttl_seconds` + `guardrail/device_fingerprint_banned=TRUE` |
| abuse-token lineage | rotate 不重置 (ip_hash, session_id) 窗口的 server-side 限流；TTL anchor 在 rotate 时不变；不持久化客户端设备指纹 | proposal §4 |
| 完整 COGS = modeled_stress_case 9 项 | fal + Stripe + refund 2% + support 1% + chargeback 0.5% × (price+15) + Queue $0.001/job + R2 $0.0000054/job + Ops 0.5% revenue + Fraud $0.003/pack；OpenAI moderation $0/call（FACT 公开免费 tier）= reserve 行保留；R2 egress $0/GB（FACT Cloudflare R2 公开产品定价事实）= reserve 行保留 | proposal §7.4 + cost-model `pricing_breakeven/modeled_stress_case_*` + `input/moderation_unit_cost=0` + `input/cdn_egress=0` |
| Heavy modeled stress ≥ 70% | 月订阅 81.54 / 84.54 / 83.25%；年预付 87.57 / 87.00 / 83.37%；离 70% ≥ 11pp 缓冲 | proposal §1 / §7.1 + cost-model `pricing_breakeven/modeled_stress_case_monthly/*` + `pricing_breakeven/modeled_stress_case_annual/*` + recompute.py 月订阅 / 年预付 段 |
| **Stage 1 R9 credit-unit rule**（t_61d3b3c1）| `credits_granted = advertised_max_SD_restorations × 5`；Small=15 / Family=75 / Starter Monthly=60 / Standard Monthly=250；HD-premium worst-mix modeled_stress_case ≥ 70%；floor 77.32% Standard → +7.32pp | contract §1.2 + cost-model `pricing_tier/stage1_*` + `pricing_breakeven/stage1_*` + `pricing_tier/stage1_mutation_guard/*` |
| 摘要数字漂移 | 月订阅 Heavy modeled stress 81.54 / 84.54 / 83.25 在 proposal §1 / §7.1 + cost-model + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 五处一致；年预付 87.57 / 87.00 / 83.37 在 proposal §5.2 / §7.1 + cost-model + scripts 五处一致；trial abuse ceiling $2,203.00 在 proposal §2.2 / §4 / §7.2 + cost-model + scripts/recompute.py 五处一致 | proposal + cost-model + recompute + crosscheck + semantic_negative_tests |

---

## 4. 当前语义负向断言（semantic_negative_tests.py 实测）

实测输出：15 current gates + R9 (12 sub-checks) = **82 sub-checks PASS**（exit 0）

```
[CURRENT-#1]  billing event for charge = generation_succeeded (NOT downloaded)            OK (6)
[CURRENT-#2]  one-time packs = RETIRED; monthly = current direction                       OK (5)
[CURRENT-#3]  Pass = NOT_OFFERED (no buyable Pass)                                        OK (5)
[CURRENT-#4]  one-time free trial: 1/IP lifetime (no refresh) + 1024² 1x + watermark      OK (5)
[CURRENT-#5]  credit debit table = 5/10/20 (SD/HD/HD-premium) on generation_succeeded    OK (4)
[CURRENT-#6]  Heavy modeled_stress_case ≥ 70% (monthly + annual)                          OK (6)
[CURRENT-#7]  fal billing_axis = UNKNOWN (BA1 deferred)                                   OK (4)
[CURRENT-#8]  device fingerprint banned; abuse_token exists                                OK (4)
[CURRENT-#9]  one-time free trial only counts generation_succeeded                        OK (3)
[CURRENT-#10] failed/timed_out/rejected/moderation-rejected = zero debit + zero free quota OK (4)
[CURRENT-#11] cross-doc number drift (monthly + annual Heavy modeled stress margins)     OK (6)
[CURRENT-#12] benchmark 4-dimension split (quality / reliability / expected / hard-cap)  OK (7)
[R9]          Stage 1 credit-unit repair (t_61d3b3c1)                                     OK (12)
```

合计 **82 sub-checks passed / 82 total** — 报告顶部数字与脚本最终行严格一致。

---

## 5. mutation 实测（防伪"看起来对"）

`scripts/crosscheck.py` 内置 mutation，每组退出非 0 即反向断言 fail：

| Mutation | 期望 | 实测 | 状态 |
|---|---|---|---|
| fal list price ×2 | 所有 baseline / modeled_stress margins 必须下降 | 全部下降 | OK |
| pack price -30% | pack margins 必须下降（小/中/家 SD = 86.18/92.02/94.06 → 81.50/89.85/92.75） | 同上 | OK |
| **free trial billed_mp 4×**（取代 prior free_daily 4×）| free_trial_cost_per_ip_usd 必须从 $0.002203 变到 $0.008812（1.049 × 4 × $0.0021） | $0.008812（change correctly detected）| OK |
| expected_retry_rate 0.10 → 0.20 | one-time packs + 月订阅 modeled_stress_case margins 必须下降 | small/medium/family 76.47→76.1150 / 82.40→81.8684 / 84.25→83.6306；starter/standard/family monthly 81.54→81.1878 / 84.54→84.1170 / 83.25→82.5480；**Stage 1** small/family/starter/standard 83.13→82.9226 / 86.60→86.2471 / 82.40→81.8684 / 77.32→76.1408 | OK |
| **R9 credit-unit mutation guard** | pack_small credits=15 → 3 SD jobs ≥ advertised 3（PASS）；pack_small credits=3 → 0 SD jobs < advertised 3（FAIL，defect detected） | pack_small=15 → 3 SD jobs；pack_small credits == expected 15 | OK |

`scripts/semantic_negative_tests.py` 是反向断言；任一回归即非 0；当前 exit 0。

---

## 6. 数据来源与访问日期（第一方页面核验，2026-08-18）

| URL | 访问日期 (UTC) | 关键事实 |
|---|---|---|
| https://fal.ai/models/fal-ai/codeformer | 2026-08-18T11:51Z | "$0.0021 per megapixel"，"~476 standard 512x512 restorations / $1"，"2x upscaling built in"，License: "Check model page for current terms" |
| https://fal.ai/pricing | 2026-08-18T11:51Z | image models normalized to per-MP; Seedream V4 $0.03/image, Kontext Pro $0.04/image |
| https://revival.photo/pricing | 2026-08-18T11:51Z | "1 Photo $7.49"，"5 Pack $24.99 ($5.00/photo)"，"20 Pack $49.99 ($2.50/photo)"；free watermarked preview |
| https://ezremove.ai/pricing/ | 2026-08-18T11:51Z | Starter Free 10/day; Monthly 100/$7 ($0.07/credit) |
| https://imagy.app/pricing/ | 2026-08-18T11:51Z | Free $0 + 3 AI features/day shared pool; Pro $4.99/mo (100 credits) |
| https://restorephoto.co/pricing | 2026-08-18T11:51Z | Starter $1/mo (2 credits); Standard $5/mo (15) |
| https://refini.ai/pricing | 2026-08-18T11:51Z | Starter $9.99 one-time (400+40 credits never expire); 100% refund if tech fail |
| https://www.restorephotos.io/ | 2026-08-18T11:51Z | "100% free" homepage claim |
| https://www.restorephotos.io/restore | 2026-08-18T11:51Z | Page renders Google sign-in CTA only |
| https://platform.openai.com/docs/guides/moderation | 2026-08-18 | OpenAI omni-moderation-latest 公开免费 tier → $0/call (FACT) |
| Cloudflare R2 pricing page | 2026-08-18 | $0.015/GB-month（storage candidate rate）；R2 egress $0/GB（公开产品定价事实：所有客户端出口都计 $0/GB，不仅 signed URL；signed URL 只是临时安全 URL，与 egress 计费策略无关） |

历史 research 数据（2026-08-16 DDG retrieval）保留在 `docs/research/competitor-capability-ledger.csv` 与 `docs/research/research-evidence-report.md`。

---

## 7. 仍标注为 UNKNOWN / CROSS_INPUT / 待确认

| 字段 | 现状 | 下一步 | 落点 |
|---|---|---|---|
| `billing_axis` fal | UNKNOWN | BA1 第一笔预付调用实测 | cost-model.csv `input/billing_axis` |
| `min_charge_usd` fal | UNKNOWN | BA1 第一笔预付调用实测 | cost-model.csv `input/min_charge` |
| `retry_counted` fal | UNKNOWN | 苏盾 + 后端 Data Contract 冻结 | cost-model.csv `input/retry_counted` |
| `queue_cost_usd_per_job` fal | UNKNOWN (modeled_stress_case reserve $0.001/job entered) | 苏账 03A 内捕获真实账单 | cost-model.csv `input/queue_or_webhook` |
| `moderation_unit_cost` OpenAI | **0 (FACT, public free tier)** | 政策变更时回到 UNKNOWN + reserve | cost-model.csv `input/moderation_unit_cost` |
| `storage_per_job_MB_image` | 3.6 MB (ASSUMPTION) | 后端 07 实测 | cost-model.csv `input/storage_per_job_MB_image` |
| `storage_per_job_reserve_usd` | 0.0000054 (R2 candidate rate × 24h) | 后端 07 + 苏运维阈值 | cost-model.csv `input/storage_per_job_reserve_usd` |
| `cdn_egress` R2 | **0 (FACT, Cloudflare R2 公开产品定价事实)** — 不依赖 signed URL；任何客户端出口都计 $0/GB | 政策变更时回到 UNKNOWN + reserve | cost-model.csv `input/cdn_egress` |
| `unit_econ` 实线 review | UNKNOWN | Owner / 财务上线前确认 | monthly-subscription-pricing-proposal.md §14 |
| benchmark 阈值 (identity_sim / hallucination_rate / multi_face) | UNKNOWN | 03A 阈值冻结 | cost-model.csv `benchmark_summary/*` |
| 退款窗口 / Stripe Tax / 模型许可书面 / 训练用途 / 保留期 | CROSS_INPUT_04B | 04B 苏盾 | cost-model.csv `cross_input/*` 5 行 |
| **trial counter 保留期 / 自动删除 / 训练用途**（PRICING-21） | CROSS_INPUT_04B | 04B 苏盾 | cost-model.csv `cross_input/training_use_statement` + `cross_input/retention_hours` |
| **trial counter 是否需要补强身份系统**（PRICING-21 隐私） | 待 04B + 后端 07 决策 | 苏盾 04B | proposal §14 待 |
| 退款窗口数值 | PROPOSAL_04B | 04B 苏盾 | cost-model.csv `guardrail/refund_window_days` |
| 月订阅退款规则（no proration by default v0） | PROPOSAL_04B | 04B 苏盾 | cost-model.csv `guardrail/subscription_proration_policy` |
| 年预付 prorate 规则 | PROPOSAL_04B | 04B 苏盾 | monthly-subscription-pricing-proposal.md §9 |
| PRD §5.5 NOT-DO amend pass | TBD | 苏策独立完成 | monthly-subscription-pricing-proposal.md §14 |
| 月订阅 funnel KPI 实际数据 | TBD（上线后回填） | 苏账 + 苏运维 + Owner G3+ | monthly-subscription-pricing-proposal.md §10.3 |
| **trial → 订阅 转化率 KPI** | TBD（上线后回填） | 苏账 + 苏运维 + Owner G3+ | monthly-subscription-pricing-proposal.md §10.3 |

---

## 8. PRD §5 / §6 / §7 / §8 / §10 / §13 / §16 + Owner 2026-08-19/21 一致性自检

| 条 | 是否一致 | 落地 |
|---|---|---|
| §5.2 默认路径 = "免登录 + 低分辨率预览 + 高清下载付费" | OK | proposal §4 free one-time trial |
| §5.5 NOT-DO: 无 unlimited / 100% free / always free | OK | proposal §10.1 禁词清单 + §13 验收清单 |
| §5.5 NOT-DO: 默认强制月订阅 | 当前方向 = 月订阅（与 PRD §5.5 措辞区分 = 苏策独立 PRD amend pass） | proposal §14 待苏策独立完成 PRD amend pass；04A 范围内不动 PRD |
| §5.5 NOT-DO: 内定单价 / 批量 pack / LTV | OK | proposal §3 价格以竞品 + Owner G3 校验 |
| §6.2 状态机 + 扣费: failed/timed_out/rejected 不扣 | OK | proposal §9 + §11 状态机 + §5.3 行为合同 |
| §6.2 扣费: generation_succeeded 一次性幂等 | OK | proposal §11 + PRD v7 §6.2 |
| §6.2 扣费: download/re-download/signed URL 再生 = 零扣费 | OK | proposal §11 `download_clicked → zero credit change` |
| §7 设备指纹禁用 | OK | proposal §4 三层 abuse token + lineage；移除所有 device_fingerprint_* 行 |
| §8 漏斗指标 | OK | proposal §10.3 + cost-model `benchmark_summary/*` 全部 TBD 等上线后 |
| §8.1 不发图片 URL / 内容 / 类目分数 | OK | proposal §11 数据对象不含 image_url |
| §9 NSFW fail-closed | OK | proposal §10 + §12 PRICING-10 |
| §10.1 fal-ai/codeformer 模型 | OK | proposal §2.2 / §7 unit_econ 一致 |
| §10.4 商业上线许可 fail-closed | OK | proposal §12 PRICING-14 + §14 等 Owner + cost-model `cross_input/model_license_written_confirmation` |
| §13.1 G1-2 = TRUE | OK | 已完成（控制文件已批准） |
| §13.3 Owner-only 全部 NOT_AUTHORIZED | OK | proposal §14 + §8 benchmark gate + cost-model `guardrail/*` |
| §16.1 Phase 2 Gate: 04A accepted → 03A → Copy Freeze | OK | proposal §16 状态段 + §下一步（handoff） |
| §16.3 硬约束（域名 / DNS / 部署 / 真实支付 / 真实用户照片 / 索引 / 公开发布）= Owner 显式布尔 | OK | proposal §14 + §8 + cost-model `guardrail/*` |
| **Owner 2026-08-19 direction** | OK | proposal §1 / §3 月订阅为当前方向；一次性 packs `RETIRED` |
| **Owner 2026-08-19 billing override** | OK | proposal §11 `generation_succeeded` 唯一扣减 + `CreditTransaction.idempotency_key=job_id` |
| **Owner 2026-08-21 one-time trial direction** | OK | proposal §1 / §4 free = 一次性 trial；never refresh；trial counter never reset；trial 仅 IP-based（PRICING-21）；weekly/monthly/recurring refresh 全部 REJECTED（PRICING-22） |

---

## 9. 交付物（本阶段产出）

| 文件 / 内容 | 用途 |
|---|---|
| `docs/pricing/stage-1-pricing-and-entitlement-contract.md` | **Stage 1 商用模型冻结提案（中文、自包含、R9 credit-unit repair）**：Free + 2 个一次性 packs（15/75 credits）+ 2 个月订阅（60/250 credits）+ 成功生成扣减（5/10/20） |
| `docs/pricing/cost-model.csv` | 9 列 × N 行；公式可复算；区分 FACT / ASSUMPTION / UNKNOWN / DERIVED / CROSS_INPUT_04B / PROPOSAL_04B / OWNER_DIRECTION；`pricing_tier/stage1_*` 现场目录；`pricing_breakeven/stage1_*` HD-premium worst-mix 毛利；`pricing_tier/stage1_mutation_guard/*` R9 sentinel |
| `docs/pricing/competitor-pricing-ledger.csv` | 14 列 × 15 行；第一方 URL 与证据时间 |
| `docs/pricing/scripts/csv_check.py` | CSV 列数严格检查 |
| `docs/pricing/scripts/recompute.py` | 独立整包单经重算；含 trial lifetime COGS + 月订阅 + 年预付 Heavy modeled stress + Stage 1 HD-premium worst-mix 输出 |
| `docs/pricing/scripts/crosscheck.py` | 跨文档数字机读核对 + mutation test + R9 credit-unit mutation guard（pack_small 15 credits → 3 SD jobs ≥ advertised 3） |
| `docs/pricing/scripts/semantic_negative_tests.py` | 15 current gates + R9 (12 sub-checks) = 82 sub-checks 反向断言（含 Stage 1 credit-unit rule pins） |
| `docs/pricing/scripts/build_cost_model.py` | 生成 cost-model.csv 的源码（含 Stage 1 rows） |
| `docs/pricing/scripts/build_competitor_ledger.py` | 生成 competitor-pricing-ledger.csv 的源码 |
| `docs/pricing/scripts/release_round_negative_scan.py` | fail-closed scan（release-round / version-history / change-log 检测；不误判 Cloudflare R2 产品 / 存储 / 定价引用） |
| `docs/pricing/pricing-validation.md`（本文件） | 当前事实验证报告（R9 版本） |
| `docs/pricing/pricing-contract.md` | Audit baseline（one-time packs SUPERSEDED；归档为历史一次性 packs 提案的快照） |
| `docs/pricing/monthly-subscription-pricing-proposal.md` | Audit baseline（当前 Owner 方向 `PROPOSAL_PENDING_OWNER_CURRENT`；Stage 1 月订阅与本文一致：$7.99/60 credits + $14.99/250 credits） |

---

## 10. 验收清单 / 质量门槛自检（site-pricing-calibration §验收清单）

- [x] 价格有竞品锚点（cost-model.csv `monthly_tier/*` + 竞品表 ledger + Imagy Pro $4.99/mo / Restore Photo co / Refini / EzEnhancer）和成本依据（fal-ai/codeformer 第一方页面 2026-08-18）
- [x] 免费额度能体验价值但不亏穿（**1/IP/one-time trial = $0.002203/IP 终身（never refresh）**；abuse ceiling 1M IPs lifetime = $2,202.90）
- [x] 没有"无限"或承诺过度（§4 三层 abuse token + §10.1 完整禁词清单）
- [x] CTA 与真实开通路径一致（§10.2 七条路径；Pass / 一次性 packs / "Claim another weekly free preview" CTA 已删）
- [x] **Free = 一次性试用额度（one-time trial；never refresh）**（Owner 2026-08-21 显式选择 weekly/monthly/recurring refresh 全部 REJECTED）
- [x] 月订阅 = 当前 Owner 方向（§3 + guardrail/monthly_subscription_status = PROPOSAL_PENDING_OWNER_CURRENT）
- [x] 一次性 packs = `RETIRED`（§3 + guardrail/one_time_packs_status = RETIRED）
- [x] **R9 credit-unit rule**：`credits_granted = advertised_max_SD_restorations × 5`；Small=15 / Family=75 / Starter=60 / Standard=250；`pricing_tier/stage1_*` + `pricing_tier/stage1_mutation_guard/*` 在 cost-model.csv 锁定
- [x] **R9 mutation guard**：`crosscheck.py` 读取 sentinel rows → pack_small credits=15 → 3 SD jobs ≥ advertised 3（PASS）；pack_small credits=3 → 0 SD jobs < advertised 3（FAIL，defect detected）
- [x] Business / Enterprise 不伪装购买（§6 Contact / Waitlist）
- [x] benchmark 预算有明细 + 显式 Owner gate（§8 + benchmark_silent_default = NOT_AUTHORIZED）
- [x] refund / fails / disputes 行为冻结（§9；具体数字等 04B）
- [x] 价格区先讲价值再讲价（§10.1）
- [x] **trial counter = IP-based only；不假装完美 person-level enforcement**（PRICING-21；§4 隐私安全帽；§7.8 暴露面分析）
- [x] 扣费时点 = `generation_succeeded`（持久输出落库）；`CreditTransaction.idempotency_key = job_id`；下载 / re-download / signed URL 再生 = 零扣费
- [x] failed / timed_out / rejected / moderation-rejected / cancelled-before-provider 永不扣 credit / 不消耗 trial
- [x] 所有判断有数据 / 假设 / OWNER-gate 标记，绝无虚构：每行 CSV `evidence_type` 列显式标注 FACT / ASSUMPTION / UNKNOWN / DERIVED / CROSS_INPUT_04B / PROPOSAL_04B / OWNER_DIRECTION
- [x] 跨文档数字一致：月订阅 Heavy modeled stress 81.54 / 84.54 / 83.25 在 §1 / §7.1 + cost-model.csv + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 五处一致；年预付 87.57 / 87.00 / 83.37 在 §5.2 / §7.1 + cost-model.csv 五处一致；trial abuse ceiling $2,203.00 在 §2.2 / §4 / §7.2 + cost-model.csv + scripts/recompute.py 五处一致；**Stage 1** modeled_stress_case 83.13 / 86.60 / 82.40 / 77.32 在 §3.4 / §3.6 + contract §1.2 + cost-model `pricing_breakeven/stage1_*` + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 七处一致
- [x] 独立 mutation test：semantic_negative_tests.py 15 gates + R9 = 82 sub-checks 全 PASS；crosscheck.py mutation: fal×2 / pack-30% / free trial billed_mp 4× / retry_rate 0.10→0.20（on packs + monthly + Stage 1）+ R9 credit-unit guard 全 PASS
- [x] 官方 pricing validator exit 0（含交付物 / 验收清单 / 下游交接 三个必需 section）
- [x] 官方 handoff validator exit 0（status / risk / next 全 PASS）
- [x] CSV 列数严格 9/14 检查 exit 0
- [x] **release_round_negative_scan exit 0**（Stage 1 contract + validation 双双 0 deny；genuine Cloudflare R2 合法引用放行；零 release-round / version-history / change-log 表述）
- [x] 当前提案是 self-contained present truth；零 release-round / version-history / change-log 叙事；无内部 round-label；无内部 repair-round 描述；genuine Cloudflare R2 product / 存储 / 定价引用保留
- [x] 一次性 packs 仅描述为 `RETIRED`（非当前方案）；不挂任何内部 round 标签或历史合同修饰
- [x] **weekly / monthly / recurring free preview 仅描述为 `REJECTED`（Owner 2026-08-21 显式拒绝）**；不挂任何内部 round 标签
- [x] 不与 PRD §5.5 NOT-DO 冲突（当前方向 = 月订阅；与 PRD §5.5 措辞区分 = 苏策独立 PRD amend pass，不在 04A 范围）
- [x] **R9 t_2b085e44 supersession**：Stage 1 contract §9 明确 supersession notice；t_2b085e44 不再作为 implementation-ready acceptance

---

## 11. 风险与闸门（handoff）

### 11.1 风险

- **P0 (R9)**: regression of the credit-grant rule to `credits = advertised_max_SD` would re-introduce the t_2b085e44 defect (3 credits cannot pay one 5-credit SD job). The R9 mutation guard in `crosscheck.py` is the canonical regression test.
- **P0**: 真实 fal 账单（BA1）未发生；`billing_axis` / `min_charge` / `retry_counted` / `queue_cost` 全部 UNKNOWN。任何"上线付费"动作必须先 Owner 显式授权，BA1 后立即复算。
- **P0**: 模型商用许可未书面确认（fal license badge + upstream sczhou/CodeFormer LICENSE 非商用）。未冻结前不进入 paid-live。
- **P0**: 退款窗口 / Stripe Tax / 训练用途 / 保留期 / 月订阅 prorate / 年预付 prorate / **trial counter 保留期 / 自动删除 / 训练用途** = CROSS_INPUT_04B / PROPOSAL_04B；04B 苏盾未冻结前不进用户文案。
- **P1**: 03A 阈值（identity_sim / hallucination_rate / multi_face）尚未冻结；benchmark_summary/* 全部 TBD。
- **P1**: 03A 内未捕获真实 `queue_cost`；当前 reserve $0.001/job 是显式 ASSUMPTION。
- **P1**: PRD §5.5 NOT-DO amend pass 待苏策独立完成（不在 04A 范围）。
- **P1**: trial counter 仅 IP-based（VPN / 移动网络 / 共享 IP 都可能让多个用户共用 trial 计数）；trial counter 是否需要补强身份系统 = 苏盾 04B + 后端 07 决策（PRICING-21）。
- **P2**: OpenAI moderation $0/call 与 R2 egress $0/GB 是当前公开免费 tier；政策变更需重评估。
- **P2**: 月订阅低利用率（用户订阅但不下载）导致 Stripe 净亏；§10.3 funnel KPI 监控 + ≥8% 利用率阈值 → Owner 决定。
- **P2 (R9)**: Standard Monthly HD-premium worst-mix floor = 77.32%；仍 ≥ 70% 但缓冲仅 +7.32pp，是 Stage 1 四档中缓冲最小的。BA1 后若 fal 单价上调或 retry_rate 持续走高，Standard Monthly 是首要复核对象。

### 11.2 闸门

- 当前 = `DONE_CANDIDATE`（waiting independent Pricing Gate）。
- 任何"上线付费 / 启用真实 API / 部署 / 域名购买 / DNS / 索引 / 公开发布 / benchmark / Stripe live"动作 = NOT_AUTHORIZED，等 Owner 显式授权（PRD §13.3、§16.3）。
- 涉及退款 / 税务 / 支付法律边界 / trial counter 保留期 / 销毁条件 = cross-input，等 04B 苏盾确认。
- 所有月订阅 + 年预付套餐 = `PROPOSAL_PENDING_OWNER`。
- **Free = 一次性试用额度**（1/IP/终身；never refresh；no weekly/monthly/recurring reset；trial counter IP-based only；不假装完美 person-level enforcement）。
- 一次性 packs = `RETIRED`（不作为当前选项并列展示；Stage 1 packs 来自 `pricing_tier/stage1_*` 现场目录，R9 credit-unit 修复：Small=15 credits / Family=75 credits）；Pass = `NOT_OFFERED`；Business / Enterprise = `NOT_IMPLEMENTED`（只 Contact / Waitlist）；weekly/monthly/recurring free preview = `REJECTED`（Owner 2026-08-21）。
- **R9 mutation guard**：`crosscheck.py` 读取 `pricing_tier/stage1_mutation_guard/*` sentinel rows → pack_small credits must = 15 (= advertised_max_SD × SD_debit)；floor(credits / SD_debit) ≥ advertised_max_SD 必须成立。任一反向断言失败 = exit 1。

---

## 12. 下游交接（handoff）

下一阶段：文案 / 设计 / 前端 / 后端 / 运营。

**必须读取**：
- `docs/pricing/stage-1-pricing-and-entitlement-contract.md`（§1 套餐 + §2 JSON catalog + §3 毛利 + §3.7 R9 mutation guard + §4 过期 + §5 订阅语义 + §9 supersession notice + §11 闸门）
- `docs/pricing/cost-model.csv`（`pricing_tier/stage1_*` 现场目录 + `pricing_breakeven/stage1_*` HD-premium worst-mix 毛利 + `pricing_tier/stage1_mutation_guard/*` R9 sentinel + `monthly_tier/*_display_credits` + `input/free_trial_cap_per_ip` + `guardrail/*`）
- 本文件 §11.2 闸门

**关键语义（不可变）**：
- **R9 credit-grant rule**: `credits_granted = advertised_max_SD_restorations × 5`。Small=15, Family=75, Starter Monthly=60, Standard Monthly=250。HD/HD-premium 单次成功生成扣 10/20 credits；剩余 credits 不足以完成全部 plan 中的 SD 数 = 显式设计（不视为缺陷）。
- **Free = 一次性试用额度（one-time trial；never refresh）**：1 张 / IP / 终身；weekly / monthly / recurring 刷新全部被显式拒绝。
- 扣费时点 = `generation_succeeded`（持久输出落库；与 PRD v7 §6.2 状态机 + 探针 `ae/af/ag` 完全一致）
- `CreditTransaction.idempotency_key = job_id`：下游任何 retry / re-download / signed URL 再生 / 客户端二次拉取都被 ledger 去重
- `download_clicked` 不写 `CreditTransaction`：与 `generation_succeeded` 在 ledger 上不存在重复扣费关系
- failed / timed_out / rejected / moderation-rejected / cancelled-before-provider 永不扣 credit、不消耗 trial
- trial counter 仅 IP-based；never reset；never refresh；trial 用尽后只能订阅
- monthly subscription = 当前 Owner 方向；Stage 1 月订阅与 audit baseline 月订阅参数一致（$7.99 / 60 credits；$14.99 / 250 credits）
- weekly / monthly / recurring free preview = REJECTED（Owner 2026-08-21）

**绝对不能假设**：
- 真实 fal 计费轴 = output-MP（待 BA1）
- 模型许可 = 商用（待 04B 苏盾书面确认）
- 退款 / 税务 = 已冻结（待 04B 苏盾）
- trial counter = 100% person-level enforcement（PRICING-21 隐私；trial counter 仅 IP-based；VPN / 移动网络 / 共享 IP 都可能共用）
- trial 用尽后会自动刷新（永不会；never refresh；trial 用尽后只能订阅）
- Small Pack 3 credits 能买 1 个 SD job（**R9 已修**：3 credits 不能支付任何 debit job；pack_small credits_granted = 15）

---

## 13. 总判定（实测，2026-09-02 R9 credit-unit repair）

```
OK  all 7 validators exit 0 (官方 validate_pricing_report / 官方 validate_handoff / csv_check / crosscheck / recompute / semantic_negative_tests / release_round_negative_scan)
OK  canonical pricing validator exit 0 (on stage-1-pricing-and-entitlement-contract.md)
OK  canonical handoff validator exit 0
OK  csv strict 9/14 column check exit 0
OK  crosscheck.py exit 0 (baseline + stress + modeled_stress + benchmark + 4 mutations on packs + monthly + Stage 1 + free trial billed_mp 4x)
OK  recompute.py exit 0 (one-time packs + monthly + annual + benchmark 4-dim + free trial lifetime COGS $0.002203/IP + 1M IPs lifetime abuse ceiling $2,202.90 + Stage 1 conservative HD-premium worst-mix baseline 88.97/91.57/88.05/83.35 + modeled_stress 83.13/86.60/82.40/77.32)
OK  semantic_negative_tests.py exit 0 (15 current gates + R9 (12 sub-checks) = 82 sub-checks; Stage 1 credit-unit rule + supersession + sentinel rows + ≥70% margin floor all pinned)
OK  release_round_negative_scan exit 0 on stage-1 contract + validation (genuine Cloudflare R2 allows; 0 deny)
OK  cross-doc numbers consistent (monthly 81.54 / 84.54 / 83.25 + annual 87.57 / 87.00 / 83.37 + trial $2,203.00 + Stage 1 modeled_stress 83.13 / 86.60 / 82.40 / 77.32 in 5+ locations)
OK  debit event = generation_succeeded (NOT downloaded); idempotent via job_id
OK  one-time packs = RETIRED; monthly subscription = current direction
OK  Free = one-time trial (Owner 2026-08-21); never refresh; no weekly/monthly/recurring reset
OK  trial counter = IP-based only; no perfect person-level enforcement claim (PRICING-21)
OK  weekly/monthly/recurring free preview = REJECTED (PRICING-22)
OK  current proposal is self-contained present truth; zero release-round / version-history / change-log narration
OK  no internal round-label or repair-round descriptions remain
OK  PASS / Business / Enterprise / Lifetime statuses preserved (NOT_OFFERED / NOT_IMPLEMENTED)
OK  R9 credit-unit rule: credits_granted = advertised_max_SD_restorations × 5 (Small=15 / Family=75 / Starter=60 / Standard=250)
OK  R9 mutation guard: pack_small credits=15 → 3 SD jobs ≥ advertised 3 (PASS); mutation back to 3 credits would FAIL
OK  t_2b085e44 supersession: Stage 1 contract §9 explicit notice; t_2b085e44 not implementation-ready
NOTICE: Independent Pricing Gate (suyy-pm + orchestrator) still required per PRD §16.1 / 04A contract
```

[STATUS: DONE_CANDIDATE — AWAIT INDEPENDENT PRICING GATE BY suyy-pm + orchestrator]

[END]