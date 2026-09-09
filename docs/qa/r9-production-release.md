# R9 正式发布与生产匿名验收

任务：t_78f40261。执行：前端开发。结论时间：2026-09-09 14:02 UTC。

## 结论

**DONE — R9 完整 OAuth / 产品页面 / SEO 候选已真正发布到 https://restorephoto.org/，不是本地候选或仅 dry-run。**

API 与 site 来自同一发布提交，均回读当前100%版本；正式八页初始HTML和React hydration后允许索引，生产匿名HTTP和两宽度真实浏览器任务通过。未修改独立QA接受的业务实现；未新增支付/provider开关，既有checkout补丁保留。

这是授权范围的部署和匿名验收完成，不是“真人Google完整登录成功”“真实照片修复/扣费成功”“已收录/排名”或完整运营QA_GO。真人Google最后一步仍由hunter完成。

## 1. 授权、候选与源码身份

- 依据：owner-product-reset-2026-09-09.md 顶部最新授权、部署任务正文、r9-final-independent-qa-r2.md 的 GO_LOCAL_CANDIDATE，以及 r9-seo-implementation.md、r9-oauth-repair-r3.md、r9-frontend-repair-r2.md。
- 开始工作区为 main / 2f365d1b34ccfd2d668ddd1edb151803a50c15e7，加既有50个tracked修改及多个untracked输入；未将本轮发布冒称重新开发。
- 发布前、重建后、生产smoke后，独立QA source-before.json 的158个受保护文件SHA256全部匹配，无业务源码漂移。Web654/48 suites、认证16场景等独立全套依据该不变性复用，不重复宣称为本轮新执行。
- 精确stage 90个文件：已审代码与配置、新测试、公开法律来源/生成器、图片台账、必要授权和QA报告。完整路径及SHA见 r9-production/staging-manifest.json。
- 发现 *.png / *.webp 忽略规则使构建资产未入Git，逐路径 git add -f 纳入11张已有公开资产，包括两人像原图、四张R9派生，以及旧测试/构建仍引用或复制的历史素材。首页已不展示花园/人为降质图；未为了本次发布擅自删除QA已接受的历史资产。不是git add全仓。
- 每个public输入（除可重建build目录）逐一与提交blob字节对照；全部构建所需public资产已进入提交。32个实际dist文件SHA见 dist-manifest.json；Wrangler扫描日志的49为其扫描计数，不冒充49个实际上传文件。实际19新/修改资产上传，13复用。
- 未提交Chrome profile、.env、密钥、运行缓存或证据tar。

发布提交：`7fcbee9f5d139522201edabdf99bfafc21c8d193`
分支：`main`
仓库：`https://github.com/supoju/restorephoto`
commit：`fix: release verified R9 OAuth and product SEO candidate`
commit / push：真实命令均exit0；push前远端仍为2f365d1，push后 git ls-remote 与本地HEAD、origin/main三者同SHA。部署metadata message亦记录该SHA。证据：commit-push.json、两个deploy/status日志。

## 2. 真实账户、配置与前后版本

通过现有Cloudflare凭据执行账户API认证、Worker settings / deployments / versions / subdomain回读；凭据只进入进程内存与子进程环境，不输出值。账户ID见account.json；秘密binding仅保留名称/类型，不记录值；部署作者邮件已脱敏。

| Worker | 发布前100%版本 | 发布后100%版本 |
|---|---|---|
| restorephoto-api | 23bde181-0016-426b-84a6-078c9ec4f1bd | 416cdbe2-0291-4b0c-a386-2587bdc25c6b |
| restorephoto-site | dc3dd504-a37a-43ea-a6b6-b1e9335f9bf8 | f92f0fcf-412f-4db9-8ba0-5178ee3d1c07 |

顺序：2026-09-09 13:53 UTC，先API deploy与status成功，再site deploy与status成功。smoke结束再次调用deployments API确认仍为以上单版本100%，不是仅看versions历史列表。

