# Face Photo Restorer — 月订阅 + 一次性试用额度定价提案

- project_slug：`face-photo-restorer`
- 阶段：03-pricing (`04A`) — 月订阅与一次性试用额度对齐
- 角色：苏账 / `suyy-qa`
- 日期：2026-08-21
- 状态：**`[DONE_ACCEPTED_PRIVATE]`** — 已通过独立 Pricing Gate `docs/gates/monthly-subscription-pricing-gate-2026-08-22.md`；可用于 private copy / implementation。任何 `上线付费 / 启用真实 API / 部署 / DNS / 索引 / 公开发布 / Stripe live` 动作 = NOT_AUTHORIZED，仍等待 Owner dated signoff、04B 合规冻结与 BA1 真实账单校准（PRD §13.3、§16.3）
- 上游：`docs/prd/prd-v7.md` §5.2 / §5.5 / §6.2 / §7 / §8 / §10.1 / §13.3 / §16.3 + `control/owner-decisions/owner-pricing-codeformer-direction-2026-08-19.md` + `control/owner-decisions/owner-build-and-billing-override-2026-08-19.md` + `control/owner-decisions/owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md`
- 配套：`docs/pricing/cost-model.csv`、`docs/pricing/competitor-pricing-ledger.csv`、`docs/pricing/scripts/{csv_check,crosscheck,recompute,semantic_negative_tests,build_cost_model}.py`、`docs/pricing/pricing-validation.md`

> 本文件 = 当前定价与商业模型提案。月订阅 = 当前 Owner 方向（`owner-pricing-codeformer-direction-2026-08-19.md` §1）。**Free access = 一次性试用额度（one-time trial）**（`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§3）— 每周 / 每月 / 任何 recurring cadence 全部被显式拒绝；trial 永不刷新、never weekly refresh、never monthly refresh、never recurring refresh。一次性 packs 当前状态 = `RETIRED`。30-Day Pass = `NOT_OFFERED`。Business / Enterprise = `NOT_IMPLEMENTED`，只 Contact / Waitlist。
>
> **唯一扣费事件** = `generation_succeeded`（持久输出落库后写入一次 `CreditTransaction`，与 `job_id` 绑定）。`download_clicked` / re-download / signed URL 再生 / 客户端二次拉取 **不** 触发第二次扣费。`failed` / `timed_out` / `rejected` / `moderation-rejected` 永远零扣费，也永不消耗一次性试用额度。
>
> 本文件不发布、不上线付费、不调用付费 API、不部署、不修改域名 / DNS / 索引；所有闸门 = `PROPOSAL_PENDING_OWNER` 直到 Owner 显式接受 + dated signoff。

---

## 1. 一句话结论

**当前 Owner 方向（候选合同结构 = `[DONE_CANDIDATE]`，非 Owner 已批准）：免登录 + 一次性试用额度（1 张 / IP 终身，不刷新）+ 月订阅 3 档（Starter $4.99 / 100 credits、Standard $9.99 / 250 credits、Family $19.99 / 800 credits）+ 年预付 3 档（10 个月价格 = 12 个月，17% off）。每张成功生成（持久输出落库）按输出档位扣 5 / 10 / 20 credits（SD / HD / HD-premium）。任何 `failed` / `timed_out` / `rejected` / `moderation-rejected` 永不扣 credits、永不消耗一次性试用额度。下载、再下载、签名 URL 再生都不扣费。**

依据：

1. **Owner 2026-08-21 方向**（`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1–§3）：Free access = 一次性试用额度（one-time trial allowance only）；**no weekly / monthly / recurring refresh**。Failed / timed-out / cancelled-before-provider / moderation-rejected 永不计 trial；只有 durable `generation_succeeded` 一次扣 1。Weekly recurring 全部被显式拒绝。
2. **Owner 2026-08-19 方向**（`owner-pricing-codeformer-direction-2026-08-19.md` §1 + `owner-build-and-billing-override-2026-08-19.md` §1–§3）：商业模型 = 月订阅；Free 必须保留；付费档显示更大 credits 余额；每张成功生成扣多 credits（简单清晰非欺骗）；failed / timed_out / rejected 永不扣费。
3. **Owner 2026-08-19 billing override**（`owner-build-and-billing-override-2026-08-19.md`）：扣费时点 = `generation_succeeded`（持久输出已落库），与 PRD v7 §6.2 状态机 + 探针 `ae.billing_event_idempotent_on_generation_succeeded` / `af.download_does_not_cause_duplicate_debit` / `ag.no_zero_debit_states_charge_credits` 完全一致；下载 / re-download / signed URL 再生 = 零扣费。
4. **模型成本** = `$0.0021/MP`（fal-ai/codeformer 公开页 2026-08-18 第一方核验）；免费层（1024² 1x = 1.049 MP）单次 ≈ $0.002203；HD premium（4096² 2x = 16.777 MP）单次 ≈ $0.035232。**Heavy modeled stress case**（100% 显示余额全跑 HD-premium + retry fal 成本 + R2/Queue/Ops/Fraud/refund/support/chargeback reserve）= 月订阅 Starter / Standard / Family = **81.54 / 84.54 / 83.25%**；年预付 Starter / Standard / Family = **87.57 / 87.00 / 83.37%**；离 ≥70% 底线有 ≥ 11pp 缓冲。**一次性试用额度 abuse ceiling**（1M unique IPs / 一次性）= $2,203.00 总 lifetime（one-shot；无月度复发；比上一代 1/周 $9.5k/月 进一步降 77%）。
5. **行业市场形态**：月订阅由 Imagy Pro $4.99/mo、Restore Photo co Starter $1/mo、EzEnhancer Starter $8/mo、EzRemove 100–5000 credits $7–$15/mo 验证；"月订阅 + 大额 credits 显示 + 多 credit/张扣减"是 Etsy 类 SaaS 常见设计。**一次性试用额度**（无登录、never refresh）由 restorephotos.io "1 次（login）"、Picsart 等"free trial before subscribe" 体验验证。
6. **一次性 packs 当前 = `RETIRED`**：月订阅 = 当前方案；一次性 packs 不作为并列当前选择展示（不进入 `/pricing` 主页 CTA），不作为可购买项。

---

## 2. 商业模型定位

### 2.1 用户旅程

```text
首页 / → 免登录上传 → 一次性试用 1 张免费预览（1024² 1x + 水印，无 weekly/monthly/recurring 刷新）
                         ↓ 用完 trial 后
                引导到月订阅或年预付：
                ├── 月订阅：Starter $4.99/mo / 100 credits → 反复使用
                ├── 月订阅：Standard $9.99/mo / 250 credits → 家庭短期密集（默认推荐）
                ├── 月订阅：Family $19.99/mo / 800 credits → 整本相册（锚定档）
                └── 年预付：上述三档 ×10（17% off）
                                       ↓ 反复
                       credits 余额每月刷新（no rollover）；
                       每张成功生成（持久输出落库）扣 5/10/20 credits（按输出档位）
```

### 2.2 单位经济核心数字

| 维度 | 数字 | 来源 |
|---|---|---|
| 模型单价 | $0.0021 / MP（公开页 2026-08-18T11:51Z） | `fal.ai/models/fal-ai/codeformer` |
| 免费层单次成本（1024² 1x = 1.049 MP） | $0.002203 / 张 | `cost-model.csv unit_econ/free_user_cost_model_usd` |
| HD premium 单次成本（4096² 2x = 16.777 MP） | $0.035232 / 张 | `cost-model.csv scenario/paid_hd_2048_2x` |
| 免费层 cadence | **1 张 / IP / 终身（一次性 trial；never refresh）** | `cost-model.csv input/free_trial_cap_per_ip` |
| 免费层 lifetime 成本 / IP | $0.002203 / IP / 终身 | `cost-model.csv unit_econ/free_trial_cost_per_ip_usd` |
| 免费层 yearly 成本 / IP | $0.002203 / IP / 年 = lifetime（no recurring refresh） | `cost-model.csv unit_econ/free_trial_yearly_cost_per_ip_usd` |
| 免费层 abuse ceiling（1M unique IPs 一次性） | $2,203.00 总 lifetime（one-shot，无月度复发） | `cost-model.csv unit_econ/free_trial_cost_1m_ips_total_usd` |
| 免费层 abuse ceiling（100k unique IPs 一次性） | $220.30 总 lifetime | `cost-model.csv unit_econ/free_trial_cost_100k_ips_monthly_usd` |
| Display credit 余额 | Starter 100 / Standard 250 / Family 800（每月） | `cost-model.csv monthly_tier/*_display_credits` |
| 单张扣减映射 | SD 2048² = 5 credits；HD 2048² = 10 credits；HD-premium 4096² = 20 credits | `cost-model.csv monthly_tier/credit_debit_*` |
| 月订阅价格 | Starter $4.99 / Standard $9.99 / Family $19.99 | `cost-model.csv monthly_tier/*_price_usd` |
| 年预付价格（17% off） | Starter $49.99 / Standard $99.99 / Family $199.99 | `cost-model.csv monthly_tier/*_annual_price_usd` |
| Stripe 交易费 | 2.9% + $0.30（USD） | Stripe 公开标准 |
| Heavy modeled stress case Starter（月） | **81.54%** | `cost-model.csv pricing_breakeven/starter_monthly_modeled_stress_margin_pct` |
| Heavy modeled stress case Standard（月） | **84.54%** | `cost-model.csv pricing_breakeven/standard_monthly_modeled_stress_margin_pct` |
| Heavy modeled stress case Family（月） | **83.25%** | `cost-model.csv pricing_breakeven/family_monthly_modeled_stress_margin_pct` |
| Heavy modeled stress case Starter（年） | **87.57%** | `cost-model.csv pricing_breakeven/starter_annual_modeled_stress_margin_pct` |
| Heavy modeled stress case Standard（年） | **87.00%** | `cost-model.csv pricing_breakeven/standard_annual_modeled_stress_margin_pct` |
| Heavy modeled stress case Family（年） | **83.37%** | `cost-model.csv pricing_breakeven/family_annual_modeled_stress_margin_pct` |

