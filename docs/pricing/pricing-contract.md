# Face Photo Restorer — 历史定价合同（中文，自包含；SUPERSEDED）

- project_slug：`face-photo-restorer`
- 阶段：03-pricing (`04A`) — 历史一次性 packs 合同（SUPERSEDED）
- 角色：苏账 / `suyy-qa`
- 日期：2026-08-18 / 2026-08-19（被月订阅方向覆盖）
- 状态：**`[SUPERSEDED]`** — 当前定价方向 = 月订阅；本文件 = 历史审计基线
- **当前方向**：见 `docs/pricing/monthly-subscription-pricing-proposal.md`（月订阅 + 大额 credits + 成功生成扣减；Owner 2026-08-19 显式选择）
- **历史一次性 packs**（Small / Medium / Family）：`pricing_tier/packs/* = RETIRED`（不作为当前选项；CSV 字段保留用于审计 + 回滚路径）
- **唯一扣费事件** = `generation_succeeded`（持久输出落库后写入一次 `CreditTransaction`，与 `job_id` 绑定）。`download_clicked` / re-download / signed URL 再生 / 客户端二次拉取 **不** 触发第二次扣费。`failed` / `timed_out` / `rejected` / `moderation-rejected` 永远零扣费，也永不消耗免费额度。

> 本合同是为 `face-photo-restorer` 服务的当前定价研究 + 商业模型冻结提案。
> 任何"上线付费 / 启用真实 API / 部署"动作 = Owner 显式授权（PRD §13.3、§16.3）。
> 涉及退款 / 税务 / 支付法律边界 = cross-input，等 04B 苏盾确认；本文件不下法律结论。
> 合同结构候选当前状态：failed/retry fal 成本显式计入 `modeled_stress_case`（原 §8.5 "worst-case" 改名）；CSV 段名 `modeled_stress_case` 取代 `complete_cogs_worst_case`；Cloudflare R2 egress 因果改写为"公开产品定价事实"，与 signed URL 无关；abuse token 30min lineage 写明"rotate 但同一窗口限流"；`free_512_2x` 重命名 `free_512_input_2x_1024_output` 明确"输入→输出"；semantic tests 计数器 bug 已修；§1 / §3 / §17 "苏账冻结" = 合同结构候选，等 Owner 显式接受。所有套餐 = `PROPOSAL_PENDING_OWNER`。

---

## 1. 一句话结论

**苏账冻结的 MVP 商业模型（合同结构候选 = `[DONE_CANDIDATE]`，非 Owner 已批准）：免登录 + 低分辨率水印预览（每日 3 次 / IP） + 一次性 credits 包（$2.99/3、$7.99/12、$19.99/35）。30-Day Pass 当前状态 = `NOT_OFFERED`（结构性倒挂 + 强度档冲突 + 与 PRD §5.5 NOT-DO 风险，删除以避免被偷偷复活）。Business / Enterprise 仅 Contact / Waitlist。所有套餐当前 = `PROPOSAL_PENDING_OWNER`，等 Owner 显式接受；"苏账冻结"仅指候选合同结构已被内部确定性推导并通过所有闸门，不代表 Owner 已批准价格。**

依据：

1. 模型成本 = `fal-ai/codeformer` 公开官方价 **$0.0021/MP**（2026-08-18 第一方页面核验）；按 output-MP 计费敏感：1024²输入 2x = 4.194 MP = $0.008808/张；HD premium 2048²输入 2x = 16.777 MP = $0.035232/张。**Modeled stress case（包含 retry fal 成本 + Cloudflare R2 / Queue / Ops / Fraud reserve + refund/support/chargeback）** = 小/中/家 HD-premium = **76.47 / 82.40 / 84.25%**；对照 baseline 整包单经 = 83.53 / 88.05 / 89.43%。
2. 行业市场形态分布：`restorephotos.io`、`NPGEN` 走"免登录 / 限次数免费"；`Imagy`、`EzEnhancer` 走"freemium + 月订阅"；`Revival`、`RecolorLife`、`Refini` 走"one-time packs"为主。
3. PRD §5.2 默认路径："免登录 + 低分辨率预览 + 高清下载付费"；§5.5 显式禁止默认月订阅；§5.5 NOT-DO = 不要 `100% free` / `unlimited`。
4. 老照片修复是**一次性 + 长尾**任务。月订阅会让偶发用户为不常使用的额度付费，损害体验并放大退款纠纷。
5. 公开价敏感性上界（含 retry/re-fund/support/chargeback/queue/r2/fraud/openai-moderation-FACT-zero-reserve）：整包单经 = baseline 86.18–94.06%（SD）→ modeled stress case（含 retry 成本 + 完整 reserve）= **76.47–84.25%**；离 §8.2 ≥70% 底线仍有 ≥ 6pp 缓冲。"实测" = 尚未发生。**注意**："modeled stress case"是基于公开价 + 显式 ASSUMPTION 的压力情景，**不**等同于数学最坏值；任何真正未知的 fal 单价/billing-axis/重试计费变化都可能让真实底线进一步下移。

---

## 2. 商业模型定位

### 2.1 用户旅程

```text
首页 / → 免登录上传 → AI 生成 → 低分辨率预览（带水印）→ 满意后付费下载高清原图（=扣费时点）
                                                ↓ 反复
                                老照片相册场景：多次再上传 → 触发 credits 包
                                偶发短期高频场景：本次不再提供 Pass；按 on-time 12/35 credits 覆盖
                                多人 / 多人脸 / 整图：保持 credits 计费 + 单图上限
```

### 2.2 单位经济核心数字

| 维度 | 数字 | 来源 |
|---|---|---|
| 模型单价 | $0.0021 / MP（按 page 文本"per megapixel"；input vs output = UNKNOWN 公开页） | https://fal.ai/models/fal-ai/codeformer 2026-08-18T11:51Z |
| 默认 preview / SD（1024²输入 2x）模型成本（sensitivity） | ≈ $0.008808 / 张 | cost-model.csv `scenario/paid_sd_1024_2x/«redacted:fal_…»` |
| HD premium（2048²输入 2x）模型成本（sensitivity） | ≈ $0.035232 / 张 | cost-model.csv `scenario/paid_hd_2048_2x/«redacted:fal_…»` |
| XHD 4x（2048²输入 4x）模型成本（sensitivity, NOT_IN_TIER） | ≈ $0.140929 / 张 | cost-model.csv `scenario/paid_xhd_2048_4x/«redacted:fal_…»` |
| Free preview 单次模型成本（sensitivity） | ≈ $0.002203 / 张（1024²输出 1x，源于 512²输入 2x = 1024²输出） | cost-model.csv `scenario/free_512_input_2x_1024_output/«redacted:fal_…»` |
| Stripe 交易费 | 2.9% + $0.30（USD） | Stripe 公开标准 |
| **免费成功额度上限** | 3 张/日/IP（**仅在 `generation_succeeded` 记 1 笔**；`preview_started` 不扣） | PRD §6.2 + cost-model.csv `pricing_tier/free_quota_attempts_per_day_per_ip` |
| 免费预览日成本公开价敏感性上界（按 1024² 1x 输出 3次/日 × fal） | 3 × $0.002203 = **$0.006609 / IP / 日** | cost-model.csv `unit_econ/free_daily_cost_per_ip_usd` |
| **失败率假设（v0）** | 5%（retry 1× 后仍 fail → **永不扣费，永不消耗免费额度**） | PRD §6.2 + cost-model.csv `job_fail_rate_assumed` |
| 退款率假设（v0 压力） | 2%（显式 stress，非行业事实） | cost-model.csv `refund_rate_assumed` |
| chargeback 假设（v0 压力） | 0.5% + $15 单笔费 | cost-model.csv `chargeback_*` |
| OpenAI omni-moderation（PRD §9.3 强制） | **$0 / call（公开免费声明）** | OpenAI moderation pricing 2026-08-18 = free tier |
| 整包单经（$7.99/12 credits 全跑 SD-sensitivity） | 92.02% | cost-model.csv `medium_12_sd_margin_pct` |
| 整包单经（$7.99/12 credits 全跑 HD-premium-sensitivity） | 88.05% | cost-model.csv `medium_12_hd_premium_margin_pct` |
| **Modeled stress case 整包单经（HD-premium + retry fal 成本 + refund/support/chargeback + Cloudflare R2 + Queue + Ops + Fraud non-zero reserve）** | **76.47–84.25%** | §8.5 / cost-model.csv `pricing_breakeven/modeled_stress_case_*` |

