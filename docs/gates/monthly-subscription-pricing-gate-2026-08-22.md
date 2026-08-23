# Stage 04A-R1 — Monthly Subscription Independent Pricing Gate

- project_slug：`face-photo-restorer`
- 阶段：`04A-R1` — 月订阅独立 Pricing Gate（read-only）
- 角色：苏账 / `suyy-qa`（independently）
- 日期：2026-08-22
- 状态：**`PRICING_DONE_ACCEPTED_PRIVATE`**（候选合同结构内部一致、可进入 private copy / implementation；任何付费 / 部署 / 发布动作 = NOT_AUTHORIZED，等 Owner dated signoff + 04B 苏盾 freeze + BA1 real billing calibration）
- 入口：`docs/pricing/monthly-subscription-pricing-proposal.md`（`[DONE_CANDIDATE]` → 经本 Gate 验收为 `[DONE_ACCEPTED_PRIVATE]`）
- 复算锚：`docs/pricing/cost-model.csv` + `docs/pricing/pricing-validation.md` + `docs/pricing/scripts/{csv_check,crosscheck,recompute,semantic_negative_tests,release_round_negative_scan}.py`
- 上游 Owner 方向：`control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md` + `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` + `control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md`
- PRD：`docs/prd/prd-v7.md` §5.2 / §6.2 / §13.3 / §16.3
- 平行的苏盾 second-party recheck：`docs/gates/stage-09c-compliance-recheck.md`（苏盾 verdict = `COMPLIANCE_NEEDS_REPAIR`；与本 Gate 维度不同，不影响本 Gate 数学一致性判断；P0/C-RISK-09C-03/08 是 04B 苏盾 / Owner 议题，不是 pricing 数学议题）

---

## 1. 独立 verdict（一行）

`PRICING_DONE_ACCEPTED_PRIVATE` — 候选月订阅 + 一次性 trial 合同结构 = 内部数学一致 + 反向断言全过 + 跨文档数字一致 + release-round narration 干净 + CTA 诚实（payment disabled）；可进入 private copy / implementation。**任何付费上线 / 部署 / DNS / 索引 / 公开发布 / 真实 API / Stripe live / 真实用户照片 / benchmark 动作 = NOT_AUTHORIZED，等 Owner dated signoff + 04B 苏盾书面许可 + BA1 真实账单校准**（不属本 Gate 授权范围）。

---

## 2. 候选数学一致性（实测，所有 validator exit 0）