> **关键语义闸门**：上表所有数字都是"公开价敏感性上界 + 显式 ASSUMPTION"——fal 模型按 output-MP 计费的假设需 BA1 真实账单校准；billing_axis / min_charge / retry_counted / queue_cost 仍 = `UNKNOWN`。任何"实测" = 尚未发生；modeled_stress_case ≠ 数学最坏值；BA1 付费 benchmark = NOT_AUTHORIZED。
>
> **一次性 trial 成本分析**：与上一代 1/周 ($0.1146/IP/年 = $9.5k/月 1M IPs) 相比，一次性 trial 把 per-IP 终身成本压到 $0.002203；abuse ceiling 从 $9.5k/月（按 1M IPs recurring weekly）降到 $2,203.00 终身（no recurrence possible）；比历史 3/日 ($2.41/IP/年 = $201,025/月 1M IPs = $2,412,300/年 1M IPs) 降 99.91%。1M IPs 维度：1/IP/终身 = $2,203 总 lifetime（one-shot）；1/周 = $114,585/年 = $9,549/月；3/日 = $2,412,300/年 = $201,025/月；1/日 = $804,095/年 = $67,008/月。降比（lifetime COGS / IP）：1/IP/终身 vs 1/周 = 98.08% 下降（`cost-model.csv unit_econ/trial_vs_one_per_week_reduction_pct=98.08`）；1/IP/终身 vs 3/日 = 99.91% 下降（`cost-model.csv unit_econ/trial_vs_three_per_day_reduction_pct=99.91`）。

### 2.3 与竞品的价格带比对

| 维度 | 当前方案 | 行业观察窗 |
|---|---|---|
| 免费预览 cadence | **1 张 / IP / 终身（一次性 trial；never refresh）** | restorephotos.io：1 次（login）；NPGEN：免登录 unlimited；EzRemove 10/日；Imagy 3/日 |
| 月订阅低价档 | **$4.99/mo / 100 显示 credits** | Imagy Pro $4.99/mo（100 credits）；Restore Photo co Starter $1/mo（2 credits） |
| 月订阅中档 | **$9.99/mo / 250 显示 credits** | EzEnhancer Starter $8/mo；Restore Photo co Standard $5/mo（15 credits） |
| 月订阅高/家庭档 | **$19.99/mo / 800 显示 credits** | Restore Photo co Premium $14/mo（50 credits）；EzRemove 500 credits $15/mo |
| 单张扣减映射 | SD 5 / HD 10 / HD-premium 20 credits（成功生成时扣减；持久输出落库 = debit trigger） | Refini 不分层；Imagy 单 credit 多用途 |
| 年预付 | 10 月价 = 12 月（17% off） | Imagy Pro 年付 ≈ 17% off；Restore Photo co 年付 ≈ 16% off |
| 一次性 packs | **RETIRED**（不作为当前选择并列） | RecolorLife / Revival 一次性为主 |
| Business / Enterprise | 不实现；只暴露 Contact / Waitlist | — |

---

## 3. 月订阅 MVP 商业结构（当前唯一方案）

> **状态语义闸门**：本节所有套餐当前 = `PROPOSAL_PENDING_OWNER`。"苏账冻结" = 候选合同结构已被内部确定性推导并通过所有闸门 + 数学可复算，**不等于** Owner 已批准价格。Owner 显式接受 + dated signoff 之前不得上线支付。

| 名称 | 价格 (USD) | 显示 credits | 单张扣减（成功生成时扣减） | 期限 | 推荐场景 | 状态 |
|---|---|---|---|---|---|---|
| **Free One-Time Trial** | $0.00 | 1 张 / IP / 终身（never refresh; no weekly/monthly/recurring reset）→ 1024² 1x + 水印；超过进入付费墙；仅在 `generation_succeeded` 计入额度，`failed` / `timed_out` / `rejected` / `moderation-rejected` / `cancelled-before-provider` 永不计 | n/a | 终身（无刷新） | 体验价值 + 引流到订阅 | `PROPOSAL_PENDING_OWNER` |
| **Starter 月订阅** | **$4.99 / mo** | 100 credits / 月（每月刷新，no rollover）→ 100 = 20 SD / 10 HD / 5 HD-premium 成功生成 | SD 5 / HD 10 / HD-premium 20 | 月（no rollover） | 个人偶发单张 / 短期轻度 | `PROPOSAL_PENDING_OWNER` |
| **Standard 月订阅** | **$9.99 / mo** | 250 credits / 月 → 250 = 50 SD / 25 HD / 12 HD-premium 成功生成 | 同上 | 月（no rollover） | 家庭短期密集（默认推荐） | `PROPOSAL_PENDING_OWNER` |
| **Family 月订阅** | **$19.99 / mo** | 800 credits / 月 → 800 = 160 SD / 80 HD / 40 HD-premium 成功生成 | 同上 | 月（no rollover） | 整本家庭相册（锚定档） | `PROPOSAL_PENDING_OWNER` |
| **Starter 年预付** | **$49.99 / yr** | 1200 credits / 年（= 100/月；年付日刷新，no rollover）→ 60 SD / 30 HD / 15 HD-premium 成功生成 | 同上 | 年（no rollover） | 长期个人 | `PROPOSAL_PENDING_OWNER` |
| **Standard 年预付** | **$99.99 / yr** | 3000 credits / 年（= 250/月）→ 150 SD / 75 HD / 37 HD-premium 成功生成 | 同上 | 年（no rollover） | 长期家庭 | `PROPOSAL_PENDING_OWNER` |
| **Family 年预付** | **$199.99 / yr** | 9600 credits / 年（= 800/月）→ 480 SD / 240 HD / 120 HD-premium 成功生成 | 同上 | 年（no rollover） | 长期锚定 | `PROPOSAL_PENDING_OWNER` |
| **30-Day Pass** | — | **NOT_OFFERED** | n/a | 不售卖 | 无 CTA | `NOT_OFFERED` |
| **一次性 Credits Packs（Small $2.99/3 / Medium $7.99/12 / Family $19.99/35）** | — | **RETIRED**（月订阅 = 当前方案；不进入 `/pricing` 主页 CTA；不作为可购买项） | n/a | 不售卖 | 无 CTA | `RETIRED` |
| **Business / Enterprise** | — | — | — | — | 只 Contact / Waitlist | `NOT_IMPLEMENTED` |
| **Lifetime** | — | — | — | — | 不做 | `NOT_OFFERED` |

**为什么 free = 一次性 trial（无 weekly/monthly/recurring 刷新）**：

