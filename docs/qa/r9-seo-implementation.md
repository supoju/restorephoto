# R9 SEO 最小实现 — 本地发布候选

任务 t_abcb1e95，承接 t_38d0bd20；2026-09-09。依据 r9-seo-release-review.md 与总控最新授权，不重新申请历史建站freeze，不扩页、不改价格、评分或支付开关。当前结论仅 DONE_CANDIDATE；没有部署，没有 SEO_GO_INDEX、已收录或排名承诺。

## P0-01：一套边缘策略，静态 fail-closed

选用“原始SSR/prerender全noindex，site-worker对head做受控转换”方案，不同时生成易漂移的两套静态目录。

- apps/site-worker/src/index.js：仅 env.public_indexing 严格等于字符串true、url.origin精确等于 https://restorephoto.org、八个PUBLIC_PATHS、成功HTML200才 index,follow。boolean true、缺flag、false、未知host、localhost、workers.dev/pages.dev均不放开。
- production配置只改 public_indexing=true 的发布候选；保留workers_dev=false / preview_urls=false、API Service Binding与既有生产路由。预览配置未放开。API业务flag不变。
- HTMLRewriter仅处理head中的robots/googlebot/bingbot，移除旧值并追加唯一新robots；同一个directive写入X-Robots-Tag。保留验证meta、script内容与HTML安全头，不正则替换HTML。无HTMLRewriter时不允许index。
- SSR/静态仍noindex，客户端不写robots，不会hydration后重新封禁正式页。prerender依旧验证原始noindex；双环境实际行为由边缘矩阵和真浏览器检查，不把原始静态noindex误判成生产失败。
- robots和sitemap由Worker动态生成，不读取旧static副本。正式robots允许HTML、/build、展示图片，仅Disallow /api$ 与 /api/；Sitemap声明绝对地址。预览/未知host不声明正式sitemap，返回空urlset。public/robots.txt同步为允许抓取noindex HTML的安全默认，不再谎称Allow /只允许根路径。

## URL与索引矩阵

