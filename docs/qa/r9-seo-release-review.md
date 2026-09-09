# R9 SEO 发布复核与最小修复合同

任务：t_b17ba4bc。审查日期：2026-09-09。性质：只读源码 + 匿名生产/预览取证；不是实现、部署或提交收录。

## 结论

审查交付完成；当前正式域不能给 SEO_GO_INDEX。阻塞是实际索引配置与 URL 收敛缺陷，不是旧 Owner 授权、文案冻结或历史 Gate。建议总控将下列 P0/P1 合并为一次小修复，独立复验后按已有授权发布；临时域继续 noindex。不要重跑新站流水线，不扩页、不改价格、不新增评分。

当前 R9 源码已将首页改为上传→修复→比较任务、删除花园/roadmap、收敛不实隐私承诺，但生产仍是旧版本。源码修好不等于线上已生效。另一个新增风险：R9 真实输入/输出人脸示例直接使用大 PNG，不能为追求真实性引入移动端大下载而不处理。

## 输入、范围、证据

- 最新授权：`docs/control/owner-product-reset-2026-09-09.md:3-10`；当前产品任务与真实性边界见 `:26-35`。本卡范围更窄：不得改源码/构建产物、不得部署。
- 已有关键词输入：`docs/seo/keyword-page-map.csv:2-7` 和 `docs/research/serp-ledger.csv:2-11`。核心词 `face photo restorer`，英文、US 搜索观察，首页拥有 Do 意图及近义词；报告是 2026-08-16 历史观察，不是假装今天重查 SERP。Volume/KD/CPC 仍 UNKNOWN。
- 直接 curl GET 证据：`docs/qa/r9-seo-http-evidence.json`，采集时间 `2026-09-09T12:31:24.212851+00:00`。可重复探针：`docs/qa/r9-seo-probe.py`。不跟随重定向、不持久化 cookie、不上传/登录/支付；保存了所需响应头、状态、metadata/schema、资源字节数，不保存 Set-Cookie。
- 浏览器另验正式域 `/`、`/pricing/` hydration 后 canonical、robots、FAQ 同文、内链，及临时域首页/robots/sitemap；下文列出回执。没有用 web_extract 的缓存作为生产事实。
- 已读取 site-worker、production/staging Wrangler、SSR/client、prerender、page-meta、Home/Pricing、Layout、public robots/sitemap/llms、API 价格目录。
- 部分额外 shell 探针及本地 render 命令因进程级审批 pending 未执行；不把它们列为通过。通过现有 browser 的只读同源 fetch 补验 URL 终点与临时域。未构建、未启动预览、未运行会写构建产物的测试，以保护并发 QA 候选。
- 没有登录 GSC/Bing、未读取 Cookie/Token、未查真实账户/照片、未创建 Checkout、未提交 sitemap。GSC 收录/点击数/验证方式、CWV 实测、真实登录和修复任务成功率均不在本卡已验证范围。

源码快照 SHA-256（只读工具实测，实施时若不同须重看相关文件）：

| 文件 | SHA-256 |
|---|---|
| apps/web/src/pages/Home.tsx | 9687f851d507e12c65f74c003162dded0e378581573452756b612b9e0de4dd81 |
| apps/web/src/lib/page-meta.ts | 72f2be45617b30f4e44bbf172ebdee3c1672c39a95d9add6b981398ec42c97b6 |
| apps/site-worker/src/index.js | 23253816bca58b9696994526e6d9cebefff1376dbdb3bd0cf310d8c0fbd40e16 |
| apps/site-worker/wrangler.production.toml | 5ec922414b68f033c0c7702b1731755ffcd02efec282c4d0856811f27335c7e2 |

## 实测总表