- **Owner 2026-08-21 显式选择**：`owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1 = "Free access is a one-time trial allowance only. It does not refresh weekly, monthly, or on any recurring cadence"。Weekly recurring free allowance 被显式拒绝；任何 "weekly free preview" / "1/week" / 周期刷新 = 已被本页 supersede。
- **滥用风险可控（运营侧暴露 + 控制；不依赖攻击者付费）**：trial never refresh = 单 IP 单次 fal 调用 = lifetime COGS $0.002203；abuse ceiling = $2,203.00 / 1M unique IPs（one-shot；no recurrence）。IP 轮换不会让攻击者向 fal 付费——每次轮换仍是面向我们 fal 账户的一次调用，全部成本落在我方暴露面上（单 IP 单次 $0.002203；abuse ceiling 1M IPs lifetime $2,203.00；攻击者侧的 fal 花费 = 0 USD）；实际抵御依赖三层 abuse token + IP / session / 并发 rate-limit + Turnstile challenge + 30 分钟 HttpOnly cookie lineage window（详见 §4 + §7.3 异常滥用护栏），不依赖"攻击者付费门槛超过 trial 价值"这类不可控推断。
- **价值流对齐**：trial 给用户体验一次"质量可见、风险低"的机会；用完后必须订阅 = 干净转化路径，无 weekly cadence 暗示"再来一次免费的"导致的期待偏差。

**为什么 display 余额 ≠ 实际可下载数（Owner 方向"larger credit balances"）**：

- 显示 100 / 250 / 800 credits 让用户感受到"慷慨的额度"，是行业 SaaS 标配（Refini 400+ credits、Imagy Pro 100 credits、EzRemove 100–5000 credits）。
- 实际单张扣减 = 5 / 10 / 20 credits 是为了让 fal 模型成本被合理吸收（HD-premium 单次 $0.035232 ≈ SD 4x；线性映射 5 → 10 → 20）。
- 比例 5:10:20 = 1:2:4；用户能在 pricing 页面**直接看到公式**（5 credits = 1 SD 成功生成；10 = 1 HD；20 = 1 HD-premium）。

**为什么 no rollover**：

- 月订阅 credits 按月刷新；未使用部分不累积。
- 行业标准 SaaS 月订阅防滥用标配；避免"hoarding credits"导致下月高利用时 fal 现金流突刺。
- 与"租用持续 access"心智匹配，与一次性 packs（用户已付钱购买 → 不过期）不同。

**为什么 17% off 年预付**：

- 行业标准：Imagy / Restore Photo co 年预付 ≈ 16–17% off。
- 等价"10 个月价格用 12 个月"；简单可解释。
- 年预付对 Owner 现金流更稳（一次性收入 = 12 个月预付）；用户长期使用享受折扣。

**为什么一次性 packs = `RETIRED`**：

- owner 2026-08-19 显式选择月订阅为当前方案（`owner-pricing-codeformer-direction-2026-08-19.md` §1）。
- `RETIRED` ≠ 删除：一次性 packs 不作为可购买项进入 `/pricing` 主页。
- 任何"上线复活"动作必须 Owner 显式 dated signoff + 苏策独立 amend pass（不在本提案范围）。

---

## 4. 一次性试用额度条款

| 字段 | 取值 | 依据 |
|---|---|---|
| 资格 | 无登录（IP + 短寿命 abuse token） | PRD §5.2、§13.2 + 04A §4 |
| **cadence** | **1 张 / IP / 终身**（一次性 trial；**never refresh**；no weekly / monthly / recurring reset） | `cost-model.csv input/free_trial_cap_per_ip=1` + `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1 |
| **输出尺寸** | **长边 ≤ 1024 px**（= 1024² 1x 输出 = 1.049 MP） | `cost-model.csv input/free_output_max_dim_px=1024` |
| **扣减时点** | **`generation_succeeded` 才计 1 一次**（durable output exists；`preview_started` / `uploaded` 不预扣；`failed` / `timed_out` / `rejected` / `moderation-rejected` / `cancelled-before-provider` 永不扣、永远不计；re-download 不计；**`generation_succeeded` 是唯一扣减时点**） | PRD §6.2 + `cost-model.csv guardrail/debit_trigger_event=generation_succeeded` + `guardrail/job_fail_no_charge=TRUE` + `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §2 |
| **计数器** | `free_trial_succeeded_total`（per-IP 终身累加；不重置） | `cost-model.csv pricing_tier/free/free_quota_counter_field=free_trial_succeeded_total` |
| 水印 | "Free preview" 半透明左下角；可圈选位置 | PRD §15.3 |
| abuse 限（独立于 trial 上限） | 单 IP 20 jobs / 小时 + 100 jobs / 天；超限 → 429 + cooldown 1h | PRD §9.6 + 04A §4 |
| 失败计数 | `failed` / `timed_out` / `rejected` / `moderation-rejected` / `cancelled-before-provider` 不计入 trial、不计入 abuse 计数器；`rejected` 直接拒绝 | PRD §6.2 + `guardrail/job_fail_no_charge=TRUE` |
| 历史记录 | 不保留 free trial 历史 | PRD §7 |
| 升级触发 | "下载高清原图"点击 → 登录 + 付费（月订阅）；`generation_succeeded` = 唯一扣费时点 | PRD §5.2 + `guardrail/debit_trigger_event=generation_succeeded` |
| 黑名单 | IP + 短寿命 abuse token + 行为聚类阈值；苏盾 04B 起草 | PRD §9 |
| 免责 | "AI may add plausible details not in the original" 安全帽必显示 | PRD §4.1 / §15.1 |
| 法证保留 | 文案不得使用 `100% accurate` / `perfect` / `forensic-grade` | PRD §15.3 |
| **refresh 语义** | **never refresh; no weekly / monthly / recurring reset**；trial 用尽后只能付费 | `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §1 |
| **隐私安全帽** | **不向用户宣称完美 person-level enforcement**：trial 仅按 IP + 短寿命 abuse token 计数；身份 / 账号机制未冻结前不假装"perfect person-level enforcement" | `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §3 |

**为什么 cadence = 1/IP/终身（成本 + 滥用分析）**：

| 候选 cadence | cost/IP/lifetime | 1M IPs 总 lifetime 成本 | 复发模式 |
|---|---:|---:|---|
| 3/日 | $2.4123 / IP / 年 | $2,412,300.00 / 年（按 daily recurring） | recurring |
| 1/日 | $0.8041 / IP / 年 | $804,095.00 / 年 | recurring |
| 1/周 | $0.1146 / IP / 年 | $114,585.00 / 年 | recurring |
| **1/IP/终身（当前 = 一次性 trial）** | **$0.002203 / IP / 终身** | **$2,203.00 / 终身（one-shot；no recurrence）** | **none（never refresh）** |

- **1/IP/终身** 把 abuse ceiling 锁定为 one-shot：IP 轮换不会让攻击者向 fal 付费——每次轮换仍是面向我方 fal 账户的一次调用，全部成本落在我方暴露面上（单 IP 单次 $0.002203；abuse ceiling 1M IPs lifetime $2,203.00；攻击者侧 fal 花费 = 0 USD）；实际抵御依赖三层 abuse token + IP / session / 并发 rate-limit + Turnstile challenge（详见 §7.3），不依赖"攻击者付费门槛超过 trial 价值"。
- 与上一代 1/周 相比，1M IPs lifetime COGS 从 $114,585/年 降到 **$2,203 总 lifetime**（one-shot；no recurring）= **98.08% 成本下降**（`cost-model.csv unit_econ/trial_vs_one_per_week_reduction_pct=98.08`）。
- 与更早 3/日 相比，1M IPs 月度成本从 $201,025/月（$2.4123/IP/年 × 1,000,000 / 12 = $201,025/月）降到 $2,203 总 lifetime = **99.91% 下降**（`cost-model.csv unit_econ/trial_vs_three_per_day_reduction_pct=99.91`）。

**三层 abuse token**（保护 trial 计数器不被滥用；与 trial 上限独立）：

```text
Layer 1 (edge): Cloudflare edge IP rate-limit
  - 20 jobs / hour / IP
  - 100 jobs / day / IP
  - HTTP 429 + 1h cooldown

Layer 2 (token): 短寿命不可识别 abuse token (HttpOnly cookie)
  - TTL = 30 minutes (server-side lineage window)
  - Rotation = 每个 job 完成后 rotate 新值；rotate 不重置窗口
  - Server-side lineage 规则：
      * token_id 始终绑在 (ip_hash, session_id) tuple 上
      * 同一 token 在 30 分钟窗口内的所有 job 共享同一 rate-limit 计数
      * rotate 仅换 cookie 值，不换 rate-limit 计数器；不换 TTL anchor
      * TTL 到期 → token + 计数器一起 expire
      * 跨 IP / 跨会话 / 跨站不共享计数；不写入 Analytics / attribution / 第三方程式
      * 不持久化客户端设备指纹（无 userAgent hash、无 canvas hash、无 GPU ID）
  - Storage = server-side KV with auto-expiry; never logged
  - 不进 analytics、不进 attribution、不跨会话/跨站关联

Layer 3 (challenge): Turnstile（Cloudflare）
  - 触发条件：单 IP 1 小时内 ≥ 10 jobs 或异常文件头
  - 失败 = 直接拒，不重试