| 路径 | 正式候选 | 临时/未知host | sitemap |
|---|---|---|---|
| / | 200 index,follow | 200 noindex,follow | 正式包含 |
| /pricing/ /about/ /contact/ /privacy/ /terms/ /refund/ /cookies/ | 200 index,follow | 200 noindex,follow | 正式包含 |
| /faq/ /auth/complete/ | 200 noindex,follow | 200 noindex,follow | 排除 |
| /404 /404.html /404/ /account /history /随机不存在 | 404 noindex,noarchive，no-store、无canonical | 同样拒绝索引 | 排除 |
| /api 与 /api/* | 保留后端status/body/headers/鉴权，只补X-Robots-Tag:noindex | 同样 | 排除 |

正式sitemap loc精确等于 https://restorephoto.org 加八个公共规范路径，无API、回调、错误页或FAQ。无编造lastmod。

## P1-01：direct-200规范URL

absoluteUrl对页面路径补尾斜线，移除canonical中的query/hash；资源扩展名不补斜线。SSR/client、OG、JSON-LD、breadcrumbs、Header/Footer/Home/Pricing/Contact/FAQ/UploadTool真实href与llms绝对Markdown链接同批规范。路由key仍可无尾斜线，但公开输出指向终点。

site-worker在ASSETS前合并HTTP→HTTPS、www→apex、已知无斜线/index.html别名为308，保留query，只对已知host归一正式origin。未知路径不改成首页；API分支优先，不改写OAuth/API Request、方法、body或Cookie。节点测试包括API POST/Set-Cookie/缓存响应保持；真实workerd验证www/HTTP/alias首跳与query。生产域终点回读留给正式发布任务，当前是本地真实边缘模拟而不是线上已生效。

## P0-02 / P1-02：内容与真实图片同一候选

保留前一轮R9消费文案、真实四档价格、Contact支持路径、FAQ_HOME/FAQ_PRICING单源和法律freeze。构建与prerender同批执行，匿名浏览器40组路由无generation_succeeded/job_id/Owner G2/smoke-verified/planned/花园/prd-v7等公开残留；首页10项与Pricing8项FAQ可见文本/schema逐项一致。

Home不复用人为降质before WebP。从台账原始输入/真实输出分别以完全相同缩放编码生成480/960 WebP，原图不改。生成脚本先验证两源SHA，台账记录源/派生SHA、尺寸、大小、参数。DPR1手机两图encodedBodySize共22898 bytes，桌面57390 bytes，各自仅两条图请求；正常图像MIME与真实像素均验证。没有重新跑模型，也没有伪造请求ID或认为压缩就是新的模型效果。详见 r9-image-derivatives.json 与 r9-frontend-repair-r2.md。

## P1-03：错误/API兜底

显式拦截三种404模板地址与未知HTML响应，避免Static Assets别名/SPA回退产生200。错误模板不输出首页canonical，保留真实404/no-store/noindex,noarchive、安全头和自定义正文。若模板读取异常，使用安全最小错误页，不跟随任意上游Location。本地真实Static Assets均读取到带样式的自定义404，证据runtime.json的customStyles=true。

API只转发Service Binding，不创建外部代理、不扩CORS、不改业务、认证或Set-Cookie；无binding时明确503+no-store+noindex。成功业务请求及真实照片处理未在本轮创建。

## P1-04：分析/验证保留与限制

未新增分析平台、未修改既有Beacon或站长验证文件/配置，不采集完整referrer、搜索词、照片名或账户ID。308保留UTM query；HTML保留strict-origin-when-cross-origin。原data-referrer-channel静态direct仍存在：源码检索未见正式事件读取该属性，因此没有为SEO新建追踪栈。该属性不能证明生产来源归因正确，生产Cloudflare分析及GSC/Bing后台尚未验证，不能把它算完整分析闭环。节点保留验证meta、script字节及任意资源文件测试；线上注入Beacon需发布后重新观测，本地未伪造Beacon上报。

## P2随手完善

首页title缩短；Pricing description保留真实pack $4.99/monthly $7.99起价和失败不计费；WebSite/Organization补稳定@id、SoftwareApplication补url；不填虚构ratings/offers。llms标准绝对链接加入Cookies/Contact，事实保持一致。JS/CSS未强加immutable，保留max-age=0,must-revalidate；没有将现有缓存规则误报成已知线上缓存故障。

## 真执行证据 / 复验

- docs/qa/r9-r2-runtime.mjs + r9-r2/runtime.json/log：真实Miniflare/workerd/Static Assets，66条矩阵记录通过。production配置dry-run退出0，未发布。Node单元测试用受控DOM fixture测试HTMLRewriter边界；不能用fixture代替这里的真runtime证据。
- docs/qa/r9-r2-browser.py + r9-r2/browser/report.json/log：40个页面/视口组合、2套交互任务通过，无JS异常；本地API503是刻意缺binding的失败路径，已记录不是产品成功。
- r9-r2/tests/逐文件Jest日志及summary.json、test-summary.json记录最终完整结果；原型/历史断言只调整尾斜线、真实派生图、错误canonical与可读noindex，不移除付款授权安全门。
- r9-r2/typecheck.log/build.log/prerender.log/freeze-check.log/site-tests.log/site-lint.log/site-dryrun.log。
- r9-r2/candidate-manifest.json记录源及产物hash，和完整候选diff快照配合独立ReQA。

本地workerd日期限2026-06-24，生产compatibility_date保持2026-08-21；这是验证环境差异，部署者应按实际生产版本复验。浏览器networkidle超时的完整诊断与有效替代就绪断言见前端R2报告，不将超时说成通过。

## 交接约束

本轮不commit/push/deploy/DNS/提交收录、不操作GSC/真实账户/支付。总控独立复核后按已授权流程发布同一完整候选，再检查正式初始HTML与hydration、robots/XML八页集合、www/HTTP终点、真实验证/Beacon、真实API及账户流程。原始静态工件仍noindex是设计，不应直接绕开site-worker发布。可抓取不等于已收录。

DONE_CANDIDATE（独立ReQA与正式域发布证据待补）