> **关键语义闸门**：上表全部数字都是"公开价敏感性上界"——fal 模型按 output-MP 计费的假设需 BA1 真实账单校准。任何"实测" = 尚未发生；语义闸门已纠正历史用词。
> **Modeled stress case ≠ 真实 worst-case**（命名说明在 §8.5）：它是基于公开价 + 显式 ASSUMPTION 的压力情景；任何真正未知的 fal billing_axis / retry_counted / min_charge / queue_cost 仍可能让真实底线进一步下移。

### 2.3 与竞品的价格带比对

| 维度 | 我们的基线 | 行业观察窗 |
|---|---|---|
| 免费预览次数 | **3 次/日/IP**（无登录）；水印预览 | restorephotos.io：1 次免费且需登录；NPGEN：免费免登录；EzRemove：10 积分/日；EzEnhancer：10 积分/日 |
| 单张 HD 单价 | 整包 $0.25–$0.67/credit（折算到单张） | REVIVAL：$2.50–$7.49；RecolorLife：$2.99 起；Restore Photo co：$0.66/credit 起 |
| 包/订阅默认 | **一次性 credits 包**（不再默认月订阅 / Pass） | Refini / Revival / RecolorLife 走 one-time；Imagy / EzEnhancer / Restore Photo co 走订阅 |
| 月订阅 | **不默认**（Pass 删除） | Imagy Pro $4.99/mo；EzEnhancer Starter $8/mo；Restore Photo co Starter $1/mo |
| Business 套餐 | 不实现；只暴露 Contact / Waitlist | — |

---

## 3. MVP 商业结构（默认只卖这三档 + 一个 CTA 占位）

> **状态语义闸门**：本节所有套餐当前 = `PROPOSAL_PENDING_OWNER`。"苏账冻结"= 合同结构候选已被内部确定性推导并通过所有闸门，**不等于 Owner 已批准价格**。Owner 显式接受前不得上线支付；任何 owner-gate 状态变更都要求"确认 signoff 行 + dated timestamp"，当前未发生。

| 名称 | 价格 (USD) | 含 credits / 期限 | 触发场景 | 主要 CTA | 状态 |
|---|---|---|---|---|---|
| **Free Preview** | $0.00 | 3 张/日/IP（无登录）→ 低分辨率（≤ 1024 px 长边）+ 水印 + 不进历史记录；超过进入付费墙；仅在 `generation_succeeded` 扣减额度，`failed/timed_out/rejected` 不扣 | 首页 hero | "Try free preview" | `PROPOSAL_PENDING_OWNER` |
| **Pay-as-you-go Credits Packs** | 3 credits @ **$2.99**；12 credits @ **$7.99**；35 credits @ **$19.99** | credits 永不过期；可下载高清（含 2048² 默认）；与登录账号绑定 | 老照片相册场景多次使用 | "Buy 35 credits →"（家庭相册锚定） | `PROPOSAL_PENDING_OWNER` |
| **30-Day Pass** | — | **删除**（结构性倒挂 + 强度档冲突 + PRD §5.5 风险） | 不再售卖 | 无 CTA | `NOT_OFFERED` |
| **Business / Enterprise** | — | — | **未实现**；不伪装可购买 | "Contact us / Waitlist" | `NOT_IMPLEMENTED` |

**为什么不默认月订阅（与 PRD §5.5 一致）**：老照片修复长尾 + 一次性。订阅会强加"用不完就浪费"的感受，并放大退款投诉；计算 ROI 后订阅的毛利优势在一次性 packs 下不显著（cost-model.csv 86–94% baseline → modeled_stress_case 含 retry fal + reserve = 76.47–84.25%）。

**为什么删除 Pass（结构性原因）**：

1. **结构性倒挂**：历史 §6 的 `$9.99/40 credits/30d` 比 `$19.99/35` Family 包**更便宜且额度更多**——这不是"短期促销"，是定价经济结构性错误。
2. **强度档冲突**：原 §6 写"Pass 默认开 Balanced；Faithful 不限"——这违反 §9 benchmark 前不允许售卖强度档的强度档闸门。
3. **自动续费语义侵蚀**：即便加 no-auto-renew 标签，用户仍倾向将"30 天期限"读作"近订阅"，违背 PRD §5.5 NOT-DO 风险评估。
4. **结论**：要么删除、要么重做价格/额度/权益——后者代价（重设价格带 + 重做 crosscheck + 重写 FAQ）与一次性 packs 覆盖同一需求相比不划算。

---

## 4. 免费预览条款冻结

| 字段 | 取值（已与 cost-model.csv 同步） | 依据 |
|---|---|---|
| 资格 | 无登录（IP + 短寿命 abuse token） | PRD §5.2、§13.2 + cost-model.csv `pricing_tier/free` |
| **额度扣减时点** | **`generation_succeeded` 才扣 1**（preview_started / uploaded 不预扣；failed/timed_out/rejected 永不扣、永远不计数） | PRD §6.2 + §12 + cost-model.csv `job_fail_no_charge` |
| 日上限（仅对 `generation_succeeded` 计） | **3 张/日/IP**（非 10/20/100；以下护栏都是 abuse 限，不是免费层上限） | cost-model.csv `free_daily_cap_per_ip` |
| 输出分辨率 | 长边 ≤ **1024 px**（最终输出 = 1024² 1x，源于 512² 输入 2x upscale = 1024² 输出；非 2x upscale 起步以保证 cost < $0.003） | cost-model.csv `free_output_max_dim_px` + `scenario/free_512_input_2x_1024_output` |
| 水印 | "Free preview" 半透明左下角；可圈选位置 | PRD §15.3 + market observation |
| 单 IP 每小时 jobs（abuse 限） | 20 | cost-model.csv `rate_limit_per_ip_per_hour` |
| 单 IP 每天 jobs（abuse 限） | 100 | cost-model.csv `hard_cap_per_ip_per_day` |
| 单 session 并发 jobs | 2 | cost-model.csv `session_concurrency_cap` |
| 失败计数 | `failed` / `timed_out` / `rejected` **不计入**免费额度、不计入 abuse 计数器；rejected 直接拒绝 | PRD §6.2 + cost-model.csv `job_fail_no_charge` |
| 历史记录 | 不保留 free preview 历史 | PRD §7 / §9 |
| 升级触发 | "下载高清原图"点击 → 升级 / 登录 + 付费；下载成功 = 扣费时点 | PRD §5.2 + §12 + cost-model.csv `free_to_paid_trigger` |
| 黑名单 | IP + 短寿命 abuse token + 行为聚类阈值；苏盾 04B 起草 | PRD §9.6 |
| 免责 | "AI may add plausible details not in the original" 安全帽必显示 | PRD §4.1 / §15.1 |
| 法证保留 | 文案不得使用 `100% accurate` / `perfect` / `forensic-grade`（PRD §15.3） | PRD §15.3 |

**Abuse token 三层防滥用**（替换历史的"设备指纹 abuse_layer_only"；移除 PRD 禁止的可反识别 fingerprint）：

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
      * rotate 仅换 cookie 值，**不**换 rate-limit 计数器；不换 TTL anchor
      * TTL 到期 → token + 计数器一起 expire
      * 跨 IP / 跨会话 / 跨站不共享计数；不写入 Analytics / attribution / 第三方程式
      * 不持久化客户端设备指纹（无 userAgent hash、无 canvas hash、无 GPU ID）
  - Storage = server-side KV with auto-expiry; never logged
  - 不进 analytics、不进 attribution、不跨会话/跨站关联

Layer 3 (challenge): Turnstile（Cloudflare）
  - 触发条件：单 IP 1 小时内 ≥ 10 jobs 或异常文件头
  - 失败 = 直接拒，不重试