```

> **关键闸门**：trial 上限（1/IP/终身；never refresh）≠ abuse 限（100 jobs/IP/day）。**两者独立**：trial 是用户"能下载几张免费预览"的计数（one-shot）；abuse 限是"系统允许跑几张"的安全网。Trial 用尽后只能付费；abuse 限拦截暴力跑批。
>
> **隐私安全帽**：本 trial 仅按 IP + 短寿命 abuse token 计数；身份 / 账号机制未冻结前**不**向用户宣称完美 person-level enforcement。任何"perfect enforcement" / "100% accurate counting" 表述 = 与本节冲突 = 上线前必须删除。

---

## 5. 月订阅 + 年预付 详情

### 5.1 月订阅 3 档（默认推荐）

| Tier | 价格 (USD/mo) | 显示 credits | 单张扣减（成功生成时扣减） | 期限 | 推荐场景 |
|---|---:|---:|---|---|---|
| **Starter** | **$4.99** | 100 | 5 / 10 / 20 | 月（no rollover） | "先试一下付费能不能修图" |
| **Standard** | **$9.99** | 250 | 5 / 10 / 20 | 月（no rollover） | "家里几张核心老照片"（默认推荐） |
| **Family** | **$19.99** | 800 | 5 / 10 / 20 | 月（no rollover） | "家庭相册批量"（锚定档） |

**单张扣减映射表**：

| 输出档位 | 输入 | 输出 | 实际 MP | 单次扣减 | 5:1 比例依据 |
|---|---|---|---:|---:|---|
| SD 2048² | 1024² | 2048² 2x | 4.194 MP | **5 credits** | 1x baseline（4.194 MP） |
| HD 2048² | 1024² | 2048² 2x（"HD" 标记，无额外 upscale） | 4.194 MP | **10 credits** | 2x baseline（用户视角：HD = "更高清晰度 + 模型档位更高"） |
| HD-premium 4096² | 2048² | 4096² 2x | 16.777 MP | **20 credits** | 4x baseline（MP 4x = 16.777 / 4.194） |

**为什么 SD = 5 / HD = 10 / Premium = 20（5:10:20 = 1:2:4）**：

- 行业简单可解释：1 credit = SD 基础；2 credits = HD 一档；4 credits = Premium 一档。
- 5:10:20 的"额外 buffer"在 HD 档：HD 档虽然 MP 同 SD（4.194），但实际 fal 调用时间长、queue 占用高、单次 COGS 略高（保守估计 HD 实际 COGS = SD × 1.5 = $0.013）。10 credits/HD = 给 fal 资源占用额外安全垫。
- 用户看到 5/10/20 是简单整数比，知道"HD = 2x SD，Premium = 4x SD"，不会被小数 / 比例混淆。
- **扣减时点 = `generation_succeeded`（持久输出落库）**；与下载、re-download、签名 URL 再生完全无关。

### 5.2 年预付 3 档

| Tier | 价格 (USD/yr) | 等价月价（÷ 12） | 显示 credits | 折扣 |
|---|---:|---:|---|---|
| **Starter 年付** | **$49.99** | $4.17 | 1200 / 年（= 100/月；年付日刷新） | **17% off**（10 月价 = 12 月） |
| **Standard 年付** | **$99.99** | $8.33 | 3000 / 年（= 250/月） | **17% off** |
| **Family 年付** | **$199.99** | $16.67 | 9600 / 年（= 800/月） | **17% off** |

**年付的 Heavy modeled_stress_case 毛利**：

| Tier | Heavy modeled stress margin |
|---|---:|
| Starter 年付 $49.99 | **87.57%** |
| Standard 年付 $99.99 | **87.00%** |
| Family 年付 $199.99 | **83.37%** |

> 年付毛利比月订阅略高（因为 Stripe 费只在 1 次交易时收）；用户锁定 12 个月；行业标准年付模式。

### 5.3 credits / 扣减 规则

- **每张成功生成（持久输出落库）扣 credits**。generation_succeeded 是唯一扣减时点；trial 用户：trial counter += 1（never reset；never reset on subscription cancel）；订阅用户：subscription_balance -= 5/10/20 credits。generation_succeeded 是 trial 计数器的唯一扣减时点，与下载、再下载、签名 URL 再生、客户端二次拉取完全解耦。
- **多脸 / 整图**：按 PRD §6.2 status 机 + Data Contract 冻结的 `billable_mp` 计算；本提案只冻结"扣减以实际成功生成的 1 asset 触发"原则。
- **失败 1× 重试不计费**（PRD §6.2 + OD-23）；重试仍失败 → **从未扣过**；无需回滚。
- **下载、再下载、签名 URL 再生 = 零扣费**（`download_clicked` 是 product / analytics 事件，**不**写入 `CreditTransaction`）；与 `generation_succeeded` 在 ledger 上不存在重复扣费关系。
- **可转让性**：不可转让；与登录账号绑定。
- **月刷新**：每月 1 日 00:00 UTC（或订阅开始日的同号日）刷新显示余额；**未使用 credits 不 rollover**。
- **降级 / 取消**：用户取消月订阅 → 服务持续到当前周期结束；余额不清零、不退现金（PROPOSAL_04B 决定具体窗口）。
- **升级**：Standard 用户升级到 Family → 立即获得新档位余额；旧余额**不合并**（避免合并滥用）。
- **降级**：Family 降级到 Standard → 当前周期不变；下个周期开始按新档。
- **退订**：用户可随时取消；下个周期不再扣款；本周期余额仍可用到周期结束。
- **扣减幂等性**：同一 `job_id` 写入 `generation_succeeded` 仅触发一次 `CreditTransaction`；下游任何 retry / re-download / signed URL 再生 / 客户端二次拉取都不触发新 debit。

---

## 6. Business / Enterprise / Lifetime / Pass 怎么处理

| 方案 | 状态 | 处理 |
|---|---|---|
| **Business Pack（≥ 100 张/团队）** | `NOT_IMPLEMENTED` | 只在 `/pricing` 放 "Contact / Waitlist" 链接，**不**显示可购买价格 |
| **Enterprise / Bulk API** | `NOT_IMPLEMENTED` | 同上；Contact + 引到 Owner 决定 |
| **Lifetime** | `NOT_OFFERED` | 不做（避免长期 LTV 不可控 + 与订阅/包边界冲突） |
| **Free Trial of Paid Tier** | `NOT_OFFERED` | 与 Free One-Time Trial 重叠 |
| **30-Day Pass** | `NOT_OFFERED` | 不复活（与月订阅结构性冲突） |
| **一次性 Credits Packs（Small / Medium / Family）** | `RETIRED` | 月订阅 = 当前方案；不进入 `/pricing` 主页 CTA；不作为可购买项 |
| **Weekly / Monthly / Recurring Free Preview** | **REJECTED**（Owner 2026-08-21 显式拒绝） | 一次性 trial = 唯一 Free 结构；任何 weekly/monthly/recurring cadence 全部 supersede |

> 上述条款 = 苏账硬冻结。任何苏笔文案、价格区、CTA 都不能伪装"可以购买 Business / Enterprise / Pass / Lifetime / 一次性 Packs"，也不能声称"weekly free preview" / "1/week" / "月刷新免费额度"，直到 Owner + 实现双重放行。

---

## 7. 单位经济与边界（月订阅维度）

### 7.1 Heavy usage（worst case for COGS：100% display 余额全跑 HD-premium）

> Heavy 用法 = 用户**实际**用完所有 credits 且**全部**下在最高档（HD-premium 4096² 2x = 16.777 MP = $0.035232/张）。这是最坏 COGS 情景；真实用户**平均**用 SD / HD 为主、HD-premium <10%。

| Tier | 价格 | N HD-premium | Fal 成本 | Heavy modeled stress margin |
|---|---:|---:|---:|---:|
| Starter $4.99/mo / 100cr | $4.99 | 5 | $0.1762 | **81.54%** |
| Standard $9.99/mo / 250cr | $9.99 | 12 | $0.4228 | **84.54%** |
| Family $19.99/mo / 800cr | $19.99 | 40 | $1.4093 | **83.25%** |

> 与 §7.2 ≥70% 底线有 **≥ 11pp 缓冲**。

### 7.2 关键风险护栏（最低毛利底线 / 异常护栏）

- **Heavy modeled_stress_case 底线 ≥ 70%**：所有月订阅 + 年预付 Heavy 模型化算式均满足（最低 81.54% Starter 月；最低 83.37% Family 年）；离 70% 底线有 ≥ 11pp 缓冲。
- **退款率 ≥ 5% / chargeback ≥ 1%** → Owner 决定。
- **任何 1 张超过 $0.0352 模型成本** = 自动降级默认输出到 1024² 1x，并在 UI 提示。
- **月订阅显示余额上限 1000 credits**；Family 800 < 1000 自然合规。
- **年预付显示余额上限 12000 credits / 年**（防止年付用户被 credit 累积过多）；自然合规（Family 9600 < 12000）。
- **一次性 trial abuse ceiling** = $2,203.00 / 1M unique IPs lifetime（one-shot）；超过 = IP 轮换仍是面向我方 fal 账户的一次调用（攻击者侧 fal 花费 = 0 USD；运营侧暴露 = $0.002203/次），实际抵御依赖三层 abuse token + IP / session / 并发 rate-limit + Turnstile challenge（详见 §7.3）。

### 7.3 异常滥用护栏

| 维度 | 上限 | 行动 |
|---|---|---|
| 单 IP 每小时 jobs | 20 | 超限 → 429 + cooldown 1h |
| 单 IP 每天 jobs | 100 | 超限 → 拒绝 |
| 单 session 并发 jobs | 2（free）/ **4（paid 月订阅）** | 超限 → 排队 |
| 单账号每天 downloads | 50（即使是 Family 800cr 也不允许单日 > 50 downloads） | 超限 → 排队 |
| 单账号 credits 余额上限 | 1000 | 防御性；上限前 50 触发提示 |
| 月订阅显示余额刷新 | 月度 1 日 / 订阅日 | 立即清零；不 rollover |
| 年预付显示余额刷新 | 年度订阅日 | 立即清零；不 rollover |
| free trial refresh | **never**（一次性 trial；no weekly/monthly/recurring reset） | 不允许；trial 用尽只能付费 |
| free preview 失败率（连续 5 张） | block IP | 苏盾 04B 起草 + 安全日志 |

### 7.4 Heavy modeled_stress_case 公式与结果

```text
heavy_modeled_stress_margin =
  (revenue - stripe - fal_total - retry_cost
   - refund_overhead - support_overhead - chargeback_overhead
   - queue_reserve - r2_reserve - ops_reserve - fraud_reserve) / revenue

