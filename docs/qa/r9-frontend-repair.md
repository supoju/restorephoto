# R9 前端返修交接

状态：review-required，本地候选，未提交、未部署、未改变收费或索引开关。

## 权威与范围

- 执行卡：t_abcb1e95；权威：docs/control/owner-product-reset-2026-09-09.md 及总控全部纠偏 comments。
- 本轮承接前一 attempt 遗留的 Home、UploadTool、Footer、About、Privacy、CSS 和文案测试改动；进一步恢复真实对比、清理 Pricing/Contact/Cookies 及法律生成链路。
- 工作区为共享 main，启动时已脏。Header.tsx、AuthCompletion.tsx、apps/worker 和其他协作者改动均未由本 attempt 编辑；当前浏览器候选包含它们的并行结果，不将 OAuth 工作据为本卡成果。
- 未读取凭据、未调用付费模型、未提交真实客户照片、未创建订单、未公开发布。

## 实际实现

1. 首页使用统一宽度容器，首屏主 CTA 跳到真实上传控件；保留文件校验、唯一上传权利确认、错误恢复和当前 API 合同。移除花园示例、重复人像展示、planned 模式及 roadmap；风险说明集中在上传区域及 FAQ/法律详情，未宣称身份绝对保真。
2. 恢复一组可核验的人脸输入→模型输出，采用同一原始尺寸和完整画幅，范围控件支持鼠标与键盘。图片说明为 AI-generated portrait → actual AI restoration output，明确不是客户照片、改善细微，没有额外单侧模糊/增强。未重新生成模型输出。
3. Pricing 保留四个付费方案、五张含试用卡、原 plan slug、5/10/20 credits、30天月度刷新/不结转、12个月pack有效期、先用较早获得credits、失败不收费和重复下载不再收费。去除 generation_succeeded/job_id/FIFO/durable/idempotent 等内部文字。
4. Contact 保留文本表单及真实响应处理，保留支持邮箱和退款/删除/投诉入口；移除 Owner smoke、MX/DKIM、Gmail 等运维报告以及与联系任务无关的完整价目重复。
5. Privacy/Terms/Refund 使用新的消费者源文件 docs/copy/r9-legal/*.md，旧 docs/compliance/legal 草案保留为历史资料，不再由活跃 builder 生成公开内容。法律生成链路保持确定性与哈希漂移阻断：builder → JSON → 固定hash → generated TS → SSR/prerender。不靠只改页面外层来隐藏旧内容。
6. /account 仍真实404，没有虚构账户页。删除、取消、导出等账户需求描述改为 Contact 请求并需审核；结果 Delete 是另一条独立现有功能。去掉无证据的所有数据24h清除、第三方绝不训练、自动退款/自动账户级联删除保证；保留消费者权益、失败不收费和必要安全边界。
7. Cookies 去除提醒投递eligibility内部状态；FAQ/JSON-LD与可见答案使用同源，llms 保留当前价格和第三方处理限制。

## 素材证据

来源台账：docs/design/hero-restore-v2-provenance.json。

- 输入：apps/web/public/assets/hero-restore-v2/before-chatgpt-blurry.png
  SHA256 7482944fdde2327b81999a8186037df365e3f5e77e78377b32b925b94d3d359f
- 输出：apps/web/public/assets/hero-restore-v2/after-fal-codeformer.png
  SHA256 cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c
- 两张均1536×1024；台账记录 fal-ai/codeformer 历史输出，request_id 为 null。hash核验只能证明当前展示与记录文件一致，不能补出缺失的上游请求回执。
- before-simulated-degraded 不用于当前页面。未使用未经许可的真实客户图，也不为了凑数量加入第二组图。

## 验证证据

- npm run typecheck：exit 0。
- npm run build：exit 0，生成 client.js/styles.css/server.cjs。
- npm run prerender：exit 0，10条路由加404。
- npm run generate:legal-freeze:check：exit 0。当前JSON/TS pin：926e87d2ad3473b8e893daaaae03d96600d0003e27a1f806634318637ec3b01b。
- git diff --check：exit 0。
- R9产品语义+公开渲染两套：15/15通过（包含真实素材hash、授权门控、对比状态、报价规则、活跃源hash、预渲染正文/JSON-LD无内部词）。
- 全量Jest：最终结果见本报告末尾“最终测试结论”；docs/qa/r9-tests/ 保存每文件日志，首轮旧措辞失败保存在 docs/qa/r9-tests-first-pass/，不覆盖历史失败证据。
- 真实Chrome：node docs/qa/r9-browser.mjs，exit 0。1280×900 和390×844，22条路由检查，无JS异常；实际点击授权开/关、选择既有虚构人像、未授权按钮disabled、授权后enabled、本地API不可用错误恢复、对比范围控件Home/End改变clipPath均通过。仅本地尝试上传，不触发生产API。
- 首页上传文件控件底部：桌面502.875px；手机565.359375px。手机提交按钮底部758.9375px，处于844px首屏内。主CTA高49.59375px，提交高48px。
- 首页scrollWidth：桌面1265≤1280（差值来自竖向滚动条），手机390≤390。未用强制隐藏横滚掩盖溢出。
- 对比两侧 naturalWidth=1536；真实图片像素已人工查看：同画幅、不裁脸、无占位图；桌面上传与对比并排，手机上传先于对比，说明完整可读。
- HTTP/SEO：node docs/qa/r9-http-audit.mjs，exit 0。9公开页均200且单H1/description/self-canonical；8个不同站内链接200；9个资源检查通过，JS/CSS/PNG MIME正确，未知路径及/account为404并noindex。
- 原有robots限制、空sitemap、页面noindex保留，属于当前索引hold，不能据此声称SEO上线GO。本卡无索引变更授权。

## 截图与复现

- docs/qa/r9-browser/report.json：浏览器几何、路由全文及异常记录。
- docs/qa/r9-browser/http-audit.json：HTTP、canonical、schema、内链、robots/sitemap/llms回读。
- docs/qa/r9-browser/production-before-{1280,390}.png：实际当前生产基线（并非web_extract缓存）。
- docs/qa/r9-browser/local-home-{1280,390}.png：首屏。
- docs/qa/r9-browser/local-comparison-{1280,390}.png：真实对比。
- docs/qa/r9-browser/local-ready-*.png、local-api-error-*.png：文件/授权与错误反馈。
- docs/qa/r9-browser/local-{pricing,privacy,terms,refund,contact,cookies,about}-*.png：其他页面。
- 当前本地候选地址 http://127.0.0.1:5191/。5189是前一attempt旧SSR进程，不可作为本轮法律文案回读证据。重建server后要重启preview，因为脚本启动时缓存server.cjs。

## 运行时事实与风险

- 24小时只描述私有照片清理计划：apps/worker/src/retention.js:1,14-33 定义窗口并在失败时留待重试；并非所有账户、支付、审计数据的承诺，也非第三方数据删除保证。本卡只读此依据，未修改Worker。
- 固定PNG保证台账逐字节可追踪，但总图片下载较重；未报告Lighthouse/Core Web Vitals生产达标。可后续做对称无损编码并添加派生台账，不应单侧增强来营销模型效果。
- 本地错误恢复不是生产修复成功证据；未执行真实模型成功链路或真实支付。OAuth端到端及账户行为由总控合并后端报告裁定。
- 活跃法律来源已迁移，旧外部合规validator若仍硬编码历史目录/段落/内部措辞，需按R9重审，不能把旧文字重新写回公开页面。生成器本身的漂移保护和真实安全测试未移除。
- 法律候选沿用既有effective date 2026-08-25以免伪造发布时间；正式发布时由总控确定是否更新并再次固定hash。候选不能被视为已发布或律师意见。
- 未增加/启用线上埋点：原粗粒度来源清洗和归因测试保留；没有把referrer强制改成空，也没有声称任何线上事件已上报。

## 最终测试结论

最终 node docs/qa/r9-run-tests.mjs 退出0：45个测试文件全部通过，641项测试通过；summary.json中无非零退出。最后一次build/prerender后再次执行HTTP和真实Chrome验证，均退出0，22路由无JS异常。最后git diff --check通过；临时Chrome CDP 9239端口已释放。当前为可复核本地候选，不等同生产成功链路或上线GO。

## 建议交接

交由总控审阅真实对比、消费者法律源迁移、测试断言更新及与后端OAuth候选的合并边界；由总控决定是否进入QA/SEO/合规复核与发布。默认不部署、不commit、不放开索引。