配置核验：
- 两Worker compatibility_date均2026-08-21，未降到本地测试日期。
- API：远端全部非秘密vars与production配置一致，没有额外远端vars；发布前后所有binding对象（含secret名称集合）一致。
- API现有 `provider_live / real_api_spend / licensed_hosted_boundary_accepted / moderation_live / payment_enabled / stripe_live_mode / stripe_webhook_live / GOOGLE_OAUTH_ENABLED` 皆保持字符串true；`accounts_allow_anonymous_no_turnstile`、API `public_indexing` 保持false。
- PUBLIC_ORIGIN、Google redirect URI、TURNSTILE公开site key、FAL_RESULT_HOSTS、轮询时间均保持原配置；没有新增收费路径或关闭安全门。
- D1绑定restorephoto-prod-db、输入/输出R2、restorephoto-prod-jobs生产队列保持原对象；未运行迁移、直接查询/修改客户记录或访问客户照片。OAuth smoke只通过正式begin/callback创建自己的匿名visitor/临时授权事务并消费本flow，不操作他人数据。
- site API Service Binding保持restorephoto-api；ASSETS保持；唯一预期差异为site `public_indexing: false → true`，属于已明确授权的八页正式索引发布。
- 两Worker `workers_dev=false / preview_urls=false`，Cloudflare subdomain回读enabled=false、previews_enabled=false，临时入口维持既有禁用。没有为验收打开临时域。
- 部署日志确认生产custom domains：restorephoto.org、www.restorephoto.org；未进行额外DNS/域名绑定动作。

证据：remote-before.json、remote-after.json、final-deployments.json、deploy-commands.json。

## 3. 本轮真实执行命令与结果

详细命令数组、开始时间、退出码见gates.json、deploy-commands.json、smoke-commands.json；各步骤有原始日志。

| 命令/检查 | 实际结果 |
|---|---|
| python3 r9-production/preflight.py | exit0；158 hashes无变化、账户/配置回读成功 |
| npm test --prefix apps/worker | exit0；189/189，之后SQLite R1/R2/R3三个PASS标记 |
| npm run build --prefix apps/worker | exit0；模块syntax/lint |
| npm run build --prefix apps/site-worker | exit0；lint及53/53 |
| npm run typecheck --prefix apps/web | exit0 |
| npm run build --prefix apps/web | exit0；包含legal-freeze fail-closed check |
| npm run prerender --prefix apps/web | exit0 |
| wrangler deploy --dry-run --config apps/worker/wrangler.production.toml | exit0；明确dry-run退出 |
| wrangler deploy --dry-run --config apps/site-worker/wrangler.production.toml | exit0；API/ASSETS/public_indexing识别正确 |
| git diff --check / git diff --cached --check | exit0 |
| git commit / git push origin main | exit0，同SHA回读 |
| 两Worker wrangler deploy + deployments status | 各exit0，完整日志及版本API双重验证 |
| python3 r9-production/http-smoke.py | 最终exit0；10页、19资源hash、5类OAuth安全探针 |
| uv run --with playwright python r9-production/browser-smoke.py | 最终exit0；20页面/宽度组合、2套真实任务 |
| python3 r9-production/final-check.py | exit0；重跑两类smoke并校验版本/源hash/清理 |

独立全套复用边界：Web654/48 suites、认证组件16场景、66条本地workerd矩阵等仍以独立R2报告及同hash为证据。本轮新跑Worker189和site53，不重复相加子集。没有为部署无限重跑历史阶段。

### 一次验收脚本修正（不是产品返修）

第一轮生产浏览器完成20页和2套任务后exit1：测试保护器把所有POST都归为unsafe，包括42条站点已有 `/cdn-cgi/rum` 分析Beacon，且全部被测试器阻止。原报告与脚本保存在 browser-first-pass-report.json / browser-first-pass.py。

仅修改本轮测试脚本：精确允许同源 `/cdn-cgi/rum` 的既有分析POST，仍禁止任何上传/模型/会话创建/购买/退款等业务POST；不修改应用、不放宽真实交互断言。之后完整复跑通过，最终42条RUM POST均真实HTTP204。没有把第一次失败隐藏或把拦截结果当真实上报。