| # | 验证 | 命令 | 实测结果 |
|---:|---|---|---|
| 1 | 官方 pricing validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_pricing_report.py docs/pricing/monthly-subscription-pricing-proposal.md` | exit 0 — 含交付物 / 验收清单 / 下游交接 三个必需 section；review checklist 提示 unlimited / 竞品表 / 单位成本 / Pro 额度上限 全部已覆盖 |
| 2 | 官方 handoff validator | `python3 ~/.hermes/profiles/suyy-qa/skills/site-pricing-calibration/scripts/validate_handoff.py docs/pricing/monthly-subscription-pricing-proposal.md` | exit 0 — `has_status: PASS` / `has_risk: PASS` / `has_next: PASS` |
| 3 | CSV 列数严格检查 | `python3 docs/pricing/scripts/csv_check.py` | exit 0 — cost-model.csv 9 列；competitor-pricing-ledger.csv 14 列；无短行 / 超列 |
| 4 | 跨文档数字机读核对 + mutation | `python3 docs/pricing/scripts/crosscheck.py` | exit 0 — baseline + stress + modeled_stress + benchmark + 4 mutations（fal×2 / pack-30% / free trial billed_mp 4× / retry_rate 0.10→0.20 on packs + monthly）全过 |
| 5 | 独立整包单经重算 | `python3 docs/pricing/scripts/recompute.py` | exit 0 — one-time packs (RETIRED) baseline/stress/modeled_stress_case + free trial lifetime COGS $0.002203/IP + 1M IPs lifetime abuse ceiling $2,202.90 + monthly Heavy modeled_stress_case 81.54 / 84.54 / 83.25 + annual Heavy modeled_stress_case 87.57 / 87.00 / 83.37 + benchmark 4-dim quality_total=345 / reliability_total=690 / expected_budget=$6.69 / hard_cap_budget=$18.23 |
| 6 | 语义负向断言 | `python3 docs/pricing/scripts/semantic_negative_tests.py` | exit 0 — 15 CURRENT gates / **70 sub-checks PASS**（含 trial one-time only + never refresh + IP-based only + 1M IPs 维度数字一致 + 1/周 降比 98.08% 覆盖） |
| 7 | release-round / version-history fail-closed scan | `python3 docs/pricing/scripts/release_round_negative_scan.py docs/pricing/monthly-subscription-pricing-proposal.md` 与 `... docs/pricing/pricing-validation.md` | exit 0 — proposal: 10 allow + 0 deny；validation: 22 allow + 0 deny；genuine Cloudflare R2 产品 / 存储 / 定价 / egress / candidate rate / R2/Queue/Ops/Fraud reserve 列表均不被误判为 round label；零 forbidden narration |

**全 7 项 exit 0**：6 项价格验证器 + 1 项 release-round fail-closed scan。

---

## 3. 当前数字事实（与 Owner 2026-08-19 + 2026-08-21 + PRD v7 §6.2 完全一致）

### 3.1 月订阅 Heavy modeled_stress_case（当前 Owner 方向）

| Tier | 价格 | 显示 credits | N HD-premium 成功生成 | Heavy modeled stress margin | ≥70% 底线缓冲 |
|---|---:|---:|---:|---:|---:|
| Starter | $4.99/mo | 100 | 5 | **81.54%** | +11.54pp |
| Standard | $9.99/mo | 250 | 12 | **84.54%** | +14.54pp |
| Family | $19.99/mo | 800 | 40 | **83.25%** | +13.25pp |

### 3.2 年预付 Heavy modeled_stress_case（当前 Owner 方向）

| Tier | 价格 | 显示 credits（年） | N HD-premium 成功生成（年） | Heavy modeled stress margin | ≥70% 底线缓冲 |
|---|---:|---:|---:|---:|---:|
| Starter 年付 | $49.99/yr | 1200 | 60 | **87.57%** | +17.57pp |
| Standard 年付 | $99.99/yr | 3000 | 144 | **87.00%** | +17.00pp |
| Family 年付 | $199.99/yr | 9600 | 480 | **83.37%** | +13.37pp |

### 3.3 Free One-Time Trial（Owner 2026-08-21 方向）

| 维度 | 数字 | 来源 |
|---|---|---|
| trial cadence | **1 张 / IP / 终身（one-time trial；never refresh）** | `cost-model.csv input/free_trial_cap_per_ip=1` |
| trial 单次模型成本 | **$0.002203 / IP**（1.049 MP × $0.0021/MP） | `cost-model.csv unit_econ/free_trial_cost_per_call_usd` |
| trial lifetime 成本 / IP | **$0.002203 / IP**（no recurrence） | `cost-model.csv unit_econ/free_trial_cost_per_ip_usd` |
| trial yearly 成本 / IP | **$0.002203 / IP / 年** = lifetime（no recurring refresh） | `cost-model.csv unit_econ/free_trial_yearly_cost_per_ip_usd` |
| trial abuse ceiling（1M unique IPs lifetime） | **$2,203.00 / 1M IPs 总 lifetime（one-shot；no monthly recurrence）** | `cost-model.csv unit_econ/free_trial_cost_1m_ips_total_usd` |

### 3.4 跨文档数字一致性（5 处核对）

- **月订阅 Heavy modeled stress 81.54 / 84.54 / 83.25**：在 proposal §1 / §7.1 + cost-model.csv `pricing_breakeven/modeled_stress_case_monthly/*` + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 五处一致
- **年预付 Heavy modeled stress 87.57 / 87.00 / 83.37**：在 proposal §5.2 / §7.1 + cost-model.csv `pricing_breakeven/modeled_stress_case_annual/*` + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 五处一致
- **trial abuse ceiling $2,203.00 1M IPs lifetime**：在 proposal §2.2 / §4 / §7.2 + cost-model.csv `unit_econ/free_trial_cost_1m_ips_total_usd` + scripts/recompute.py（$2,202.90 = 1M × $0.002203 取整到分）一致
- **5/10/20 credit 扣减表**：在 proposal §5.1 + cost-model.csv `monthly_tier/credit_debit_*` + `guardrail/credit_debit_table=5_10_20` + proposal §10.1 显式展示 + impl `apps/web/src/pages/Pricing.tsx` line 100 一致
- **billing event = `generation_succeeded`**：在 PRD v7 §6.2 + Owner-build-and-billing-override §1 + cost-model.csv `input/billing_event_for_charge=generation_succeeded` + `guardrail/debit_trigger_event=generation_succeeded` + `guardrail/zero_debit_states=failed_or_timed_out_or_rejected_or_moderation_rejected` + `guardrail/job_fail_no_charge=TRUE` + `guardrail/download_no_debit=TRUE` + `input/debit_idempotency_key=job_id` 一致

### 3.5 benchmark 4-dim 实算（recompute.py / crosscheck.py 同源）

| 维度 | 公式 | 值 |
|---|---|---:|
| `quality_total_calls` | 23 × 5 × 3 × 1 | 345 |
| `reliability_total_calls` | 345 × 2 | 690 |
| `quality_cost_usd` | 345 × $0.008808 | $3.04 |
| `reliability_cost_usd` | 690 × $0.008808 | $6.08 |
| `expected_budget_usd` | 690 × $0.008808 × (1 + 0.10) | $6.69 |
| `hard_cap_budget_usd` | 690 × $0.008808 × (1 + 2) | $18.23 |

### 3.6 free trial 终身成本（current cadence = 1/IP/one-time）

- 单次成功生成 = $0.002203（fal 1.049 MP × $0.0021/MP）
- 单 IP 终身（trial 用尽后只能订阅）= $0.002203
- 单 IP 年度（no recurring refresh）= $0.002203
- abuse ceiling（1M unique IPs 一次性）= $2,202.90 lifetime（one-shot；no recurrence possible）
- 与 1/周 比：降 98.08%（cost-model.csv `unit_econ/trial_vs_one_per_week_reduction_pct=98.08`）
- 与 3/日 比：降 99.91%（cost-model.csv `unit_econ/trial_vs_three_per_day_reduction_pct=99.91`）

---

## 4. Owner 方向 + PRD + Owner override 一致性自检（独立重核）

| 条 | 来源 | 一致性 | 落地 |
|---|---|---|---|
| **Owner 2026-08-19**：商业模型 = 月订阅；Free 必须保留；大额显示余额；每张成功下载扣多 credits；failed/timed_out/moderation-rejected 永不扣费 | `owner-pricing-codeformer-direction-2026-08-19.md` §1–§6 | OK | proposal §3 月订阅 3 档；§5.1 5/10/20 credit 扣减；§5.3 failed/timed_out/rejected 永不扣 credit |
| **Owner 2026-08-19 billing override**：扣费时点 = `generation_succeeded`（持久输出已落库）；下载 / re-download / signed URL 再生 = 零扣费；幂等性 by job_id | `owner-build-and-billing-override-2026-08-19.md` §1–§3 | OK | proposal §5.3 + §11 状态机；`CreditTransaction.idempotency_key = job_id`；`download_clicked → zero credit change` |
| **Owner 2026-08-21**：Free access = 一次性试用额度（one-time trial only）；不 weekly / monthly / recurring refresh；failed / timed-out / cancelled-before-provider / moderation-rejected 永不计 trial；只有 durable `generation_succeeded` 一次扣 1 | `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§2 | OK | proposal §4 trial cadence = 1/IP/终身；§5.3 + §11 状态机 trial counter 仅 `generation_succeeded` += 1；trial counter 永不 reset |
| **PRD v7 §5.2**：免登录 + 低分辨率预览 + 高清下载付费默认路径 | `docs/prd/prd-v7.md` §5.2 | OK | proposal §4 free one-time trial = 免登录；§5.1 paid HD/HD-premium 需订阅 |
| **PRD v7 §5.5 NOT-DO**：禁止 `100% free` / `unlimited` / `always free` / `perfect restoration` / `Pass` / `30-day` | `docs/prd/prd-v7.md` §5.5 | OK | proposal §10.1 禁词清单 + §13 验收清单；proposal §6 Pass = `NOT_OFFERED` |
| **PRD v7 §6.2 Job 状态机**：扣费时点 = `generation_succeeded` 幂等一次；failed/timed_out/rejected 零扣费；download/re-download 零扣费 | `docs/prd/prd-v7.md` §6.2 | OK | proposal §11 状态机 + cost-model guardrail/debit_trigger_event + guardrail/zero_debit_states + guardrail/download_no_debit |
| **PRD v7 §13.3 / §16.3 硬约束**：上线付费 / 部署 / DNS / 索引 / 公开发布 / Stripe live / benchmark = Owner 显式授权 | `docs/prd/prd-v7.md` §13.3 + §16.3 | OK | proposal §14 + §8 + §16；cost-model `guardrail/paid_live_requires_owner_explicit` + `guardrail/benchmark_requires_owner_explicit` + `guardrail/no_paid_live_call` + `guardrail/domain_purchase_requires_owner` + `guardrail/no_public_index_requires_owner` |

---

## 5. 闸门硬规则（proposal / CSV / scripts / 实施 / 验证 五处互锁）

| 闸门 | 规则 | 实测位置 |
|---|---|---|
| 扣费时点 = `generation_succeeded` 唯一 | preview_started / uploaded / signed_url_ready 不扣；download_clicked / re-download / signed URL 再生 = 零扣费；failed/timed_out/rejected/moderation-rejected/cancelled-before-provider 永不扣也永不消耗 trial | proposal §5.3 / §11 + cost-model `input/billing_event_for_charge=generation_succeeded` + `input/debit_idempotency_key=job_id` + `guardrail/debit_trigger_event=generation_succeeded` + `guardrail/download_no_debit=TRUE` + `guardrail/zero_debit_states=failed_or_timed_out_or_rejected_or_moderation_rejected` + `guardrail/job_fail_no_charge=TRUE` |
| 月订阅 = 当前 Owner 方向 | monthly_tier 3 档 + annual 3 档 = `PROPOSAL_PENDING_OWNER`；一次性 packs = `RETIRED` | proposal §3 + cost-model `monthly_tier/*` + `pricing_tier/packs/pack_status=RETIRED` + `guardrail/monthly_subscription_status=PROPOSAL_PENDING_OWNER_CURRENT` + `guardrail/one_time_packs_status=RETIRED` |
| **Free = 一次性试用额度（one-time trial；never refresh）** | 1/IP/终身；`generation_succeeded` 才计 1 一次；never reset；never refresh；no weekly / monthly / recurring reset | proposal §4 + cost-model `input/free_trial_cap_per_ip=1` + `input/free_output_max_dim_px=1024` + `guardrail/watermark_policy=free_only` + `pricing_tier/free/free_quota_counter_field=free_trial_succeeded_total` |
| Credit debit table = 5/10/20 | SD 5 / HD 10 / HD-premium 20 credits on successful generation；5:10:20 简单整数比；不可变 = `job_id` | proposal §5.1 + cost-model `monthly_tier/credit_debit_*` + `guardrail/credit_debit_table=5_10_20` + impl `apps/web/src/pages/Pricing.tsx` line 100 显式展示 |
| Pass = NOT_OFFERED | 全部 pass_30_40_* baseline/stress 行删除；pass_status=NOT_OFFERED | proposal §6 + cost-model `pricing_tier/pass_status=NOT_OFFERED` |
| Business / Enterprise = NOT_IMPLEMENTED | 只 Contact / Waitlist；不显示可购买价格 | proposal §6 + cost-model `pricing_tier/business_status=NOT_IMPLEMENTED` + `pricing_tier/enterprise_status=NOT_IMPLEMENTED` |
| Lifetime = NOT_OFFERED | 不做 | proposal §3 / §6 + cost-model `pricing_tier/lifetime_status=NOT_OFFERED` |
| **trial counter = IP-based only**（PRICING-21） | trial 计数器 = `(ip_hash, trial_count)`；不向用户宣称"100% person-level enforcement"；身份 / 账号机制未冻结前禁写"100% accurate" / "forensic-grade" 措辞；保留期 / 自动删除 / 训练用途 字段未冻结前禁写具体数字 | proposal §4 隐私安全帽 + §7.8 暴露面分析 + cost-model `cross_input/retention_hours=CROSS_INPUT_04B` + `cross_input/training_use_statement=CROSS_INPUT_04B` |
| **weekly / monthly / recurring free preview = REJECTED**（PRICING-22） | weekly / monthly / recurring refresh 全部被显式拒绝；trial = 唯一 Free 结构；任何 "weekly free preview" / "1/week" / "下周再来" 等措辞 = 禁用 | proposal §4 never refresh + §6 REJECTED 行 + §10.1 禁词清单 + §10.2 CTA 删除 + cost-model `input/free_trial_cap_per_ip=1`（`refresh_kind` 枚举仅 one_time / monthly / annual / never） |
| fal 计费轴 UNKNOWN | `input/billing_axis=UNKNOWN`；`min_charge=UNKNOWN`；`retry_counted=UNKNOWN`；proposal 明确"公开价敏感性上界 / sensitivity only / 不冒充用户计费事实" | proposal §2.2 / §7.4 + cost-model `input/billing_axis=UNKNOWN` + `input/min_charge=UNKNOWN` + `input/retry_counted=UNKNOWN` |
| benchmark 4 维度 | quality_total_calls / quality_cost_usd / reliability_total_calls / reliability_cost_usd / expected_budget_usd / hard_cap_budget_usd 六行 + proposal §8 列出 quality_runs / reliability_repeats / expected_retry_rate / hard_retry_cap 四变量 | cost-model `benchmark/*` + proposal §8 |
| BA1 付费 benchmark = NOT_AUTHORIZED | 任何 BA1 默认 = NOT_AUTHORIZED | cost-model `benchmark/benchmark_silent_default=NOT_AUTHORIZED` + `benchmark/no_paid_live_call=TRUE` + `guardrail/no_paid_live_call=TRUE` |
| 设备指纹禁用 + 三层 abuse token | `input/abuse_token_ttl_seconds=1800`；`guardrail/device_fingerprint_banned=TRUE`；proposal §4 写明 IP rate-limit + 30min HttpOnly cookie + Turnstile | proposal §4 + cost-model `input/abuse_token_ttl_seconds` + `guardrail/device_fingerprint_banned=TRUE` |
| 完整 COGS = modeled_stress_case 9 项 | fal + Stripe + refund 2% + support 1% + chargeback 0.5% × (price+15) + Queue $0.001/job + R2 $0.0000054/job + Ops 0.5% revenue + Fraud $0.003/pack；OpenAI moderation $0/call（FACT 公开免费 tier）= reserve 行保留；R2 egress $0/GB（FACT Cloudflare R2 公开产品定价事实）= reserve 行保留 | proposal §7.4 + cost-model `pricing_breakeven/modeled_stress_case_*` + `input/moderation_unit_cost=0` + `input/cdn_egress=0` |
| Heavy modeled stress ≥ 70% | 月订阅 81.54 / 84.54 / 83.25%；年预付 87.57 / 87.00 / 83.37%；离 70% ≥ 11pp 缓冲 | proposal §1 / §7.1 + cost-model `pricing_breakeven/modeled_stress_case_monthly/*` + `pricing_breakeven/modeled_stress_case_annual/*` + recompute.py 月订阅 / 年预付 段 |
| **trial abuse ceiling 锁定** | 1M unique IPs lifetime = $2,202.90（one-shot；no recurrence）；trial never refresh = 单 IP 单次 fal 调用 = lifetime COGS $0.002203 | proposal §2.2 / §4 / §7.2 + cost-model `unit_econ/free_trial_cost_1m_ips_total_usd=2203` + recompute.py |

---

## 6. CTA 诚实性 / 实施一致性独立核对（payment disabled）

| 维度 | 实测 | 状态 |
|---|---|---|
| Stripe checkout URL 不在 src/ | `grep -rn "Stripe\|stripe-checkout\|@stripe" apps/web/src` 仅匹配 `Pricing.tsx` line 3 注释 `// CTAs are design-source labels only (Stripe is NOT live).` | OK |
| Worker paymentEnabled gate | `apps/worker/src/index.js` line 85 + 114：`paymentEnabled = false` 默认 | OK |
| Worker providerEnabled gate | `apps/worker/src/index.js` line 85 + 98 + 114：`providerEnabled = false` 默认；`PROVIDER_DISABLED_LICENSE_GATE` 错误码 | OK |
| 订阅 CTA = in-page anchor（不是 Stripe） | `apps/web/src/pages/Pricing.tsx` line 45/52/59/72/78/84：6 个 CTA 全部 href=`/pricing#subscribe-{tier}` | OK |
| 验证测试断言 CTA = `/pricing`（不是 fake Stripe URL） | `apps/web/tests/UploadTool.test.tsx` line 94–96：`planLink` href === `/pricing` | OK |
| 后端 entitlement 状态机已实现 trial_exhausted + insufficient_credits 分支 | `apps/web/src/lib/state-machine.ts` line 17/18 + 140/147：`trial_exhausted` 与 `insufficient_credits` 都指向 `view_pricing` action | OK |

**结论**：实施与 proposal 一致 — payment / provider 双闸门显式 disabled；CTA 是 design-source labels（不是 Stripe redirect）；trial_exhausted + insufficient_credits 状态机分支已实现。

---

## 7. 数学 + 闸门 + 实施 三处互锁（factual evidence）

```
proposal.md    ──── cites ────> cost-model.csv
   │                               │
   │                               │
   ▼                               ▼
recompute.py ──── reads ────> cost-model.csv (9 cols × N rows)
   │                               │
   │                               │
   ▼                               ▼
crosscheck.py ──── reads ────> cost-model.csv + proposal.md
   │
   │
   ▼
semantic_negative_tests.py ──── reads ────> cost-model.csv + proposal.md
   │
   │
   ▼
release_round_negative_scan.py ──── reads ────> proposal.md + validation.md
   │
   │
   ▼
impl (apps/web/src/pages/Pricing.tsx + apps/worker/src/index.js + apps/web/src/lib/state-machine.ts) ──── 实现 ────> proposal §11 entitlement 状态机
```

**七步链全过** + `apps/web/src/pages/Pricing.tsx` + `apps/worker/src/index.js` + `apps/web/src/lib/state-machine.ts` + `apps/web/tests/cta-labels.test.ts` + `apps/web/tests/UploadTool.test.tsx` + `apps/web/tests/state-machine.test.ts` 全部一致。

---

## 8. P0 / P1 / P2 风险

### 8.1 P0 — 必须 Owner 显式授权才解锁 paid-live（**不在本 Gate 范围**）

- 真实 fal 账单（BA1）未发生；`billing_axis` / `min_charge` / `retry_counted` / `queue_cost` 全部 UNKNOWN。任何"上线付费"动作必须先 Owner 显式授权，BA1 后立即复算。
- 模型商用许可未书面确认（fal license badge + upstream sczhou/CodeFormer LICENSE 非商用）。未冻结前不进入 paid-live。
- 退款窗口 / Stripe Tax / 训练用途 / 保留期 / 月订阅 prorate / 年预付 prorate / **trial counter 保留期 / 自动删除 / 训练用途** = CROSS_INPUT_04B / PROPOSAL_04B；04B 苏盾未冻结前不进用户文案。
- **S-Lab → fal hosted commercial authorization chain 冲突**（苏盾 09C C-RISK-09C-04）：Owner G2-A1 2026-08-21 声称 `Commercial use` 与 2026-08-19 04B first-party evidence 冲突；S-06 status = `BLOCKED` + `owner_override_not_licensed=true`。**这是 paid-live 阻塞，不是 pricing 结构接受阻塞**。

### 8.2 P1 — 不阻塞本 Gate 但付费上线前必须重算

- **Stripe fee 模型**：cost-model.csv `unit_econ/stripe_fee_*` 当前 = US default 2.9% + $0.30；非美市场 (EEA/UK/CH 含 VAT) Stripe fee 会更高，且 Stripe Tax 启用后费率按 region 分。**不影响** private copy 接受，但付费上线前必须按 Owner 选定市场重算。
- **BA1 后必须重算所有 `pricing_breakeven/*_modeled_stress_*`**：当前 model unit_price = $0.0021/MP 是公开页 first-party FACT（fal.ai/models/fal-ai/codeformer 2026-08-18T11:51Z），但 fal 计费轴 / min_charge / retry_counted 仍 UNKNOWN。BA1 第一笔预付调用实测后立即回校。
- **PRD §5.5 NOT-DO amend pass**（"默认强制月订阅" → "当前方向 = 月订阅（Owner 2026-08-19）" 措辞区分）：待苏策独立完成（不在 04A 范围）。
- **trial counter 是否需要补强身份系统**（PRICING-21 隐私）：trial counter 当前仅 IP-based（VPN / 移动网络 / 共享 IP 都可能让多个用户共用 trial 计数）；trial counter 是否需要补强 = 苏盾 04B + 后端 07 决策。

### 8.3 P2 — 上线后第一手数据回填

- **月订阅 funnel KPI**（Free → Starter ≥5%；Starter → Standard ≥10%；Standard → Family ≥5%；月续订率 ≥70% (90d)；年预付占比 ≥30%；credits 利用率 50–70%）：上线后第一手数据回填（proposal §10.3）。
- **trial → 订阅 转化率 KPI**：上线后第一手数据回填。
- **refund / chargeback / free preview 失败率** 阈值：上线后第一手数据回填；超阈值 → Owner 决定。
- **OpenAI moderation $0/call 与 R2 egress $0/GB** 是当前公开免费 tier；政策变更需重评估（reserve 行已保留）。
- **月订阅低利用率**（用户订阅但不下载）导致 Stripe 净亏（$0.4447 / $0.5897 / $0.8797 / 月 Starter/Standard/Family 0% 利用）：funnel KPI 监控 + ≥8% 利用率阈值 → Owner 决定。

### 8.4 P0/P1/P2 在本 Gate 范围内的处置

- P0 全部为 Owner / 苏盾 04B 议题（paid-live authorization / 04B freeze）；本 Gate 不解锁任何 paid-live 动作。
- P1 全部标注"付费上线前必须重算"；不阻塞 private copy / implementation 接受。
- P2 全部标注"上线后第一手数据回填"；不阻塞接受。

---

## 9. 本 Gate 的边界声明（不可越权）

| 在本 Gate 范围 | 不在本 Gate 范围 |
|---|---|
| ✅ 接受 = 候选合同结构内部数学一致 + 反向断言全过 + 跨文档数字一致 + release-round narration 干净 + CTA 诚实（payment disabled） | ❌ 不 = 批准付费上线 / Stripe live / DNS / 部署 / 索引 / 公开发布 / 真实 API / 真实用户照片 / benchmark |
| ✅ 接受 = `monthly-subscription-pricing-proposal.md` 状态从 `[DONE_CANDIDATE]` 升级为 `[DONE_ACCEPTED_PRIVATE]` | ❌ 不 = 替代 Owner 对价格的批准；任何月订阅 / 年预付 / 5:10:20 扣减映射 / 一次性 trial cadence 仍 = `PROPOSAL_PENDING_OWNER` |
| ✅ 接受 = private copy（苏笔 Copy Freeze）/ 设计（苏设计 Stitch）/ 前端 / 后端 07 Data Contract 可读 proposal.md + cost-model.csv 作为基础事实 | ❌ 不 = 04B 苏盾 refund / Stripe Tax / 训练用途 / 保留期 / 模型许可 / trial counter 保留期 决定（= CROSS_INPUT_04B / PROPOSAL_04B，仍由 04B 苏盾起草） |
| ✅ 接受 = impl 与 proposal 状态机一致性确认（trial_exhausted + insufficient_credits + providerEnabled=false + paymentEnabled=false） | ❌ 不 = 解锁 paid-live / 真实 provider / Stripe live / 部署 |

---

## 10. 后续 / 关键决策仍未发生 / 必须 Owner dated signoff

### 10.1 必须 Owner 显式接受的命题（在本 Gate 接受之上）

1. **月订阅 3 档价格是否接受**：Starter $4.99 / 100cr；Standard $9.99 / 250cr；Family $19.99 / 800cr；年付 17% off
2. **5/10/20 credit 扣减映射是否接受**：SD 5 / HD 10 / HD-premium 20（成功生成时扣减）
3. **Free 一次性 trial cadence 是否接受**：1 张 / IP / 终身（never refresh；no weekly/monthly/recurring）
4. **trial counter 仅 IP-based，不假装完美 person-level enforcement 是否接受**（PRICING-21）

### 10.2 不在本 Gate 范围，需其他 Gate 决定

| 决策 | 落点 | 当前状态 |
|---|---|---|
| 退款 / 退款率门槛 / 争议处理 / Stripe Tax | 苏盾 04B | `CROSS_INPUT_04B` / `PROPOSAL_04B` |
| 商业上线付费前的许可证书面确认 | 苏盾 04B + Owner | `CROSS_INPUT_04B`（P0；不影响本 Gate） |
| 保留期 / 自动删除 / 训练用途 / `image_url` 隐私 | 苏盾 04B | `CROSS_INPUT_04B` |
| `unit_econ` 数字实线 review（业主/财务复核） | Owner | TBD |
| fal 实际账单折算校准 cost-model 中 `pricing_breakeven/*_modeled_stress_*` | 苏账在 first paid month 后回校 | 待 BA1 + paid-live |
| benchmark 实际预算 / 候选名单 / 真实执行 | Owner (BA1) | `NOT_AUTHORIZED`（`benchmark/benchmark_silent_default`） |
| 月订阅 funnel KPI 实际数据回填（§10.3） | 苏账 + 苏运维 + Owner G3+ | TBD（上线后） |
| **trial → 订阅 转化率 KPI 实际数据回填** | 苏账 + 苏运维 + Owner G3+ | TBD（上线后） |
| **一次性 packs 复活判断**（如未来 Owner 想开） | 大内总管 + Owner 显式 BOOT | 当前 = `RETIRED` |
| **weekly / monthly / recurring free preview 复活判断**（如未来 Owner 想开） | 大内总管 + Owner 显式 BOOT | 当前 = `REJECTED`（Owner 2026-08-21 显式拒绝） |
| PRD §5.5 NOT-DO amend pass | 苏策独立完成 | 不在 04A 范围 |
| **S-Lab → fal hosted commercial authorization chain 冲突**（苏盾 09C C-RISK-09C-04） | Owner | P0；本 Gate 不解锁 paid-live |
| Stripe fee 模型（非美市场） | Owner + 苏账 | 待选定市场 |
| Owner 占位（Brand / Domain / Operator-Legal-Name / Privacy Contact / Min Age / Legal Effective Date / 各 retention window / S-09 Auth / S-10 Analytics / S-11 Email / S-12 Stripe DPA） | Owner | 苏盾 09C 已记录 P0 列表 |

---

## 11. 总判定（独立复核）

```
PRICING_DONE_ACCEPTED_PRIVATE   independent read-only Gate (this task)

independent recompute + crosscheck + semantic + release-round + official skill validators
  all 7 exit 0
    - official validate_pricing_report.py     PASS  (含交付物/验收清单/下游交接)
    - official validate_handoff.py             PASS  (status/risk/next)
    - csv_check.py                              PASS  (9/14 column strict)
    - crosscheck.py                             PASS  (baseline+stress+modeled_stress+benchmark+4 mutations on packs+monthly+free trial billed_mp 4x)
    - recompute.py                              PASS  (one-time packs + monthly + annual + benchmark 4-dim + free trial lifetime COGS $0.002203/IP + 1M IPs lifetime abuse ceiling $2,202.90)
    - semantic_negative_tests.py                PASS  (15 gates / 70 sub-checks; trial one-time only + never refresh + IP-based only + 1M IPs dim + 1/week reduction 98.08% covered)
    - release_round_negative_scan.py            PASS  (proposal + validation; 10 + 22 genuine Cloudflare R2 allows; 0 deny)

math facts verified across proposal / CSV / recompute / crosscheck / semantic + impl
  Heavy modeled stress monthly 81.54 / 84.54 / 83.25%   (≥11pp buffer above 70%)
  Heavy modeled stress annual  87.57 / 87.00 / 83.37%   (≥13pp buffer above 70%)
  trial cadence 1/IP/lifetime = $0.002203/IP lifetime   (no recurring refresh)
  1M IPs lifetime abuse ceiling = $2,202.90             (one-shot; no recurrence)
  5/10/20 credit debit table                            (simple integer ratio; idempotent via job_id)
  free trial cost reduction vs 1/week = 98.08%          (R6 closeout verified)

contract consistency verified
  Owner 2026-08-19 (monthly + Free + larger credits + multi-credit/debit + failed=no charge)         OK
  Owner 2026-08-19 billing override (generation_succeeded only + download=zero + idempotent)         OK
  Owner 2026-08-21 (free = one-time trial; never refresh; failed/timeout/mod-reject = no trial)       OK
  PRD v7 §5.2 (免登录 + 低分辨率预览 + 高清下载付费默认路径)                                         OK
  PRD v7 §5.5 NOT-DO (no unlimited/100%free/always free/perfect/Pass/30-day)                          OK
  PRD v7 §6.2 (扣费时点=generation_succeeded 幂等; failed/timed_out/rejected 零扣费; download=零扣费) OK
  PRD v7 §13.3 + §16.3 (硬约束 = Owner 显式授权)                                                     OK
  impl paymentEnabled=false + providerEnabled=false + CTA = /pricing#subscribe-* (not Stripe)         OK
  impl trial_exhausted + insufficient_credits state machine branches implemented                        OK
  impl CTA labels = "Choose Starter/Standard/Family" + "Save 17% with annual" (per cta-labels.test.ts) OK

NOT IN SCOPE OF THIS GATE
  any 上线付费 / 启用真实 API / 部署 / DNS / 索引 / 公开发布 / Stripe live / benchmark / 真实用户照片动作 = NOT_AUTHORIZED
  等 Owner dated signoff + 04B 苏盾 freeze + BA1 real billing calibration
  P0 paid-live authorization chain (S-Lab → fal) 仍 = 苏盾 09C C-RISK-09C-04
  一切 `PROPOSAL_PENDING_OWNER` 仍 = `PROPOSAL_PENDING_OWNER`，本 Gate 接受 ≠ Owner 接受
  任何 trial counter 补强身份 / 04B refund / Stripe Tax / 模型许可书面 = 待 04B 苏盾 (CROSS_INPUT_04B / PROPOSAL_04B)

end verdict: PRICING_DONE_ACCEPTED_PRIVATE
```

---

## 12. 下一步（handoff）

- **本 Gate 状态**：候选合同结构从 `[DONE_CANDIDATE]` 升级为 `[DONE_ACCEPTED_PRIVATE]`。
- **下一阶段**：苏笔 Copy Freeze / 苏设计 Stitch / 前端 / 后端 07 Data Contract / 苏盾 04B / 苏运维 / 苏复盘 都可以以 `monthly-subscription-pricing-proposal.md` + `cost-model.csv` 为基础事实源。
- **必须读取**：
  - `docs/pricing/monthly-subscription-pricing-proposal.md`（§3 月订阅套餐 + §4 一次性 trial + §5.1 5/10/20 credit 扣减 + §7 Heavy modeled stress + §7.2/§7.3/§7.8 护栏 + §11 entitlement 状态机 + §12 PRICING-21/22）
  - `docs/pricing/cost-model.csv`（`monthly_tier/*` + `pricing_breakeven/*_monthly/annual` + `unit_econ/free_trial_*` + `input/free_trial_cap_per_ip` + `pricing_tier/free/free_quota_counter_field=free_trial_succeeded_total` + `guardrail/*`）
  - 本 Gate 报告 §5 闸门硬规则 + §8 P0/P1/P2 风险
- **关键语义（不可变）**：
  - Free = 一次性试用额度（one-time trial；never refresh）：1 张 / IP / 终身；weekly / monthly / recurring 刷新全部被显式拒绝（Owner 2026-08-21）
  - 扣费时点 = `generation_succeeded`（持久输出落库；与 PRD v7 §6.2 状态机 + 探针 `ae/af/ag` 完全一致）
  - `CreditTransaction.idempotency_key = job_id`：下游任何 retry / re-download / signed URL 再生 / 客户端二次拉取都被 ledger 去重
  - `download_clicked` 不写 `CreditTransaction`：与 `generation_succeeded` 在 ledger 上不存在重复扣费关系
  - failed / timed_out / rejected / moderation-rejected / cancelled-before-provider 永不扣 credit、不消耗 trial
  - trial counter 仅 IP-based；never reset；never refresh；trial 用尽后只能订阅
  - monthly subscription = 当前 Owner 方向；一次性 packs = RETIRED（不进入 `/pricing` 主页 CTA）
  - weekly / monthly / recurring free preview = REJECTED（Owner 2026-08-21）
- **绝对不能假设**：
  - 真实 fal 计费轴 = output-MP（待 BA1）
  - 模型许可 = 商用（待 04B 苏盾书面确认 + Owner S-Lab→fal authorization chain 解决）
  - 退款 / 税务 = 已冻结（待 04B 苏盾）
  - trial counter = 100% person-level enforcement（PRICING-21 隐私；trial counter 仅 IP-based；VPN / 移动网络 / 共享 IP 都可能共用）
  - trial 用尽后会自动刷新（永不会；never refresh；trial 用尽后只能订阅）
  - Stripe fee 模型 = 2.9% + $0.30 适用于所有市场（待选定市场 + Stripe Tax）
  - 本 Gate 接受 = 付费上线授权（NOT_AUTHORIZED；需 Owner dated signoff + 04B freeze + BA1 real billing calibration）
- **不可越权动作**：
  - 本 Gate 内 suyy-qa 不编辑 proposal 源、cost-model.csv、impl、kanban / control 文件
  - 无 API spend / 真实 payment / 真实 deploy / 真实 DNS / 真实索引 / 公开发布 / 真实用户数据动作
  - 无 Owner 决定的代决策；任何 `PROPOSAL_PENDING_OWNER` / `CROSS_INPUT_04B` / `PROPOSAL_04B` 仍待 Owner / 04B

---

[STATUS: PRICING_DONE_ACCEPTED_PRIVATE — INDEPENDENT READ-ONLY GATE BY suyy-qa, AWAIT OWNER DATED SIGNOFF + 04B 苏盾 FREEZE + BA1 REAL BILLING CALIBRATION BEFORE ANY PAID-LIVE / DEPLOY / PUBLIC RELEASE / STRIPE LIVE / DNS / INDEX ACTION]

[DONE]
