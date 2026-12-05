# 首页改版：独立前端与法律验收

## 当前结论：GO（独立前端/法律源码与离线复验范围）

原 P1 已关闭；独立重跑 3 suites / 13 tests 全通过，法律 freeze 校验通过。下文初审 NO-GO 证据保留为历史；以文末「独立 Re-QA」和精确 SHA-256 为当前结论。本 GO 不替代父代理的最终构建、全量回归、真实视觉/键盘及独立后端放行。

## 初审历史：NO-GO（已由文末复验关闭）

- 范围：隔离候选 `/home/projects/restorephoto-home-refresh`，分支 `feat/home-restoration-subscriptions`，基线 `d698d64`；审阅未提交的前端/public 文案差异、法律草稿、实际生成的法律正文、素材台账及交互源码。
- 本轮没有发现可证实的 P0。发现一个需修复的前端 P1：额度检查等待期间可换图，实际准备的文件与当前选择/最终 Original 预览可能错配。
- 这是源码与离线单测审查结论，不是生产部署、真实支付/模型联调或浏览器视觉 QA_GO。Owner 已授权部署；本结论不以缺少部署授权为阻断理由。
- 不审阅并行变更中的 backend/migrations；不调用真实 API、Stripe、模型，不操作任何浏览器，不修改既有文件，不提交。

## P1：等待额度检查时可换图，旧请求继续上传旧图

证据：`apps/web/src/components/UploadTool.tsx`。

1. `onSubmit` 在 558–568 行开启 prepareLock/preparing，捕获 `const file = selectedFile`，然后等待 `/api/quota`。
2. 等待期间 `live.view` 仍是 upload；仅提交按钮受 `preparing` 禁用（535 行）。文件 input（1073–1081 行）没有 disabled；顶部 hero 也仍可经 choose-file 事件打开该 input（285–289 行、Home.tsx:16）。
3. 用户此时选择 B，`selectFile`（308–327 行）直接更新 selectedFile/fileName，且没有检查 prepareLock，也没有使旧提交失效。
4. quota 返回后，旧闭包仍在 591 行把 A 加进 FormData，随后显示 A 的 quote。最终 originalPreview 却由当前 selectedFile B 生成（279–284、938 行），用户可能确认修复 A 并在结果页把它与 B 比较。
5. 同一窗口也允许取消勾选上传同意，但 await 后没有复核同意；旧请求仍可能继续准备 A。

复验步骤（源码确定的时序；本轮未取得浏览器复现）：延迟提交时的第二次 `/api/quota` → 选择 A 并提交 → 等待时选择 B → 放行 quota → 检查 prepare 请求 file、quote 绑定文件及 Original 预览必须全部一致。

最小修复：在额度检查/prepare 期间禁用 input、拒绝程序化 choose-file/selectFile 并锁定同意状态；更稳妥的是用 selection/consent generation token，await 后检查选图与同意是否仍有效，否则丢弃旧请求并回到可提交状态。quote 和结果 Original 应显式绑定该次 prepared file，不能依赖后来可变的 selectedFile。修复后补充上述延迟 quota 换图/撤销同意测试。

## 已核对通过（限源码/离线证据）

