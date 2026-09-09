# R9 R2 最终独立 Re-QA 报告

任务：t_207a932d；执行：苏策；本次执行日期：2026-09-09 UTC。

## 当前结论

**GO_LOCAL_CANDIDATE：本次指定的 OAuth / Cookies / SEO 合并候选，本地独立复验通过，可交总控推进已获授权的部署。**

- 原 P1-R9-01（认证别名返回目标重新进入 Google）、P1-R9-02（Cookies 正文贴边）在本地关闭。
- 本次范围内已证实的未解决 P0：0；P1：0。P2 和未验证边界见后文。
- 这不是生产 QA_GO、真人 Google E2E_GO、真实支付/修复成功证明或已收录证明。真人 Google 最后由 hunter 操作；这些待验项不重新解释为“禁止已获授权的部署”。
- 本卡没有部署、commit/push、DNS、真实 Google/密码/OTP/CAPTCHA、付款、客户照片或真实模型调用。Wrangler 仅执行明确的 --dry-run。

## 1. 输入、候选与隔离

已读取 t_c852b97d 最新总控验收评论、Owner 纠偏授权顶部，以及 r9-final-independent-qa.md、r9-frontend-repair-r2.md、r9-seo-implementation.md、r9-oauth-repair-r3.md；逐项查看实际实现与测试。当前是既有产品返修，不重做历史十三阶段。

工作区：/home/projects/face-photo-restorer，main，HEAD 2f365d1b34ccfd2d668ddd1edb151803a50c15e7，加现有未提交合并候选；不能把 HEAD 单独当本次发布内容。

本轮只新增本报告及 docs/qa/r9-final-independent-r2/ 的 QA 脚本、日志、JSON、截图、dry-run 打包文件。未改业务实现、配置、原测试和上轮证据。测试/build/prerender 真实重建派生产物；158 个源码、公开素材、脚本、测试及 site-worker 配置文件起止 hash 一致。清单见 source-before.json、source-after-suite.json、final-verification.json；该集合不是全仓所有文件的不可变声明。

完整 suite 完成后才启动自己的新 workerd：5491 映射正式 HTTPS origin 策略，5492 映射临时 workers.dev 策略。实际流量仅回环；不是对线上域发请求。未使用旧 SSR、旧 build 或 VNC 浏览器。浏览器实际 viewport 为 1280×900、390×844、DPR1；认证 CDP fixture 的手机还启用 mobile device metrics。

以下证据路径除另有说明，均相对 docs/qa/r9-final-independent-r2/。

## 2. 实际执行结果

