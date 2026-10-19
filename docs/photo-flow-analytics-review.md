# RestorePhoto 最小图片处理转化埋点：开发分支审查回执

## 交付范围和上线状态

- 开发分支 `feat/photo-flow-analytics`；仅供审查，不合并、不部署。
- 复用现有 Plausible SDK 和原有业务事件，不再添加第二个统计脚本。
- 原 `trackEvent` 以 GA4 为发送目标；本次按明确白名单桥接必要事件至 Plausible，GA4 是否配置不再决定 Plausible 能否收到业务事件。
- 不改模型、价格、免费额度、工具布局或处理/下载架构。唯一可见文案调整是准确披露测量平台与同意边界。
- 测试只用合成文件、fixture API 和模拟模型响应；没有上传个人照片、调用付费推理或改平台权限/套餐。

## 事件、触发点和属性

所有 Plausible 事件均由发送层强制设置 `test_mode`，值为字符串 `true` 或 `false`；不信任调用者提供的标记。

|事件|真实触发点|附加白名单属性|计数口径|
|---|---|---|---|
|`tool_start`（保留）|选中文件，即使后续校验失败|无|选择意图，不是上传成功|
|`photo_upload_success`（新增）|`POST /api/uploads/prepare` 上传并准备完成，返回含 quote_id 且版本有效的报价|无|每 quote 最多一次|
|`tool_submit`（保留）|用户确认有效报价，提交处理请求|无|每 quote 最多一次；不是处理成功|
|`tool_complete`（复用为处理成功）|后端 job 为 succeeded/downloaded，结果预览图片成功加载、naturalWidth > 0|无|每 job 最多一次，提交、队列、轮询 200 均不能替代|
|`result_download`（复用为点击代理）|用户点击 Download result 且拿到合法结果链接、尝试打开；或主动点击现有 Open result|`download_stage=clicked`|两入口共用每 job 一次去重；不是文件保存或下载启动成功|
|`tool_error`（复用为最终失败）|校验/上传操作最终失败、明确的提交拒绝、后端终态失败、结果领取/图片加载失败、人工下载操作失败|`stage`、`reason`|同一阶段和同一本地流程/job 标识最多一次|
|`photo_flow_cancelled`（新增）|取消操作被后端确认|`stage=processing`|每 job 一次；不混入失败|

`stage`：validation / upload / processing / result_fetch / download。

`reason`：unsupported_format / file_too_large / empty_file / upload_rejected / timeout / rate_limited / provider_error / result_unavailable / network_error / invalid_response / moderation_rejected / auth_required / quota_exhausted / service_unavailable / unknown。映射见 `src/lib/photo-flow-analytics.ts`；未识别错误只归 unknown，不上传错误原文。

状态轮询失败和丢失的提交响应属于“未确认”，不伪装成后端最终处理失败。后端 processing 状态中的内部重试/超时不报终态失败，也不创建新任务。结果领取失败与随后人工下载失败是两个不同阶段，可以各产生一次错误。

## 一个模拟任务的完整业务事件记录

以下为 `component-cases.json` 第一例的实际记录；内部 quote/job 标识未进入事件：

```json
[
  {"event":"tool_start","props":{"test_mode":"true"}},
  {"event":"photo_upload_success","props":{"test_mode":"true"}},
  {"event":"tool_submit","props":{"test_mode":"true"}},
  {"event":"tool_complete","props":{"test_mode":"true"}},
  {"event":"result_download","props":{"test_mode":"true","download_stage":"clicked"}}
]
```

重复图片 onLoad、重复下载、组件重新挂载恢复之后，三个成功阶段仍各一次。Chrome wire harness 还实际重载 document，再从模拟队列恢复同一任务并点击下载，业务事件次数仍不变。队列/上传/结果接口均为明确 fixture，不把它当成生产数据库或供应商验收。用于网络可解码校验的 1×1 PNG 不作为模型效果或视觉设计证明。

Wire harness 另外注入一个独立的 provider_error 测试事件来核查属性过滤，不将它说成上述成功任务又发生了处理失败。真实统计服务抛异常的组件测试中记录的是调用尝试，而不是送达；处理提交仍恰好一次。

## 去重、隐私和测试隔离

