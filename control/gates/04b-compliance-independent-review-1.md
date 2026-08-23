# 04B Compliance Contract Gate — Independent Review 1

- 结论：`NEEDS_REPAIR / NO_GO`
- 审核对象：`docs/compliance/**`
- 上游候选：Kanban `t_78f1d2a6` / run 47
- 本结论否决当前合同候选，不代表生产 Compliance_GO；G1-3 研究授权仍有效。

## P0

1. **Analytics 直接违反 PRD。** `data-flow-inventory.csv` DF-14 把 `moderation_categories_flagged` 放入 Analytics；PRD 明确类目/布尔只能进受限安全审计，不进 Analytics。
2. **legal sample manifest 结构失败。** `legal-sample-manifest.csv` header 9 列，但 policy/example 两行均 10 列；验证报告声称 schema 合格不真实。
3. **OpenAI 图像能力边界不完整。** 官方文档明确 `sexual/minors` 是 Text only；图片审核不能作为未成年人/CSAM 图像检测。合同虽说“不完整”，但流程仍把一般图像审核写得像可覆盖 minors，必须明确此硬缺口和对应产品边界。
4. **输出复检不是 fail-closed。** §4 把第二信号命中的结果降为 `low_confidence` 仍展示；NSFW/违法风险命中应阻断展示、下载和分享，进入保守拒绝/受限复核。
5. **CodeFormer 许可边界过宽。** 上游 S-Lab License 仅允许 non-commercial；没有书面许可时不能把“免费公开服务”自动视为安全。必须阻断任何生产/公开使用；只允许符合许可与合法样本边界的私有评估，或切换商业许可明确的模型。
6. **Gate 语义自相矛盾。** 04B 合同验收不应依赖 BA1；BA1 在 04A/04B 合同 accepted 后。必须区分：`04B Contract DONE_ACCEPTED`（边界合同可供下游）与未来 `Release Compliance_GO`（P0 均关闭、实现与法律页实测）。

## P1

1. `third-party-service-matrix.csv` 把候选 Cloudflare/Auth/Analytics/Stripe 等写 CONFIRMED 或统一 training_use=否；未选择/未核验的应是 `PROPOSED/UNKNOWN`。不得假设 provider 有训练 opt-out。
2. S-02 写 Workers 不处理图片内容，但上传、OpenAI/fal 代理链必然使边缘/服务端处理原图；需按真实数据流披露。
3. Privacy 声称“never collect precise IP”不准确；Cloudflare/网络层会接收精确 IP。应写“不持久化/不发送 Analytics，安全日志按策略截断”，而不是从未处理。
4. `/24` 在 IPv4/IPv6语义不同，不能笼统写“末段 /24”；需要明确截断/哈希策略及只用于安全层。
5. 7年税务、180天审计、14个月 Analytics、24小时 minors 等数字没有法域/提供商证据，应标提案或 Owner/律师决定，不得叫默认/最低承诺。
6. fal/OpenAI/Cloudflare 处理区域、保留期、DPA、训练用途有未经第一方核验的断言。
7. human-review thumbnail 属敏感图片，应在 data flow/权限/保留中单独列，不可只藏在正文。
8. Terms/Privacy 写“结果免费即可使用 CodeFormer”仍受 P0-5 影响；需同步纠正。
9. `support@/privacy@/legal@` 只能保持 placeholder，正式发布前需真实邮箱和收件 smoke。

## 返修验收

- 三个 CSV 每行列数严格一致；PRD 禁止字段有负向检查。
- Analytics 完全不含审核类目/分数/图片/精确IP/设备指纹。
- 官方 OpenAI image-supported categories 表写入合同，明确 sexual/minors image 不支持。
- 输入与输出审核均 fail-closed；命中不展示。
- 无商业许可时生产/公开/付费全部 BLOCKED；替代模型路径明确。
- provider 数据使用、地区、保留、DPA均按 FACT/PROPOSED/UNKNOWN 分层。
- 04B Contract Gate 与 Release Compliance_GO 分离，BA1 顺序正确。
- legal drafts、inventories、third-party matrix逐字段一致；validator + CSV schema + 负向 mutation 全通过。

## 补充独立审计发现（同轮必须处理）

1. **US apparent-CSAM 分支必须单列。** 不把一般 NSFW 与涉嫌 CSAM 混为一类，也不能统一承诺“命中即立即删除”。对可能适用 18 U.S.C. §2258A 的事件，应停止处理和回显、隔离到受控 legal/safety 流程，由律师确认适用主体、NCMEC 报告、法定保全、访问审计和到期删除；普通客服/普通人工复核不得接触。
2. OpenAI image moderation 的 `sexual/minors` 为 Text only；自动图片 flag 不能等同“确认 CSAM”，更不能擅自触发法律结论。合同应明确“无主动搜寻义务的判断”和实际获知后的法定流程需律师确认。
3. 首期删除客服图片附件与未定义的 `Share for support`；如未来新增，必须有独立 consent、桶、TTL、权限和审计合同。
4. `anonymous analytics` 改称 pseudonymous；从第三方 Analytics 移除 `asset_id/order_id/deletion_request_id` 等可跨域链接 ID，并要求选定 provider 后做浏览器网络捕获。
5. OD-06/OD-07 只能用于原图/生成图保留；审核、支付、日志、Analytics、客服不得借用错误 Owner 决策 ID。
6. Cloudflare D1/R2 地域和 Queues 保留不得写静态猜测；由实际创建配置、plan、jurisdiction restriction 和部署证据回填。
7. 删除不存在的 `S-15` 引用；Cookie 名称、寿命只能做条件模板，部署后实测回填。
8. 建立唯一退款 decision table，04B 不得自行扩张 04A 提案，且两者都标 `PROPOSED_CROSS_INPUT` 待 Owner/法律/Data Contract。
