# RestorePhoto 埋点核查与当前执行状态

## 已部署验收更新（本节优先于下方早期候选记录）

- Owner 已授权启用并发布；GA4 `G-NNVV0PM1G3`、前端事件和统一 Cookie 界面已部署到 restorephoto.org。
- Cloudflare 当前 100% Version ID：`c034988d-6475-4f2c-ae70-4bd0de5b0a93`。
- 公开构建配置位于 `apps/web/scripts/analytics-release-config.mjs`，不包含秘密；client/server 两侧使用同一配置，避免法律页 SSR 与客户端不一致。
- 唯一底部 Cookie 横幅：Accept optional cookies / Essential only / Settings；在 Settings 可分别选 Google/Clarity；页脚 Cookie settings 可撤回。v1 旧 Clarity 同意不会被迁移成 v2 新同意。
- 全量 65 组、719 项前端测试通过；53 项 site Worker 测试通过；类型检查、构建、预渲染、dry-run、线上部署与 Version 回读通过。
- 真实隔离匿名 Chrome 390×844：一个横幅、无横向溢出、按钮 44px 以上；默认无可选请求、拒绝并刷新仍无请求、只同意 GA4 不启动 Clarity、撤回后停止。
- 正式 GA4 SDK 200，真实 page_view / cta_click / impression 请求采集端 204；单文档 page_view 无重复。模拟敏感 URL 参数未进入可选统计请求，Google 来源保留为 https://www.google.com/。Clarity SDK 200、采集 204，无 JS exception。
- 证据 `docs/qa/ga4-cookie-live/verification.json` 与 `cookie-mobile-390.png`；脚本 `ga4-cookie-live-browser.mjs`。
- 未登录 GA4 Dashboard，因此不声称已独立确认后台报表入库或自定义维度设置。没有真实付款、登录、上传或模型调用。
- 收入服务端事件仍未接入；未新增 Copy/Share/Regenerate 功能，不在本次发布中伪装完成。

## 早期候选结论边界（历史记录，部署状态以上方为准）

- 本轮已实现可测试的前端候选接线：公共页面/曝光、CTA、选择文件、确认提交、真实结果图片显示、错误、重试、人工下载、登录入口/确认登录、购买意向、进入结账、结账入口错误、账单管理入口。
- GA4 未启用、未部署本轮候选。Owner 已提供公开衡量 ID `G-NNVV0PM1G3`，尚未注入部署配置；Owner 已确认 GA4 Web 数据流 Enhanced measurement 已关闭（用户确认，尚未独立回读后台）。用户偏好熟悉的统一 Cookie 横幅，不希望 GA4 与 Clarity 各自增加独立确认流程；待统一同意界面后启用。现有代码已有 consent-aware Google tag loader，不得再叠加手动原始 snippet，以免重复 page_view 或绕过同意。没有向真实 GA4 属性发送测试数据；模拟仅存在于测试中。
- 支付成功、支付失败、取消订阅、退款的服务端 GA4 桥接尚未实现，不能称为完整收入闭环。此项不仅缺配置，还需开发同意/归因绑定、服务器事件幂等出站队列和失败重试。
- 本轮没有新增复制/分享/重新生成能力，没有新建扣款、退款、取消真实订阅或消耗模型额度。原 Plausible 和 Clarity 线上配置不变。

## 清单校准

教练逐项清单实际列出 20 项（标题称 18 项）。目标“可观测、可复盘”正确；Google 官方将推荐事件和自定义事件视为按业务配置的可选补充，不要求每种工具无条件上报所有动作。不存在的功能必须 N/A，不能制造事件。统一小写蛇形命名。

GA4 标准事件优先映射：`checkout_start` → `begin_checkout`；已确认登录的 `signup_complete` → `login`；将来付款成功用 `purchase`，退款完成用 `refund`。不同时发送同义事件再把两者都记作转化，以免漏斗或收入重复。`tool_success` 与 `tool_complete` 统一为后者。

## 逐项核查