| 要求 | 证据与结果 |
| --- | --- |
| 首页突出一个 hero CTA，不带 credits | Home.tsx:12–18：一个 data-primary-action=upload，按钮为 Upload an old photo；CSS 137–149、1014–1015 定义可见底色/文字与 52px 最低高度。实际折叠位置/对比度由父代理视觉 QA 验证。 |
| 首页仅 old_photo，Face 独立 | Home.tsx:20 固定 old_photo；Growth.tsx 的 face 路由使用独立 ToolWorkspace；旧 family 路由 OldPhotoPreview upload 继续使用同一 old_photo。 |
| 顶栏 Tools，移除竞争产品导航 | Header.tsx:67–69：details/summary Tools 包含首页 Old Photo Restoration 与独立 Face Enhancer；原 Pricing/Guides/Examples 顶栏已移除。 |
| 无模式单选，按当前 quota 自动选择 | UploadTool.tsx:568–597：执行前刷新 quota；available 则 free/512，否则 paid/1024；FormData 使用局部 selectedMode，未读 setMode 后的旧 state，因此未发现该种模式竞态。 |
| 额度不足可关闭、不自动结账、关闭后保留文件 | UploadTool.tsx:588、624–625、1141；UpgradePrompt.tsx:12–20；离线用例验证关闭后仍是 kept.png，prepare 计数为零。点击定价链接会正常导航离开，未声称跨导航持久保留 File。 |
| Free + 月付优先 + 一次性后置 | Pricing.tsx:30–34：Free、Family $5.99/120、Archive $9.99/240，然后 Small $2.99/24、Album $6.99/64；generated plans 与公开法律正文一致。 |
| 续费/取消/到期 | Pricing.tsx:21、33–35 与生成的 Terms/Privacy/Refund：自动月续费，取消续费、当期可用到期，月额度无滚存，一次性 12 日历月；ManageSubscription 有 portal 入口及失败联系支持路径。真实 portal 行为未测。 |
| 不虚构价格热度 | UI 为 Best for an album 推荐文案，未显示 Most Popular 或统计。 |
| 法律退款保护保留 | 生成 Refund 的 unused-credits-and-expiry 正文保留 eligible unused one-time credits 按实付比例退款审查，不以新目录价计算；不保证自动退款，保留强制消费者权利。 |
| 2048 / 原始画幅 | 生成 Terms 的 the-service 明确 paid 最长边 up to 2048、retaining the original frame；未承诺画质/身份保证。 |
| 日期与 freeze | 三份生成法律日期均 2026-12-05；generator --check 通过，actual/pinned 均为 0f4dd0f3c1f3ea61fb3bfdc3189634064d0c6d97997699023b59422d2d295e82。 |
| 三组素材与披露 | old-photo-demos.ts 使用 garden-family / wedding-couple / american-portrait 三组；manifest 记录三条独立 restoration request ID、输入/输出 hash、参数、COMPLETED。真实性单测核对原 PNG hash 与页面引用资源。联系表可见三个不同场景、每组构图对应；人物细节/颜色有变化，与风险披露一致。没有以图片相似度证明身份保真。 |
| 隐私披露无新增绝对承诺 | 实际生成正文保留 OpenAI/fal/Cloudflare/Google/Stripe、Plausible、24 小时共同访问期限、物理清理可能更晚、provider 保留独立，不保证训练排除。未新增运营者/公司身份。 |
| 私密预览与下载链接 | selectFile 首先 dispatch private-preview；下载 window.open 保留 noopener,noreferrer，Open result 保留 rel=noopener noreferrer。未发现此次前端 diff 删除保护；HTTP Referrer-Policy 与生产网络未测，不替并行 backend 签字。 |
| 小屏套餐/触控样式 | pricing-refresh.css:21–29 在 <=700px 为单列，套餐 CTA >=48px；Tools summary/dialog actions >=44px。不是实际 320px 渲染验收。 |

## P2 / 后续加强，不单独判定线上故障

- `UpgradePrompt.tsx:8–9` 正常原生 showModal 具备模态焦点管理，onCancel 支持 Esc、卸载恢复先前焦点。fallback 仅设置 open，没有模态背景/焦点圈定；若支持无 showModal 的旧浏览器，需要完整 polyfill 或非模态可访问降级。jsdom 的 dialog 存在断言不能替代真实键盘焦点圈定验证。
- `UploadTool.tsx:657–672` confirmQuote 没有类似 prepareLock 的同步 ref 锁，依靠 React 状态/视图切换禁用后续操作。未证实真实用户双击能造成双提交；现有 in-flight 测试只验证网络不自动重复创建，不覆盖同一 tick 的重复 confirm。建议父代理补验，同一 quote 使用稳定 idempotency key 并加同步锁。
- 顶栏及定价 CSS 可静态确认关键尺寸，但真实命中、遮挡、320/390 viewport、dialog 的 Tab/Shift+Tab/Escape、CTA 是否首屏可发现，继续以父代理视觉 QA 为准。
- `docs/design/hero-restore-v2-provenance.json` 把历史素材 derivative 时间改成 2026-12-05；新首页不再引用它。没有本轮重新生成该历史 derivative 的证据，不应把更新时间当新的生成证据，建议保留历史 provenance 原值或解释时间变更。

## 实际离线执行

本轮限制为三个聚焦验证调用，没有运行全量 regression/build。

1. Jest（--runInBand --no-cache）：home-refresh.test.tsx、r10-upload-inflight.test.tsx、old-photo-example-authenticity.test.tsx；3 suites / 12 tests 全通过。存在 act 包裹警告，不误报为产品故障。
2. `node scripts/generate-legal-freeze.mjs --check`：通过；actual/pinned 与指定冻结 SHA 一致。
3. 额外内存 esbuild/jsdom 延迟 quota 换图 probe：审计 harness 使用 Module._compile 时 Node 原生断言失败（exit 134，args[1]->IsString），未运行到产品断言。不是产品错误，也不作为成功复现证据；未继续追加测试。上述 P1 依据明确源码状态/闭包时序，请父代理复现并修复。

辅助只读 `git diff --check` 仅报告 archival.css:1072 末尾多余空行；不影响功能。

## 放行条件与边界

- 修复并复验 P1 的 delayed-quota 换图/撤销同意/Original 配对。
- 父代理完成真实视觉/键盘 QA 与并行 backend reconciliation 验收，再裁决同一最终候选。
- 未修改任何既有源码/法律文件；只新增本报告。未提交、未部署、未读取凭据、未产生真实付费或模型请求。

## 独立 Re-QA：原 P1 已关闭，GO

### 证据与修复审阅

