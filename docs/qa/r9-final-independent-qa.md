# R9 最终独立 Re-QA

任务：t_c852b97d；执行：苏策；日期：2026-09-09（UTC）。

## 结论

**本地整体 NO_GO；独立 QA 工作完成，不等于产品放行。**

- 原退出 P1 与默认 fetcher、TTL 测试缺口：本次复验通过，可关闭原报告对应返修项。
- 当前仍有 **P1 两项**：OAuth return target 的无 `/api` 路由别名会重新进入 Google；Cookies 正文在桌面和手机均贴屏左边，未完成 Owner 的统一容器纠偏。
- 本次本地范围未发现已证实的 P0 安全/核心数据缺陷；这不是生产零 P0 证明。P2 一项性能优化风险，见下文。
- **生产、真人 Google、付费/真实修复成功链路均未测，不给生产 QA_GO。SEO 索引就绪也不能给 GO。** Owner 最新授权已允许相应后续工作，本报告不把旧“未授权”当阻塞；本卡职责仍是独立 QA，不实施/部署。

## 1. 输入与候选

已读取 Owner 最新授权与本轮合同、r9-oauth-independent-qa.md、r9-oauth-repair-r2.md、r9-frontend-repair.md，查看实际 AuthCompletion/Header/Worker 与正式测试，而非复制实现方结果。

工作区 `/home/projects/face-photo-restorer`，main，HEAD `2f365d1b34ccfd2d668ddd1edb151803a50c15e7`，有既有未提交候选；不是不可变发布版本。

本卡仅新增 `docs/qa/r9-final-independent/` 脚本/日志/截图和本报告。未修改业务实现、配置、原测试、旧报告；未 commit/push/deploy；未接管 VNC、现有 Chrome 或旧5191 SSR。构建产物由实际 build/prerender 重建。

新预览：`http://127.0.0.1:5297`，读取本次新建 server.cjs。浏览器使用独立临时 headless Chrome；device metrics 为1280×900与390×844，未靠缩窄body冒充移动端。证据基线 `source-before.sha256` 的 AuthCompletion、Header、Worker index及server/client/CSS六个文件在检查结束时全部一致（`source-after-check.log`）。共享目录其他文件未做完整起止hash断言，不外推不可变性。

下文证据路径均相对 `docs/qa/r9-final-independent/`。

## 2. 实际命令与结果

| 检查 | 本次实际结果 | 证据 |
|---|---|---|
| `npm test --prefix apps/worker` | **exit 1；154项，153 PASS/1 FAIL**；新增alias失败，不能沿用实现方133全绿摘要 | worker.log |
| `npm run test:sqlite --prefix apps/worker` | exit 0；BE3_R1/R2/R3 三组通过 | sqlite.log |
| `node --test apps/worker/test/google-oauth.test.js apps/worker/test/oauth-session-regression.test.js` | exit 0；29/29 | oauth-focused.log |
| `node --test apps/worker/test/oauth-r9-symptoms.test.js` | **exit 1；20/21**；alias问题重复确认 | symptoms.log |
| Web认证三文件专项：logout-recovery、header-session、google-sign-in-bootstrap | exit 0；3 suites、15/15 | auth-ui.log |
| `npm test --prefix apps/web` | exit 0；46个隔离suite、650/650 | web-full.log、summary.json |
| Web `npm run typecheck` | exit 0 | typecheck.log |
| Web `npm run build` + `npm run prerender` | 均exit 0；10 routes + 404 | build.log、prerender.log |
| Worker `npm run build` | exit 0 | worker-build.log |
| `node docs/qa/r9-final-independent/browser-fixture.mjs` | 最终exit 0；16个浏览器认证场景 + 默认fetcher探针 | browser-verified.log、browser-results.json |
| 内存缺陷变异负控 | 预期exit 1，失败明确指向“failed HTTP/logout must retain verified Sign out UI…” | mutation-final.log、mutation/browser-failure.json |
| `pages.mjs` | exit 0；22条非首页路由/viewport记录及两种首页任务 | pages.log、pages/report.json |
| `extra-pages.mjs` | exit 0；8页×2宽度整页截图、恢复重选、鼠标拖动、真实导航 | extra-pages-final.log、pages/extra.json |
| `http.mjs` | exit 0；9公开页、8个不同内链、9资源/404检查 | http.log、http-audit.json |
| `cookies-gate.mjs` | **exit 1；两个viewport均边距不合格** | cookies-gate.log、pages/cookies-geometry.json |
| `git diff --check` | exit 0 | diff-check.log |

