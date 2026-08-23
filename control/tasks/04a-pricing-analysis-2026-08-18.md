# 04A 定价分析任务合同

## 授权与边界
- 上游 Gate：`control/owner-gates/g1-prd-pricing-compliance-approved-2026-08-18.md`，G1-2 = TRUE。
- 权威 PRD：`docs/prd/prd-owner-review.md`。
- 只做研究、成本模型和定价提案；不得付费调用 API、执行 benchmark、接 Stripe、发布价格、改生产配置或启动下游。

## 必须读取
1. `docs/prd/prd-owner-review.md`，重点 §5、§6、§8、§10、§13、§16。
2. `docs/prd/prd-owner-review-validation.md`。
3. G1 决策文件。
4. 仓库现有竞争证据、route contract、研究报告；历史文件只作证据，不把版本迁移叙事写入当前交付。

## 工作要求
1. 用第一方页面核验直接竞品当前价格、免费额度、水印、导出、订阅/credits、退款入口；记录 URL、访问日期、明确事实与未知。
2. 重新核验 fal `fal-ai/codeformer` 当前公开价格；将 `$0.0021/MP` 与“按输入/输出、最低计费、失败/重试是否计费”的未知分开。不得把敏感性估算写成账单事实。
3. 建成本模型：模型、存储、队列、审核、失败重试、支付费、退款/争议、滥用。按 512/1024/2048 输入及 1x/2x/4x、失败率、免费用户使用量做情景分析。
4. 设计适合一次性老照片修复需求的商业结构；月订阅不是默认。至少比较 Free + credits pack、按次付费、短期 pass；Business 未实现只能 Contact/Waitlist。
5. 冻结免费预览次数/分辨率/水印、credits 权益、并发、历史记录、下载、退款和异常成本护栏提案；禁止 unlimited / always free。
6. 给出 benchmark 的预算—支出边界提案，但不得执行任何付费请求。
7. 输出 Owner-ready 决策：只列商业、预算和不可逆事项；技术可逆默认由团队提案。
8. 与合规并行，但不要编辑 `docs/compliance/**` 或共享状态文件；涉及退款/税务/支付法律边界标 cross-input，等待 04B，不自行给法律结论。

## 交付物
- `docs/pricing/pricing-contract.md`：中文、自包含、当前方案。
- `docs/pricing/cost-model.csv`：公式可复算，单位清楚，区分 FACT/ASSUMPTION/UNKNOWN。
- `docs/pricing/competitor-pricing-ledger.csv`：第一方 URL 与证据时间。
- `docs/pricing/pricing-validation.md`：检查结果、计算命令、未决项。

## Gate
- Worker 完成只代表 `DONE_CANDIDATE`；大内总管/苏策独立 Pricing Gate 验收后才可 `DONE_ACCEPTED`。
- 必须 `[DONE]` / `[NEEDS_REVIEW]` / `[BLOCKED]` 收口。