- 已读取父代理 red 日志 `/root/.hermes/cache/scratch/restorephoto-snapshot-red.log`：两个真实失败分别是文件 input 未禁用，以及 B handoff 后旧 A 仍产生一次 prepare。父代理 green 日志显示 snapshot + home-refresh 为 7/7；本次另行独立执行，不只采用父代理结果。
- `UploadTool.tsx:241–242, 311`：新增 preparationVersion/confirmLock；每次 selectFile 递增版本。reset（542 行）及上传同意变化（1136 行）也递增版本。
- `559–574`：提交保存 snapshotVersion，quota await 后先检查 mounted/version，过期立即返回；不会上传 A。
- `606–614`：prepare await 后再次检查 mounted/version；若期间发生显式 handoff，旧 quote 不可展示/确认，回到 upload。外部 handoff 的 effect 还清除上传及 resize 同意。
- `1089,1134`：preparing 时文件 input 和同意 checkbox 均禁用，正常用户交互不能在额度等待时更改快照；hero 事件调用的也是此 disabled input。
- `667–692`：confirmQuote 在网络之前同步取得 confirmLock，finally 释放，原 P2 的“缺少同步 confirm 锁”已关闭。未把本次已有测试当作真实双击专项测试。
- `upload-preparation-snapshot.test.tsx:20–25` 的 append spy 没有 mockImplementation，保持真实 FormData.append call-through，断言精确 A 对象；没有通过伪造请求体或关闭生产校验换绿。
- 同测试 `27–35` 在第二次 quota pending 时通过 initialFile handoff B，验证 B 名称、同意清空、零 prepare、无旧 quote，覆盖原 P1 的关键失败时序。
- CSS 新改动针对原生 file-selector-button 增加 home/tool 限定与 subdued 色的 important 覆盖；hero CTA 样式仍独立，不会被该规则隐藏。真实视觉仍由父代理负责。

### 独立执行结果

本次只用了两个聚焦验证调用，没有追加全量测试或构建：

1. `node --experimental-vm-modules node_modules/jest/bin/jest.js --runInBand --no-cache --runTestsByPath tests/upload-preparation-snapshot.test.tsx tests/home-refresh.test.tsx tests/r10-upload-inflight.test.tsx`：3 suites / 13 tests 全通过；包括 snapshot + home 的 7 个测试及 6 个 in-flight 恢复用例。保留既有 act 警告，不误报为产品故障。
2. `node scripts/generate-legal-freeze.mjs --check`：通过，actual/pinned 仍为 `0f4dd0f3c1f3ea61fb3bfdc3189634064d0c6d97997699023b59422d2d295e82`。原比例退款、2026-12-05 日期及法律正文未被本次修复改变。

辅助 `git diff --check` 针对 UploadTool/CSS 无输出，exit 0。测试前后复核 UploadTool、snapshot test、UpgradePrompt、CSS、generated legal 的 hash 未变。

### 精确候选 SHA-256

以下均是文件原始字节 SHA-256，不是 commit ID；路径相对候选仓库根目录。

| 文件 | SHA-256 |
| --- | --- |
| apps/web/src/components/UploadTool.tsx | `15909dd640ba989bdebaaeacc7796b10fcfc5d1abcbdf6139c40306766caf2c2` |
| apps/web/tests/upload-preparation-snapshot.test.tsx | `b4bd16d710677d66e388842e3b4457d2ff3d11424a46f2c89f1624a202a69643` |
| apps/web/tests/home-refresh.test.tsx | `55126d708ec78551db7caad609f48c3649598d5677cc7e18cbeb524df795aa96` |
| apps/web/tests/r10-upload-inflight.test.tsx | `290804d7226af534d3672d186726ec68b33a368c650fe9e1a49f3c58040c4a01` |
| apps/web/src/components/UpgradePrompt.tsx | `e39d6470a5f5ccaa0994f1d15a6222ca0da1be2f00790e14a730d6969132d785` |
| apps/web/src/styles/archival.css | `afbf365ace1aa5c12e111d599a57b6bce7652b6e21f7cd713bf9aa393b42e6cc` |
| apps/web/src/lib/legal-freeze.generated.ts | `9176fe8efdd4b881aa09ed9f7bdb2058f08923591a0bad51204def7d7c6d4770` |
| docs/copy/legal-public-content-freeze.json | `0f4dd0f3c1f3ea61fb3bfdc3189634064d0c6d97997699023b59422d2d295e82` |

### 剩余边界

- 当前审阅范围没有未关闭的 P0/P1；原 P1 已关闭。旧浏览器 dialog fallback、真实键盘焦点、历史 provenance 时间解释仍为先前 P2/边界，不被本次离线 GO 冒充已测。
- 当前测试没有新增 deferred prepare response、用户撤销 consent、同 tick double-confirm 专项；相应保护经源码审查，不夸大测试覆盖。
- 父代理仍须在最终同候选执行完整 build/regression、视觉/键盘与后端 gate；本报告不签真实支付/模型/生产运行。
- 本次只修改本报告，没有代码编辑、提交、部署、真实 API/Stripe/模型调用，也未操作浏览器或其他 profile。

[DONE]