29项和21项都是154项的子集，15项也是650项的子集，不重复相加为覆盖数。Worker主命令使用 `&&`，测试失败后SQLite不会自动执行，所以本卡专门另跑SQLite，并非称主命令全通过。Jest有punycode弃用/VM Modules警告，不能称日志零警告。

## 3. 认证退出返修矩阵

新版fixture在内存打包实际Header与AuthCompletion，不传apiFetcher的常规场景走浏览器fetch；本地身份/网络均为明确fixture。原缺陷采集脚本保持历史文件不变，新脚本把“假退出/抛异常/多读账户才通过”改为正确行为。

| 场景 | 结果与层次 |
|---|---|
| HTTP204 | 两宽度真实鼠标点击后fixture服务器false、Header Account消失、页面Sign out消失；确认成功才有auth-changed |
| HTTP401/403/500/503 | 两宽度保留上次验证的登录UI，出现可重试alert；DOM heading序列无假signed-out；没有成功事件 |
| 断连 | 本地logout连接重置，fetch拒绝被捕获，无未处理JS异常，有alert；不谎称服务端当前会话一定有效 |
| 恢复重试 | 每种失败切换为204，再次真实点击后退出、Header同步、alert清除 |
| pending + 重复点 | 延迟204期间disabled/Signing out，三次鼠标操作仅一次应用POST，成功前无广播；释放响应后退出 |
| 默认fetcher稳定 | 独立AuthCompletion、无Header/StrictMode：初始1次账户读取，父重绘后仍1次；组合场景page调用同样只有1次 |
| Header在途旧响应 | 人为挂起focus触发的真实HTTP账户读取，先成功退出，再放行旧authenticated=true；两宽度Account不复活 |
| AuthCompletion自身在途读 | 正式Jest通过：通过apiFetcher变更制造旧账户响应，退出成功后旧true不复活；失败后旧false不覆盖已验证UI。该额外可注入路径是jsdom证据，不冒充生产浏览器天然会重复发起页面effect |
| TTL有效边界 | 正式Worker先begin并确认持久化事务size=1、expires-created=600，再推进599/600/601秒；599成功且tokenCalls=1，600/601拒绝且tokenCalls=0；account及重复callback均有断言，通过 |

TTL证据为本地MemoryStore，不冒充生产D1时钟/并发。新增symptoms还验证真实生产RS256验证器和序列化PKCE请求，但Google token/JWKS网络由合成fixture截获，并非真人Google同意流程。

### 自动化误报与负控说明

- 首次组合fixture把Header所有读取都算成页面默认fetcher重复，实际Header设计就监听focus/pageshow。添加仅记录调用来源的fetch包装后，证据区分page与header；没有关闭生产focus监听，也没有放宽page只读一次的断言。browserEvents和caller字段可复核。
- Chrome在socket reset场景可在传输层重发同一POST；页面fetch调用计数仍为1。断连不能仅以服务器收到的连接次数断言应用重复提交；pending有独立真实重复点击验证。
- 补充页面任务首轮在平滑锚点滚动尚未停止时操作，点击未生效；等到滚动结束、验证checkbox及enabled后真实复点，完整恢复流程通过。不将自动化时序误报为产品故障。
- fixture某次16场景全部完成后临时profile删除遇到ENOTEMPTY，退出为1；保留browser-final.log，不拿它冒充exit0。增加等待Chrome退出后的清理窗口，最终browser-verified.log exit0，遗留本卡临时目录单独清理。
- **独立负控**：mutation-fixture.mjs仅在esbuild内存中移除HTTP确认检查，不改源文件。正确行为断言在401场景拒绝假退出并非零退出，说明新fixture不是“缺陷仍存在即通过”。正常脚本最终再次通过。

## 4. 当前缺陷：必须返修

### P1-R9-01：认证路由别名可作为return_to再次进入Google

事实：`apps/worker/test/oauth-r9-symptoms.test.js:219–232` 本次两次失败。日志为：