- 去重键只在同标签页 sessionStorage；GA4/Plausible 独立去重，不发送任务/报价标识，不做设备指纹。
- 先写入去重状态再调用 SDK：异步队列、刷新和收包失败不会自动重播。代价是统计可能少记；不为了埋点补发而重跑模型。
- 存储不可写时抑制对应去重事件，统计异常不影响产品功能。撤销同意不清除成功阶段的去重记录，避免重新同意后重复计数。
- 不保证跨标签页、清空 sessionStorage、关闭标签后的全局去重；客户端去重不是任务级数据库统计。
- Plausible 业务事件同时检查独立的 `restorephoto-plausible-flow-consent-v1` 与 GA4 visits/tool 选择；旧 GA4 granted 不会生成新授权。Cookie choice 升为 v3，旧用户可重新选择且新范围默认不勾选。应用发送层和页面 transformRequest 都检查，撤回/GPC 优先阻止。GA4 未配置时 Plausible 的业务桥接仍可工作；Clarity 保持独立同意。
- Cookie-free 公共 pageview/engagement 与可选业务事件分开披露；并非宣称关闭可选统计就从来不产生公共页面测量。
- 开发/非正式域/已识别自动化默认关闭。真实投递测试必须显式设置内部测试开关；SDK 网络 payload 全部带 `test_mode=true`。此标记不是可靠的“真人鉴别器”，不能承诺排除未识别机器人或人工内部访问。
- `analytics-head.ts` 再次按事件及固定枚举过滤属性、剔除私有路径/query/hash、OAuth/API 路径、原始错误和私有对象；关闭自动表单、文件下载及出站链接采集。
- 保留粗粒度外部 HTTP(S) 来源 origin，不发送来源 path/query/fragment。Chrome 真实 SDK payload 已证明 Google 搜索来源保留为 `https://www.google.com`，测试 query 被丢弃，不全量归 Direct。
- 同步把既有公开 examples/guides/landing 路由加入安全路径白名单，避免真实页面被误报成 `/404`。

## Plausible 后台和报表口径

后台已配置七个业务 goals（见 `goals-readback.json`）及 `test_mode`、`stage`、`reason` 三个报表属性；已有自动追踪 goals 未删除，但对应自动追踪功能仍关闭。未更改权限或付费方案。

`live-wire.json` 是当前 SDK、transformRequest 和组件的真实 Chrome 投递证据：事件请求返回 202。`backend-properties.json` 进一步通过已登录后台接口 HTTP 200 回读到测试目标、`stage=processing`、`reason=provider_error`、`test_mode=true`，不是只证明前端调用函数。

正式报表过滤：

- 排除明确测试：属性 `test_mode is not true`（内部过滤键 `event:props:test_mode`）。
- 严格查看本版本标记流量：`test_mode is false`；会排除没有此属性的历史数据。
- 不过滤时可能看到测试流量；不要使用未过滤的测试期总量推断真人转化。

当前已验收的是**独立目标/属性报表**。后台接口返回 events 和 visitors（conversion_rate 是访客目标指标），不是可关联的任务数；同一访客可有多次处理，不能把各目标总量相除称为同一批任务转化率。

后台 metadata 的 `funnelsAvailable=true` 不足以证明可用顺序漏斗。实际配置为空，访问当前自托管的 funnels 设置地址呈现普通 dashboard，没有完成顺序漏斗配置或验收。本 PR 不购买工具、不改自托管平台。现有证据无法给出经过顺序校验的会话漏斗或任务级转化。未来若配置内置漏斗，也必须核实部署版本的访客/会话窗口语义，不能冒充任务级。

下载点击只是取得结果的代理指标，不代表文件保存成功、处理质量或满意率。

## 用例实际事件次数