| 对象 | 实际回执 | 判定 |
|---|---|---|
| 正式 `/` | 200；HTML meta + X-Robots-Tag 均 noindex,follow；canonical 单一且为 apex `/` | 索引仍被禁止 |
| `/pricing` → `/pricing/` | 首跳 307，终点 200；终点 canonical 却是不带斜线 `/pricing` | canonical 指向重定向 |
| `/privacy/ /terms/ /refund/ /contact/ /about/ /faq/ /cookies/` | 都为 200 + noindex；canonical 均不带尾斜线 | 同类 URL 合同冲突 |
| 上述不带尾斜线路径 | browser fetch 均 redirected=true，最终为对应带尾斜线路径 200 | 不是 direct-200 canonical |
| `https://www.restorephoto.org/` | 200，同内容，canonical apex | 没有 www 永久跳转 |
| www `/pricing?utm_source=seo-audit` | 307 → `/pricing/?utm_source=seo-audit`，Location 仍相对 www | www 未收敛；query 当前被保留 |
| `http://restorephoto.org/pricing` | 307 → 相对 `/pricing/` | 此首跳没有升级 HTTPS；全链待复验，不声称 HTTP 根已通过/失败 |
| `/robots.txt` | 200 text/plain，阻挡 pricing、信任页与 `/build/`；Sitemap 是相对 `/sitemap.xml` | 旧 hold 残留、阻挡渲染资源 |
| `/sitemap.xml` | 200 application/xml，空 urlset | 无可发现 canonical 集合 |
| `/llms.txt` | 200 text/plain；相对路径列表 | 可达，链接格式与事实需同批对账 |
| `/account /history /r9-seo-missing-page` | 404，meta/header noindex,noarchive，no-store，无 client.js | 正常硬 404，不要变成首页 200 |
| `/auth/complete/` | 200 + noindex,follow，公共静态缓存需 revalidate | 保持 noindex；登录结果本身不应索引 |
| `/api/r9-seo-missing` | 401 JSON + no-store；未见 X-Robots-Tag | 不能当作所有 API 200 路由都安全的证据 |
| `/404.html` | browser fetch 跳到 `/404`，终点 200 + noindex,follow | 直接错误模板地址产生 soft-404，需特殊处理 |
| `/pricing/index.html` | browser fetch 最终 `/pricing/` 200 | 别名已跳转，永久码仍需复验 |
| OG / Twitter 图片 | 200 PNG，分别 3161 / 3380 bytes | 分享图可达 |
| `/build/client.js` / `styles.css` | 200，正确 MIME；282363 / 55765 原始字节；max-age=0,must-revalidate | 当前没有 immutable 错配证据 |
| 临时 `restorephoto-staging.syaoyong.workers.dev/` | 浏览器 200，meta/header noindex,follow，canonical apex；ops 200，空 sitemap | 当前隔离信号正确；生产切换不能同步放开 |

## P0：正式索引发布前必须修复

### P0-01：生产与预览索引策略真正分流，不能只改环境变量

事实：`apps/site-worker/wrangler.production.toml:29-30` 有 `public_indexing="false"`，但 `apps/site-worker/src/index.js:60-69,170-172` 无条件给 HTML noindex。`apps/web/src/entry-server.tsx:51-109` 所有页面 robots 写死；`apps/web/scripts/prerender.mjs:180-186` 强制每页 noindex；public sitemap 为空、robots 阻挡正文/JS。单改 flag 或单改 HTML 都不能生效。

最小实施合同：
1. 以明确 production flag + **精确 hostname `restorephoto.org`** + 本文可索引路径白名单判定 index。缺 flag、localhost、workers.dev、pages.dev、未知 Host 默认 noindex；不得信任任意来访 Host 拼 canonical。
2. 保留生产 `workers_dev=false / preview_urls=false`；预览配置维持 hold，不能把同一份 index HTML 不加保护地复用到临时域。可采用独立 production/preview 生成模式，或 Worker 对 head robots 做同源受控转换；选一种并测试 meta/header/ops 同步。仅依靠临时域 canonical 指向正式域不构成隔离。
3. 同批改 SSR robots/生成器断言、site-worker header 策略、production flag、robots 和 sitemap；失败/非白名单继续 noindex，错误页继续 4xx。保留安全响应头。
4. 正式 robots 允许公用页面与 `/build/`、展示图片；Sitemap 声明改成绝对 `https://restorephoto.org/sitemap.xml`。`/api` 与 `/api/` 禁止抓取可保留；账户/回调靠鉴权和 noindex，不把 Disallow 当保密或去索引保证。对于要让搜索引擎看到 noindex 的 HTML，不能同时永久用 robots 阻止抓取。
5. 临时 sitemap 保持空、meta/header noindex；不要用 production robots 覆盖它。robots 注释改成实际含义：当前 `Allow: /` 并非“只允许根路径”。
6. 替换旧全站 hold 测试为两套环境矩阵，而非删除安全测试使构建变绿：`tests/seo-hold-11c.test.tsx`、`tests/prerender-drift.test.ts`、`tests/stage-12f-d-public-hygiene.test.tsx` 及 `prerender.mjs`；检查其他 `noindex,follow` 硬编码断言。

验收：每个白名单 URL 初始 HTML 和 hydration 后均无 noindex、200、可抓取；robots 不挡其 CSS/JS；XML loc 精确等于白名单；预览同路由 meta/header 均 noindex，sitemap 为空；非白名单与错误/账户/API 不因公共开关被放开。

### P0-02：真实公开内容进入同一次 release，不能给旧页面解除 noindex