- `auth endpoint aliases must fall back to home, not restart Google sign-in`
- `safe synthetic observation: authenticated=true, reentered_google=true`

复现（本地合成OAuth，不需真实账号）：
1. begin带 `return_to=/auth/google/begin`。
2. 使用该事务的正确state、PKCE和已验证RS256合成claims完成callback。
3. account已authenticated=true，但callback Location仍为原站 `/auth/google/begin`，不是首页。
4. 跟随该地址，实际Worker再次302到Google授权端点。

预期：认证发起/回调路由及其有效别名不得作为完成后落点，应回退安全首页；正常 `/pricing?from=header#packs` 等仍原样保留。

根因源码：`apps/worker/src/index.js:237–242`只排除 `/auth/complete` 和 `/api/auth/` 前缀；`:248`路由归一移除 `/api`，`:259`接受 `/auth/google/begin`。校验面与实际可执行路由面不一致。

影响：特定落点的已完成认证被再次送入同意流程，用户感知登录未完成；有额外事务和重复授权风险。证据没有证明外站开放重定向、会话泄漏或授权绕过，不升级为P0，也不泛称所有普通登录均循环。

返修验收：保持负向alias断言为首页，不得改成“允许重入”换绿；覆盖有效别名/规范化路径，保留state/PKCE/nonce/签名/原页恢复和并发保护。修完重跑154项+SQLite及21项专项，由总控安排独立复验。

### P1-R9-02：Cookies正文仍贴屏，统一容器纠偏未完成

复现：新5297预览打开 `/cookies`，1280×900和390×844均可见。从首段Essential session cookies起，正文紧贴左边，标题区却有正常边距。

测量：`pages/cookies-geometry.json`：

| viewport | 首段x | 首段宽 | hero标题x | body padding | 横溢出 |
|---|---:|---:|---:|---|---|
| 1280 | 0 | 1265 | 56.5 | 0px | 无 |
| 390 | 0 | 390 | 20 | 0px | 无 |

截图：`pages/full-cookies-1280.png`、`pages/full-cookies-390.png`。本次是新build的新SSR，不引用旧5191截图。

源码：`apps/web/src/pages/Cookies.tsx:11–16`使用独立 `.legal-body-standalone`，没有其他法律页的外层容器；src搜索无对应standalone样式，`app.css:886`的 `.legal-body`仅min-width。截图及几何已证实结果，不依靠源码推断。

预期：正文使用一致可读内容宽度与两侧留白，手机至少16px（现有同类标题20px）；桌面限制阅读行宽，不贴视口边缘。修复不能只用overflow:hidden掩盖。

分级：这是Owner明确点出的旧版整页布局问题在本次指定必验页仍未修好，按本轮交付P1退回；不是文字丢失/功能不可操作的P0。新增cookies-gate.mjs为正确行为门槛，当前应保持RED，修复后GREEN。

## 5. 页面、用户任务与素材

- 首页5秒测试：清楚说明AI修复旧/模糊人像、上传、比较后再决定下载；不是内部Gate实验室。桌面上传与同画幅人像并排，手机上传先于示例。首屏截图已实际查看。
- 上传：两宽度都实际点授权开/关，选择仓库已有虚构成人画像；未授权disabled，授权后enabled。真实点提交收到本地API404错误，再点击Try another photo恢复初始选择态（按钮disabled），不是只看错误文字存在。
- 主CTA：真实点击跳到 `#restore-photo`，uploadTop桌面201.875/手机243.359375；真实Header Pricing导航后pathname为 `/pricing`。
- 比较：两图加载、同1536×1024画幅、同一人脸。键盘End/Home使value100/0且clipPath对应；鼠标拖动两宽度从50到81/82并同步clipPath。slider高44px；主导航、Google入口及首页主CTA/提交均满足本卡44px检查。
- 展示素材：input SHA256 `7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f`；output `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c`。本卡重新计算与台账一致。未使用花园或模拟单侧模糊图。
- 示例明确标为AI-generated portrait→actual AI restoration output、不是客户照片、改善细微。当前像素和台账文件一致；历史fal request_id仍null，本卡没有重新调用模型或补造上游回执，不能把hash当独立模型效果/请求证明。
- Home/Pricing/Contact/Privacy/Terms/Refund/Cookies/About均做两宽度全文/图片/导航几何及整页截图。无横向溢出、图片均完成加载；指定内部词扫描通过。**扫描和无溢出通过没有覆盖Cookies的贴边缺陷，视觉检查已另行报P1。**
- Pricing保留免费试用+四付费方案、价格/额度与消费者计费规则；Contact不再有MX/DKIM/Owner smoke；Privacy/Terms/Refund没有把24h说成所有数据硬删除或第三方绝不训练保证。法律内容检查只针对产品事实表达和渲染，不替代新的Compliance_GO或律师意见。
- `/account`真实404，与未提供完整自助账户删除/导出页面的候选声明一致；Header的Account指向 `/auth/complete`，不能把 `/account`不存在误判成Header死链。

