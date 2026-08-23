# Pricing Contract Gate — ACCEPTED

- accepted_at_utc: `2026-08-18T13:33:41Z`
- gate_task: `t_710f7f41`
- outcome: `Contract_ACCEPTED`
- scope: 定价研究合同、成本模型、验证报告；不等于 Owner 已批准价格，不授权支付或付费 benchmark。

## 独立证据

- CSV schema PASS。
- crosscheck + mutation PASS。
- recompute PASS。
- semantic negative tests 61/61 PASS。
- pricing canonical validator PASS。
- handoff validator PASS。
- 当前 modeled stress margins：76.47% / 82.40% / 84.25%。
- `pricing-validation.md` 已删除旧数字、旧压力命名和版本沿革叙事；R2/R3 字样若出现在测试 ID 或 Cloudflare R2 产品名中，不代表旧方案仍生效。
- fal 计费轴、最低计费、失败/重试账单规则保持 UNKNOWN；上述毛利是公开价 + 显式假设情景，不是实际账单事实。

## 保持锁定

- 套餐均为 `PROPOSAL_PENDING_OWNER`。
- BA1 付费 benchmark 未授权。
- 支付、真实 API、部署、DNS、索引、公开发布未授权。