| 教练事件 | 真实功能/触发位置 | 本轮状态与口径 |
|---|---|---|
| page_view | 已有公共页面 | 候选中同意后每个文档仅一次手动 page_view，禁用自动 page_view，避免重复；私有 query/hash 不进入 URL 参数 |
| impression | 页面 H1 在当前视口且标签页可见 | 已接线；每个文档一次。above_the_fold_time 为导航起点到同意后首次可测可见条件成立的毫秒，不冒充纯网络加载时间 |
| cta_click | 首页主 CTA、定价页 Try it free | 已标记并接入委托点击；仅真实主 CTA，不把每个导航当 CTA；不存在的 footer 主 CTA 不凭空上报 |
| tool_start | 用户选择文件 | 已接线；文件大小/允许的 MIME，无文件名。选了无效文件也属于启动，随后报 validation 错误 |
| tool_submit | 用户确认服务器给出的恢复报价并发起任务 | 已接线；prepare 预处理/报价不是生成提交，不提前算 tool_submit |
| tool_complete | 后端成功结果获得展示链接，且实际结果图片 onLoad、naturalWidth>0 | 已接线；自动预览不是下载。每个 job 在同一浏览器 tab 去重，去重 key 不发送；恢复旧任务 resumed=true，无法证明原始耗时就省略 duration_ms |
| tool_error | 文件校验、准备/处理错误、状态无法确认、下载/图片展示失败 | 已接线；stage 区分技术失败与状态未知，不把正常要求 resize consent 算失败；错误码白名单，错误说明固定分类，无 raw err.message |
| tool_retry | 后端明确允许的 Try again 按钮 | 已接线；retry_count。Check status 不算重试，Try another photo 不算同任务重试 |
| result_copy | 无复制结果图片按钮 | 缺功能/N/A；不把其他点击冒充复制 |
| result_download | Download result / Open result | 已接线；前者取得可用链接后报 requested，后者报 open_existing；浏览器不能可靠证明文件已保存到用户磁盘。file_format 不能证明时用 unknown，不猜 JPG/PNG |
| result_share | 无站内直接分享、Web Share 或公开分享页 | 缺功能/N/A；普通用户自行把下载照片发到社媒，站点无法观察 |
| result_regenerate | 无保留同一输入并重新生成的专用按钮/流程 | 缺功能/N/A；失败重试与重新生成不是一回事。新增此能力还需明确是否消耗额度、服务端幂等与用户确认 |
| signup_start | Google 登录按钮或站内 OAuth 链接 | 已接线；无单独注册页面，也无 email 注册。仅用户明确点击开始，不把浏览到 Account 页面当注册 |
| signup_complete | OAuth 返回后账户接口确认 authenticated=true，且本 tab 有近期已测登录起点 | 已映射 login 并去重；当前不能可靠区分首次新注册与老用户登录，不发 sign_up、不把登录数称为新增注册数 |
| upgrade_click | 点击真实 Buy 套餐按钮 | 已接线；使用真实套餐 slug。没有虚构 current_plan=free；当前用户可能同时拥有多个有效包，需未来定义唯一归因口径 |
| checkout_start | 后端成功返回校验通过的 Stripe checkout 地址，准备导航 | 已映射 begin_checkout，金额/货币/items 从冻结套餐目录取。表示站内成功交接，无法证明浏览器已完成加载 Stripe 页面 |
| payment_success | Stripe 收款并完成本站履约/额度入账 | 业务存在；服务端 GA4 接线缺失。只允许服务器确认后用 purchase，上报 transaction_id/value/currency/items，不能依赖 ?checkout=success 或余额变大 |
| payment_failed | Stripe 拒付/异步支付失败/订阅续费失败 | 缺完整服务端观测桥接；当前 checkout HTTP 失败另报 checkout_error，不是支付失败。需补相应 Stripe webhook 处理和失败分类 |
| cancel | Stripe Portal 中取消订阅 | 管理入口存在；当前缺取消生命周期的分析桥接与完整站内状态同步。打开 Portal 只报 billing_portal_open，不报取消；?checkout=cancel、取消等待中的修复任务也不是取消订阅 |
| refund | Stripe 确认实际退款完成 | 已有退款风险/额度保护处理；没有 GA4 退款队列。请求退款≠退款成功；部分退款要按 refund ID 去重并发送本次成功退款金额，不反复发送累计退款额 |

