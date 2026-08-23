# 04A Pricing Recheck Gate 2 — Independent Review 3

- 对象：04A-R2 `t_0f79665c` / run 53
- 结论：`NEEDS_REPAIR / NO_GO`
- 说明：结构、脚本、扣费时点、Pass、billing-axis 和 benchmark 维度已明显改善；但利润口径仍有核心算术错误，暂不能成为 Contract_ACCEPTED。

## P0

1. **失败/重试模型成本仍被错误排除。** `pricing-contract.md` §8.5 声称“失败不扣费/无收入已由 baseline 消化，所以不计失败重试成本”。错误：pack 收入已收取；失败调用不消耗 credit，用户仍可继续取得 N 个成功下载，因此 N 个成功资产之外的失败调用和重试会产生额外 fal COGS。必须按显式假设加入，例如：`successful_downloads × model_cost × expected_retry_rate`，并另给 hard-cap 压力；不得用“不扣费”抵消供应商成本。
2. **“worst-case”名不副实。** Queue `$0.001/job`、Ops `0.5% revenue`、fraud `$0.003/pack` 都是低额假设/储备，不是数学最坏值。改名为 `modeled_stress_case`，逐项标 ASSUMPTION；真正未知项不得支撑“worst-case≥70%”结论。Contract Gate 只接受“在这些假设下的压力毛利”。
3. **跨文档数字漂移。** §2.2 显示完整 COGS `73.74–83.87%`，§1/§8.5/CSV/recompute 显示 `76.82–84.86%`。必须重建后全局唯一，并由 crosscheck 检查所有摘要数字。

## P1

1. 删除或修正 `R2 egress = $0 because signed URL` 的因果；R2 公网出口费为 `$0/GB` 是产品定价事实，不是 signed URL 导致。
2. abuse token 每 job rotation 必须保留同一 30 分钟限流窗口的 server-side lineage，否则可通过反复触发 rotation 绕过限流；不允许跨站/长期/可反识别设备指纹。
3. `free_512_2x` 与“1024² output 1x”的命名需统一：明确 512 输入经 2x 得 1024 输出，或重命名为 final-output scenario，不能一行同时描述两种倍率语义。
4. validation 的“34 子项”与脚本最终输出 `(0 sub-checks passed)` 矛盾；修复计数器并让 validation 读实际计数。
5. 所有套餐继续仅为 `PROPOSAL_PENDING_OWNER`；“苏账冻结”只能指候选合同结构，不能代表 Owner 已批准价格。

## Recheck

- `recompute.py`、`crosscheck.py` 和 semantic tests 增加 retry-cost positive mutation：expected_retry_rate 从 0 提高后 margin 必须下降。
- 增加 summary-number drift test、stress-label test、abuse-token lineage assertion。
- 不得付费调用、benchmark、支付、部署、索引、公开发布或启动下游。