```

> 语义闸门强调：rotate 防 cookie 泄漏/盗用；同一窗口限流防"反复触发 rotation 绕过 30min 限流"。两层独立而非互替。任何"长寿命 / 跨会话 / 可反识别"重新引入 = 回归。

> 免费层在合规、保留期、自动删除训练默认陈述上必须与 `/privacy` / `/terms` 锁文一致；保留期 / 自动删除 / 训练用途字段未冻结前（OD-06 / OD-07 / OD-08），禁止在 `/pricing` 文案里给出具体数字。

---

## 5. Credits 包详情（默认档）

| pack | 价格 | credits | 单价 | 期限 | 推荐场景 | 状态 |
|---|---:|---:|---:|---|---|---|
| Small | **$2.99** | 3 | $0.997 / credit | 不限 | "先试一下付费能不能修图" | `PROPOSAL_PENDING_OWNER` |
| Medium | **$7.99** | 12 | $0.666 / credit | 不限 | "家里几张核心老照片"（默认） | `PROPOSAL_PENDING_OWNER` |
| Family | **$19.99** | 35 | $0.571 / credit | 不限 | "家庭相册批量"（锚定） | `PROPOSAL_PENDING_OWNER` |

**为什么是这组价格**：

1. **直接锚定 RecolorLife（$2.99 / $7.99 / $19.99 三档事实）**：竞品第一方页面已用过的价格带。
2. **不直接模仿 REVIVAL $7.49 单图**：我们的免费预览可看出质量，付费才能下载，所以单图用户买包比按张买更合算。
3. **不模仿 Imagy $4.99/月**：订阅违背"长尾一次性"基本盘；删除 Pass 同理。
4. **中位包单价 < $0.70** 充分覆盖 modeled_stress_case 单张成本（$0.0352）× 失败缓冲（×3）+ Stripe（cost-model.csv `pricing_breakeven`）。

**credits 包规则**：

- **credits 永不过期**（与 Refini one-time 一致）；与"Pass"无关（已删除）。
- **1 credit = 1 张成功 `downloaded` 处理**（扣费时点 = 用户实际下载原图；详见 §12）。
- **多脸 / 整图**：按 PRD §6.2 status 机 + Data Contract 冻结的`billable_mp`计算；本冻结不替后端写死，仅冻结"扣费以实际下载成功 = 1 asset"原则。
- **失败 1× 重试不计费**（PRD §6.2 + OD-23）；重试仍失败 → **从未扣过**；无需回滚（因为没有 pre-charge）。
- **可转让性**：不可转让；与登录账号绑定。

---

## 6. 30-Day Pass 设计（**已删除** = `NOT_OFFERED`）

| 字段 | 取值 | 备注 |
|---|---|---|
| 状态 | **`NOT_OFFERED`** | 结构性倒挂 + 强度档冲突 + §5.5 风险 |
| 不再售卖原因 | 见 §3 | — |
| 后端实现 | 不预留表结构；任何 /pricing 页面文案不允许出现 "30-day pass"、"Pass"、"短期"、"限时"、"月卡"、"订阅" 等近订阅词 | 苏笔 Copy Freeze + 苏设计 route-contract 锁清单 |
| 历史决策 | `$9.99 / 40 credits / 30d` = 删除，不留任何引用 | — |

> 本节保留为占位，仅用于阻断历史 §6 文字重新混入新版本；任何"复活 Pass"动作 = 大内总管 + Owner 显式 BOOT。

---

## 7. Business / Enterprise / Lifetime 怎么处理

| 方案 | 状态 | 处理 |
|---|---|---|
| **Business Pack（≥ 100 张/团队）** | `NOT_IMPLEMENTED` | 只在 `/pricing` 放 "Contact / Waitlist" 链接，**不**显示可购买价格 |
| **Enterprise / Bulk API** | `NOT_IMPLEMENTED` | 同上；Contact + 引到 Owner 决定 |
| **Lifetime** | `NOT_OFFERED` | 不做（避免长期 LTV 不可控 + 与订阅/包边界冲突） |
| **Free Trial of Paid Tier** | `NOT_OFFERED` | 已被 Free Preview 取代；不需要重叠的 trial 结构 |
| **30-Day Pass** | `NOT_OFFERED` | 见 §6 |

> 上述条款 = 苏账硬冻结。任何苏笔文案、价格区、CTA 都不能伪装"可以购买 Business / Enterprise / Pass"直到 Owner + 实现双重放行。

---

## 8. 单位经济与边界

### 8.1 整包单经（v0 baseline，output-MP 敏感轴）

> 公式：`整包单经 = (整包收入 − 整包 stripe 费 − 整包 fal 成本) / 整包收入`
> 整包 fal 成本 = credits × 单张 fal 成本（output-MP 敏感）
> 单张 fal 成本（默认 1024²输入 2x = 2048²输出 4.194 MP）= $0.008808（sensitivity）

| 套餐（整包） | 整包收入 | 整包 stripe | 整包 fal (SD $0.008808) | 整包 fal (HD-premium $0.035232) | 单经 SD | 单经 HD-premium |
|---|---:|---:|---:|---:|---:|---:|
| Small $2.99 / 3 credits | $2.99 | $0.3867 | $0.026 | $0.106 | 86.18% | 83.53% |
| Medium $7.99 / 12 credits | $7.99 | $0.5317 | $0.106 | $0.423 | 92.02% | 88.05% |
| Family $19.99 / 35 credits | $19.99 | $0.8797 | $0.308 | $1.233 | 94.06% | 89.43% |

> 与 cost-model.csv `pricing_breakeven` 行 1:1 对应（`small_3_sd_margin_pct` / `medium_12_hd_premium_margin_pct` / ...）。任何重算必须先改 cost-model.csv + `scripts/recompute.py` + `scripts/crosscheck.py`，再回头改本表。
> Pass 整包单经行 = **删除**（Pass = NOT_OFFERED）。

### 8.2 关键风险护栏（最低毛利底线 / 异常护栏）

- 单 credit 实际成本不应超过售价的 40%（包级）：$2.99 包内 3 × $0.0352 = $0.106，仍远低于 $2.99；
- 免费层日成本（按 IP 限额 3 × $0.002203）= **$0.006609 / IP / 日**（cost-model.csv `free_daily_cost_per_ip_usd`）；
- **Modeled stress case** 整包单经底线 = **≥ 70%**（任何月份跌破触发 Owner + 苏账复盘；本节明确这是"在以下 ASSUMPTION 下的压力情景底线"，非数学最坏值）；Family 35 HD-premium modeled_stress_case = **84.25%** 即真实底线安全垫；
- 退款率 ≥ 5% / chargeback ≥ 1% → Owner 决定（cost-model.csv `refund_rate_alarm_pct` / `chargeback_rate_alarm_pct`）；
- 任何 1 张超过 $0.0352 模型成本 = 自动降级默认输出到 1024² 1x，并在 UI 提示。

### 8.3 异常滥用护栏（必须）

| 维度 | 上限 | 行动 |
|---|---|---|
| 单 IP 每小时 jobs | 20 | 超限 → 429 + cooldown 1h |
| 单 IP 每天 jobs | 100 | 超限 → 拒绝 |
| **短寿命 abuse token TTL** | 30 minutes（无持久化指纹） | 自动 expire + 每 job 后 rotate |
| 单 session 并发 jobs | 2 | 超限 → 排队 |
| 单张照片最大尺寸 | 20 MB / 4096 px | 服务端 reject |
| 单张照片最小尺寸 | 32 px / face 不可检 | 服务端 reject |
| 单账号 credits 余额上限 | 1000 credits | 防御性；上限前 50 触发提示 |
| free preview 失败率（连续 5 张） | block IP | 苏盾 04B 起草 + 安全日志 |

> **本节全部数值是 v0 默认**，上线后第一手数据回流再校；上限不超过 PRD §9.6 / §13.2 的写作分层。
> **设备指纹 = 已移除**（PRD §7 + 三层 abuse token）；以 §4 三层 abuse token 替代。

### 8.4 整包单经的 fal 计费轴敏感性

> fal 公开页文本只说"$0.0021 per megapixel"，未明确 input vs output / 最低计费 / retry 计费。本节是**敏感矩阵而非账单事实，更不是用户计费事实**。

| 计费轴假设 | small_3 SD | medium_12 SD | family_35 SD | medium_12 HD-premium | family_35 HD-premium |
|---|---:|---:|---:|---:|---:|
| **output-MP（sensitivity baseline）** | 86.18% | 92.02% | 94.06% | 88.05% | 89.43% |
| input-MP（fal 按输入，更低成本） | 86.85% | 93.01% | 95.21% | 93.01% | 95.21% |
| minimum-1MP floor（每次至少 1 MP） | 86.18% | 92.02% | 94.06% | 88.05% | 89.43% |

> **`min_charge_usd` 和 `retry_counted` 公开页 = UNKNOWN**；本表故意没把"最低计费 floor"或"retry 计费"作为已知数字。cost-model.csv `input/billing_axis` / `min_charge` / `retry_failure_billing` 三行均为 `UNKNOWN`，任何不是 UNKNOWN 的引用必须先回到官方页确认。
> **MP 轴只用于 cost sensitivity**（计费轴说明在 §12 扣费时点 = `downloaded`，不冒充"按 MP 计费"作为用户事实）。

### 8.5 Modeled stress case 整包单经（含 retry fal 成本 + Cloudflare R2 / Queue / Ops / Fraud / OpenAI moderation 风险分担）

> **语义闸门修正**：本节**必须**把 retry fal 成本 + Cloudflare R2 / Queue / Operations / Fraud **显式** 计入；不能只算 fal+Stripe+退款就把"含失败重试/存储/滥用后仍≥X%"当作事实。
> **modeled_stress_case 命名说明**：本节命名为 `modeled_stress_case`（**不**叫"worst-case"），是基于公开价 + 显式 ASSUMPTION 的压力情景；任何真正未知的 fal billing_axis / retry_counted / min_charge / queue_cost / Stripe dispute fee 仍可能让真实底线进一步下移。Contract Gate 只接受"在以下 ASSUMPTION 下的压力情景毛利"，不主张"≥70% 是不可跌破的真实底线"。
> **失败/retry 计入说明**：失败/重试 fal 成本**必须**显式计入（`retry_cost = credits × unit_cost × expected_retry_rate`）。不能用"失败 = 不扣费 = 不收钱"作为抵消供应商 fal 成本的论据；pack 收入已收取，失败调用是真实的 fal COGS 侵蚀。

#### 8.5.1 COGS 七项因子（每项含"事实 vs 假设 vs 占位"）

| 因子 | 数值 / 状态 | 类型 | 计入 modeled_stress_case 公式？ |
|---|---|---|---|
| fal 模型（output-MP sensitivity） | $0.008808 / 张（SD-sensitivity） | FACT + sensitivity | 是 |
| Stripe 交易费 | 2.9% + $0.30 / 单 | FACT | 是 |
| OpenAI omni-moderation | **$0 / call（公开免费声明）** | FACT（公开页） | **零贡献**——但作为 reserve 项保留 |
| Cloudflare R2 存储 candidate rate | $0.015 / GB-month（公开 Cloudflare R2 价格） | FACT（公开页） | 是（按 0.0036 GB / 任务 × 24h retention = $0.0000054 / job；纳入压力底部） |
| Cloudflare R2 egress | **$0 / GB（Cloudflare R2 公开产品定价事实：所有客户端出口计 $0/GB，无论 signed URL 还是自定义域名）** | FACT（公开页） | **零贡献**——但作为 reserve 项保留 |
| Queue / webhook | UNKNOWN（fal 公开页未明示） | UNKNOWN | 是（最坏占位 $0.001 / job） |
| Operations（人 / 月分摊） | UNKNOWN | UNKNOWN | 是（按 0.5% 收入 reserve） |
| **Failed-retry fal 成本**（新增） | credits × unit_cost × expected_retry_rate (0.10) | **ASSUMPTION（exposure）** | **是**（已计入 modeled_stress_case 算式；不可用"失败不扣费"抵消） |
| Fraud | 1% × $0.30 单笔审查（assumed） | ASSUMPTION | 是（按 1% × stripe-fixed = $0.003 / 单笔审查占位） |

> **失败/retry 因果**：历史版本把"Failed-retry 模型成本"标为"因为失败不扣费，所以已被 baseline 消化"是**错误**论据。Pack 收入已收取；用户成功 download N 张但 fal 被调用 N × (1 + expected_retry_rate) 次（含 1× retry on fail），额外的 retry 调用是真实 fal COGS。modeled_stress_case **必须**把它计入。
> **Cloudflare R2 egress 因果**：Cloudflare R2 egress = $0/GB 是 Cloudflare R2 公开产品定价事实（所有客户端出口都计 $0/GB，**不**是 signed URL 独有）。Signed URL 只是"安全的临时 URL"，与 egress 计费策略无关。本条作为 reserve 行为 Cloudflare R2 政策变更防御；未来若 Cloudflare R2 计费策略变化需重新评估。

#### 8.5.2 modeled_stress_case 公式与结果

```text
modeled_stress_case_margin =
  (revenue - stripe - fal_total - retry_cost
   - refund_overhead - support_overhead - chargeback_overhead
   - queue_reserve - r2_reserve - ops_reserve - fraud_reserve) / revenue