事实：生产首页仍有花园、Balanced/Creative PLANNED、roadmap，以及“我们和所有第三方不训练”“24 小时内自动删除”绝对承诺。生产 `/pricing/` FAQ 仍说从 account 自助取消和 business waitlist。R9 `Home.tsx:16-50,68-81`、`page-meta.ts:150-170,224-245` 已使用更实在的文本，但尚未部署。真实授权明确要求纠正这些，不需要再申请旧 freeze 解锁。

最小合同：本次已通过产品 QA 的 Home/Pricing/About/Contact/Privacy/Terms/Refund/Cookies 与生成法律内容、FAQ_HOME/FAQ_PRICING、metadata、llms、客户端脚本必须作为同一 release；不要只替换首页 HTML，留下旧 bundle/hydration 或旧 schema。生产取消承诺改为实际支持路径；不新增账户自助取消功能来凑文案。

验收：生产初始 HTML 和浏览器正文均不再出现旧 roadmap、花园/模拟退化对比、绝对第三方训练/删除保证、未实现 account cancellation/waitlist。FAQ schema 与可见回答逐项相同；内容相同只证明同步，仍须与能力相符。真实修复/Google 登录质量沿用独立 QA，不以本卡的匿名 SEO 检查替代。

## P1：同批应修的具体合同

### P1-01：唯一 direct-200 canonical、永久 URL 收敛

建议默认 **保留现有生产尾斜线 200 结构**，变更 metadata/内链，而非盲改全站资产布局。这不是重新扩页。

| 页面 | 正式 canonical / sitemap 建议 | 索引 |
|---|---|---|
| 首页工具 | `https://restorephoto.org/` | index |
| Pricing | `https://restorephoto.org/pricing/` | index |
| About | `https://restorephoto.org/about/` | index |
| Contact | `https://restorephoto.org/contact/` | index |
| Privacy | `https://restorephoto.org/privacy/` | index |
| Terms | `https://restorephoto.org/terms/` | index |
| Refund | `https://restorephoto.org/refund/` | index |
| Cookies | `https://restorephoto.org/cookies/` | index，现有真实信任页，不新增获客意图 |
| FAQ | `https://restorephoto.org/faq/` | 保持 noindex、排除 sitemap；复用首页问题未提供独立价值 |
| auth/complete | 对应现有路由 | noindex，排除 sitemap |
| account/history、错误/不存在的旧 scenario/guide | 不生成新页 | 保持 4xx 或未来真实账户 noindex |

实施文件：
- `apps/web/src/lib/page-meta.ts:74-77` 的 absoluteUrl 及所有页面 canonical/JSON-LD/breadcrumb；只规范页面路径，不能给 `.png` 等资源 URL 无差别补斜线。
- `entry-server.tsx:100-108,195-211` cookies/auth metadata 与 OG；`entry-client.tsx:50-52` 对应 JSON-LD；SSR/client route key 可继续 normalize 去斜线，页面 URL 输出必须一致。
- `Header.tsx`、`Footer.tsx`、`Home.tsx:30,59,70,88`、各法律页/生成内容、Pricing 和 llms 的实际链接都指向最终 canonical；锚点保持，例如 `/#restore-photo`。
- `apps/site-worker/src/index.js:118-139` 在 ASSETS 前处理正式 www→apex、HTTP→HTTPS 及已知路径 slash/index.html 别名的永久 301/308，保留 pathname/query（UTM 等粗归因），避免重定向环；不要盲重写所有未知路径成首页。当前 ASSETS 的 307 不满足永久收敛合同。
- `apps/site-worker/wrangler.production.toml:14` 已是 auto-trailing-slash；与自定义 redirect 对齐，不做反向循环。`apps/worker/src/index.js:263` 已有 API www 特殊逻辑，不能只修 API 以为 HTML www 也修了；涉及 POST/API 的跳转保持方法（308）且不能破坏 OAuth 的 state/return_to/cookie 路径。

验收：canonical 仅一个且其地址不跟随重定向直接 200；OG/schema/breadcrumb 与之完全同源同路径；www、HTTP、不带斜线与 index.html alias 永久收敛，query 保留、canonical 不含 query；不存在页仍 404。HTTP 当前只证明 `/pricing` 首跳不升级，发布 QA 须补根和完整链，不能写“HTTPS 301 已通过”。

### P1-02：压缩真实人脸示例，不退回造假的 before