| 检查 | 本次结果 | 证据 |
|---|---|---|
| alias 专项：node --test apps/worker/test/oauth-r9-symptoms.test.js | 56/56，exit 0 | alias.log |
| OAuth / session / TTL 两文件专项 | 29/29，exit 0 | oauth-ttl.log |
| 独立 Chrome 认证 fixture | 16 场景通过，exit 0；单组件默认 fetcher 1→1 | auth-browser.log、browser-results.json |
| npm test --prefix apps/worker | 189/189；&& 后 SQLite 三组实际通过，exit 0 | worker.log |
| Worker build | exit 0，模块语法检查 | worker-build.log |
| site-worker build（lint + test） | 53/53，exit 0 | site-worker.log |
| 全量 Web 逐文件隔离 Jest | 48 suites，654/654，exit 0 | tests/*.log、tests/summary.json、counts.json |
| Web typecheck / build / prerender | 各 exit 0；build 含 legal-freeze --check | typecheck.log、build.log、prerender.log |
| git diff --check | exit 0 | diff-check.log |
| 真实 Miniflare/workerd/Static Assets 矩阵 | 66 条记录通过；服务就绪后才跑浏览器 | runtime.log、runtime.json |
| 新增真实 workerd API Service Binding fixture | 8 个状态通过；原请求与 Set-Cookie 等保留 | runtime-api.json、runtime.mjs |
| 浏览器正式/预览 × 10 路由 × 两宽度 | 40 组合，2 套真实交互任务，exit 0 | browser.log、browser/report.json |
| Cookies 双宽度独立几何 gate | exit 0；恢复旧贴边 CSS 的隔离负控 exit 1 | cookies-gate.log/json、cookies-negative.log/json |
| 两原图 + 四派生图 | 六文件 SHA/尺寸/字节通过；对称重编码字节完全一致，exit 0 | images.log/json、verify-images.py |
| Worker 粗来源隐私形状追加检查 | 五组 MemoryStore 合成请求通过，exit 0 | attribution-worker.log/json |
| production 配置 Wrangler --dry-run | exit 0；打包但未发布 | site-dryrun.log |

suite-results.json 记录真实命令、时间和退出码。56、29 是 Worker189 的子集；认证 UI 与归因测试包含在 Web654 内，不重复相加。原有 Node/VM Modules/punycode 警告不计为零警告。未因工具审批停测，未修改全局/profile 设置。

## 3. 两项 P1 关闭依据

### P1-R9-01：认证路由别名回跳 Google — 本地关闭

- 原正确行为断言保持：return_to=/auth/google/begin 完成合成 OAuth 后应回到安全首页，不得重入 Google。alias.log 本次 56/56，不沿用实现者的 GREEN 摘要。
- 覆盖 /auth 与 /api/auth namespace、完成页、begin/callback/account/logout/bootstrap、编码字母/斜杠/反斜杠、多层编码、点段与非法来源；正常 pricing 查询/片段、其他合法路径仍保留。
- 实际 safeReturnTarget 使用同源、路径规范化与有界解码检查；state/PKCE/nonce/签名、并发和事务消费仍由完整 suite 复验，不靠关掉安全校验换绿。
- 16 个 Chrome 场景重跑实际 Header/AuthCompletion 源组件，覆盖两宽度各 success204、401、403、500、503、断连、pending 重复点、在途旧账户响应。失败保留已验证登录 UI、展示可重试提示、无假退出成功事件；恢复后真实点击退出且 Header 同步。pending 多次真实鼠标动作仅一次应用请求；旧账户 true 响应不复活成功退出状态。
- 默认 fetcher 单独组件：初始读取1次，父重绘后仍1次。AuthCompletion 自身旧响应分支另有正式 Jest 验证。
- TTL：事务确已保存，expires-created=600；推进599秒成功并交换一次 token，600/601秒拒绝且不交换；重放/账户状态断言保留。

边界：Worker OAuth 为本地 MemoryStore、合成身份及受控 Google token/JWKS transport；认证浏览器为真实组件 + 本地网络 fixture、无整站 CSS。不是真人同意流程、生产 D1 或整站 API 成功。

QA fixture 唯一适配：Header 的 Account href 已规范为 /auth/complete/，将旧精确选择器同步尾斜线；其余正确退出断言未放宽。没有修改原 fixture 文件。

### P1-R9-02：Cookies 正文贴边 — 本地关闭

本次浏览器生产/预览策略下测量一致：

| viewport | 正文首段 x | 宽度 | 右边界 | 结果 |
|---|---:|---:|---:|---|
| 1280 | 264 | 752 | 1016 | 居中可读，左右留白 |
| 390 | 20 | 350 | 370 | 手机20px内边距 |

截图 browser/cookies-1280.png、cookies-390.png 已直接查看：正文不再贴屏，段落正常，无横溢出。桌面与实现者 x=256.5 的差异来自滚动条布局，不是退化。

独立 cookies-probe.py 在真实页面注入仅限该临时浏览器的旧 CSS（padding:0、max-width:none）后，同一个正确行为 gate 以 COOKIES_READING_INSET_INVARIANT 精确失败、exit1。正常双宽度 exit0；负控不会修改实现、不会污染后续浏览器。证明门槛不是空验证。

## 4. SEO、路由、API 与渲染

### 正式候选和预览严格分流

- 真 workerd 使用实际 site-worker 和本轮新 dist-static。只有 public_indexing 字符串 true、精确 https://restorephoto.org、八个公开规范路径、HTML200 才 index,follow。
- 八页：首页、pricing、about、contact、privacy、terms、refund、cookies。sitemap loc 精确为它们的正式尾斜线规范URL，逐页直接200；metadata-links.json 的八个公开站内目标同样直接200。
- 40 组浏览器检查均先断言 response 原始 HTML robots，再等待 SSR header 上真实 React fiber 附着及后续帧，检查 hydration 后同一 robots、canonical、单H1。不是只看静态 HTML，也不是以 networkidle 盲等替代就绪。
- 正式八页 robots=index,follow；faq/auth-complete 仍 noindex。临时 host、未知 host、flag false/缺失都 noindex；预览 sitemap 空。布尔 true、其他异常 flag/host 另由53项Node suite覆盖，不冒称都在66条workerd矩阵中。
- 原始静态产物保持 noindex 是受控边缘发布方案，不是生产候选缺陷；不能绕过 site-worker 直接部署静态文件并称索引通过。
- robots 允许 HTML/JS/CSS/展示图片，仅阻止 /api$ 与 /api/；正式声明 sitemap，临时不声明。robots、sitemap、llms 的原始快照与HTTP头保存在 http-5491-*、http-5492-*、http-snapshots.json。

### URL、错误页、内容

- HTTP/www/无尾斜线/index.html 别名在已知正式 host 归一为308，保留UTM query。完整单元矩阵验证目标，workerd实际验证关键首跳；不把308自身当终点成功。
- /404、/404.html、/404/、/account、/history、未知路径均硬404，noindex,noarchive、no-store、无首页canonical；自定义样式模板存在。两宽度浏览器另打开未知页并截图，确为404。
- 八页 title/description 非空且互不重复，OG/Twitter存在，单H1、canonical正确。没有在此声称外部Rich Results或收录排名通过。
- 首页10项与Pricing8项FAQ，schema问题/答案逐条对应页面details文本；不新增虚构评分/案例/价格。
- verification meta/script 保留由实际53项边缘测试验证（Node DOM fixture，非站长后台验证）；公开资源基线hash未改。实际浏览器未出现 hydration 异常。

### API 防退化

- API 分支先于站点308与HTML处理。新增真实workerd绑定fixture在 http://www.../api/auth/account?probe=1 上发本地合成POST，验证原URL/方法/二进制body/cookie交给binding。
- 200/201/204/302/401/403/500/503 八种响应，status、body、Location、cache-control、多条Set-Cookie均保留，只补 noindex；不把API改成站点重定向或登录成功。
- 整站浏览器预览未接真实API，明确返回503；上传任务仅验证错误与重选恢复。没有真实账户、成功生成、额度扣减、下载或付款的整站成功证明。

## 5. 用户任务、图片与网络证据

- 已直接查看新截图：桌面/手机首页首屏、Cookies双宽度、手机人像比较和Pricing整页。首页在5秒内说明旧人像AI修复、上传、原图对比再选择下载；不是内部Gate说明站。手机文件入口/权利确认/CTA完整可读；无花园、planned 或已指定内部词残留。
- 全部40组合无横向溢出。两宽度真实勾选/取消授权、选仓库获准虚构人像、确认授权控制提交enabled、点击提交得到本地503、点击Try another photo恢复初始态；不靠DOM存在判通过。
- 比较滑块Home/End值100/0、clipPath变化、鼠标拖动≥75均通过。两张同人像同画幅加载；截图保留“AI-generated portrait → actual AI restoration output、不是客户照片、变化细微”的说明。
- 真实点击Header Pricing后到/pricing/。抽测Header全部链接/Google按钮44px，上传提交48px，符合触控高度门槛。
- 原输入/输出及四张WebP hash与台账一致；独立以 Pillow12.3.0、相同LANCZOS/quality90/method6在内存重新编码，四个文件字节完全一致。没有单侧美化、裁切或额外模糊，没有重跑模型。
- DPR1真实下载：桌面两张960 WebP共57,390 bytes；390px两张480共22,898 bytes。各只有两条示例图请求。旧PNG传输偏重问题在本候选展示路径已修复；DOM naturalWidth 可能为srcset密度校正值，文件真实尺寸另由images.json验证，不混为文件像素。
- pageerror为空；控制台不是“零错误”：56条预期503资源错误、2条主动404错误。network_errors对应本地未绑定API账户/上传和主动未知页；无其他失败静态资源或hydration错误。完整记录见browser/report.json。

## 6. 粗来源、隐私与分析：通过与未通过的边界

事实：
1. 既有 coarseReferrerHost helper 的去路径/query/fragment/userinfo、非法来源、同源收敛等测试在Web全套通过；api-client.ts和preview.mjs相对Git没有新增差异，本轮起止hash也一致。
2. Worker实际存储处为index.js的analytics.referrer_host，提取请求Referer的hostname。新增五组本地合成请求断言只存host/null，不存完整URL或搜索词；provider/payment关闭。该实现会保留同站hostname，与前端helper的同源null不是同一个承诺。
3. 308保留查询串；边缘保留strict-origin-when-cross-origin，OAuth自身no-referrer回归通过。既有验证meta/script保持，不新接追踪SDK。

不能推断：
- data-referrer-channel=direct由prerender静态生成，不是外部获客来源归因成功。前端helper没有证据证明在生产采集路径被调用；同源上传Referer通常说明本站页面，不等于最初外部来源。
- 本轮支持“既有隐私安全粗字段和验证内容无退化”，不支持“来源归因闭环已打通”。Cloudflare Beacon/GA4/Clarity/GSC/Bing真实上报、后台验证、搜索收录均未测。

## 7. 缺陷分级、风险与待验证

- P0：本轮本地范围无已证实未解决项；不外推生产零P0。
- P1：本轮指定两项已关闭，未发现新增可复现P1。
- P2 / 遗留风险：
  - 生产移动CWV未测；图片预算改善不等于LCP/INP/CLS达标。
  - 获客来源归因闭环未被本候选实现/证明；static direct不可当分析成果。当前作为既有测量边界记录，不阻断本次增量部署。
  - 原模型历史request_id仍null；本次证明图像台账一致与派生可重现，不能补证历史模型请求或普遍修复效果。
  - 本地workerd显式compatibilityDate=2026-06-24；生产配置2026-08-21保持原值。本地真实边缘验证不等于生产runtime版本已验证。
- 待验证，不冒充缺陷：正式部署后的缓存/初始HTML/hydration与实际API绑定、真实用户Google完成/取消/原页恢复、匿名到真实结果链、付款运行态、后台验证/Beacon和生产性能。完整生产功能尚不能给全站QA_GO。

## 8. 部署可行性与最小交接

Wrangler production --dry-run退出0，识别API binding=restorephoto-api、ASSETS、public_indexing="true"，明确打印“--dry-run: exiting now”。这证明本地候选可打包，不证明账户权限、生产绑定实际健康、远端发布成功或缓存已经更新。

建议总控按已获Owner授权部署同一完整候选（Web新产物 + site-worker边缘索引/路由 + API Worker OAuth修复），不要只发其中一层。发布后回读正式八页/临时noindex、308终点和query、404、API/cookie及验证/Beacon，再由hunter完成真人Google。不要因历史冻结或真人验收尚待操作重新阻断已经批准的部署准备。

本任务无新增返修卡：没有未解决P1；按任务合同complete交审查结论，不做review-required重复分解。须读取本报告、source-before.json、final-verification.json、suite-results.json、runtime.json、browser/report.json与上游实现报告。

## 9. 自检与清理

- [x] 不是只测首页200：认证、路由矩阵、API、全套测试、内容和真实任务都有新证据。
- [x] 手机/桌面真实点击，有业务状态变化；截图来自新构建与本卡隔离浏览器。
- [x] 原P1有修复复验；Cookies负控拒绝旧缺陷。
- [x] 本地GO与生产/真人未测边界分开；无测试结果捏造、无公开动作。
- [x] 158个受保护文件最终hash未变；自有Chrome profile无遗留；5491/5492回环服务已停止、端口释放。
- [x] 交付70张新PNG，原始日志/JSON/QA脚本保存在独立目录；未覆盖上轮报告。

[DONE]
