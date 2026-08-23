# Compliance Contract Gate — ACCEPTED

- accepted_at_utc: `2026-08-18T13:33:41Z`
- gate_task: `t_5a8be233`
- outcome: `Contract_ACCEPTED`
- scope: 合规研究合同、数据流、供应商矩阵、法律页面草案和负向测试；不等于 Release `Compliance_GO`，不构成法律意见。

## 独立证据

- compliance negative tests 22/22 PASS。
- canonical validator PASS。
- CSV schema PASS：17 Data Flow；15 processors + 1 license authority；0 admitted samples。
- 输入和输出均以 OpenAI `omni-moderation-latest` 图片审核为强制主链；不可用时 fail-closed。
- fal NSFW 为可选辅助；未配置不削弱 OpenAI 主链。
- Analytics 仅允许 pseudonymous session-level 事件，不发送账户、资产、订单、上传、删除或审核标识。
- 普通 NSFW 与涉嫌 CSAM 分流；NCMEC 提交由 Owner 指定授权的 compliance/legal-safety 负责人按律师确认流程执行，普通客服、工程、一线审核不得访问或提交。

## 保持锁定

- CodeFormer 上游商业许可未书面澄清：任何 public free/paid/beta/preview/marketing/SDK 均 BLOCKED。
- Owner + counsel 仅可在许可范围确认后开展命名的非公开内部评估；Owner 不能覆盖第三方许可证。
- Release Compliance_GO、真实 API、用户图片、部署、DNS、索引、支付、公开发布未授权。
