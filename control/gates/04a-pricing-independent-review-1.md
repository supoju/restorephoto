# 04A Pricing Gate — Independent Review 1

- 结论：`NEEDS_REPAIR / NO_GO`
- 审核对象：`docs/pricing/**`
- 上游候选：Kanban `t_0c2d4c8b` / run 46
- 本结论只否决候选定价合同，不撤销 Owner G1-2 的研究授权。

## P0

1. **核心 CSV 不是合法的 9 列合同。** 独立 `csv.reader` 检查发现 `cost-model.csv` 31 行列数错误（8/10/2 列）；`competitor-pricing-ledger.csv` 的 Refini 与 REVIVAL 行分别为 16/15 列而非 14 列。Worker 的“可复算/结构通过”结论不成立。
2. **fal 计费轴被误写为 FACT。** 官方页只确认 `$0.0021/MP` 与“约 476 个标准 512×512 restoration/$1”，并未确认按输出像素、无最低计费；API 示例甚至返回 512×512。必须把 `billing_axis`、最低计费、失败/重试计费保持 UNKNOWN，并并列输入MP、输出MP、minimum-1MP 三种敏感性。
3. **毛利口径混乱。** `pricing-contract.md` 把 `$7.99/12 credits` 当 `$7.99/单张`；部分行遗漏 pack 级 Stripe 固定费；未把退款、拒付、失败重试、存储/队列计入基准/压力情景。独立按候选 `$0.035232/credit` 复算：Small 83.53%、Medium 88.05%、Family 89.43%、Pass 79.99%，与部分表述不同。
4. **benchmark 单样本预算数学不可能。** 文档声称 `$0.001/sample` 可覆盖 1024² 输出 + 重试/缩放，但一次 1024² 按自身假设已约 `$0.002202`，两次约 `$0.004404`。
5. Skill 官方 validator 实跑结果：`FAIL missing sections: 交付物, 验收清单, 下游交接`，候选验证报告却未披露该 FAIL。

## P1

1. “Free 每 IP 每日 3 次”与成本摘要“10 次/IP”、CSV 3/10、速率 10/30 与 20/100 多处矛盾。
2. 使用“设备指纹”与 PRD 禁止可反识别 fingerprint 冲突；应改为仅安全/频控层短期滥用 token，禁止进入 Analytics。
3. §8.2 把 `$2.99 pack` 误写成 35 credits；实际候选是 3 credits。
4. `credits 永不过期`、退款窗口、Pass 到期等仍需 Owner/合规确认，不得写“苏账硬冻结”。G1-2 只授权分析，不等于 Owner 接受价格。
5. 退款率、拒付率和“行业区间”无第一方来源；可作为显式压力假设，不得写行业事实。
6. fal 成本极低不等于套餐可行；还需把免费流量比例、支付固定费、支持/退款、滥用和质量失败纳入。

## 返修验收

- 两个 CSV 所有行列数严格一致；公式字段可机器复算。
- fal 三轴敏感性 + min charge/retry UNKNOWN，禁止冒充账单事实。
- 每个套餐按“整包收入/整包 credits/支付费/模型+审核+存储+失败/退款压力”复算。
- 所有数字前后一致；套餐标 `PROPOSAL_PENDING_OWNER`。
- benchmark 预算从 `samples × variants × repeats × retry × unit-cost scenario` 推导。
- canonical pricing validator exit 0，并有独立算术脚本与至少一项错误值 mutation 会 RED。

## 补充独立审计发现（同轮必须处理）

1. 明确区分“输入 2048 后 2x 得到 4096 输出”和“最终输出 2048”；后者按输出MP假设约 `$0.008808`，不是 `$0.035232`。完成 512/1024/2048 输入 × 1x/2x/4x 的 9 格矩阵。
2. 计费事件必须遵循 PRD：`generation_succeeded` 与 `signed_download_ready` 不扣 credit，只有幂等 `downloaded/download_completed` 扣 1 credit；失败、超时、拒绝永不扣。
3. 30-Day Pass `$9.99/40 credits` 比 Family `$19.99/35` 更便宜且更多，形成倒挂；删除 Pass 或调整额度/价格，不得售卖尚未通过 benchmark 的 P1 强度档。
4. 免费“成功额度”和安全“尝试限流”分开；失败不消耗成功额度，但仍计入滥用限流。
5. Cloudflare、Stripe 只能标候选；04A 不能冻结 04B/07 的退款、支付商、风控阈值与税务规则。
6. 贡献毛利须加入 OpenAI moderation 免费这一 FACT，并加入 R2、Stripe dispute、retry、refund、fraud/abuse 的 expected/worst-case；未纳入时只能叫 model-only sensitivity。
7. RecolorLife 当日证据必须指向 `/pricing` 并记录访问日期；其他竞品冲突需标 `FACT_CURRENT/FACT_PAGE_SPECIFIC/HISTORICAL_OBSERVED/UNKNOWN_CONFLICT`。
8. 返修终态同时包含 `[STATUS: DONE_CANDIDATE]` 与任务合同要求的 `[DONE]`，但不得自行写 `DONE_ACCEPTED`。