## 4. 生产HTTP、索引、资源与API

### 页面与SEO

正式可索引八页均直接200且self-canonical直接指向200终点：
- https://restorephoto.org/
- https://restorephoto.org/pricing/
- https://restorephoto.org/about/
- https://restorephoto.org/contact/
- https://restorephoto.org/privacy/
- https://restorephoto.org/terms/
- https://restorephoto.org/refund/
- https://restorephoto.org/cookies/

以上八页HTTP X-Robots-Tag与初始head robots均index,follow；真实Chrome等待header React fiber附着与后续帧后，hydration仍index,follow。单H1、八组非空且互异title/description、OG/Twitter存在。

/faq/、/auth/complete/仍200且noindex,follow；sitemap精确包含以上八页，无API/错误页/FAQ。robots、sitemap、llms均200；robots允许页面/渲染资源，API保持禁止抓取；llms与本地公开文件SHA/字节一致。

5组正式URL归一化（http、www、http+www、index.html、无尾斜线）均一次308后到200，完整保留 `utm_source=r9_release` 查询串。不是把308本身当成功终点。

/404、/404/、/404.html、随机未知路径、/account、/history均硬404 + noindex,noarchive + no-store，无首页canonical；真实浏览器404亦验证。

### 静态资源和缓存身份

19个非HTML资源HTTP200、MIME正确、SHA256逐一匹配本轮dist，包括JS/CSS、原图、四张R9派生、OG/favicon/llms与历史公开素材。正式响应即使CF-Cache-Status=HIT，字节仍是新构建，不拿缓存命中冒充旧/新内容。

- /build/client.js：247280 bytes；SHA 30c040343d01450a537dacf2ebd83a28beec308f1507f0518b69378d6a937831；text/javascript。
- /build/styles.css：58150 bytes；SHA c510c131fbb54e482c44b35799fc6ed6aede3214ae92fb4a8265a3570590ec00；text/css。
- JS/CSS/WebP保持 `public, max-age=0, must-revalidate` 和新ETag；未擅改成immutable，也不依赖未验证的release query。
- 手机真实选中480 WebP，桌面960 WebP，naturalWidth>0；其源SHA、文件尺寸与模型历史边界保持原台账。

### 匿名API

/api/healthz、/api/readyz、/api/auth/account、/api/auth/google/bootstrap-config均200 JSON，并保留API noindex；health/ready为ok:true，account为authenticated:false。未携带用户会话，不返回/记录真实身份；bootstrap仅公开配置。

没有调用uploads、生成、下载、checkout、portal、退款、webhook、真实扣款或上游模型。ready:true不是一次真实模型/付款成功证明。

## 5. Google安全验证与真人边界

HTTP验证：
1. www begin先302至apex、保留return_to，不在www设置跨域cookie。
2. 正式合法begin真实302到accounts.google.com；只在内存解析目标，验证PKCE S256、state/nonce存在、注册回调URI、__Host flow cookie的Secure/HttpOnly/SameSite=Lax/Path=/及600秒有效期。未跟随Google。
3. 缺state、错误state均401安全恢复HTML，no-store/no-referrer，没有暴露堆栈或认证成功。
4. 消费本探针自己的state并带error=access_denied、无code，401安全失败且清除本flow cookie；重试链接保留原pricing页的query和fragment，不交换Google token。

真实浏览器两宽度：点击生产Header Google按钮，真实本地origin begin返回302，验证return_to包含原页/查询/片段；到Google的导航由测试器阻止或在导航之前取消，不读取Google登录页面。随后对本测试自己的flow请求取消callback，检查401恢复页、重试目标、返回首页点击和账户仍为匿名。

不持久化或输出完整OAuth URL、state、flow binding、Cookie、code或秘密。浏览器截图只截站点内容，不截地址栏。全真人账户选择、Google同意、密码/OTP/CAPTCHA、成功回跳与已登录会话仍由hunter完成；不能把上述302/取消探针写成完整Google E2E成功。

