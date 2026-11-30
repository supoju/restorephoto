# RestorePhoto：第一阶段私有预览（历史记录）

> 本文记录初始私测阶段，不代表当前发布授权。Hunter 后续明确批准部署及使用 `restorephoto-private-review.html` 图片，并采纳独立人脸/整图模型与 credits 套餐。当前发布契约、验证边界见 `docs/release/credits-old-photo-20261130.md`。下文“不可部署/待批准”均为当时状态，不再作为本次发布限制。

## 授权与边界

Hunter 批准：本地导航/内容改善，三张合成输入，最多一次补做，fal 最多 12 次调用且不超过 $3，私有预览。生产发布、模型正式接入与价格/计次变化仍需下一阶段确认。

- 基线：origin/main `109686437227460ad07056b36b3a5d3880302a9d`。
- 工作树：`/home/projects/restorephoto-content-lab`；分支 `feat/old-photo-preview`。
- 本分支不可直接部署：家庭照片页目前是明确标注的模型预览，而不是新处理接口。
- 未 push、未部署、未调用真实用户照片、未改套餐或认证。

## 已实现

- 桌面菜单：Face Enhancer / Old Photo Restoration / Examples / Guides / Pricing，Logo 返回首页；About 保留页脚入口。
- 手机导航：两个工具直接可见，其他内容使用可键盘访问、无需 JavaScript 的 Menu 折叠入口。
- 首页新增任务选择，明确区分现有脸部增强和整图修复预览。
- 新指南 `/guides/how-to-restore-old-photos/`，覆盖安全数字化、工作副本、修复方式选择、结果检查和保存。
- 模糊人脸页补手机工作流。
- 家庭照片页与案例页共用模型预览组件、案例注册表与实际输出。
- 新指南已接入 SSR、hydration、边缘公开路由及动态 sitemap 注册、隐私安全统计路径与 llms；本地静态 sitemap 继续保持既有 fail-closed 策略。
- 预览不挂接 UploadTool，避免把脸部处理错误包装成整图处理；现有人脸处理 UploadTool、API、支付和法律合同未修改。

## 真实模型小测

三张源图均由 `gpt-image-2-medium` / `openai-codex` 生成，人物虚构；实际像素尺寸以生成文件为准，不以请求方向或工具名义尺寸为准。规范化后同一输入逐一提交以下三种配置，共九次完成调用：

1. `fal-ai/image-apps-v2/photo-restoration`：颜色与对比度改善明显，但会重建细节。黑白样本显式关闭 `fix_colors` 后仍为黑白，仅证明本样本结果。野餐图输入为 3:2，指定该端点支持的 4:3 后输出构图变化；该候选未通过同构图验收，预览分开展示，不裁切掩盖。
2. `topaz/restore/image` / `Dust-Scratch V2`：这三张输入的细划痕清理更保守，保持输入尺寸与整体构图，褪色大致保留。适合保守清理候选，不得宣传全面翻新或身份保真保证。
3. `topaz/restore/image` / `Recover 3`：这批输入的改善有限，明显划痕残留，不选为本轮默认候选。

没有可控 seed 字段；本次是三种产品配置的实际视觉小测，不是参数因果实验、身份保真认证、正式 Benchmark 或生产可靠性验收。未经同意不继续消耗余下调用额度。

### 费用

- fal 调用：9 次全部完成，预算保守预留 $1.80；按官方当前标价及实际输出尺寸估算 $0.60，尚未回读账户账单，不能称实际扣款。
- 三次图像生成使用当前配置的 Codex 图像工具，不走用户 fal Key。
- Topaz 当前每次这批尺寸成本为 $0.08，而现有 Pro Monthly 的每次名义收入约 $0.0500、Monthly 约 $0.0599、Archive 约 $0.0666；一图扣一次会在这些套餐上先于支付/存储等费用亏损。
- 不建议原样接入并沿用一次额度。后续可单列整图额度或设置明确的额外消耗；所有试算都未修改正式套餐，未把估算成本当作实扣。

## 推荐下一步

建议保留明确选择的保守清理与增强修复两条路线，不暗中串联模型，不以增强模型替代所有脸部任务。正式接入之前需确认：

- 选择需要上线的路线及处理尺寸上限；
- fal 增强路线对非支持比例的无裁切策略与实测；不允许直接静默改比例；
- 老照片修复的独立计次及免费试用范围；
- 现有 queue / prepare / job / result / cancel / delete / no-charge-on-failure 等全链路测试；
- Privacy / FAQ / 能力文案一致，确认后再发布。

## 证据位置

- profile 报告目录：`/root/.hermes/profiles/content-lab/reports/restorephoto-old-photo/`。
- `pilot-manifest.json`：实际输入/输出 SHA-256、请求 ID、字段及尺寸，无密钥、data URI 或签名 URL。
- `provenance.json`：生成模型、请求 ID 与来源哈希。
- `restorephoto-private-review.html`：可离线打开、内嵌图片的交互验图包；不是网站已上线的证明。
- `browser/report.json`：本地 20 个页面/视口案例、键盘端点、真实鼠标拖动、模型切换、菜单导航和无 JS 发现路径。第三方统计与 API GET 使用 stub，不是生产模型或统计后台验收。
- `offline-qa.json`：离线验图包三种模型切换、范围控件与零外网请求验收。

## 待 Owner 验收

先看附件实际效果，决定保守清理、增强修复或两条都保留，并确认计次方案；之后单独授权生产接入和发布。本轮不把私有预览标为生产功能完成。