|模拟用例|上传成功|处理成功|下载点击|错误|补充|
|---|---:|---:|---:|---:|---|
|完整成功、重复回调/下载、组件恢复|1|1|1|0|不重复计成功阶段|
|上传限流失败|0|0|0|1|upload / rate_limited|
|后端最终处理失败|1|0|0|1|processing / provider_error|
|轮询超时后查询成功|1|1|0|0|未知状态不算终态失败|
|结果领取失败，再人工下载失败|1|0|0|2|result_fetch、download 各一次|
|确认取消|0|0|0|0|cancelled 1 次|
|统计服务抛异常|1*|1*|1*|0|*为尝试次数，非送达；处理提交 1 次|
|未标记自动化/开发|0|0|0|0|所有业务事件 0|
|提交响应丢失|1|0|0|0|保留 unknown，不伪报处理失败|
|用户明确发起两个不同任务|2|2|2|0|新 quote/job 可分别计数|
|服务内部超时后重试成功|1|1|0|0|提交 1 次，不创建新任务|

上述每例完整 payload 和 tool_start/tool_submit/cancelled 次数在 `component-cases.json`。真实 document 刷新及 SDK 网络实收另外由 wire harness 验证。

## 执行和证据

目录：`docs/photo-flow-evidence/`。

- `component-cases.json`：每个组件用例的实际调用次数及 payload。
- `fixture-wire.json`：真实 SDK 经 transformRequest 后，本地 HTTP collector 实收的 payload；含真实重载恢复和来源最小化。
- `live-wire.json`：显式测试标记的真实 Plausible HTTP 202 回执。
- `backend-properties.json`：后台目标和属性、排除测试查询的 HTTP 200 回读。
- `test-summary.json`：最终全量测试/专项计数及未修改基线的失败对照。
- `no-branch-deploy.json`：PR 不部署的 GitHub/Cloudflare 配置证据，账户/worker ID 已移除。

复测（在 apps/web 中）：

```sh
npm run generate:legal-freeze:check && npm run typecheck && npm run build && npm run prerender
PHOTO_FLOW_EVIDENCE=../../docs/photo-flow-evidence/component-cases.json node --max-old-space-size=1536 node_modules/jest/bin/jest.js --runInBand --forceExit
node scripts/photo-flow-wire-check.mjs
```

Wire runner 需要 Chrome 与 playwright-core；可通过 `CHROME_BIN` / `PLAYWRIGHT_MODULE` 指定现有路径。默认仅下载公开现有 SDK、使用本地收集器，不发送生产事件。`--live` 是明确选择将标记测试事件写入当前 Plausible；勿在日常 CI 中运行此选项。

PR #1 后续修复已解决旧 legal pricing 文案断言和 R9 来源哈希不一致：先用直接 HTTP 核对正式站正文，再恢复过时的 Markdown 来源，重新构建 freeze；公开 sections 与有效日期不变。原测试未删除、未放宽。新增正文解析同态校验及来源综合哈希校验。最终本地验证见 test-summary.json；完整云端 CI 回执见 PR 最新评论。分支保持 Draft，交 hawk 复审，不自动视为生产发布 GO。

## 不触发生产部署

GitHub 的 deploy job 仅在非 PR 且 main 引用时执行；PR 可运行验证，但不会执行部署。仓库 webhook 列表为空。Cloudflare restorephoto-site/api 的 Workers Builds 查询均返回 code 12040（无关联构建配置），deploy_hooks 均为 HTTP 200 空列表。核查动作均只读，未改变部署设置。没有执行 merge、wrangler deploy 或生产配置变更。

## 修改文件清单（相对 apps/web）

生产实现/说明：

- `src/components/UploadTool.tsx`
- `src/lib/analytics.ts`
- `src/lib/analytics-head.ts`
- `src/lib/photo-flow-analytics.ts`（新增）
- `src/components/AnalyticsConsent.tsx`
- `src/components/GoogleAnalyticsDisclosure.tsx`
- `src/components/PlausibleFlowDisclosure.tsx`（新增）
- `src/pages/Privacy.tsx`、`src/pages/Cookies.tsx`

验证：

- `tests/photo-flow-components.test.tsx`、`photo-flow-consent.test.tsx`、`photo-flow-head.test.ts`、`photo-flow-transport.test.ts`（新增）
- `tests/analytics-components.test.tsx`、`analytics.test.ts`、`cookie-unified.test.tsx`、`growth-analytics.test.ts`、`plausible-head.test.ts`
- `scripts/photo-flow-wire-check.mjs`（新增）
- 仓库根目录本说明与 `docs/photo-flow-evidence/*`。