## 6. 浏览器与视觉证据

Chrome149.0.7827.155，1280×900 / 390×844、DPR1、独立临时context，真实HTTPS生产域。20个页面/宽度组合、2套任务、28张PNG。

- 20组无横向溢出；首页文件入口完全位于首屏，标题/授权/按钮完整，无重叠裁切。
- 选择仓库获准虚构人像仅在浏览器本地，勾选/取消授权真实改变提交enabled，清空文件；从未点击上传提交。
- 比较slider Home/End与鼠标拖拽实际改变数值/clipPath；两人像正常加载同画幅，说明明确“非客户照片、实际输出、变化细微”，没有夸大效果。
- Home10与Pricing8个FAQ可见文本/schema一致，真实点击details展开/折叠；Header真实About/Pricing导航成功。
- Cookies桌面正文x264、width752；手机x20、width350，右侧留20px。截图已直接查看，不只看几何。
- 已查看桌面/手机首页、手机人像对比、Cookies两宽度、手机OAuth恢复页。恢复页是严格CSP下的简洁白底安全HTML，而非主站样式；可读且有重试/返回入口。

控制台分层：
- pageerror：0；没有hydration异常或失败静态业务资源。
- 预期资源错误：两次主动404、两次取消callback401。
- callback另有两次default-src 'none'阻止平台注入Beacon的CSP日志；这是失败页的安全限制，不为让控制台变绿而放松CSP，不宣称“控制台零错误”。主站正常页Beacon成功。

## 7. 分析、隐私、验证标签与风险

- 现有Cloudflare Beacon真实加载，最终42条同源/cdn-cgi/rum POST均HTTP204；仅保留payload键名、状态和来源是否存在，不存siteToken、pageloadId等原始payload。
- 该结果证明前端分析请求被端点接收，不证明Cloudflare后台报表已检索到本轮事件，更不证明Organic/Referral/Social/Direct渠道归因正确。
- 不把静态data-referrer-channel=direct当真实归因。本轮没有改既有coarseReferrerHost、Worker粗来源字段、UTM保留或站点referrer-policy；相关独立测试的源码hash保持。未虚构Google/Bing来源验证。
- 正式head本轮未观察到GSC/Bing verification meta；这不证明站长账户未验证（可能使用DNS等方式）。未删除验证配置/资源；本轮不操作GSC/Bing后台，不把“代码保留”写成“站长后台验证通过”。
- P0/P1：本次授权部署及匿名验收范围未发现新增可复现P0/P1。不会外推全站真实付费/登录零缺陷。
- 已知待验/P2：真人Google完成链、真实修复与支付业务、后台分析及渠道归因、生产CWV、搜索收录；原图历史model request_id缺失仍保留为null，不补造。
- 既有运营provider/payment为true是部署前真实状态，不是本轮新开启；本轮未产生模型开销或真实订单。

## 8. 交付、清理与后续

主要入口：
- docs/qa/r9-production-release.md（本报告）
- docs/qa/r9-production/（脚本、退出码、脱敏前后版本/flags、HTTP原文与JSON、28张生产截图）
- 关键截图：browser/home-fold-390.png、home-fold-1280.png、comparison-390.png、cookies-390.png、cookies-1280.png、oauth-cancel-390.png。

收尾验证：158个protected hashes仍一致；tracked git diff为空；HEAD=origin/main=发布SHA；没有遗留本轮playwright临时Chrome进程，也没有启动本地preview服务或修改用户VNC浏览器。保留起始时已有的无关untracked工作资料/旧Chrome目录，不擅自删除。发布后报告/证据在本地交付目录，不作为新业务提交改变部署SHA；所以全仓untracked并非空，不虚称git status全空。

建议总控按本报告的版本ID、正式URL及截图独立回读验收，再通知hunter执行真人Google最后一步。没有主动派工、外发投稿、DNS改动或创建重复review-required任务。

[DONE]