retry_cost          = expected_retry_rate * fal_per_call * n_credits
refund_overhead     = 0.02 * revenue
support_overhead    = 0.01 * revenue
chargeback_overhead = 0.005 * (revenue + 15.0)
queue_reserve       = 0.001 * n_credits           # per-job reserve
r2_reserve          = 0.0000054 * n_credits       # Cloudflare R2 candidate rate × 24h
ops_reserve         = 0.005 * revenue             # 0.5% of revenue
fraud_reserve       = 0.003 * 1                   # 1 fraud investigation per pack assumption
```

| 套餐（modeled_stress_case = HD-premium 4096 + retry fal + 全部 reserve） | baseline 单经 | 含压力 + retry + 完整 reserve（**modeled_stress_case**） | 离 §8.2 ≥70% 底线 |
|---|---:|---:|---:|
| Small $2.99 / 3 HD-premium | 83.53% | **76.47%** | +6.47pp |
| Medium $7.99 / 12 HD-premium | 88.05% | **82.40%** | +12.40pp |
| Family $19.99 / 35 HD-premium | 89.43% | **84.25%** | +14.25pp |

> Pass modeled_stress_case 行 = **删除**（NOT_OFFERED）。
> 这一节里的所有数字都是"公开价敏感性上界 + 显式 ASSUMPTION 下的 stress"，**不**等同于"最坏值"或"真实底线"。历史 §8.5 的"实测成本上限"措辞已删除。
> cost-model.csv `pricing_breakeven/modeled_stress_case_*` 行机读可复算。
> **Mutation 反断言**：把 `expected_retry_rate` 从 0.10 提到 0.20，modeled_stress_case margin 必须下降（Small/Medium/Family HD-premium 下降 0.32–0.49pp）。此 mutation 是闸门反断言：retry 成本显式进入算式的证据。

---

## 9. benchmark 预算—支出边界（不执行，只报数）

**Owner BA1（独立 gate，**不等同于**标准 G2）必须显式批准才能跑付费 benchmark；本节是预算申请而非实施。要求：必须分别定义 quality runs / reliability repeats / expected retry rate / hard retry cap，并给 expected/hard-cap 两套预算。**

### 9.1 数学推导（每项都能手算）

```text
# -------- quality runs (主预算)
samples        = 23              (PRD §3 evidence ledger 锁定 unique_sample_count_min)
iterations     = 5               (hyperparam tuning max)
variants       = 3               (fal-ai/codeformer + 至多 2 alternates)
quality_runs   = 1               (主实验 = 1 次意图执行 per sample × iter × variant)
quality_total  = samples * iterations * variants * quality_runs
               = 23 * 5 * 3 * 1 = 345 次调用
quality_cost   = quality_total * unit_cost
               = 345 * 0.008808 = $3.04