### P2-R9-01：示例图片传输偏重（风险/优化项）

两PNG共 **2,927,340 bytes**。本地可加载，未测生产移动弱网CWV，不能宣称LCP/INP达标或已实测不达标。建议后续在不做单侧美化、不改变对比语义的前提下使用可核验派生编码与响应式尺寸，并补台账与生产性能测量。

## 6. HTTP/SEO/网络结论

- 九公开页均200、单H1、有title/description、自canonical指向正式域同路径；8个不同站内锚点页面返回200；JS/CSS/PNG MIME正确，未知路由与/account返回硬404/noindex。
- SSR和浏览器中JSON-LD存在且可解析；可见页面与schema都来自当前候选。未执行外部Rich Results验证，也未声称结构化数据一定获得搜索增强结果。
- robots/sitemap/llms均200。**当前候选仍noindex,follow，robots阻止Pricing等核心页与/build，sitemap为空。**这对于本地临时预览不算新增产品P0，却明确不满足可索引生产SEO_GO；不能把文件200等同搜索就绪。最新Owner允许SEO纠偏，总控应在发布候选中处理并复验临时域与正式域差异，而不是继续引用旧未授权理由。
- 正常静态资源无失败；浏览器没有捕获未处理JS异常或consoleAPICalled消息。网络日志明确有 `/api/auth/account` 与 `/api/uploads` 的404：此SSR预览没有Worker API，属于已声明的本地能力边界，不得写成“零网络错误”或“真实上传/账户已打通”。认证fixture另有预设4xx/5xx/断连。
- 未声称GA4/Clarity/GSC/Bing真实上报或生产统计链路通过；未发实际Contact邮件、未创建支付订单、未调用付费模型、未使用客户照片。缺少这些证据时只能给受限QA结论。

## 7. 交接与复验闭环

建议默认：总控据P1-R9-01/P1-R9-02安排后端与前端返修，不修改通过标准。当前不应将此候选标为R9整体验收完成或生产可发布。

复验最小输入：修复说明、当前候选源码/构建hash、全量测试日志、新build/prerender后可访问预览。复验依次执行：

1. Worker全量154项（数量若变化以实际为准）+SQLite、symptoms alias严格通过。
2. 认证15项与新browser-fixture正确行为断言；原page/header在途响应和TTL边界不得删除。
3. 新建SSR后cookies-gate必须从RED到GREEN，两宽度重新截图；再回归其他七页、上传错误恢复与滑杆/导航。
4. 总控独立处理生产SEO/合规/部署验收；真人Google仍需hunter操作密码/OTP/CAPTCHA/同意界面。本卡没有代填。

本卡不自行扩大业务实现或派工。公开动作授权与质量通过是两件事：Owner已授予本轮相关权限，并不意味着失败测试可以放行。

### 自检

- [x] 上游真实合同、当前源码、实际测试结果已读取。
- [x] 独立新build/prerender、自己的loopback SSR、真实device metrics。
- [x] 不只首页200：认证失败/恢复、pending、旧响应、TTL、页面全文、内链、图片均有证据。
- [x] P1均有当前复现、期望/实际、脚本和源码位置；旧退出缺陷已有复验关闭依据。
- [x] QA_NO_GO与工作DONE分开；生产/Google/收费/效果/数据平台未测边界明确。
- [x] 新QA脚本不更改业务实现，临时Chrome不占用VNC；结束时停止本卡SSR并核对本卡进程/目录。

[DONE]
