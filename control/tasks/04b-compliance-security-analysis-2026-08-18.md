# 04B 合规与安全分析任务合同

## 授权与边界
- 上游 Gate：`control/owner-gates/g1-prd-pricing-compliance-approved-2026-08-18.md`，G1-3 = TRUE。
- 权威 PRD：`docs/prd/prd-owner-review.md`。
- 只做数据流、隐私、安全、内容审核、声明、素材/IP、模型许可和法律页合同；不得调用付费 API、处理真实用户图片、部署、开放索引、启用支付或公开发布。
- 不是律师意见；事实、建议、Owner 决策、需律师确认项必须分层。

## 必须读取
1. `docs/prd/prd-owner-review.md`，重点 §2、§5–§13、§16、§18。
2. `docs/prd/prd-owner-review-validation.md`。
3. G1 决策文件。
4. 仓库研究证据与模型 benchmark 合同，只提取当前有效边界，不在 Owner-facing 主合同写版本迁移史。

## 工作要求
1. 建数据流清单：上传原图、派生图、审核结果、任务、账户、支付、日志、Analytics、删除、人工复核；逐项写用途、处理方、传输、存储、保留、删除、敏感性和禁止字段。
2. 第三方矩阵至少覆盖 Cloudflare、fal.ai、OpenAI Moderation、Analytics 候选、Auth 候选、Stripe 候选、邮件；未选定供应商标 UNKNOWN，不编造 DPA/保留期/地区。
3. 审核链必须 fail-closed：输入预检 → `omni-moderation-latest` → fal → 输出/结果复检策略 → 拒绝/申诉/滥用/执法流程。明确 ChatGPT Plus 不含 API，OpenAI 图像审核覆盖有限，不能声称完整识别 CSAM/违法内容。
4. 给出被拒图片、边界人工复核、安全审计、客服隔离、速率限制、删除与合法保全的最小化规则。
5. 核验 fal `fal-ai/codeformer` 模型页、fal 条款和上游 CodeFormer 官方许可证。fal 托管收费不得推导为商业许可；若无法获得书面商业权利，付费上线结论必须 fail-closed，并给出替代路径。
6. 形成 `legal_sample_manifest` 合同：只允许非用户、来源/许可/用途/哈希可核验样本；不要下载未经批准的素材，不要执行 benchmark。
7. 起草与真实数据流匹配的 Privacy、Terms、Refund、Cookie/Analytics 文本合同；保留期、未成年人、第三方照片权利、司法辖区、税务/退款等需要 Owner/律师决定的项目清楚列出。
8. 明确公开 claim 禁词与可用安全帽文案，涵盖 identity preserving、100% accurate、official、perfect、forensic、free/unlimited 等。
9. 与 04A 并行，但不要编辑 `docs/pricing/**` 或共享状态文件；预算归 04A，04B 不拥有 benchmark 预算决定权。

## 交付物
- `docs/compliance/compliance-contract.md`：中文、自包含、风险分级和上线边界。
- `docs/compliance/data-flow-inventory.csv`。
- `docs/compliance/third-party-service-matrix.csv`。
- `docs/compliance/legal-sample-manifest.csv`（允许为空但 schema 和准入规则完整）。
- `docs/compliance/legal/privacy-draft.md`、`terms-draft.md`、`refund-draft.md`、`cookie-analytics-draft.md`。
- `docs/compliance/claims-and-forbidden-language.md`。
- `docs/compliance/compliance-validation.md`。

## Gate
- Worker 完成只代表 `DONE_CANDIDATE`；大内总管独立 Compliance Gate 验收后才可 `DONE_ACCEPTED`。
- 任一 P0 许可/隐私/审核事实未知，须如实 `[BLOCKED]` 或 `[NEEDS_REVIEW]`，不得虚报 GO。
- 必须 `[DONE]` / `[NEEDS_REVIEW]` / `[BLOCKED]` 收口。