事实：R9 `Home.tsx:35-39` 引用两个原始 PNG：`before-chatgpt-blurry.png` 1476922 bytes、`after-fal-codeformer.png` 1450418 bytes（线上静态文件直接 GET）。合计 2927340 bytes，约 2.79 MiB；当前生产首屏两个 WebP 的浏览器 encodedBodySize 合计 23546 bytes。两者展示内容不同，不能把约 124 倍资源差异当作等质量压缩倍率，更不能当 CWV 分数；但候选首次下载负担显著增加的风险有依据。

最小合同：从**真实 original input 和 actual output** 分别生成同尺寸 WebP/AVIF 展示派生，保持相同缩放/压缩过程，不加模糊/锐化；不能复用 `before-simulated-degraded-960.webp`。原始图保留作可追溯来源。更新 `Home.tsx` 为正确 src/srcset/sizes、width/height；视首屏位置分配 eager/fetchpriority，非首屏 lazy。补设计 provenance 的派生链，避免把压缩图宣称新模型产物。

验证预算建议（产品优化目标，非 Google 硬规则）：移动端实际选中两图总传输先控制在 200 KB 左右，再目视核验人脸不被压缩伪影污染；不能为了硬达预算破坏比较证据。390px 与桌面比较控件有图、比例稳定、不重下两套源图；真实截图/网络确认。此卡未声称 LCP/INP/CLS 达标。

### P1-03：错误模板地址与 API 可索引性兜底

- `site-worker/src/index.js:141-150` 仅当 ASSETS 自己返回 404 才换模板，导致 `/404.html` 别名终点 `/404` 可 200。为 `/404`、`/404.html` 明确返回真实 404 + noindex/noarchive + no-store，去掉指向首页的错误模板 canonical（`entry-server.tsx:157`），不要把不存在页并入首页实体。
- `/account`、`/history` 当前是硬 404，不为 SEO 新建账户页。auth/complete 保持 noindex、不进 sitemap；API 4xx 目前 no-store，成功 JSON/错误 API 建议统一 X-Robots-Tag:noindex。可在 `site-worker/src/index.js:125-132` 对 API 响应仅增加该 header，不改变 body/status/Set-Cookie/鉴权/缓存；或由 API JSON 公共出口统一设置并证明覆盖。
- 验证未知路径、错误模板别名、登录完成页和匿名 API（不创建 session/checkout）：状态、meta/header、sitemap 排除项正确。任何照片/下载结果 URL 不进 sitemap，不把 robots 当访问控制。

### P1-04：保留分析与站长验证，别把 static direct 当完整渠道归因

- 生产浏览器真实加载 `static.cloudflareinsights.com/beacon.min.js/...`，必须保留；当前首页未观察到 GSC/Bing meta，不等于没有 DNS/文件验证，不能报未验证，更不能清理未知验证文件或边缘配置。
- `entry-server.tsx:214` 保留 `data-referrer-channel`，但 `prerender.mjs:174` 固定传入 direct；`preview.mjs:120-135` 才有按 referrer host 分类。**推断**：静态 HTML 的该属性不能代表生产真实流量渠道；已有 Cloudflare analytics 是否独立正确归因未登录验证。
- 最小合同：保留现有 beacon/验证/UTM query/referrer policy，不增全量 referrer、搜索词、照片名、账户 ID 的采集。若该属性被正式事件消费，使用独立、受控的 host 分类得到 organic_search/social/referral/direct，不让个性化渠道 HTML 污染共享缓存；无 referrer 仍 direct，别把所有请求强制 unknown/null。若无人消费，记录限制，不为 SEO 开新追踪栈。
- 发布前后比对 script src、meta 验证名称及已有验证资源清单；GSC baseline 可由已有授权操作人读取，只记录实际可得数据。缺登录态不是本只读合同阻塞，但无法宣称提交/收录成功。

## P2：可随手完善，不阻断本轮产品修复发布