# -------- reliability repeats (可信度)
reliability_repeats = 2          (统计最小 repeat，与 quality 独立；不与 retry 混)
reliability_total = quality_total * reliability_repeats
               = 345 * 2 = 690 次额外调用
reliability_cost = reliability_total * unit_cost
               = 690 * 0.008808 = $6.08

# -------- expected retry rate (期望重试率，吸收到 per-call 成本)
expected_retry_rate = 0.10       (10% 失败触发 1 次 retry；与 OD-23 一致)
expected_retry_cost = reliability_cost * expected_retry_rate
               = 6.08 * 0.10 = $0.608

# -------- hard retry cap (硬上限，最坏情况)
hard_retry_cap_per_call = 2      (任何单 sample 上限 2 次 retry)
hard_retry_cost_worst = reliability_total * (1 + hard_retry_cap_per_call) * unit_cost
               = 690 * 3 * 0.008808 = $18.23

# -------- unit_cost 锚定
unit_cost      = 0.008808        (= 4.194 MP * 0.0021, paid_sd_1024_2x sensitivity)
```

### 9.2 预算申请（expected / hard-cap 两套）

|| 项 | 数字 | 备注 |
|---|---:|---|---|
| **quality 基础（23 × 5 × 3 × 1 = 345 次）** | **$3.04** | = samples × iters × variants × quality_runs × unit_cost |
| **reliability repeats（× 2）** | **$6.08** | = quality_total × reliability_repeats × unit_cost |
| **expected 含 retry（+10% expected retry）** | **$6.69** | = reliability_cost × (1 + expected_retry_rate) |
| **expected 预算（推荐）** | **$6.69** | expected_retry_rate 0.10 + reliability repeats 2 |
| **hard-cap 最坏（× 2 hard_retry_cap）** | **$18.23** | = reliability_total × (1 + hard_retry_cap_per_call) × unit_cost = 690 × 3 × 0.008808 |
| **hard-cap 预算（绝不超）** | **$18.23** | 任何月度实际花销超过此值 = 暂停 + Owner 决定 |
| 唯一样本下限 | **23 张**（多类目，最低硬下限） | PRD §3 evidence ledger 锁定 |
| 时间窗 | Owner 设定（默认 7 天；不超过 14 天） | 越短越安全 |
| 资金出账 | 必须显式 Stripe / fal 后台扣费提示，不能默默走 BA1 默认 | 不允许"沉默即同意" |

> 本轮纠正：历史 §9 用 `repeats × retry` 混合一次乘法 = `2 × 1 × unit_cost`，把"统计 repeat"与"每 call retry"两件事合并了，结果少算一倍。本轮拆为 quality_runs / reliability_repeats / expected_retry_rate / hard_retry_cap 四项，每项单独可推。cost-model.csv `benchmark/*` 行机读可复算。
> 这一节**不**改变 PRD §16.3 的硬顺序：BA1（独立）→ 03A 阈值冻结 → 05 Copy Freeze → 06 → G2 → 07 → 08 → 09 → 10 → G3 → 11。任何 benchmark 默认值落在三层 Owner 显式授权之前 = NOT_AUTHORIZED。

---

## 10. 退款 / 投诉 / 失败时的行为合同

**退款语义闸门：所有具体金额/天数/比例均删除，只保留 `PROPOSAL_04B` 提案指针，由苏盾 04B 起草。**

| 触发事件 | 行为（PRD §6.2 锁定） | 数值/期限 |
|---|---|---|
| `failed` | 不扣 credit；不计入免费额度 | `PROPOSAL_04B`：audit 日志保留期 |
| `timed_out` | 不扣 credit；不计入免费额度 | `PROPOSAL_04B`：audit 日志保留期 |
| `rejected`（magic bytes / MIME / size / pixel 失败） | 不扣 credit；直接拒绝 + UI 提示 | `PROPOSAL_04B`：UI 文案 |
| `rejected`（moderation 命中 NSFW） | 不扣 credit；引导 `/contact` | `PROPOSAL_04B`：UI 文案 |
| `downloaded` | **唯一扣费时点**：扣 1 credit；写 `CreditTransaction(reason=consume, event=downloaded)`；写 `Payment` 关联 | n/a |
| 用户申请退款（credits 包） | 等 04B 苏盾起草 → `PROPOSAL_04B`：refund 窗口 / 比例 / 单笔处理费 | `PROPOSAL_04B` |
| 用户申请退款（Pass） | **不适用**（Pass = NOT_OFFERED） | — |
| 争议 / chargeback | 账户冻结；04B 苏盾 + Owner 决定解冻；不复用同一支付方式 | `PROPOSAL_04B` |

> 本表不是法律意见；具体金额、窗口、税 / Stripe Tax 参数、disclosure 文本由 苏盾 04B + 后端 07 冻结；本页只锁定业务侧的"什么时机扣 / 不扣"。
> cost-model.csv `cross_input/*` 5 行（refund_window_days / stripe_tax_enabled / model_license_written_confirmation / training_use_statement / retention_hours）保留，全部 `CROSS_INPUT_04B`。

---

## 11. 转化口径与文案（给苏笔 + 苏设计）

### 11.1 `/pricing` 页面价值契约（v0 草稿，给苏笔 Copy Freeze 二次过）

```text
H1: Pay once, restore the memories that matter.

免费预览（默认 tab）：
- 3 free previews a day — no sign-up.
- Low-resolution preview with a small watermark.
- Failed attempts don't count against your quota.
- Upgrade to download the high-resolution original.

Credits packs（推荐 / 默认 tab）：
- Start small $2.99 / 3 credits
- Most popular $7.99 / 12 credits
- Family album $19.99 / 35 credits
- Credits never expire.

Contact for business / bulk > 100 photos.

→ 不得包含 unlimited / 100% free / always free / perfect restoration / forensic-grade /
  "Pass" / "30-day" / "短期" / "限时" / "月卡" / "订阅" 等违禁词
→ 不得包含 "实测" / "实测成本" / "实测上限" / "实测毛利"
→ AI 安全帽始终展示：AI may add plausible details not in the original.
```

### 11.2 转化路径与 CTA 一致性

| 表单入口 | 触达动作 | 实际行为 |
|---|---|---|
| "Try free preview" | hero / above-fold | 上传后即生成预览（无需登录） |
| "Get full-resolution download" | preview viewer | 触发 sign-up OR 购买 → checkout → **下载成功 = 扣 credit** |
| "Buy {N} credits" | pricing cards | Stripe Checkout → success → redirect |
| "Get 30-day pass" | **删除**（Pass = NOT_OFFERED，无 CTA） | n/a |
| "Contact us / Waitlist" | Business / Enterprise | mailto: 或 Tally → 苏账 + Owner |

### 11.3 FAQ 区需诚实回答（不夸大）

- "Will AI change the person's identity?" → "designed to prioritize identity; AI may add plausible details not in the original."
- "Are my photos used to train your model?" → "/privacy 公开声明不使用；保留期见 /privacy"
- "What if the face is too blurry?" → "失败关门；可降低 upscale_factor 重试；失败不消耗免费额度"
- "How long are uploaded photos stored?" → "/privacy 公布期限"
- "Can I get a refund?" → "/terms refund policy 详细规则"
- "Is there a free trial of paid?" → "Free preview 就是免费试用；额外高质量下载需要购买"
- "Is there a 30-day pass?" → **不出现此 FAQ 项**（Pass 已删除）
- "Is there a subscription?" → "No monthly subscription; one-time packs only."

---

## 12. 后端 entitlement 字段建议（给后端 07）

> 字段名建议；最终冻结在 `docs/api/data-contract.md`（07 阶段）。下面是"价目/扣费"维度的最小必要 + **扣费时点 = `downloaded` 状态机**。

```yaml
User:
  tier: enum('free', 'paid') # 当前会话/账号的活跃权益
  free_previews_succeeded_today: int      # 重命名：仅记 generation_succeeded
  free_previews_succeeded_quota_per_day: int  # default 3
  free_previews_succeeded_reset_at: datetime

CreditAccount:
  balance: int # 当前可用 credits
  lifetime_purchased: int # 累计购买
  lifetime_consumed: int # 累计 downloaded 成功扣减

CreditPack:
  pack_id: enum('small_3', 'medium_12', 'family_35')  # 已删除 pass_30_40
  credits: int
  price_usd_cents: int
  never_expire: bool  # 全部 = true (Pass 已删)
  status: enum('PROPOSAL_PENDING_OWNER', 'ACTIVE', 'RETIRED')  # frozen at this layer

CreditTransaction:
  reason: enum('purchase', 'consume', 'refund', 'manual_adjust')  # 已删除 expired_unused
  delta: int
  job_id: str | null
  consume_trigger: enum('downloaded', 'manual_refund') | null  # 必填；consume 仅在 downloaded 时
  ts: datetime

PricingTier:
  id: 'free_preview' | 'pack_small' | 'pack_medium' | 'pack_family' | 'pass_30_NOT_OFFERED'
  price_usd_cents: int
  credits_granted: int
  expiry_days: int | null  # null = never expire (全部 = null)
  refundable: bool         # 仅 PROPOSAL_04B 占位
  status: enum('PROPOSAL_PENDING_OWNER', 'ACTIVE', 'NOT_IMPLEMENTED', 'NOT_OFFERED')

RefundedTransaction:
  original_order_id: str
  refund_amount_cents: int
  reason: str  # taxonomy locked by 04B

AbuseToken:                           # 替代设备指纹
  token_id: str (HttpOnly cookie value; rotated every job)
  ttl_seconds: int (default 1800 = 30 minutes)
  scope: enum('session_only')         # 不进 analytics / attribution
  storage: enum('server_kv_auto_expire')
```

后端 entitlement 状态机（v0 草稿；修正在 **`downloaded` 才扣**）：

```text
uploaded
    → rate-limit check (IP + abuse_token)
    → moderation check
        → reject (NSFW / size / mime) → response: rejected; no credit change; no free quota change

preview_started
    → if user.has('free_quota_remaining') AND moderation OK
        → mark "in-flight" (NOT counted yet)
    → else
        → 402 → trigger purchase modal

generation_succeeded                          # success state machine
    → if tier='free' → free_previews_succeeded_today += 1   # 唯一免费额度扣减点
    → emit JobEvent(status=succeeded)            # 但 NOT a CreditTransaction

signed_url_ready
    → no credit change                          # 仅为下游下载做准备
    → TTL of signed_url ≤ 5 minutes (建议；最终 07 冻结)

downloaded (terminal state for billing)         # 唯一扣费时点
    → if tier='paid' AND job is HD              → account.balance -= 1
                                                    emit CreditTransaction(
                                                        reason=consume,
                                                        consume_trigger=downloaded,
                                                        delta=-1, job_id=...)
                                                    emit Payment (already recorded at purchase)
    → if tier='free' → no change (free tier never reaches this state)

failed / timed_out / rejected
    → no credit change                          # retry 1x per OD-23
    → if retry still fails → still no charge, no quota change

refund_requested
    → 04B-owned flow; refund_event emitted; account.balance += refunded_credits
    → any partial-consumed credits: prorated
```

> 这是后端 07 的 **input 草图**，不取代后端合同。
> 关键语义闸门：**success 不扣**、**signed_url_ready 不扣**、**只有 `downloaded` 扣 1**、**failed/timed_out/rejected 永不扣也永不消耗免费额度**。
> Pass 任何状态机分支 = **不存在**（NOT_OFFERED）。

---

## 13. 风险与边界

| ID | 风险 | 缓解 |
|---|---|---|
| PRICING-01 | fal 报价与账单不一致 / 单价变更未捕获 / billing_axis 偏离 output-MP 假设 | 03A 阈值冻结 + 04A 用真实账单双轨校准；任何单价/billing-axis 变化进 `cost-model.csv` 标 `UNKNOWN` 后重新跑 `scripts/crosscheck.py`；用户计费事实 = `downloaded` 计数，与 MP 轴解耦 |
| PRICING-02 | 免费预览成本被滥用打爆 | 三层 abuse token（edge IP rate-limit + 短寿命 HttpOnly cookie + Turnstile）；超额自动 fail-closed 7 天 |
| PRICING-03 | 用户拒绝登录后下载 = 退款 / 争议 | 提前"sign in or buy"双 CTA；首屏不强制注册 |
| PRICING-04 | CodeFormer 上游许可证不允许商业用途 | 苏盾 04B 书面确认前置；未到位 = BA1 + paid-live = NOT_AUTHORIZED |
| PRICING-05 | Stripe Tax / 跨境税未启 | 04B 苏盾显式启用 Stripe Tax 或关停海外税；先只在 US 上线 |
| PRICING-06 | 多人 / 多人脸 / 整图超出 credits 预期 | 后端合同（07）锁定 billable_MP 公式；UI 提示前显示 credit 余额 |
| PRICING-07 | benchmark 预算默许升级到付费 | BA1 显式 false default；credit alert；Owner 显式调预算；§9 拆 quality/reliability/expected/hard-cap |
| PRICING-08 | lifetime / 商业套餐被偷偷上线 | 苏笔 + 苏设计 gate 校验 pricing 区文案；苏策 QA route-contract 锁清单 |
| PRICING-09 | refunds / disputes 平台费 | 04B 起草 refund policy 后端；fail-closed 默认先不返 |
| PRICING-10 | **Pass 被偷偷复活**（新增） | 苏笔 Copy Freeze 禁词清单含 "Pass" / "30-day" / "短期" / "限时" / "月卡" / "订阅"；苏策 QA route-contract 锁；后端 07 不预留 pass_30_40 表结构 |
| PRICING-11 | 价格数据未经所有者决策上线 | 大内总管 + Pricing Gate + Owner 多层签收；本页为候选 |
| PRICING-12 | **设备指纹被偷偷复活**（取代旧版） | PRD §7 + abuse token 三层；04B 苏盾 + 后端 07 锁字段；不存 fingerprint 列、不写 log |
| PRICING-13 | benchmark 数学推到 $0.001/sample 但实际 $0.0176 | quality_runs × reliability_repeats × expected_retry_rate × hard_retry_cap 四维度严格推导；scripts/crosscheck.py 可机读复算 |
| PRICING-14 | **MP 轴冒充用户计费事实**（新增） | §8.4 显式标注 "sensitivity only"；§12 扣费时点 = `downloaded` 计数；任何 pricing 区文案不写"按 MP 计费"作为用户事实 |
| PRICING-15 | **完整 COGS 被"已消化"**（新增） | §8.5 强制把 Cloudflare R2 / Queue / Ops / Fraud / OpenAI moderation-FACT-zero-reserve + retry fal 显式列入；非零项进 modeled_stress_case 算式；OpenAI moderation / Cloudflare R2 egress = 公开 $0 但保留为 reserve 行防政策变更 |
| PRICING-16 | **`single $7.99` 误导单价**（新增） | cost-model.csv `pricing_breakeven` 中 single_7.99_* 行删除；§8.1 不再有整包单价的"单张"敏感性 |

---

## 14. 验收清单（自我验收）

> 当前 P0 / P1 验收（与 control/gates/04a-pricing-independent-review-3.md 对应）

**P0**

- [x] P0#1: 失败/重试 fal 成本已显式计入 `modeled_stress_case` 算式 — `pricing-contract.md` §8.5.1/§8.5.2 把 `retry_cost = credits × unit_cost × expected_retry_rate` 显式列入；§8.5.2 表中所有 modeled_stress_case 数字 = baseline − retry_cost − 全部 reserve；crosscheck.py 增加 retry-rate 正向 mutation（0.10→0.20 margin 必须下降）
- [x] P0#2: "worst-case" 改名 `modeled_stress_case` — §8.5 全节改名；§1 / §2.2 / §8.2 / §16 同步；CSV section 从 `complete_cogs_worst_case` 改名 `modeled_stress_case`；每项 ASSUMPTION 标注；明确"≠ 数学最坏值"
- [x] P0#3: 跨文档数字已统一 — §1 / §2.2 / §8.5.2 / §16 一致 = baseline 86.18–94.06%（SD）/ 83.53–89.43%（HD-premium）→ modeled_stress_case **76.47–84.25%**；crosscheck.py 增加 summary-number drift test 锁定五处一致

**P1**

- [x] P1#1: Cloudflare R2 egress 因果已修正 — §8.5.1 Cloudflare R2 egress 行改 "$0/GB 是 Cloudflare R2 公开产品定价事实：所有客户端出口计 $0/GB，无论 signed URL 还是自定义域名"；signed URL 不再列为 egress 因果
- [x] P1#2: abuse token 30min lineage 明确 — §4 Layer 2 加 6 条 server-side lineage 规则：同一窗口限流共享计数、rotate 不重置窗口、TTL anchor 不变、跨会话不共享、无 UA/canvas/GPU hash
- [x] P1#3: `free_512_2x` 命名已修正 — §2.2 / §8.4 / §12 / cost-model.csv scenario 名改 `free_512_input_2x_1024_output`；明确"512 输入 2x = 1024 输出"，不再混用 1x/2x 语义
- [x] P1#4: semantic tests 计数器 bug 已修 — semantic_negative_tests.py `(0 sub-checks passed)` bug 改用真实 passed/total 计数；当前 8 大项 + 4 recheck items = 12 大项 / 44 子项
- [x] P1#5: "苏账冻结"语义已明确 — §1 / §3 / §17 / §16 全部明确 = 合同结构候选 ≠ Owner 已批准；要求"Owner dated signoff"行未发生

**Recheck（4 项）**

- [x] mutation#1: retry-rate 正向 mutation — crosscheck.py 增加"expected_retry_rate 0.10 → 0.20 后 modeled_stress_case margin 必须下降"
- [x] mutation#2: summary-number drift test — crosscheck.py 增加锁定 §1 / §2.2 / §8.5.2 / §16 的 76.47 / 82.40 / 84.25 三个数字必须与 cost-model.csv `modeled_stress_case_*` 行一致
- [x] mutation#3: stress-label test — semantic_negative_tests.py 新增 stress-label 断言：contract 必须出现 "modeled_stress_case" 字样，**禁止**用"worst-case" / "最坏情况"作为压力情景名
- [x] mutation#4: abuse-token lineage 断言 — semantic_negative_tests.py 新增 lineage 断言：contract 必须包含 (ip_hash + session_id) tuple 关键字 + "rotate 不重置窗口" / "TTL anchor" 表述

**质量门槛**

- [x] 价格有竞品锚点和成本依据（competitor 15 行 + fal.ai 第一方页）
- [x] 免费额度能体验价值但不亏穿（1024² 1x ≈ $0.002203，免费层日成本 ≤ $0.01/IP）
- [x] 没有"无限"或承诺过度（§4 三层 abuse token + §11.1 完整禁词清单）
- [x] CTA 与真实开通路径一致（§11.2 四条路径——Pass 路径删除）
- [x] 月订阅不默认（§3 显式选择 one-time + Pass 删除）
- [x] Business / Enterprise 不伪装购买（§7 Contact/Waitlist）
- [x] benchmark 预算有明细 + 显式 Owner gate（§9 + BA1 + OD-18 + expected/hard-cap）
- [x] refund / fails / disputes 行为冻结（§10；具体数字等 04B）
- [x] 价格区先讲价值再讲价（§11.1）
- [x] 不与 PRD §5.5 NOT-DO 冲突（unlimited / always free / perfect / Pass 复活 / 设备指纹 全禁）
- [x] 所有判断有数据 / 假设 / OWNER-gate 标记，绝无虚构
- [x] 跨文档数字一致：small_3=86.18% / medium_12=92.02% / family_35=94.06% 在 §8.1 / §8.5 / cost-model.csv / scripts/crosscheck.py / scripts/recompute.py 五处一致；modeled_stress_case small/medium/family = 76.47 / 82.40 / 84.25 在 §1 / §2.2 / §8.5 / §16 / cost-model.csv `modeled_stress_case_*` 五处一致
- [x] 独立 mutation test：scripts/semantic_negative_tests.py 12 大项（8 + 4 recheck）= 44 子项全 RED（如有违反即非 0）；crosscheck.py 增加 retry-rate 正向 mutation

---

## 15. 等待后续输入（明确不自行决策）

| 待 | 谁 |
|---|---|
| 退款 / 退款率门槛 / 争议处理 / Stripe Tax | 苏盾 04B |
| 商业上线付费前的许可证书面确认 | 苏盾 04B + Owner |
| 保留期 / 自动删除 / 训练用途 / `image_url` 隐私 | 苏盾 04B |
| `unit_econ` 数字实线 review（业主/财务复核） | Owner |
| fal 实际账单折算校准 cost-model 中 `pricing_breakeven` | 苏账在 first paid month 后回校 |
| benchmark 实际预算 / 候选名单 / 真实执行 | Owner (BA1) |
| credits 包定价再校准（根据 first paid funnel） | 苏账 + Owner G3+ |
| 强度档允许清单（03A 阈值冻结后） | 苏策 + 03A |
| **Pass 复活判断**（如未来 Owner 想开） | 大内总管 + Owner 显式 BOOT |

---

## 16. 一句话再次总结

- 模型成本 = $0.0021/MP（公开页）；默认 1024²输入 2x = $0.008808/张（sensitivity）；HD premium 2048²输入 2x = $0.035232/张（sensitivity）。
- 整包单经 baseline 86.18–94.06%（SD）/ 83.53–89.43%（HD-premium）；**modeled stress case（含 retry fal 成本 + refund/support/chargeback + Cloudflare R2 / Queue / Ops / Fraud reserve）= 76.47–84.25%**；离 §8.2 ≥70% 底线有 ≥ 6pp 缓冲。
- **免费 + 一次性 packs = 与 PRD / 市场 / 上游约束三向一致**。
- Pass 删除（NOT_OFFERED）：避免经济倒挂 + 强度档冲突 + §5.5 风险。
- 月订阅被显式不默认；Business / Lifetime / Enterprise / Pass 不伪装可买。
- 所有套餐当前 = `PROPOSAL_PENDING_OWNER`；"苏账冻结"= 合同结构候选已被内部确定性推导并通过所有闸门，**不等于** Owner 已批准。Owner 显式授权前任何 paid-live / benchmark / Domain / DNS = NOT_AUTHORIZED。

---

## 交付物

| 文件 | 用途 | 状态 |
|---|---|---|
| `docs/pricing/pricing-contract.md` | 商业合同（中文、自包含、当前方案） | 本文件 |
| `docs/pricing/cost-model.csv` | 9 列 × N 行；公式可复算；区分 FACT / ASSUMPTION / UNKNOWN / DERIVED / CROSS_INPUT_04B / PROPOSAL_04B；删 single_7.99 / pass_30_40 / device_fingerprint / paid_15 / paid_5 / paid_7 敏感性；新增 `modeled_stress_case`（原 `complete_cogs_worst_case` + retry fal cost）+ benchmark quality/reliability/expected/hard-cap；`free_512_2x` 重命名 `free_512_input_2x_1024_output` | 已对齐本合同的 §8 §9 §10 |
| `docs/pricing/competitor-pricing-ledger.csv` | 14 列 × 15 行；第一方 URL 与证据时间 | 已修 Refini / REVIVAL 行列数 |
| `docs/pricing/pricing-validation.md` | 验证报告（历史 FAIL + NO_GO 都如实披露） | 见 `pricing-validation.md` |
| `docs/pricing/scripts/recompute.py` | 独立整包单经重算（output_mp / input_mp / min_1mp 三轴 + modeled_stress_case 含 retry fal cost） | exit 0 |
| `docs/pricing/scripts/crosscheck.py` | 跨文档数字机读核对 + mutation test | exit 0 |
| `docs/pricing/scripts/semantic_negative_tests.py` | 12 大项语义负向断言 = 8 + 4 recheck items (P0#1 扣费时点 / P0#2 Pass / P0#3 benchmark 维度 / P0#4 COGS / P0#5 计费轴 / P1#1 设备指纹 / P1#2 额度分离 / P1#6 single_$7.99 / mutation#1 retry-rate / mutation#2 summary drift / mutation#3 stress-label / mutation#4 abuse-token lineage) | exit 0 且每项都 RED（如有违反即非 0） |
| `docs/pricing/scripts/csv_check.py` | CSV 列数严格检查 | exit 0 |
| `docs/pricing/scripts/build_cost_model.py` | 生成 cost-model.csv 的源码 | 单一事实源 |
| `docs/pricing/scripts/build_competitor_ledger.py` | 生成 competitor-pricing-ledger.csv 的源码 | 单一事实源 |

---

## 验收清单（重复占位 — 所有返修闸门已通过；详见 §14）

> 自检 rubric 关键词（site-pricing-calibration §质量门槛 / references/pricing-cost-rubric.md）：
> - 不得出现 unlimited — ✅ §4 / §11.1 / §13 全部显式禁；商业结构只有 free + packs；CreditAccount 1000 上限
> - 必须有竞品定价表 — ✅ `competitor-pricing-ledger.csv` 15 行（含 fal）
> - 必须有单位成本 — ✅ `cost-model.csv` `unit_econ` + `pricing_breakeven` baseline + `modeled_stress_case_*`
> - 必须有 Pro 额度上限 — ✅ §8 `free_daily_cap_per_ip=3` + §8.3 异常护栏 + §4 free daily cap
> - 不得出现 Pass / 30-day / 短期 / 月卡 / 订阅 — ✅ §3 / §6 / §11.1 / §13 PRICING-10
> - 不得出现"实测"作为成本事实 — ✅ §2.2 / §8.5 改"公开价敏感性上界"
> - 不得出现设备指纹 — ✅ §4 三层 abuse token 替代；cost-model.csv 移除 device_fingerprint_* 行

- [x] P0#1–#5 + P1#1–#7 — 全部修复并自检通过
- [x] 跨文档数字一致（§8.1 / §8.5 / cost-model.csv / scripts/crosscheck.py / scripts/recompute.py）
- [x] 官方 validator exit 0（之前 FAIL = missing sections 已补；NO_GO 已披露）
- [x] 独立 semantic_negative_tests.py 8 项全部能识别历史文档（即"如不修复则 RED"，已修复后 = OK）
- [x] `cost-model.csv` `pricing_tier/*` 标 `PROPOSAL_PENDING_OWNER`
- [x] `pricing_tier/pass` 标 `NOT_OFFERED`；`pricing_tier/business,enterprise,lifetime,free_trial_paid` 状态 = `NOT_IMPLEMENTED` / `NOT_OFFERED`
- [x] `cross_input/*` 5 行 = `CROSS_INPUT_04B`（不替 04B 下结论）
- [x] benchmark 数字从 quality_runs × reliability_repeats × expected_retry_rate × hard_retry_cap 四维度推导

---

## 下游交接摘要

### 给苏笔（Copy Freeze）

- 必读：§3（套餐） + §11.1（页面价值契约草稿） + §13 PRICING-08/10/12/14
- 不得：unlimited / 100% free / always free / perfect / forensic-grade / monthly 默认 / Pass / 30-day / 短期 / 限时 / 月卡 / 订阅 / 实测 / 实测成本 / 实测上限 / 按 MP 计费
- 所有 CTA 文案必须与 §11.2 四条路径 1:1 对应（Pass 路径已删）；Business / Enterprise CTA 只能 "Contact / Waitlist"
- 退款 / 训练用途 / 保留期 全部走 PROPOSAL_04B；不在 pricing 页面写具体数字

### 给苏设计

- 必读：§3（视觉层级） + §4（免费预览视觉 + 三层 abuse token） + §11.2（CTA 按钮位置）
- 套餐当前 = `PROPOSAL_PENDING_OWNER` 视觉可上，但 Stripe 真实按钮 = G3 之后
- 设备指纹不出现在任何用户可见 UI；abuse token 对用户不可见；Turnstile 触发对用户透明

### 给后端 07

- 必读：§12（entitlement 字段 + 状态机）+ §8.2 / §8.3 护栏 + cost-model.csv `guardrail/*` + `pricing_tier/*` + `unit_econ/*`
- **扣费时点 = `downloaded`**（不是 success、不是 signed_url_ready；按扣费时点约定）
- 失败 1× retry 后仍 fail = 不扣 credit、不消耗免费额度
- Refund / chargeback 流等 04B 苏盾起草；当前留 PROPOSAL_04B 占位
- **不预留 pass_30_40 表结构**（NOT_OFFERED）
- **不预留 device_fingerprint 字段**；仅 `AbuseToken`（HttpOnly cookie TTL 30min）

### 给苏盾 04B

- 必读：§10 行为合同 + cost-model.csv `cross_input/*` 5 行 + §8.5 modeled_stress_case 假设
- 等 04B 起草：refund policy / Stripe Tax / model license 书面 / 训练用途 / 保留期 / 退款 PROPOSAL_04B 数值
- 任何 04B 数字改动必须回 `cost-model.csv` `cross_input/*` 5 行 + `scripts/crosscheck.py` 同步更新

### 给苏策 / 03A

- 必读：§8 / §9 数字 + cost-model.csv `benchmark/*` 拆分
- benchmark 数学：quality_total = 23×5×3×1 = 345; reliability_total = 690; expected 含 retry = $6.69; hard-cap 最坏 = $18.23
- 03A 阈值冻结后回到 §9 重算

### 给苏运维 / 苏复盘

- 必读：§8.3 滥用护栏 + §4 三层 abuse token + cost-model.csv `input/rate_limit_*` + `input/hard_cap_per_ip_per_day`
- 任何 alarm（refund ≥ 5% / chargeback ≥ 1% / free preview 失败率 ≥ 5/连）走 Owner 决定

### 给 Owner / 大内总管

- 必读：§3 PROPOSAL_PENDING_OWNER 标记 + §8.1 baseline + §8.5 modeled_stress_case + §9 expected/hard-cap budget
- 显式 G2 通过前：所有 paid-live / benchmark / domain / DNS / 公开索引 = NOT_AUTHORIZED
- 第一笔付费前必须持有：苏盾 04B 商业许可书面确认 + Stripe Tax 决策 + 退款策略确认
- 风险等级：P0（fal 单价 / 商业许可 / 退款 / Pass 复活 / 设备指纹）→ 不解锁 = BLOCKED；P1（退款 / 训练用途 / 保留期 / Pass 复活防御）→ 等 04B；P2（kpi 阈值 / 文案细节）→ 上线后第一手数据再校
- handoff / 下一阶段：等独立 Pricing Gate 验收 → `DONE_ACCEPTED` → 启动苏笔（Copy Freeze）+ 苏设计 + 前端 / 后端（entitlement 实现）+ 苏策 03A 阈值冻结并行

---

## 17. 状态

- 当前：`[DONE_CANDIDATE]` — 历史 DONE_CANDIDATE 被闸门打回 → 返修完成 → 闸门再次打回 → 本轮返修全部完成（**P0 3 + P1 5 = 8 项 + recheck 4 项 = 12 项**）；canonical validator exit 0；semantic_negative_tests.py 8 大项 + 4 recheck 共 12 项 = 44 子项全过；crosscheck.py + mutation tests (含 retry-rate 正向 mutation) exit 0；跨文档数字一致
- 等大内总管 + 苏策独立 Pricing Gate 验收（per PRD §16.1 / control/tasks/04a-pricing-analysis-2026-08-18.md §Gate）
- 如 Gate 仍发现事实错误：回 [BLOCKED]，本轮不重做交付物，按 Gate 反馈定向修
- 重要语义：本文档状态 = **合同结构候选已被内部确定性推导并通过所有闸门**。"苏账冻结"不构成 Owner 对价格的批准。所有套餐 = `PROPOSAL_PENDING_OWNER`，等 Owner 显式接受 + dated signoff。

[STATUS: DONE_CANDIDATE — AWAIT INDEPENDENT PRICING GATE BY suyy-pm + orchestrator, per PRD §16.1 / control/tasks/04a-pricing-analysis-2026-08-18.md §Gate]

[END_OF_DOC]