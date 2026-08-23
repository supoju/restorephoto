# 04B Compliance Recheck Gate 2 — Independent Review 3

- 对象：04B-R2 `t_d1a56188` / run 54
- 运行：iteration budget 90/90 exhausted；大量 P0 已修，但 validation 未刷新。
- 结论：`CONTINUATION_REQUIRED / NO_GO`

## 已修复确认

- OpenAI 图像/文本类别表已按官方来源修正；
- CodeFormer 公共免费/付费旁路基本关闭；
- Analytics linkable IDs denylist、空 manifest + 独立 policy、无 support 图片附件已落地；
- US apparent-CSAM 分支已建立；
- provider lifecycle、风险 ID、route indexing 权限已有明显改善；
- canonical compliance validator 和 CSV 列宽当前通过。

## P0

1. **输出内容审核仍可被非审核检查替代。** §4.4 在 S-08 disabled 时用“像素/尺寸 sanity + 输入模型版本复核”代替 output moderation；这无法识别生成结果的 sexual/violence/self-harm。当前合同既然承诺 output fail-closed，必须固定为：生成图再次调用 `omni-moderation-latest` 图片审核（S-07 output pass，免费但独立 API project）；`fal-ai/imageutils/nsfw` 仅 optional supplementary。输出 OpenAI unavailable/timeout/unvalidated → `blocked_at_output`，不展示、不下载、不扣费。
2. **Provider 实施状态仍虚构。** §3 同时说 OpenAI `SELECTED` 和 `IMPLEMENTED/Worker calls it`、表格说 “already in use”；当前没有实现验证。统一为 `SELECTED` 或 `PLANNED`，绝不能 IMPLEMENTED/VERIFIED。
3. **许可例外缺少 counsel/licensor gate。** Owner risk acceptance 不能覆盖第三方 non-commercial license。内部非公开 evaluation 只有在 Owner 明示、律师/许可专业意见确认该具体评估落入许可范围、合法样本清单通过后才能执行；否则不调用 CodeFormer。公开/生产始终阻断。
4. **CSAM 法条引用需校正。** 当前 `18 U.S.C. §2258A` 本身包含 CyberTipline 报告及 subsection (h) 的 90-day preservation request；`18 U.S.C. §2258B` 主要是 limited liability，不应描述为“保全义务来源”；删除已过时/不必要的 `42 U.S.C. §13032` 依赖。不得自行定义 actual knowledge；改为“由律师按现行 §2258A 事实判断”。

## P1 / 一致性

1. `compliance-validation.md` 仍是 R1 旧报告：错误写 manifest 3 行、S-15、free-only、33 risks、旧 provider statuses、未刷新测试。必须重建为 R2/R3 当前事实并披露 run 54 blocked 后的 continuation。
2. `compliance-contract.md` 顶部与摘要仍写 16 data categories/14 processors、旧 `Compliance_GO` 状态；实际 DF=17、matrix data rows=15（其中 S-16 non-processor ledger）。统一计数和当前 Gate 名。
3. §11.1 标题是 Contract Gate，正文却写 `Compliance_GO requires`；改 `04B Contract Gate checks`。其 manifest 标准仍要求 policy/permanent no-sample row，和 header-only CSV冲突；改为“0+真实 asset rows，policy 在独立 md”。
4. §11.1 最终 block 只写“billing 时 license NO_GO”，必须同时写任何 public/free/paid CodeFormer surface 都 NO_GO。
5. Cookie §1.1 先说 analytics 含 `client_upload_id`，后又说禁止发送；删除前者。第三方 Analytics 只保留短 session_id + allowlist。
6. 删除无证据保留期断言：`≥7y most jurisdictions`、Plausible 90d、永久 deletion hash、默认30天；全部用独立 pending keys。OD-06/07 只用于 PRD 所属原图/结果，不扩展到支付、审核、日志、Analytics、客服。
7. §7 的 `analytics asset reference` 与禁止 asset_id 进入 Analytics冲突；删除。
8. `OpenAI free` 可以是公开 FACT，但 `not for training`、Cloudflare retention、Stripe 7y等需具体官方合同证据，否则 UNKNOWN。
9. 对 ordinary review 的 device/behavior cluster 改为 IP + 短寿命不可反识别 abuse token + coarse behavior counters，不允许长期设备指纹。
10. 运行 canonical validator、CSV schema、Analytics denylist、official category table、license public-block、output-unavailable、manifest-empty、provider-stage、CSAM citation 和 stale-count negative tests；validation 必须记录真实输出。

## Boundary

不得调用 API、处理图片、部署、索引、支付、DNS、公开发布或启动下游。
