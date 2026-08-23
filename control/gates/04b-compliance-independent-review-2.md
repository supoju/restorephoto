# 04B Compliance Recheck — Blocked Partial Review 2

- 结论：`CONTINUATION_REQUIRED / NO_GO`
- 对象：04B-R1 `t_b6f5b404` / run 51
- 运行结果：iteration budget 90/90 exhausted；文件已有大量部分修改，但 self-validation 不能替代完成态。

## P0

1. **CodeFormer 许可旁路仍存在。** Privacy/Terms/contract 仍允许“free-of-charge public/beta/preview”。在书面商业/服务用途许可前，禁止任何公开、生产、获客、免费商业站点调用；只允许 Owner 另行批准且律师确认许可范围的内部非公开评估，或换商业许可明确的模型。
2. **OpenAI 官方图像类别表写错。** 当前官方文档中，图片支持 self-harm、sexual、violence；harassment、hate、illicit 与 sexual/minors 等为 Text only。候选却把 hate/harassment/illicit 写 image-supported。必须逐行按官方表修正并保存 URL/日期。
3. **输出审核不可用仍被放行。** §4.4 写 S-08 unavailable 时继续依赖输入审核+safe-hat，这等于跳过 output moderation。若 P0 要求输出 fail-closed，则 output moderation unavailable/timeout 必须阻断展示/下载。
4. **US apparent-CSAM 法定分支仍缺失。** 文档未建立 18 U.S.C. §2258A 适用性评估、actual knowledge/apparent violation、NCMEC CyberTipline、受限保全、专责人、访问审计和到期删除流程。自动 flag 不等于法律结论；普通 NSFW 与 apparent CSAM 必须分流，普通客服/普通审核不得接触。
5. **Analytics 仍越界。** Privacy/Cookie 仍称 Anonymous 并允许 `asset_id/order_id/deletion_request_id/client_upload_id` 等可链接标识。改为 pseudonymous；第三方 Analytics 删除资产、支付、删除、安全 ID，只留粗粒度 page/referrer host/UTM/device class/buckets 和随机短会话标识。
6. **legal sample manifest 只修列宽，未修语义。** policy/example 仍伪装成资产行。CSV 应只有真实 admitted asset rows（当前可仅 header）；准入政策放独立 Markdown/schema，或新增正式 `record_type` 后重建字段。

## P1

1. 首期仍保留 `Share for support` 和附件引用；全部删除。未来另建 consented-support-asset 合同。
2. 合同顶部仍把 `Compliance_GO` 与 04A/BA1 混写；主状态应明确当前仅 `04B Contract DONE_CANDIDATE`。
3. 文档声称 Cloudflare all confirmed、OpenAI“already in use”等，但未实施；必须分 `PLANNED/SELECTED/IMPLEMENTED/VERIFIED`。
4. `S-15` 是许可证台账而非 processor，不应混在 third-party processor matrix；移至独立 model-license ledger，或明确 record_type 并排除 processor 统计。
5. 数据保留继续错误复用 OD-06/OD-07 到审核、支付、日志、Analytics、客服；使用独立 pending decision keys。
6. `≥7y in most jurisdictions`、Stripe 7y、Cloudflare retention 等仍有无依据断言；必须用具体法域/官方合同证据，否则 UNKNOWN/PROPOSED。
7. 风险 ID 26–28 在 P0/P2 重复；修正唯一 ID。
8. “All five legal pages must be indexed/sitemap”需按 SEO/产品 route contract复核；`/contact`、`/refund`是否索引不能由04B单方面冻结。
9. validation 自称全部关闭，与 task blocked 及上述事实矛盾；改为真实 PARTIAL/CONTINUATION，完成后再 DONE_CANDIDATE。

## Recheck

- 官方类别表、CSAM法定流程、license hard block、Analytics allowlist、manifest语义、output unavailable 均需机器负向测试。
- 不得调用API、处理图片、部署、索引、支付或公开发布。