## 隐私、归因与命名

- 所有候选事件由统一 `src/lib/analytics.ts` 发送：事件名与参数字段白名单、有限枚举、数值范围验证。
- 公共参数：page_slug、device_type、os、粗粒度 referrer；GA4 自带设备/系统维度，自定义 os 统一小写，不使用大写 OS。
- 来源 URL 只留外部 hostname，去掉路径、搜索词、query、fragment、凭据；同意后的同 tab 页面跳转保留来源。UTM 只接受 source/medium/campaign 的安全短标签。
- 不发送 user_id。尤其不能直接拿邮箱、Google subject、Stripe customer ID 或账本 visitor ID 冒充“匿名”ID。若后续需要跨设备留存，必须先建立专用分析用伪名 ID 与退出登录清理规则。
- GA4 的同意与 Clarity 分开，不能把用户允许 Clarity 解释为允许 Google；默认不加载、不上报，不缓冲同意前的操作。拒绝/GPC 均阻断。
- 必须在 GA4 数据流后台关闭 Enhanced measurement（增强型衡量）：否则其自动出站链接/下载/表单等可能绕过本代码白名单，接触私有下载 URL 或 OAuth 参数。
- 配置门禁：有效 `GA4_MEASUREMENT_ID`，且确认后台已关闭增强型衡量后才设 `GA4_ENHANCED_MEASUREMENT_DISABLED=true`。没有这两项即便有 gtag 也不上报。
- 金额事件不得由任意浏览器调用发出；当前浏览器白名单明确拒绝 purchase/payment_success/payment_failed/refund/cancel。

## 尚需配置/开发的收入闭环

1. 用户提供本网站 GA4 Web 数据流衡量 ID（G-…，不是密钥）。确认增强型衡量关闭，并配置需要的自定义维度/关键事件。
2. 服务端凭据进入 `/root/.hermes/.env`，绝不进入 NEXT_PUBLIC、bundle 或聊天；Measurement Protocol API secret 只供服务器使用。Google 文档仍支持 Measurement Protocol，并建议新 server-to-server 集成评估 Data Manager API；选型需结合现有账户能力。
3. 在用户同意时建立 GA client_id/session_id 与结账交易的归因绑定；不能拿 Stripe event ID 假造 client_id。未同意用户的交易仍进入业务账本，不发送给 GA4。
4. 在已验证 webhook + 已完成履约状态后写入持久化出站队列，唯一键由业务交易/退款 ID 决定。收入上报失败不能阻断收款回调、额度发放和正常业务。
5. 重试采用有界退避；Google 返回 HTTP 2xx 不等于报表一定有效。先验证 payload，再通过 DebugView/Realtime/实际报表核验；不要重放历史真实付款污染收入。
6. 所有已同意事件仍可能被广告拦截器、断网、关页阻断；财务以 Stripe/业务账本为准，不能用 GA4 替代财务对账。

## 代码与证据

- 统一发送与安全门禁：`apps/web/src/lib/analytics.ts`
- 同意组件：`apps/web/src/components/AnalyticsConsent.tsx`
- 真实接线：UploadTool、Header、CheckoutAction、ManageSubscription、Home、Pricing、Layout。
- 类型检查与构建命令：在 apps/web 执行 `npm run typecheck && npm run build && npm run prerender`。
- 新增 tests/analytics.test.ts、tests/analytics-components.test.tsx：测试均使用标明为 synthetic 的本地响应或 SDK spy，不发送真实付款、不调用图像模型、不假装 Google 接收成功。
- 定向测试：15 项通过；全量最终回归：64 组、715 项全部通过，日志 `/tmp/restorephoto-ga4-candidate-final.log`。类型检查、生产构建、10 个路由预渲染与 git diff --check 通过。初轮全量受 300 秒命令上限中止；最终用有界 Node 堆和逐套 GC 重跑，不忽略失败测试。

## 官方依据

- https://developers.google.com/analytics/devguides/collection/ga4/reference/events
- https://developers.google.com/analytics/devguides/collection/protocol/ga4/sending-events