1. 首页 title 可缩短为 `Face Photo Restorer – Restore Old Faces | RestorePhoto`（工具计算 54 字符）；现有 title/description/H1 均存在且主题正确，长度不是硬排名阈值。不要求为了精准词在每个 heading 重复。
2. Pricing description 当前很长；建议 `Try one free preview. Packs start at $4.99; monthly plans start at $7.99. Compare credits, output sizes, and download options. Failed jobs are not charged.`（155 字符）。H1 当前清晰，可保留；首页 H1 保留 `Restore Old Face Photos with AI`。其他页 metadata 逐页存在，无需大改。
3. `page-meta.ts:280-289` WebSite 缺 `@id`，但 WebPage isPartOf 引用 `/#website`；补稳定 `@id`，Organization 也可补 `/#organization`，SoftwareApplication 补 url=`/`。当前一个 JSON-LD script（Layout 已去重）是正确的，不再新增重复 schema。
4. SoftwareApplication 目前不含 offers/review/rating，无虚构价格。**无需为了富摘要硬填 rating**；可以先保留简洁能力实体。若补 Offer，只从真实目录映射 USD：Small 4.99/15、Family 14.99/75、Starter 7.99 月费/60、Standard 14.99 月费/250；注明 pack/月费和 free preview 限制，不将 $4.99 写成“每张收费”或将 $0 写成无限免费。依据 `apps/worker/src/stripe-client.js:8-11` 与 Pricing.tsx:70-111；未访问 Stripe 后台，不能确认实时付款可用。
5. 首页/定价 FAQ 浏览器均逐项与 JSON-LD 相同；来源共用 `FAQ_HOME/FAQ_PRICING` 应保留。修事实而非另抄一套 schema。不承诺 FAQ 富结果展现，也不因缺富结果造评测/评分。
6. `apps/web/public/llms.txt:8-16` 改为标准 Markdown 绝对链接，指向本文 direct-200 URL；加入 Cookies、实际 Contact 支持路径，事实从当前产品/FAQ对齐。llms 可达不代表 AI 已引用，也不保证排名。维护日期只能是真实编辑时间。
7. JS/CSS 当前未版本化但采用 max-age=0,must-revalidate，不能报已有 immutable 缓存故障。若今后改长缓存/immutable，必须同时给 client.js、styles.css 和图片加内容 hash，SSR/404/prerender 引用同批更新；不能只改 cache header。上线时仍检查 SSR/client release 一致。

## 最小验收流程（由实现/发布任务执行）

1. 在独立候选中完成 P0/P1 文件变更与契约断言；不覆盖当前并发 QA 的改动。本卡没有运行这些实现测试。
2. 生成 production 与 preview 各自输出；对固定白名单检查 HTTP 200、唯一 H1/title/description/canonical、JSON-LD 可解析、FAQ 与正文同步。不要把所有 prerendered 路由都自动进 sitemap（auth/faq 除外）。
3. robots/sitemap/llms 使用 GET、正确 MIME、XML parser 精确 loc 集合；逐个 loc 不跟随 redirect 验证 direct-200。不要伪造 lastmod，未维护日期可以省略。
4. 组合检查 apex/www、HTTP/HTTPS、slash/index.html/query、随机404、直接404模板、API/回调隔离。对匿名 GET用 curl `-D -` 看第一跳，再浏览器看终点；OAuth 相关组合交独立 QA，不能用302算成功。
5. 浏览器生产与预览各验首页/定价、390px 和桌面：head canonical/robots/OG 在 hydration 后不漂移；内链不消失/无死锚点；图片实际下载大小和一致示例；控制台无新的 hydration/资源报错。本卡只验证了生产首页/定价 DOM，没有 CWV 成绩。
6. 保留现有验证和 analytics，记录可得的 GSC 发布前 baseline（采集时刻与报告覆盖日期分开）；发布后再读真实生产 sitemap 的 exact canonical 集合。之后按派工提交一次并保存真实回执，未授权/无登录则列待办；不得把未提交写已提交、未出数写0、发现数异步未更新写失败。
7. 索引允许表示可被抓取/收录，不保证已收录或排名。上线后一周监控 Pages/抓取状态、404/5xx、首页/定价 impressions；无数据写无数据，不再引入旧行政 Gate。

## 自检与交接

- 已通过：关键词/产品目标输入齐全；生产 ops 真实可达；核心页面单 H1/title/description/canonical 存在；首页/定价单一 schema 且 FAQ 同文；匿名不存在页/账户路径真404；OG 图片可达；临时域双 noindex。
- 未通过：生产解除 hold；canonical direct-200；www永久归一；当前公开文案与R9候选一致；直接404模板状态。图片网络预算为候选风险，不误报当前 WebP 生产慢。
- 待验证：完整 HTTP→HTTPS 链、候选本地 render/build、真实产品任务成功、生产 GSC/验证后台、现场 CWV、生产归因消费链。部分补充命令审批未通过，不伪造执行。
- 未来优化，不在本轮：独立 FAQ/guide/compare/旧照片场景扩页、评论评分、外链创建、IndexNow/新分析平台、新业务/企业套餐。必须先有用户价值与证据再立任务，不能填壳抢词。
- 交付文件：本报告、`r9-seo-http-evidence.json`、`r9-seo-probe.py`。本卡仅新增自己的审查文件，未修改源码/构建/价格/部署/DNS；现有 dirty 工作区不归本卡所有。
- 建议由总控验工后派实现与独立复验，再执行已有授权内的部署；本卡不主动派工或点名下游，不创建重复任务。

[DONE]
