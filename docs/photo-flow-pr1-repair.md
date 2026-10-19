# PR #1 修复及 hawk 复审交接

## 范围

继续 `feat/photo-flow-analytics` / RestorePhoto PR #1；仅修复同意迁移与两项发布检查。没有生产合并/部署，没有上传个人照片或调用真实推理，没有修改模型、套餐、额度或新增产品功能。

## 1. 旧同意迁移

问题：原桥接应用层和页面 transformRequest 都直接读取 `restorephoto-ga4-consent-v2=granted`。旧记录并未授权新加入的 Plausible 业务测量，却会被自动复用。

修复：

- 新增独立 `restorephoto-plausible-flow-consent-v1`，不从任何旧键复制值。
- 界面选择记录升级为 `restorephoto-cookie-choice-v3`；旧 saved 不压掉新范围提示。
- 旧 GA4 granted 且新键缺失时，visits/tool 复选框不预选。不勾选就保存、仅关闭提示或选择 Essential only，都不会新增授权。
- 保留统一选择界面，不额外增加另一个弹窗。只有用户在明确标明 Plausible 的选项上重新勾选并保存，新键才变为 granted。
- 应用发送层及页面 transformRequest 同时检查当前授权，旧 GA4、独立新键任一不为 granted 就不发送 Plausible 业务事件；GPC 继续优先阻止。
- 保存先撤销 Plausible，再保存其余选择，最后授予明确选择；中途存储失败不会把旧 GA 许可升级成新许可。
- 页面 transformRequest 在实际发送时重读存储，所以先排队、后撤回的事件仍被阻止。已有去重信息不因撤销清空。
- cookie-free 公共 pageview 与可选业务事件仍是两个边界，本次不关闭渠道归因或更换统计脚本。

回归：`photo-flow-consent-migration.test.tsx` 在修复前实际 3 例失败，修复后通过。覆盖旧 saved/granted、未勾选保存、明确同意、撤回、GPC、已创建 transform 函数在撤回后的过滤。

真实 Chrome + 原 SDK 也先预置旧状态，分别调用应用层和直接 SDK，确认新增业务请求为 0；然后通过真实 Cookie settings 点击完成授权，再跑上传/结果/下载以及实际 reload 去重，最后验证撤回和 GPC 均不新增业务请求。证据：`fixture-wire.json`、`live-wire.json`；实时投递全部标记 test_mode=true，未使用模型。

## 2. legal pricing 与 R9 来源链

调查证据：

- 用户提供的旧 CI run 39252419321 在 legal pricing 断言失败后停止，后续 Worker 检查没有执行。
- 直接 HTTP GET 正式 `/privacy/`、`/terms/`、`/refund/`、`/pricing/` 返回 200；前三页分别有 10、16、12 个法律正文 section，与 PR 原有 freeze **逐章节、逐段内容一致**。网页提取服务给出的过时版本已排除，不作为修复依据。
- R9 Markdown 仍保留旧 Small Pack / Family Pack、SD/HD credits 及每网络地址一次试用等过时规则，而 freeze/正式站已经是当前五档 restorations 套餐、按成功结果结算、循环免费额度和新的保留边界。
- 因此不能把旧 Markdown 的 hash 重新登记后直接生成网页，也不能删价格断言绕过失败。

修复：

1. 按经直接 HTTP 验证的**当前**冻结法律正文恢复三份 R9 Markdown。§0 明确记载来源修复，不再把这些正文错误标成“尚未发布的旧 R9 候选”。
2. 使用现有 `build_legal_public_freeze.py` 从已修复 Markdown 完整重建 JSON，再用现有 JS generator 重建 typed artifact。pin 只在完整来源核对与正文同态确认后更新。
3. 对比修复前后 freeze：公开 sections、section 顺序/id、有效日期逐项相同；只有 source_sha256、source_byte_count、inputs_combined_sha256 等来源元数据变化。
4. 原 `fpr-b1-no-collection-legal-pricing.test.tsx`、`r9-public-render.test.tsx` **未删除、未修改断言**。它们实际从失败转为通过。
5. 新增 `legal-source-parity.test.ts`：实际调用原 Markdown parser 核对三份 source 的 sections 与 freeze 完全一致；核对单源及组合输入身份；同时对照从正式正文冻结的 sections hash，防止仅更新 hash、或再把过时草稿覆盖公开合同。修复前四例失败，修复后通过。
6. `legal-freeze-generator.test.ts` 和 `legal-freeze-trust.test.ts` 的已审核 pin 常量同步为重建后的源身份；没有改成“自动取当前 hash 即通过”，也没有删除或放宽其源码漂移/运行时不一致的拒绝测试。

正式 HTTP 匹配、原/当前来源身份及价格核对：`legal-production-baseline.json`。价格、额度、免费资格、退款、保留及其他公开法律条款未在本次改变。

## 3. 验证及复审边界

完整云端首轮修复验证（run 39261192654）已通过原法律检查，继续运行后暴露既有图片 QA 的环境缺口：Runner 缺 Pillow/NumPy（本地已安装）。补充 `scripts/requirements-ci.txt` 固定版本，并在原 verify job 中安装；不跳过图片测试、不修改素材、不绕过任何断言。部署条件保持不变。最终完整云端回执必须以包含此依赖修复的提交为准。

- 本地最终全量 Web 计数和 Worker 检查结果见 `test-summary.json`。
- 全量云端 CI 及对应提交以 PR 最新修复回执为准；必须包含 API Worker 和 Site Worker 的 tests/lint/build、两项 wrangler dry-run，不能只报告前端专项通过。
- CI 不改动、不绕过；deploy job 仍仅适用于非 PR 的 main，此 PR 保持 Draft，不合并、不部署。
- hawk 复审重点：旧授权是否在两层 fail-closed；默认选项是否未预选；排队后撤回是否阻止；源 Markdown 是否逐段对应正式正文；是否确实保留原失败断言；完整 CI Worker 步骤是否实际成功。
- 剩余产品测量限制不变：下载仅 clicked 代理、客户端同标签页去重、不提供任务级全局转化率，顺序漏斗仍未配置验收。

## 本轮新增/修改文件（核心）

- 同意：`AnalyticsConsent.tsx`、`photo-flow-analytics.ts`、`analytics-head.ts`、`PlausibleFlowDisclosure.tsx`。
- 回归：新增 `photo-flow-consent-migration.test.tsx`、`legal-source-parity.test.ts`；现有已授权 fixture 明确补充新授权键，没有将旧状态测试改成新状态。
- 浏览器证据：`photo-flow-wire-check.mjs` 与原有证据目录。
- 法律：三个 `docs/copy/r9-legal/*-draft.md`、派生 freeze JSON、generator pin、派生 TS；原法律断言文件未改。
- 交付：本说明、原埋点审查文档及证据。构建副作用生成的素材时间戳不纳入提交。
