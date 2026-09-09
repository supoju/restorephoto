# R9 前端返修 R2 — 本地候选，不是最终发布 GO

任务：t_abcb1e95（合并 t_38d0bd20 的 SEO 最小实现合同）。日期：2026-09-09。
结论：Cookies 阅读容器与 SEO/真实图片派生已实现；独立验收及正式发布仍由总控执行。本轮没有 commit、push、部署、登录、付款或真实照片处理。

## 授权与范围

采用 docs/control/owner-product-reset-2026-09-09.md、当前任务最新总控评论、docs/qa/r9-final-independent-qa.md、docs/qa/r9-seo-release-review.md。保留 R9 原候选产品改进与价格，不用旧 freeze 强制恢复失实文案。旧轮完整修复报告仍在 r9-frontend-repair.md；本报告只描述增量。

实际改动：apps/web 的 CSS、Home 展示图、页面 URL/metadata、必要内链、SSR/client 与 prerender 错误页、public robots/llms；apps/site-worker 边缘路由/索引分流、production public_indexing 配置；对应测试与本轮证据。没有修改 apps/worker 或 AuthCompletion；Header 只为三条 href 增加尾斜线，session 逻辑不变。受保护文件哈希见 r9-r2/protected-before.sha256 与 protected-after.sha256；Header 逆转三处 href 后 SHA 与 before 一致。共享工作区原本 dirty，r9-r2/start.diff 与 final.diff 是整个候选前后快照，不把他人的历史改动冒领为本轮成果。

## P1-R9-02：Cookies 阅读容器

复用独立 QA cookies-gate 的断言，另存脚本 docs/qa/r9-r2-cookies-gate.mjs，不改原始 QA 证据或减弱门槛。
- 首次本轮实测 RED：正文 x=0，不是单纯 overflow 问题，日志 cookies-red.log 与 cookies-red/cookies-geometry.json。
- 原因：Cookies 使用 legal-body-standalone，但缺少对应阅读容器 CSS。
- 修复：width:100%、max-width:800px、border-box、居中 margin，桌面24px/手机20px内边距；没有用 overflow:hidden 掩盖问题。
- GREEN：1280视口（经典滚动条）正文 x=256.5、width=752；390视口 x=20、width=350、right=370。无横向溢出。见 r9-r2/cookies/cookies-geometry.json。不同浏览器滚动条样式会让桌面 x 有约7.5px差异，不影响居中与752px阅读宽度。
- 已直接查看截图：cookies-1280.png 正文居中、段落分隔正常；手机首屏上传与对比截图见下。

## 真实图片与交互

保留真实 before-chatgpt-blurry.png → after-fal-codeformer.png，来源 SHA 与原台账逐字一致。新增对称 480×320 / 960×640 WebP，LANCZOS、quality90、method6；不裁切、不新增模糊/锐化、不增强任何一侧。代码、原图、四张派生图与字节/hash链见 docs/design/r9-image-derivatives.json、apps/web/scripts/generate-r9-images.py。历史模型 request_id 不可得，未重新调用模型、不伪造 request_id。

首页使用 src/srcset/sizes、width/height、lazy；首屏优先上传而不是加载大图。原图合计2927340 bytes；实际 Chrome DPR1 桌面选中两张960图共57390 bytes，390px选中两张480图共22898 bytes；每个视口恰好两条图片请求，均低于200KB预算。详见 r9-r2/browser/report.json 的 resources。此数值是本地真实资源下载量，不是线上 CWV 或通用压缩倍率。

实际浏览器：授权勾选/取消、文件选择门控、API503后 Try another photo 回到初始态、滑块 Home/End 与鼠标拖拽、FAQ正文/schema逐项一致均验证；没有发送照片到上游模型。对比像素已查看：人物和背景同画幅，原始输入本身较模糊、输出变化细微，保留真实说明，不夸大恢复能力。390首屏 Choose File、主CTA和授权框完整，标题/按钮无横向裁切。

## 验证与失败归因

- typecheck、build、prerender、generate:legal-freeze:check、git diff --check：执行退出0；日志在 r9-r2/。
- 完整逐文件 Jest：最终统计以 r9-r2/tests/summary.json 和 test-summary.json 为准；每个文件的真实退出码与完整日志保留。最初的图片PNG/无尾斜线/404首页canonical/旧robots阻抓取断言失败，已改为R9语义并重新执行全套。没有删除支付/授权/归因业务安全测试。
- site-worker test/lint、Wrangler production deploy --dry-run：退出0，dry-run只打包未部署。
- 实际 workerd + Static Assets：r9-r2-runtime.mjs，66项环境/路由/资源记录，API无绑定明确503。installed workerd最高支持2026-06-24，本地验证显式使用该日期；未降低生产2026-08-21配置。不能据此声称已验证生产 runtime version。
- Chrome：1280×900、390×844 × 正式策略/预览策略 × 10路由 = 40组页面检查；2套真实任务；零JS异常。真实503仅来自本地缺API绑定的账户检查/上传错误任务，无真实账户成功验证。
- 首次 networkidle 超时不是浏览器PASS。先用 network/response日志定位：静态资源均结束，Header遇503会返回而不消费body，Chromium该fetch不触发requestfinished；另一次显式读取同端点得到完整503 JSON。保留诊断日志 browser-network-diagnosis.log、browser-response-diagnosis2.log。QA代理也修正 decoded response 的hop-by-hop/compression framing，并在构建后重启避免旧资产表；最终不用全局networkidle代替就绪，改load并增加真实API内容探针，同时保留全部交互、图片、head、FAQ和几何断言。OAuth源码未因测试被修改。

## 交付与复验入口

- SEO逐项合同：docs/qa/r9-seo-implementation.md。
- 浏览器：docs/qa/r9-r2/browser/report.json；home-fold-390.png、home-fold-1280.png、comparison-390.png、comparison-1280.png、cookies-390.png、cookies-1280.png，以及其余页面截图。
- 本地重跑：SERVE=1 node docs/qa/r9-r2-runtime.mjs，提供5391正式策略/5392预览策略；uv run --with playwright python docs/qa/r9-r2-browser.py。
- 最终候选清单与hash：docs/qa/r9-r2/candidate-manifest.json；测试统计：test-summary.json。
- 临时浏览器/代理在交付时关闭；不是长期共享预览服务。复验需按脚本启动，不把旧5191/5189进程当新候选。

## 风险与明确未做

独立QA、真实登录和完整修复成功链、线上部署/缓存回读、生产Beacon/GSC/Bing/收录/CWV均不是本轮已完成项。API身份/付款边界保留；真实API成功由并行后端与独立QA证明。图片源缺历史request_id风险仍保留。尚未给生产解除noindex；只是授权范围内的production配置候选为true，正式域精准校验与八页白名单在边缘生效，静态/临时默认仍noindex。总控独立ReQA后决定发布，不能将本报告当最终SEO_GO或Owner验收。

DONE_CANDIDATE（待独立复核）