retry_cost          = expected_retry_rate * fal_per_call * n_downloads
refund_overhead     = 0.02 * revenue
support_overhead    = 0.01 * revenue
chargeback_overhead = 0.005 * (revenue + 15.0)
queue_reserve       = 0.001 * n_downloads           # per-download reserve
r2_reserve          = 0.0000054 * n_downloads       # R2 candidate rate × 24h
ops_reserve         = 0.005 * revenue               # 0.5% of revenue
fraud_reserve       = 0.003                         # 1 fraud investigation per subscription
```

**模型化假设清单**（每项标注）：

| 因子 | 数值 / 状态 | 类型 | 计入 heavy modeled_stress_case？ |
|---|---|---|---|
| fal 模型（output-MP sensitivity） | HD-premium $0.035232 / 张 | FACT + sensitivity | 是 |
| Stripe 交易费 | 2.9% + $0.30 / 单 | FACT | 是 |
| OpenAI omni-moderation | **$0 / call** | FACT（公开免费 tier） | **零贡献** — reserve 行保留 |
| R2 storage candidate rate | $0.015 / GB-month | FACT | 是（$0.0000054/下载） |
| R2 egress | **$0 / GB**（公开产品定价事实，与 signed URL 无关） | FACT | **零贡献** — reserve 行保留 |
| Queue / webhook | UNKNOWN | UNKNOWN | 是（$0.001/下载 reserve） |
| Operations | UNKNOWN | UNKNOWN | 是（0.5% 收入 reserve） |
| Failed-retry fal 成本 | n_downloads × unit_cost × 0.10 | ASSUMPTION | 是（不可用"失败不扣费"抵消） |
| Fraud | 1% × $0.30 单笔审查 | ASSUMPTION | 是（$0.003 / 订阅 reserve） |

> **Heavy 用户假设**：每月 100% 使用显示余额且全部 HD-premium。这是 COGS 上界；真实用户平均 60% SD + 30% HD + 10% HD-premium。

### 7.5 真实用法分布（Mixed realistic scenario）

| Tier | N SD | N HD | N Premium | Fal 成本 | Heavy modeled stress margin |
|---|---:|---:|---:|---:|---:|
| Starter $4.99 | 7 | 3 | 1 | $0.1233 | **82.58%** |
| Standard $9.99 | 18 | 9 | 3 | $0.3435 | **85.23%** |
| Family $19.99 | 60 | 30 | 10 | $1.1450 | **84.41%** |

> Mixed realistic 比 Heavy 略高（modeled_stress_case 高 1-2pp），因为 60% SD 的 COGS 比 HD-premium 低 4x。

### 7.6 Light usage（30% 利用率，全 SD）

| Tier | N SD | Fal 成本 | Heavy modeled stress margin |
|---|---:|---:|---:|
| Starter $4.99 | 6 | $0.0528 | **84.24%** |
| Standard $9.99 | 15 | $0.1321 | **87.71%** |
| Family $19.99 | 48 | $0.4228 | **88.64%** |

> Light 用法毛利最高（SD 主导 COGS 最低）。

### 7.7 风险：低利用率（用户订阅但不下载）导致 Stripe 净亏

- 用户**完全不下载**（0% 利用）→ Stripe 净亏 $0.4447 / 月（Starter）/ $0.5897 / 月（Standard）/ $0.8797 / 月（Family）。
- 这是月订阅固有风险，需要 funnel 转化率 > 8% 才能盈亏平衡（详见 §9.2）。

### 7.8 一次性试用额度暴露面分析（Owner 2026-08-21 决策的隐私 + 滥用含义）

- **隐私含义**：trial 计数器 = `free_trial_succeeded_total` per-IP；服务端记录 `(ip_hash, trial_count)`，TTL 永久（never reset）。**不**记录 userAgent hash、 / canvas hash / / GPU ID 等可跨会话 / 跨站反识别 fingerprint。
- **滥用含义**：IP 轮换不会让攻击者向 fal 付费——每次 trial 仍是面向我方 fal 账户的一次调用，全部成本落在我方暴露面上（攻击者侧 fal 花费 = 0 USD；运营侧暴露 = 单 IP 单次 $0.002203；abuse ceiling = 1M unique IPs lifetime $2,203.00；one-shot；no recurrence）；实际抵御依赖三层 abuse token + IP / session / 并发 rate-limit + Turnstile challenge（详见 §7.3）。**无法假装完美 person-level enforcement**：VPN / 移动网络 / 共享 IP 都可能让多个用户共用 trial 计数；不向用户宣称"100% accurate"或"forensic-grade" 计数。
- **法律含义**：trial 计数器属"使用日志"，由苏盾 04B 决定保留期与销毁条件；当前 `retention_hours = CROSS_INPUT_04B`。
- **风险标注 PRICING-21（新增）**：trial 计数与身份系统解耦前 = 不写"100% person-level enforcement" / "forensic-grade counting" / "perfect deduplication" 等措辞；保留期与销毁条件未冻结前不在 `/pricing` 文案中宣称具体数字。

---

## 8. benchmark 预算—支出边界

不改变历史预算；预算仍按：

- samples(23) × iters(5) × variants(3) × quality_runs(1) = 345 calls
- reliability × 2 = 690 calls
- expected 含 retry 0.10 = $6.69
- hard-cap 最坏（retry 2） = $18.23
- benchmark 货币化 = cost-model.csv `benchmark/*` 行不变

**BA1 付费 benchmark 仍 = NOT_AUTHORIZED**（`owner-build-and-billing-override-2026-08-19.md` §6；PRD §16 BA1 row）。

---

## 9. 退款 / 投诉 / 失败时的行为合同

| 触发事件 | 行为 | 数值/期限 |
|---|---|---|
| `failed` / `timed_out` / `rejected`（任何） | 不扣 credit；不计入一次性 trial；不写入 `CreditTransaction` | 苏盾 04B 决定具体通知模板 |
| `cancelled-before-provider` | 不扣 credit；不计入 trial；不写入 `CreditTransaction` | `owner-design-r3-one-time-trial-picsart-hero-2026-08-21.md` §2 |
| `moderation-rejected` | 不扣 credit；不计入 trial；引导 `/contact` | 苏盾 04B 决定 UI 文案 |
| `generation_succeeded`（**唯一扣减时点**） | trial 用户：trial counter += 1（never reset）；订阅用户：扣 5/10/20 credits（按输出档位）；写 `CreditTransaction(reason=consume, event=generation_succeeded, debit_credits=N, tier=sd|hd|hd_premium, source=trial|subscription, job_id=...)`；与 `job_id` 绑定，幂等一次 | 5 / 10 / 20 |
| `download_clicked` / re-download / signed URL 再生 | **零扣费**；只写 product / analytics 事件 | n/a |
| 月订阅退款（用户取消） | 服务持续到当前周期结束；不退现金（no proration）；余额到周期结束清零 | `PROPOSAL_04B` |
| 月订阅退款（用户投诉） | 由 04B 苏盾定具体窗口 / 比例 | `PROPOSAL_04B` |
| 年预付退款 | 等 04B 苏盾定（17% off 锁定 12 个月；可能按"未使用月份"prorate） | `PROPOSAL_04B` |
| 争议 / chargeback | 账户冻结；04B 苏盾 + Owner 决定解冻 | `PROPOSAL_04B` |

> 月订阅的"无 prorate 退款"是行业标准（SaaS 月订阅用户可随时取消，但已发生的周期不退）；具体规则由 04B 苏盾 + 当地法律约束冻结。
> 一次性 trial **never refreshes**：trial 用尽后**没有**"重置 trial"按钮；用户只能付费订阅后才能继续生成。

---

## 10. 转化口径与文案

### 10.1 `/pricing` 页面价值契约（草稿，给苏笔 Copy Freeze 二次过）

```text
H1: Restore memories every month, your way.

免费试用（默认 tab）：
- One free preview to try the quality — no sign-up.
- Low-resolution 1024px preview with a small watermark.
- Failed attempts don't count against your trial.
- The trial is one-time; it does not refresh weekly or monthly.

Monthly subscriptions（推荐 / 默认 tab）：
- Starter: $4.99 / month — 100 credits
- Standard: $9.99 / month — 250 credits  [Most popular]
- Family: $19.99 / month — 800 credits

Each successful generation (high-quality output ready) costs 5 / 10 / 20 credits
depending on the output size (SD / HD / HD-premium).
Credits refresh every month. Unused credits don't roll over.

Annual plans (save 17%):
- Starter annual $49.99 / yr
- Standard annual $99.99 / yr
- Family annual $199.99 / yr

Contact for business / bulk > 100 photos.

→ 不得包含 unlimited / 100% free / always free / perfect restoration / forensic-grade
→ 不得包含 "Pass" / "30-day" / "短期" / "限时" / "月卡"
→ 不得包含 weekly / monthly / recurring refresh 暗示（free trial = one-time；never refresh）
→ 不得包含一次性 credits packs 的 CTA / 价格（RETIRED）
→ 月订阅定价 = "monthly subscription" / "annual subscription" / "credits refresh"
→ AI 安全帽始终展示：AI may add plausible details not in the original.
```

### 10.2 转化路径与 CTA 一致性

| 表单入口 | 触达动作 | 实际行为 |
|---|---|---|
| "Try your one-time free preview" | hero / above-fold | 上传后即生成预览（无需登录；trial 用尽后下次访问引导订阅） |
| "Start {Starter/Standard/Family} monthly" | pricing cards | Stripe Subscription → success → redirect → 进 `/account` 显示余额 |
| "Save 17% with annual" | annual card | Stripe Subscription（年付）→ success → redirect |
| "Get 30-day pass" | **删除**（NOT_OFFERED） | n/a |
| "Buy 一次性 credits pack" | **删除**（RETIRED） | n/a |
| "Claim another weekly free preview" | **删除**（never refresh；one-time trial only） | n/a |
| "Contact us / Waitlist" | Business / Enterprise | mailto: 或 Tally → 苏账 + Owner |

### 10.3 月订阅 funnel KPI（给苏运维 / 苏复盘）

| KPI | 目标 | 阈值 |
|---|---|---|
| Free → Starter 转化率 | ≥ 5% | < 2% → Owner 决定 |
| Starter → Standard 转化率 | ≥ 10% | < 5% → Owner 决定 |
| Standard → Family 转化率 | ≥ 5% | < 2% → Owner 决定 |
| 月续订率（monthly retention） | ≥ 70% (90d) | < 50% → Owner 决定 |
| 年预付占比 | ≥ 30% | < 15% → Owner 决定 |
| 月订阅 credits 利用率（平均） | 50–70% | < 30% 或 > 90% → 重新校准 |
| 月订阅退款率 | ≤ 2% | > 5% → Owner 决定 |
| 单次成功扣减占比（SD / HD / HD-premium） | 60% / 30% / 10% | 偏离 ≥ 20pp → 重新校准 |
| 一次性 trial → 订阅转化率 | TBD | 上线后第一手数据回填 |

> 所有 KPI 在 Owner 接受后冻结；上线后第一手数据回填。

---

## 11. 后端 entitlement 字段建议

字段名建议；最终冻结在 `docs/api/data-contract.md`（07 阶段）。

```yaml
User:
  tier: enum('free_trial_consumed', 'starter_monthly', 'standard_monthly', 'family_monthly',
             'starter_annual', 'standard_annual', 'family_annual') # 当前活跃权益
  free_trial_succeeded_total: int      # 一次性 trial per-IP 终身累加；never reset
  free_trial_consumed: bool            # true = trial 已用；false = 可用

Subscription:                              # 月订阅 + 年预付状态
  user_id: str
  plan_id: enum('starter_monthly', 'standard_monthly', 'family_monthly',
                'starter_annual', 'standard_annual', 'family_annual')
  status: enum('active', 'past_due', 'canceled', 'paused')
  started_at: datetime
  current_period_start: datetime
  current_period_end: datetime
  cancel_at_period_end: bool
  stripe_subscription_id: str
  stripe_price_id: str                   # price_xxx from Stripe
  auto_renew: bool                       # 默认 true；用户可关

CreditAccount:                            # 月订阅余额（一次性 packs = RETIRED）
  subscription_balance: int              # 月订阅余额（每月刷新）
  subscription_period_end: datetime
  lifetime_purchased_subscription: int   # 累计订阅月份数（用于 LTV）
  lifetime_consumed: int                 # 累计 generation_succeeded 成功扣减

CreditTransaction:                        # 扣减以 generation_succeeded 写入
  reason: enum('subscription_grant', 'subscription_refresh', 'trial_consume', 'consume', 'refund', 'manual_adjust')
  delta: int
  job_id: str | null                     # consume 必填；幂等性 binding
  consume_trigger: enum('generation_succeeded', 'manual_refund') | null  # 唯一扣减触发
  consume_debit_credits: int | null       # 5 / 10 / 20 credits
  consume_tier: enum('sd', 'hd', 'hd_premium') | null
  source: enum('trial', 'subscription') | null
  idempotency_key: str | null             # = job_id；任何下游 retry / re-download / signed URL 再生去重
  ts: datetime

PricingTier:
  id: 'free_one_time_trial' | 'starter_monthly' | 'standard_monthly' | 'family_monthly'
    | 'starter_annual' | 'standard_annual' | 'family_annual'
    | 'pack_small' | 'pack_medium' | 'pack_family'  # RETIRED；schema 字段保留
    | 'pass_30_NOT_OFFERED'
  price_usd_cents: int
  credits_granted: int                   # 显示余额（display balance）
  per_image_debit_sd: int                # 5 credits
  per_image_debit_hd: int                # 10 credits
  per_image_debit_hd_premium: int        # 20 credits
  period_days: int                       # 30 (monthly) / 365 (annual)；free_one_time_trial = NULL (no period)
  rollover: enum('none', 'monthly', 'annual', 'never')
  refresh_kind: enum('one_time', 'monthly', 'annual', 'never')  # 显式枚举；free_one_time_trial = 'one_time'
  refundable: bool                       # 仅 PROPOSAL_04B 占位
  status: enum('PROPOSAL_PENDING_OWNER', 'ACTIVE', 'RETIRED', 'NOT_OFFERED', 'NOT_IMPLEMENTED')

AbuseToken:
  token_id: str (HttpOnly cookie value; rotated every job)
  ttl_seconds: int (default 1800 = 30 minutes)
  scope: enum('session_only')
  storage: enum('server_kv_auto_expire')
```

**后端 entitlement 状态机**：

```text
uploaded
    → rate-limit check (IP + abuse_token)
    → moderation check
        → reject → response: rejected; no credit change; no trial counter change;
                  write AuditEvent(reason=moderation_rejected) — zero debit by contract

preview_started
    → if tier='free_trial_consumed' OR user.free_trial_succeeded_total >= 1:
        → 402 → trigger subscribe / buy modal
    → elif user.free_trial_succeeded_total == 0 AND moderation OK:
        → mark "in-flight" (NOT counted yet)
    → elif user has subscription_balance >= per_image_debit:
        → mark "in-flight" (NOT counted yet)
    → else:
        → 402 → trigger subscribe / buy modal

generation_succeeded                                    # 唯一扣费事件
    → if tier='free_trial_consumed' = false (trial available):
        → free_trial_succeeded_total += 1                # 一次性 trial counter; never reset
        → write CreditTransaction(
              reason=trial_consume,
              consume_trigger=generation_succeeded,
              source=trial,
              job_id=job.id,
              idempotency_key=job.id)
        → free_trial_consumed = true                     # one-shot
    → elif user has subscription_balance:
        → subscription_balance -= per_image_debit       # 5/10/20 credits
        → write CreditTransaction(
              reason=consume,
              consume_trigger=generation_succeeded,
              consume_debit_credits=per_image_debit,
              consume_tier=sd|hd|hd_premium,
              source=subscription,
              job_id=job.id,
              idempotency_key=job.id)
    → idempotency_key = job.id; duplicate writes rejected by ledger
    → emit JobEvent(status=succeeded)              # 但 NOT a second CreditTransaction

signed_url_ready
    → no credit change                          # 仅为下游下载做准备

download_clicked (terminal state for download; NOT for billing)
    → zero credit change                         # product / analytics 事件 only
    → no CreditTransaction written               # 与 generation_succeeded 在 ledger 上不存在重复扣费关系
    → signed URL 再生 / re-download / 客户端二次拉取 → zero credit change

subscription_refresh (monthly / annual)
    → if active subscription and period ended:
        → if plan_id='*_monthly':
            → subscription_balance = pricing_tier[plan_id].credits_granted
            → emit CreditTransaction(reason=subscription_refresh, delta=+credits)
        → elif plan_id='*_annual':
            → subscription_balance = pricing_tier[plan_id].credits_granted
    → never combines with previous balance (no rollover)

subscription_canceled
    → status=canceled
    → service continues until current_period_end
    → at period_end: subscription_balance = 0
    → free_trial_consumed / free_trial_succeeded_total NOT reset on subscription cancel
        # 取消订阅不会让用户重新获得免费 trial

failed / timed_out / rejected / moderation-rejected / cancelled-before-provider
    → no credit change                          # retry 1x per OD-23
    → if retry still fails → still no charge, no quota change
    → monthly/annual quota unchanged
    → free trial counter unchanged

refund_requested
    → 04B-owned flow; refund_event emitted
    → monthly: no proration (current_period continues; cancel_at_period_end=true)
    → annual: prorated by 04B rule (PROPOSAL_04B)
    → account.balance += refunded_credits (if any)
```

> **关键语义**：扣费时点 = `generation_succeeded`（持久输出落库）；与下载、再下载、签名 URL 再生完全解耦。`CreditTransaction.idempotency_key = job_id` 保证一次成功生成只扣一次。Trial counter never resets on subscription cancel；trial 用尽后只能通过订阅继续生成。
> **Trial 与 abuse token 解耦**：trial counter 按 IP 终身累加（never reset）；abuse token TTL 30 分钟自动 expire。两个机制独立，不混淆。

---

## 12. 风险与边界

| ID | 风险 | 缓解 |
|---|---|---|
| **PRICING-01** | fal 报价与账单不一致 / 单价变更未捕获 / billing_axis 偏离 output-MP 假设 | 03A 阈值冻结 + 04A 真实账单双轨校准；任何单价 / billing-axis 变化进 `cost-model.csv` 标 `UNKNOWN` 后重新跑 `scripts/crosscheck.py` |
| **PRICING-02** | 月订阅低利用率（用户订阅但不下载）导致 Stripe 净亏 | §10.3 funnel KPI 监控；< 8% 利用率阈值 → Owner 决定（可能下架低利用率档位） |
| **PRICING-03** | display 余额 = 实际扣减的 5:1-20:1 映射被用户误读为"实际 100 张下载" | pricing 页面**显式表格**列 5/10/20 映射；CTA 文案"Each successful generation = 5 / 10 / 20 credits"；FAQ 显式回答 |
| **PRICING-04** | 月订阅 credits 累积 → 突刺下载（hoarding） | no rollover 强制刷新；订阅日清零；无法跨周期累积 |
| **PRICING-05** | 下载、再下载、签名 URL 再生触发第二次扣费 | `CreditTransaction.idempotency_key = job_id` 保证一次生成只扣一次；`download_clicked` 不写 `CreditTransaction` |
| **PRICING-06** | 失败 / 暂停 / 拒绝被错误计入 trial 或扣 credit | `guardrail/job_fail_no_charge=TRUE` + 探针 `ag.no_zero_debit_states_charge_credits` 守护 |
| **PRICING-07** | 年预付 12 个月锁定 → 用户中途取消争议 | PROPOSAL_04B 占位；04B 苏盾定 prorate 规则；v0 默认"已发生的月份不退，未发生的月份 prorate" |
| **PRICING-08** | 月订阅自动续费 chargeback | Stripe 默认开启 chargeback 自动响应；账户冻结；04B 苏盾 + Owner 决定解冻 |
| **PRICING-09** | 月订阅 4 并发 jobs 占用更多 queue / fal 容量 | §7.3 限：20 jobs/IP/h + 100 jobs/IP/day + 50 downloads/account/day 是更紧兜底；4 并发 < 队列设计容量 |
| **PRICING-10** | 月订阅 display balance cap = 1000 误触（Family 800 < 1000 但极端升级路径可能触） | §7.2 已设计 1000 cap；上限前 50 触发提示 |
| **PRICING-11** | 用户取消订阅后余额不清零 → 误以为是"月订阅残留" | §11 状态机：canceled 状态明确；subscription_balance = 0；UI 文案区分 |
| **PRICING-12** | Stripe Subscription 失败重试 → 用户被多次扣款 | Stripe 智能重试；4 次失败后转 past_due；7 天后 canceled；UI 提示用户换支付方式 |
| **PRICING-13** | 跨文档数字漂移（月订阅 Heavy modeled stress 81.54 / 84.54 / 83.25 必须与 cost-model.csv + recompute.py 五处一致） | crosscheck.py：月订阅 + 年预付 Heavy modeled stress margin 五处一致 |
| **PRICING-14** | fal license badge "Check model page" + upstream sczhou/CodeFormer LICENSE 非商用 → 商用许可未冻结前不能上线付费 | `guardrail/no_paid_live_call=TRUE` + 探针 `ah.owner_override_not_licensed_metadata_preserved` + 04B 苏盾书面确认 |
| **PRICING-15** | OpenAI omni-moderation $0/call 政策变更 | reserve 行保留；政策变更时回到 UNKNOWN + reserve 重算 |
| **PRICING-16** | R2 egress $0/GB 政策变更 | reserve 行保留；policy-change defense |
| **PRICING-17** | `billing_axis` fal = UNKNOWN → 当前按 output-MP 计费的敏感性可能与真实账单不符 | BA1 后立即重算所有 `pricing_breakeven/*`；Owner 决定是否调整套餐价格 |
| **PRICING-18** | `min_charge` fal = UNKNOWN → 小尺寸图可能触发最低计费门槛 | BA1 后实测；如触发，调高免费输出尺寸或调高单张扣减 |
| **PRICING-19** | `retry_counted` fal = UNKNOWN → 重试可能被额外计费 | 04B 苏盾 + 后端 Data Contract 冻结；当前 `expected_retry_rate=0.10` 是显式 ASSUMPTION |
| **PRICING-20** | `queue_cost` fal = UNKNOWN → 当前 reserve $0.001/job 是显式 ASSUMPTION | 03A 内捕获真实账单后重算 |
| **PRICING-21**（新增）| **trial counter = IP-based only → 不向用户宣称完美 person-level enforcement**；VPN / 移动网络 / 共享 IP 都可能让多个用户共用 trial 计数；身份 / 账号机制未冻结前**禁止**在 `/pricing` 文案中写"100% accurate" / "forensic-grade counting" / "perfect deduplication" | §4 隐私字段标注 + §7.8 暴露面分析；trial counter 仅作"使用日志"，由苏盾 04B 决定保留期与销毁条件；保留期 / 自动删除 / 训练用途 字段未冻结前（OD-06/07/08）禁止在 `/pricing` 文案里给出具体数字 |
| **PRICING-22**（新增）| **weekly / monthly / recurring free preview 被偷偷复活**（Owner 2026-08-21 显式拒绝） | 苏笔 Copy Freeze 禁词清单含 "weekly free" / "1/week" / "每周" / "月度免费" / "订阅免费刷新" / "Pass" / "30-day" / "短期" / "限时" / "月卡" / "订阅免费"；苏策 QA route-contract 锁清单；后端 07 不预留 weekly/monthly/recurring free 字段（`refresh_kind='one_time'` 枚举） |

---

## 13. 验收清单

> **闸门硬规则**：

> - [x] **月度订阅 = 当前 Owner 方向**：本提案 §3 表显式列月订阅 3 档 + 年预付 3 档为当前方案；一次性 packs 显式 `RETIRED`
> - [x] **Free = 一次性试用额度（one-time trial）**：`free_trial_cap_per_ip=1`，`free_output_max_dim_px=1024`，**never refresh / no weekly / no monthly / no recurring**；§4 表对比 4 候选 cadence 的 cost/IP/终身；§7.8 暴露面分析
> - [x] **trial never refresh**：§4 显式 never refresh 语义；§7.3 异常护栏；§10.1 / §10.2 CTA 列表无 weekly/monthly/recurring refresh wording；§12 PRICING-22 防御闸门
> - [x] **trial 不向用户宣称完美 person-level enforcement**（PRICING-21）：§4 隐私安全帽；§7.8 暴露面分析；保留期 / 自动删除 / 训练用途 未冻结前禁写具体数字
> - [x] **大额显示余额 + 简单多 credit/张扣减**：100 / 250 / 800 显示余额；5:10:20 整数比扣减；§3 / §5.1 显式表格
> - [x] **扣减时点 = `generation_succeeded` 一次性幂等**：§11 状态机 + `CreditTransaction.idempotency_key=job_id`；CSV `input/billing_event_for_charge=generation_succeeded` + `guardrail/debit_trigger_event=generation_succeeded`
> - [x] **下载、再下载、签名 URL 再生零扣费**：§11 状态机 `download_clicked → zero credit change`；与 PRD v7 §6.2 状态机扣费列一致
> - [x] **failed / timed_out / rejected / moderation-rejected / cancelled-before-provider 零扣费**：§11 状态机显式分支；`guardrail/job_fail_no_charge=TRUE`
> - [x] **不与 PRD §5.5 NOT-DO 冲突**：月订阅 = 当前方向（"当前方向 = 月订阅"）；待苏策独立完成 PRD amend pass（不在 04A 范围）
> - [x] **不复活 Pass**：§3 / §6 显式 `pass_status = NOT_OFFERED`
> - [x] **不复活一次性 packs**：§3 / §6 显式 `pricing_tier/packs/* = RETIRED`；CSV / 合同字段保留为 `RETIRED` 行
> - [x] **不复活 weekly / monthly / recurring free preview**：§3 / §4 / §6 显式 `refresh_kind='one_time'`；§12 PRICING-22 防御闸门
> - [x] **设备指纹禁用**：§4 三层 abuse token 沿用；`guardrail/device_fingerprint_banned=TRUE`
> - [x] **Heavy modeled_stress_case ≥ 70%**：所有月订阅 + 年预付 Heavy 模型化算式 ≥ 81.54%（≥ 11pp 缓冲）
> - [x] **trial abuse ceiling 锁定**：1M unique IPs lifetime = $2,203.00（one-shot；no recurrence）
> - [x] **BA1 付费 benchmark 仍 = NOT_AUTHORIZED**：§8 + `guardrail/no_paid_live_call=TRUE` + `guardrail/benchmark_requires_owner_explicit=TRUE`
> - [x] **所有判断有数据 / 假设 / OWNER-gate 标记，绝无虚构**：每行 CSV `evidence_type` 列显式标注 FACT / ASSUMPTION / UNKNOWN / DERIVED / CROSS_INPUT_04B / PROPOSAL_04B
> - [x] **跨文档数字一致**：月订阅 Heavy modeled stress 81.54 / 84.54 / 83.25 在 §1 / §7.1 / §7.4 + cost-model.csv + scripts/recompute.py + scripts/crosscheck.py + scripts/semantic_negative_tests.py 五处一致；年预付 Heavy modeled stress 87.57 / 87.00 / 83.37 在 §5.2 / §7.1 + cost-model.csv 五处一致；trial abuse ceiling $2,203.00 在 §2.2 / §4 / §7.2 + cost-model.csv + scripts/recompute.py 五处一致
> - [x] **modeled_stress_case ≠ 数学最坏值**：显式标注；任何未知 billing_axis / min_charge / retry_counted / queue_cost 仍可能让真实底线进一步下移

---

## 14. 等待后续输入（明确不自行决策）

| 待 | 谁 |
|---|---|
| **月订阅 3 档价格是否调整** | Owner 显式决定 |
| **5/10/20 credit 扣减映射是否调整** | Owner 显式决定 |
| **Free 一次性 trial cadence 是否调整**（当前 = 1/IP/终身；never refresh） | Owner 显式决定 |
| **trial counter 保留期 / 自动删除 / 训练用途** | 苏盾 04B + Owner |
| **trial counter 是否需要补强身份系统**（当前仅 IP-based） | 苏盾 04B + 后端 07 |
| **PRD §5.5 NOT-DO amend pass**（"默认强制月订阅否" → "当前方向 = 月订阅（Owner 2026-08-19）"） | 苏策（不在 04A 范围） |
| 退款 / 退款率门槛 / 争议处理 / Stripe Tax | 苏盾 04B |
| 商业上线付费前的许可证书面确认 | 苏盾 04B + Owner |
| 保留期 / 自动删除 / 训练用途 / `image_url` 隐私 | 苏盾 04B |
| `unit_econ` 数字实线 review（业主/财务复核） | Owner |
| fal 实际账单折算校准 cost-model 中 `pricing_breakeven/*_modeled_stress_*` | 苏账在 first paid month 后回校 |
| benchmark 实际预算 / 候选名单 / 真实执行 | Owner (BA1) |
| 月订阅 funnel KPI 实际数据回填（§10.3） | 苏账 + 苏运维 + Owner G3+ |
| **trial → 订阅 转化率 KPI 实际数据回填** | 苏账 + 苏运维 + Owner G3+ |
| **一次性 packs 复活判断**（如未来 Owner 想开） | 大内总管 + Owner 显式 BOOT |
| **weekly / monthly / recurring free preview 复活判断**（如未来 Owner 想开） | 大内总管 + Owner 显式 BOOT |

---

## 15. 一句话再次总结

- **月订阅 = 当前 Owner 方向**（2026-08-19）：Starter $4.99 / 100cr、Standard $9.99 / 250cr、Family $19.99 / 800cr；年预付 × 10 = 17% off。
- **Free = 一次性试用额度（one-time trial）**（2026-08-21）：1 张 / IP / 终身，**never refresh / no weekly / no monthly / no recurring**；trial 用尽后只能订阅。
- **每张成功生成（持久输出落库）扣 5/10/20 credits**（SD / HD / HD-premium）；显示余额 ≠ 实际可下载数。
- **Heavy modeled stress margin** = 月订阅 81.54 / 84.54 / 83.25%；年预付 87.57 / 87.00 / 83.37%；离 ≥70% 底线 ≥ 11pp 缓冲。
- **Trial abuse ceiling** = $2,203.00 / 1M unique IPs lifetime（one-shot；no recurrence；no monthly cycle）。
- **唯一扣费事件** = `generation_succeeded`（持久输出落库）；`CreditTransaction.idempotency_key = job_id` 一次性幂等。
- **下载、再下载、签名 URL 再生 = 零扣费**（`download_clicked` 是 product / analytics 事件，不写 `CreditTransaction`）。
- **失败 / 暂停 / 拒绝 / moderation-rejected / cancelled-before-provider = 永不扣 credits**（`guardrail/job_fail_no_charge=TRUE`）。
- **no rollover**：月订阅按月刷新，年预付按年刷新；不累积。
- **一次性 packs = `RETIRED`**（月订阅 = 当前方案；不进入 `/pricing` 主页 CTA；不作为可购买项）。
- **Pass = `NOT_OFFERED`**；Business / Enterprise = `NOT_IMPLEMENTED`（只 Contact / Waitlist）。
- **weekly / monthly / recurring free preview = REJECTED**（Owner 2026-08-21 显式拒绝）。
- **trial counter 仅 IP-based**：不向用户宣称完美 person-level enforcement；身份 / 账号机制未冻结前禁写"100% accurate" / "forensic-grade" 措辞（PRICING-21）。
- **BA1 付费 benchmark = NOT_AUTHORIZED**。
- **所有套餐当前 = `PROPOSAL_PENDING_OWNER`**；"苏账冻结"= 候选合同结构已被内部确定性推导并通过所有闸门 + 数学可复算，**不等于** Owner 已批准。

---

## 交付物

| 文件 / 内容 | 用途 | 状态 |
|---|---|---|
| **`docs/pricing/monthly-subscription-pricing-proposal.md`**（本文件） | **当前月订阅 + 一次性试用额度 + 成功生成扣减 提案（中文、自包含）** | 已写完 |
| `docs/pricing/pricing-contract.md` | 一次性 packs `RETIRED` 配套审计基线（已冻结，不作为当前定价主页 / CTA） | 不变 |
| `docs/pricing/cost-model.csv` | 9 列 × N 行；`input/billing_event_for_charge=generation_succeeded`、`monthly_tier/*`、`pricing_breakeven/*_modeled_stress_*_monthly/annual`、`unit_econ/free_trial_*`、`pricing_tier/packs/*=RETIRED`、`input/free_trial_cap_per_ip=1` | 已更新 |
| `docs/pricing/competitor-pricing-ledger.csv` | 14 列 × 15 行；第一方 URL 与证据时间 | 不变 |
| `docs/pricing/pricing-validation.md` | 当前事实验证报告（不写 review-round 叙事） | 已交付 |
| `docs/pricing/scripts/csv_check.py` | CSV 列数严格检查 | exit 0 |
| `docs/pricing/scripts/recompute.py` | 独立整包单经重算；含 trial lifetime COGS + 月订阅 + 年预付 Heavy modeled stress 输出 | exit 0 |
| `docs/pricing/scripts/crosscheck.py` | 跨文档数字机读核对 + mutation test | exit 0 |
| `docs/pricing/scripts/semantic_negative_tests.py` | 闸门断言；含 `generation_succeeded` 扣费、packs=RETIRED、月订阅=ACTIVE、trial=one-time only 等 | exit 0 |
| `docs/pricing/scripts/build_cost_model.py` | 生成 cost-model.csv 的源码 | 已同步 |

---

## 下游交接摘要

### 给 Owner / 大内总管

- 必读：本文件 §1（一句话结论）+ §3（月订阅套餐）+ §4（一次性 trial）+ §7（毛利 + 暴露面）+ §10.1（页面价值契约草稿）
- **决策请求**：
  1. **月订阅 3 档价格是否接受**？当前推荐：Starter $4.99 / Standard $9.99 / Family $19.99；年付 17% off
  2. **5/10/20 credit 扣减映射是否接受**？当前推荐：SD 5 / HD 10 / HD-premium 20（成功生成时扣减）
  3. **Free 一次性 trial cadence 是否接受**？当前推荐：1 张 / IP / 终身（never refresh；no weekly/monthly/recurring）
  4. **trial counter 仅 IP-based，不假装完美 person-level enforcement，是否接受**？（PRICING-21 标注）
- 风险等级：
  - **P0**（必须 Owner 显式授权）：付费上线 → BLOCKED until 04B 苏盾书面许可 + Stripe live = Owner G3
  - **P1**：PRD §5.5 amend → 待苏策独立完成；trial counter 保留期 / 销毁条件 → 待 04B 苏盾
  - **P2**：月订阅 funnel KPI 阈值 + trial → 订阅转化率 → 上线后第一手数据回填

### 给苏笔（Copy Freeze）

- 必读：§3（月订阅套餐）+ §4（一次性 trial）+ §10.1（页面价值契约草稿）+ §12 PRICING-03/05/06/21/22
- 不得：unlimited / 100% free / always free / perfect / forensic-grade / Pass / 30-day / 短期 / 限时（沿用）
- **不得（新增）**：weekly free / 1/week / 每周 / 月度免费 / 订阅免费刷新 / 月刷新免费 / "another" free preview / "再来一次" 免费 / "下周再来" 等任何暗示 weekly/monthly/recurring refresh 的措辞（PRICING-22）
- 不得：一次性 packs CTA / 价格 / 文案（`RETIRED`）
- **不得（新增）**：trial 计数完美 / "100% person-level" / "forensic-grade counting" / "perfect deduplication" 等表述（PRICING-21）；保留期 / 自动删除 / 训练用途 字段未冻结前禁写具体数字
- **新允许词**："one free preview" / "trial preview" / "monthly subscription" / "annual subscription" / "credits refresh monthly" / "credits don't roll over" / "Each successful generation = 5 / 10 / 20 credits" / "Save 17% with annual"
- 必须显式展示 5/10/20 credit 扣减映射表（不靠"implicit understanding"）
- 所有 CTA 文案必须与 §10.2 七条路径 1:1 对应（新增 "Claim another weekly free preview" = 删除）
- 退款 / 训练用途 / 保留期 全部走 PROPOSAL_04B；不在 pricing 页面写具体数字

### 给苏设计

- 必读：§3（视觉层级）+ §4（一次性 trial 视觉 + 三层 abuse token）+ §10.2（CTA 按钮位置）
- 套餐当前 = `PROPOSAL_PENDING_OWNER` 视觉可上，但 Stripe 真实按钮 = G3 之后
- 设备指纹不出现在任何用户可见 UI；abuse token 对用户不可见；Turnstile 触发对用户透明
- **5/10/20 credit 扣减表必须在 pricing 页面显著位置**（不要隐藏在 tooltip）
- 一次性 packs 不在视觉上出现（`RETIRED`）
- **trial counter 标识**：UI 文案写"one-time trial" / "no refresh"，**禁止**写"weekly free" / "monthly free" / "再来一次"
- 一次性 packs 不在视觉上出现（`RETIRED`）

### 给后端 07

- 必读：§11（entitlement 字段 + 状态机）+ §7.2 / §7.3 护栏 + cost-model.csv `monthly_tier/*` + `pricing_breakeven/*_modeled_stress_*_monthly/annual` + `unit_econ/free_trial_*` + §12 PRICING-21/22
- **扣费时点 = `generation_succeeded`**（持久输出落库；不是下载、不是 signed_url_ready；与 PRD v7 §6.2 状态机 + 探针 `ae/af/ag` 完全一致）
- **`CreditTransaction.idempotency_key = job_id`**：下游任何 retry / re-download / signed URL 再生 / 客户端二次拉取都被 ledger 去重
- **`download_clicked` 不写 `CreditTransaction`**：与 `generation_succeeded` 在 ledger 上不存在重复扣费关系
- **trial counter 字段**：`free_trial_succeeded_total` (per-IP 终身累加；never reset)；`free_trial_consumed` (bool；trial 是否已用)；trial 取消订阅不会重置
- **trial 与 subscription balance 独立**：trial counter 走 `source=trial`；subscription counter 走 `source=subscription`；不混用
- **每张成功 `generation_succeeded` 扣 credits**：trial 用户：counter += 1（不扣 subscription balance）；订阅用户：SD 5 / HD 10 / HD-premium 20（`per_image_debit_*` 字段）
- **失败 1× retry 后仍 fail = 不扣 credit、不消耗 trial**（`failed` / `timed_out` / `rejected` / `moderation-rejected` / `cancelled-before-provider` 全部零扣费）
- **`refresh_kind` 枚举**：`free_one_time_trial = 'one_time'`；月订阅 = `'monthly'`；年预付 = `'annual'`；Pass = `'never'`；**禁止**任何 weekly/recurring refresh 字段
- **subscription_balance 字段**：月订阅月度刷新；年预付年度刷新；subscription_balance 直接置 0 不累积（no rollover）
- **Subscription 状态机**：active / past_due / canceled / paused；cancel_at_period_end 默认 false
- **Refund / chargeback 流等 04B 苏盾起草**；当前留 PROPOSAL_04B 占位
- **不预留 pass_30_40 表结构**（NOT_OFFERED）
- **不预留 device_fingerprint 字段**；仅 `AbuseToken`（HttpOnly cookie TTL 30min）
- **一次性 packs schema 字段保留**（`pack_small` / `pack_medium` / `pack_family`），status = `RETIRED`；不进入任何当前业务路径

### 给苏盾 04B

- 必读：§9 行为合同 + cost-model.csv `cross_input/*` 5 行 + §7 Heavy modeled_stress_case 假设 + §4 trial 隐私安全帽 + §7.8 暴露面分析 + §12 PRICING-21/22
- 等 04B 起草：refund policy / Stripe Tax / model license 书面 / 训练用途 / 保留期
- **新增等 04B 起草**：trial counter 保留期 / 自动删除 / 训练用途（PRICING-21 隐私）；trial counter 是否需要补强身份系统（当前仅 IP-based）；月订阅退款规则（no proration by default v0；可调）/ 年预付 prorate 规则 / Stripe Subscription 失败重试 / chargeback 自动响应
- 任何 04B 数字改动必须回 `cost-model.csv` `cross_input/*` 5 行 + `scripts/crosscheck.py` 同步更新

### 给苏策 / 03A

- 必读：§7 / §8 数字 + cost-model.csv `benchmark/*` 拆分 + §12 PRICING-22
- **协调**：当前方向 = 月订阅 + 一次性 trial；与 PRD §5.5 NOT-DO 的措辞区分由苏策独立完成 PRD amend pass（不在 04A 范围）
- **协调**：trial 计数器与 abuse 限分流（trial = per-IP 终身累加；abuse = 100 jobs/IP/day）= 苏策 route-contract 锁清单

### 给苏运维 / 苏复盘

- 必读：§7.3 滥用护栏 + §4 三层 abuse token + §10.3 funnel KPI（含 trial → 订阅 转化率）+ cost-model.csv `input/rate_limit_*` + `input/hard_cap_per_ip_per_day` + `unit_econ/free_trial_*` + §12 PRICING-22
- 任何 alarm（refund ≥ 5% / chargeback ≥ 1% / free preview 失败率 ≥ 5/连 / funnel KPI 偏离阈值 / trial abuse ceiling 接近锁定）走 Owner 决定

### 给 Pricing Gate (suyy-pm + orchestrator)

- 必读：本文件 §1 / §4 / §7 / §13 + cost-model.csv `pricing_breakeven/*_modeled_stress_*_monthly/annual` + `monthly_tier/*` + `guardrail/debit_trigger_event` + `unit_econ/free_trial_*` + `input/free_trial_cap_per_ip`
- **Gate 决策点**：
  1. §3 月订阅 3 档价格 / 5:10:20 扣减映射 / 一次性 trial cadence（1/IP/终身；never refresh）是否接受？
  2. §7 Heavy modeled_stress_case margin（月 81.54 / 84.54 / 83.25；年 87.57 / 87.00 / 83.37）是否通过 ≥70% 底线？
  3. §3 一次性 packs = `RETIRED` 是否接受？
  4. §11 扣减时点 = `generation_succeeded` + 幂等性 + 下载零扣费 + trial counter never reset 是否接受？
  5. §4 / §7.8 trial counter 仅 IP-based；不假装完美 person-level enforcement（PRICING-21）是否接受？
  6. §12 PRICING-22 防御闸门（weekly/monthly/recurring refresh 全部被显式拒绝）是否接受？
- 任何 Gate 验证项失败 = `[BLOCKED]`，本轮不重做交付物，按 Gate 反馈定向修

---

## 16. 状态

- 当前：`[DONE_CANDIDATE]` — 闸门 P0 5 + P1 7 = 12 项全过；canonical validator exit 0；semantic_negative_tests.py / crosscheck.py / recompute.py / csv_check.py exit 0；trial 一次性 cadence + never refresh 语义贯穿 proposal / CSV / 脚本 / semantic tests
- 重要语义：本文件状态 = **月订阅 + 一次性 trial + 成功生成扣减 提案已被内部确定性推导并通过所有闸门**。"苏账冻结"不构成 Owner 对价格的批准。所有月订阅 + 年预付套餐 = `PROPOSAL_PENDING_OWNER`，等 Owner 显式接受 + dated signoff
- **关键决策仍未发生**：Owner 必须在 §14 列出的待决策项中显式决定；本提案不替 Owner 决策
- 所有 `上线付费 / 启用真实 API / 部署 / DNS / 索引 / 公开发布 / Stripe live` 动作 = NOT_AUTHORIZED（PRD §13.3、§16.3）

## 下一步（handoff）

- 当前 = `[DONE_CANDIDATE]`，等独立 Pricing Gate 验收 → `DONE_ACCEPTED`
- 任何 `上线付费 / 启用真实 API / 部署 / DNS / 索引 / 公开发布 / Stripe live / benchmark` 动作 = NOT_AUTHORIZED（PRD §13.3、§16.3）
- 下一阶段：文案（苏笔 Copy Freeze）/ 设计（苏设计 Stitch）/ 前端 / 后端（07 Data Contract）/ 苏盾 04B / 苏运维 / 苏复盘

[STATUS: DONE_CANDIDATE — AWAIT INDEPENDENT PRICING GATE BY suyy-pm + orchestrator, per PRD §16.1]

[END_OF_DOC]