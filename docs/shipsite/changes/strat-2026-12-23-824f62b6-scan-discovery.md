# 裁剪页接入点与真实扫描证据发现报告

- Change：`strat-2026-12-23-824f62b6`
- Task：`task_cd1a4664509d4a62982b`
- 源码基线：`51a97c3da80db17ceb47a4126c8d5f32fcafa8ad`（平台提供的默认分支当前头）
- 唯一目标：`https://restorephoto.org/tools/crop-rotate-photo/`
- 性质：基于所提供仓库快照的只读分析，供下一轮实施规划使用。不是页面改动、素材交付、实操记录或发布批准。

## 1. 结论与阻塞状态

现有目标页面和本地裁剪旋转编辑器均已实现，不需要另建工具、路由或处理服务。下一轮的主要工作是取得符合条件的真实扫描件，核实公开使用权，在现有页面用同一工作副本完成手机和桌面操作并保留实际下载文件，再将有证据支持的案例接入工具下方。

**当前不得发布本次扩展。** 在可读材料中没有找到能够同时证明真实横放扫描原件、扫描床空白、纸张外缘、完整边缘题字、许可及双端真实保存输出的证据链。已有合成修复案例、测试夹具和浏览器脚本都不能补足该证据。未取得图片原始字节，不能依据文件名判断未说明来源的图片是否真实，也不能声称整个仓库绝无合格文件。

`824f62b6` 是本次 Change 标识的一部分；平台提供的提交查询未找到对应提交，不将它作为历史实现或素材来源依据。

## 2. 从站点路由到页面的源码定位

以下位置均来自所提供的源码文本；线上响应、部署模式及实际显示效果仍待独立核实。

| 层级 | 文件及具体标识 | 与本次任务的关系 |
| --- | --- | --- |
| 站点入口 | `apps/site-worker/src/index.js`：`PUBLIC_PATHS`、`HTML_PATHS`、默认导出的 `fetch` | 已注册 `/tools/crop-rotate-photo/` 和 `/guides/how-to-scan-old-photos/`。别名规范化逻辑处理无尾斜杠及 `index.html`，必要时返回 308；静态资源由 `env.ASSETS.fetch` 获取。无需增加路径或更改生产索引策略。 |
| 服务端入口 | `apps/web/src/entry-server.tsx`：`normalizePath`、`ROUTES['/tools/crop-rotate-photo']`、`render` | 规范化尾斜杠后调用 `PhotoPreparationPage`，由 `Layout` 包裹并渲染到 `#app`。页面元数据在该路由内联定义，不来自增长页数据。 |
| 客户端入口 | `apps/web/src/entry-client.tsx`：`ROUTES['/tools/crop-rotate-photo']`、`boot`、`hydrateRoot` | 同样挂载 `PhotoPreparationPage`，与服务端共享组件树；已有 `WebApplication` JSON-LD。无需重复注册。 |
| 静态生成 | `apps/web/scripts/prerender.mjs`：`readServerRegistryKeys`、`readClientRegistryKeys`、`isAcceptedPath`、`copyDir` | 比对两端路由、调用 SSR、输出 `dist-static/tools/crop-rotate-photo/index.html`，递归复制 `public/assets`。不得手改生成物。 |
| 元数据辅助 | `apps/web/src/lib/page-meta.ts`：`absoluteUrl` | 使用 `restorephoto.org` 生成绝对地址；目标页面由服务端路由直接传入带尾斜杠路径。此文件中的上传像素上限不是本地编辑器上限。 |
| 实际页面 | `apps/web/src/pages/PhotoPreparation.tsx`：`PhotoPreparationPage` | 唯一主要内容接入点，顶层为 `article.growth-page.photo-preparation`，内部顺序是 `header.growth-hero`（含编辑器）和两个 `section.growth-copy`。 |
| 本地编辑器 | `apps/web/src/components/LocalPhotoEditor.tsx`：`LocalPhotoEditor`、`choose`、`edit`、`rotate`、`paint`、`exportCopy` | 文件选择、裁剪、旋转、预览及生成独立下载副本均已具备。不是 `ToolWorkspace` 的 AI 上传流程。 |
| 编辑器辅助 | `apps/web/src/lib/local-photo-editor.ts`：`imageHeaderDimensions`、`checkDimensions`、`clampRect`、`cropDimensions`、`canvasBlob` | 负责输入校验、坐标限制、旋转后尺寸和画布编码。没有扫描、OCR、图像修补或人脸重建能力。 |

服务端当前 `<title>` 为 **Crop and Rotate Photos Online — Local Browser Tool | RestorePhoto**。服务端 `meta.h1` 与 `PhotoPreparationPage` 中可见的 `<h1>` 均为 **Crop and Rotate Photos in Your Browser**。两者保持不变。现有 canonical 为 `https://restorephoto.org/tools/crop-rotate-photo/`。保留 SSR 的 `noindex,follow`、两端 JSON-LD 和 Worker 的现有索引门控，不将静态源码配置当作线上索引状态证明。

### 2.1 首屏输入与本页返回入口

`PhotoPreparationPage` 的头部依次是 `LOCAL BROWSER TOOL`、H1、提示段落和 `<LocalPhotoEditor/>`。现有提示是两句：`Trim scanner borders or turn a photo the right way up. Edit locally, then export a separate copy.` 下一轮须缩为至多一句简短英文提示，例如 `Trim scanner borders or turn a photo upright.` 不在输入前加入案例、答案、尺寸表或其他 CTA。

`LocalPhotoEditor` 初始渲染的 `section.local-editor` 带 `aria-label`、`data-editor-ready` 和 `data-clarity-mask`。实际文件控件是 `input.local-editor-file[type=file]`，其可视操作入口是 `button[data-primary-action=local-edit]`，文字为 `Choose a photo to crop or rotate`。按钮通过 `input.current?.click()` 打开文件选择器，在 `ready` 为真且非 `busy` 时可用。首屏验收应测量这个可见按钮并验证它能调起文件输入，而不是只检查隐藏控件是否存在。

**当前没有稳定的本地编辑器返回锚点。** `PhotoPreparationPage` 未给编辑器容器设置 `id`；`#crop-instructions` 仅在选图后出现；`#restore-photo` 仅在选择可选 AI 交接后出现，并非本地工具入口。其他页面的 `/#restore-photo` 指向首页，不适合本次结尾。

下一轮优先在 `PhotoPreparation.tsx` 中为现有 `<LocalPhotoEditor/>` 添加仅本页常驻的外层容器，例如 `id=local-photo-editor`，并让文章最后一个操作链接使用 `href=#local-photo-editor`。这是建议新增的标识，不是已经存在的实现。保留按钮和文件输入之间的原有 DOM 关系。考虑 sticky 页头的滚动偏移，验证未选图、已选图及已导出状态下返回均不会刷新、丢失编辑状态或开启 AI。不要为此修改全站锚点。

### 2.2 扫描指南及既有内容

| 位置 | 已有内容 | 下一轮边界 |
| --- | --- | --- |
| `PhotoPreparation.tsx` 第一段 `growth-copy` | `Three steps. No upload needed.`：选择文件、拖框或输入坐标、90° 旋转与预览、导出 PNG/JPEG 再下载；另有内存问题、重新选图、格式差异及工具局限说明。 | 保留，不再写一套同义三步教程。现有通用导出文字不构成双端实操证据。 |
| `apps/web/src/components/ScanWorkingCopyGuidance.tsx`：`ScanWorkingCopyGuidance`、`data-scan-working-copy` | 本地输入 JPG、PNG、WebP，20 MB、12 megapixels、每边 8,192 px，均在裁剪前检查；含 6 × 4 英寸、1,200 dpi、7,200 × 4,800 与 3,600 × 2,400 工作副本示例。 | 目标工具与扫描指南共用。不要重复尺寸说明，也不改共享组件。 |
| `PhotoPreparation.tsx` 第二段 `growth-copy` | `Prepare a useful working copy`：模糊检查、已有扫描指南、其他修复链接、隐私和可选 AI 说明。 | 保留既有内容与链接，不用新的案例替换旧段落。文章最后另设仅返回本页工具的入口。 |
| `apps/web/src/lib/growth-content.ts`：`GROWTH_PAGES['/guides/how-to-scan-old-photos']`、`growthMeta` | 扫描指南标题 `How to Scan Old Photos for AI Restoration | RestorePhoto`，H1 为 `A better scan is the best first step.`；含指南元数据及参考文献。 | 不是裁剪页内容数据源，无需修改。指南引用的档案保护资料不是案例图片授权。 |
| `apps/web/src/pages/Growth.tsx`：`GrowthPage` 末尾的扫描指南分支 | 已说明保护纸照、完整取图、分辨率、母版与工作副本、手机拍摄及备份；第 3 节链接 `/tools/crop-rotate-photo/` 并使用 `ScanWorkingCopyGuidance`。 | 边缘题字在原扫描中已经截断时，明确建议重新完整取图，链接 `/guides/how-to-scan-old-photos/`，不声称裁剪能补回缺失内容。 |
| `apps/web/src/components/OldPhotoGuide.tsx`：`OldPhotoGuide` | 也包含扫描指南和本地裁剪工具链接。 | 不是本目标页，也不是扫描指南的直接路由组件。`Growth.tsx` 的旧照修复指南分支实际使用导入的 `OldPhotoRestorationGuide`；其进一步内部关系未在本快照核实。 |

## 3. 编辑器行为与证据采集要点

1. `choose` 先调用 `imageHeaderDimensions`，再通过对象 URL 解码，并用 `naturalWidth`、`naturalHeight` 调用 `checkDimensions`。裁剪坐标使用浏览器处理 EXIF 后的轴。实际加载后是否仍横放，必须在两端核实，不能只看文件宽高或 EXIF 标签。
2. `imageHeaderDimensions` 限制非空的静态 JPEG、PNG、WebP；`LOCAL_MAX_BYTES = 20 * 1024 * 1024`、`LOCAL_MAX_PIXELS = 12_000_000`、`LOCAL_MAX_EDGE = 8192`。不自动缩小超限输入。优先寻找能直接作为工作副本使用的馆藏文件；若必须转换格式或等比缩小，应保留未改母版与可复现转换记录，禁止预先旋转、预裁边或合成缺失内容来代替本页操作。
3. 拖框或 `Crop x`、`Crop y`、`Crop width`、`Crop height` 设置原始显示坐标系中的矩形，`clampRect` 约束范围。`Rotate 90° clockwise` 每次顺时针增加 90°。可先用旋转按钮观察正向结果，再沿原扫描中可识别的纸张外缘调整矩形。旋转改变结果预览，不会将原图选择框本身转正；不得把它描述为在已旋转画布上重新框选。
4. `paint` 取选区并按原比例旋转，`cropDimensions` 在 90° 或 270° 时交换宽高。结果预览最长边至多 800 px，导出时不使用预览缩放。禁止截取预览画布充当真实保存文件或题字的原始细节。
5. `Export PNG copy` 与 `Export JPEG copy` 调用 `exportCopy`；`canvasBlob` 通过 `toBlob` 编码，JPEG 使用白底、质量参数 0.92，PNG 可保留透明。生成的 `File` 默认名为 `photo-prepared.png` 或 `photo-prepared.jpg`，以对象 URL 和 `.local-export a[download]` 的 `Download edited copy` 提供下载。再次编辑会清除旧输出。生成链接不等于设备已经成功保存，实际文件名和保存位置以实操为准。
6. 编辑器已有 `createJobMeasurement`、下载时的 `trackEvent('export', ...)`、`restorephoto:private-preview` 和可选 AI 交接；保留这些逻辑及隐私遮罩。案例操作只使用本地编辑与下载，不点击 `Use this copy for AI enhancement`，不触发上传、修复、账号或付费流程。源码显示本地处理没有对原文件的写入路径，但原件未改变仍需独立哈希证明。

## 4. 现有示例与真实来源的区别

目标 `PhotoPreparationPage` 当前没有静态真实扫描案例或题字放大对照。下列材料可说明已有示例的用途，不能替代本次素材。

| 仓库材料 | 可据源码认定的事实 | 处理结论 |
| --- | --- | --- |
| `apps/web/src/lib/old-photo-demos.ts`：`OLD_PHOTO_EXAMPLES`；`assets/home-refresh/gpt-image2/manifest.json` | `garden-family`、`wedding-couple`、`american-portrait` 对应 `/assets/old-photo-western/`；清单逐项标记 `synthetic_input: true`、`customer_photo: false`，来源为 `fal-ai/gpt-image-2`，输出为 AI 照片修复。 | 确认为合成输入。即使清单有输入和输出哈希，亦不是本地裁剪工具的真实扫描实操。 |
| `assets/home-refresh/generation-correction.md`、`assets/home-refresh/face-portrait-provenance.md` | 记录合成来源纠正、早期候选不可用及真实旧人像出处证据不足；`hero-restore-v2` 不作为真实旧照依据。 | 不沿用生成素材或将其他任务的授权扩展到本任务。 |
| `apps/web/src/lib/restoration-examples.ts`：`RESTORATION_EXAMPLES`、`EXAMPLE_NOTES`；`apps/web/src/pages/Growth.tsx`：`Example`、`FaceDetails` | 当前 `portrait`、`family`、`wedding` 指向 `hero-restore-v2/r9-`、`examples/family-20260923`、`examples/wedding-20260923`。增长页明确说明三组为合成输入与真实模型输出，`face-details` 是同区域人脸细节。`growth-content.ts` 的示例结构化数据也说明来源为合成。 | 不能把 `Actual restoration output.` 解读为真实扫描原件。可参考对照图的标注方式，不复用人脸内容或资产。 |
| `apps/web/src/components/ToolWorkspace.tsx`：`ToolWorkspace` | 选择 `OLD_PHOTO_EXAMPLES` 或 `RESTORATION_EXAMPLES[0]`，渲染 `UploadTool` 与 `PhotoComparison`，人像描述明确为合成。 | 不是本地裁剪页的接入点，不应移植其上传或修复流程。 |
| `scripts/growth-demo-assets.py` | 脚本限定授权的合成样本，记录 AI 生成的虚构人物和 CodeFormer 输出，并包含输入、输出缩放。 | 不是外部真实馆藏的检索或下载方案，不运行以制作替代物。不能仅依此脚本断言所有同名公开文件的逐字节来源。 |
| `apps/web/public/assets/examples/synthetic-cottage-v2/` 与 `apps/web/tests/second-synthetic-example.test.ts` | 测试把该图片对作为第二组合成案例，并要求不出现在当前首页示例来源中。 | 不合格。 |
| 文件索引中的 `apps/web/public/assets/old-photo-pilot/**`、`examples/family-20260922/**`、`examples/wedding-20260922/**` 等其他候选 | 仅有文件索引或不足以绑定到具体档案条目的材料，没有可核验的真实馆藏出处、对应授权和本页双端保存链。 | 来源和视觉内容待核实，不能依据文件夹名、Before/After 命名或外观假定为真实或已授权。 |

### 4.1 逐项证据缺口

| 必要条件 | 本次可读证据状态 | 下一轮通过依据 |
| --- | --- | --- |
| 真实旧照的原始横放扫描件 | 未证实；明确标注的现有案例为合成输入 | 可定位的馆藏记录、原始数字文件及其哈希；在两端加载后均实际横放。不得人为把正向照片转横后冒充原始扫描。 |
| 扫描床空白 | 未取得可检查像素 | 全图与局部能确认纸张之外存在可裁的扫描背景；不得添加白底模拟。 |
| 纸张实体外缘 | 未核实 | 标出四边和四角的可见依据，区分照片自带的白边、装裱边与扫描床；不能区分时更换候选或保留更多外部余量。 |
| 完整边缘题字 | 未核实 | 原扫描能辨认题字区域及其最靠近外缘的完整笔画，能定位同一处作前后对照。不得补写、生成或猜测截断文字。 |
| 商业使用 | 无本案例对应的条目级权利依据 | 馆藏信息及适用许可明确允许商业用途，或有可核实的公有领域依据。 |
| 改编与再分发 | 无本案例对应依据 | 同时覆盖旋转、裁剪、缩放、局部展示，以及在商业网站公开再分发原图展示版与衍生图；核对数字化文件自身条款和必要的其他权利。 |
| 署名及其他条件 | 未取得作者、机构、题名、许可版本及条目具体要求 | 保存馆方要求的完整署名、原始条目链接、许可链接、修改声明及其他义务；若无强制署名亦记录其依据并标明来源。 |
| 同一输入双端真实输出 | 未找到符合要求的记录及可核验下载文件 | 手机和桌面分别生成、下载、重新打开并复核真实副本，输入哈希一致；两份输出及原件不变证明均可复查。 |
| 题字局部对照 | 未找到合格配对 | 绑定原件和实际下载文件的哈希、对应区域坐标、方向与展示倍率，并以可视证据核实完整保留。 |

仅有可公开浏览、免费下载、无水印或网页标注“无已知限制”，不足以自动证明以上全部权利。不得采用不允许商用或改编的许可；存在署名、相同方式共享等义务时，须能实际履行并记录，不能确认则换源。

## 5. 样式与现有测试的覆盖边界

### 样式

- `apps/web/src/styles/app.css` 提供基础排版、图片最大宽度、sticky `.site-header` 和 Cookie 基础样式。文件注释说明打包顺序为 tokens → app → archival；本次未读取构建客户端脚本本体，最终层叠效果待浏览器验证。
- `apps/web/src/styles/archival.css` 中的 `.growth-page`、`.growth-hero`、`.growth-hero h1`、`.growth-hero > p:not(.photo-eyebrow)`、`.growth-cta`、`.growth-copy` 控制页面布局；同文件后部有 `.local-editor`、`.local-editor-file`、`.local-crop-frame`、`.local-editor-controls`、`.local-output-preview`、`.local-export` 等规则。文件输入为 1px 透明控件，可视入口为 `.growth-cta`。
- `max-width:800px` 下存在较紧凑的增长页标题和按钮规则，编辑坐标区由四列变两列。另有窄屏导航及固定 `.cookie-banner[data-mode]` 样式。首页专用 `[data-current-path='/']` 的紧凑规则不能假定也作用于本工具。没有 320×568 的实际首屏证据。
- 下一轮优先复用 `.growth-copy` 和自然比例图片。需要双图与题字对照布局时，新增选择器全部限定在 `.photo-preparation` 下，窄屏可堆叠，图片不得以 `object-fit:cover` 截掉证据边缘。设置真实宽高与清楚的英文替代文本。若首屏空间不足，只调整本页提示和本页限定间距，不改共享导航、Cookie、隐私或上传控件。

### 已有测试与浏览器脚本

| 文件 | 源码中的覆盖 | 不能证明的事项 |
| --- | --- | --- |
| `apps/web/tests/local-photo-editor.test.ts` | 合成几何、坐标约束、旋转尺寸、WebP 文件头、动画与超限拒绝。 | 真实扫描、许可、题字保存和设备下载。 |
| `apps/web/tests/local-photo-editor-ui.test.tsx` | 模拟图片解码、Canvas、Blob、对象 URL；检查导出链接、旋转、重新编辑撤销旧输出与失败恢复。 | 测试名中的 downloadable 不等于真实系统下载；数据为模拟输出。 |
| `apps/web/tests/scan-working-copy.test.tsx` | SSR 检查工具和指南的尺寸说明、双向链接以及本地限制常量。 | 真实浏览器跳转、首屏可见性和案例真实性。 |
| `apps/web/tests/growth-pages.test.tsx` | 增长路线、指南、示例、人脸细节及相关页面 SSR 合约；通用 `paths` 未列本地裁剪工具。 | 不能直接覆盖本工具新增案例、返回锚点或双端下载。 |
| `apps/web/tests/old-photo-example-authenticity.test.tsx` | 将三组合成原图绑定到实际 AI 修复输出并检查清单及素材哈希。 | 属于其他流程的真实性约束，不是档案扫描授权或裁剪工具证据。 |
| `apps/web/tests/second-synthetic-example.test.ts` | 合成 cottage 文件存在性与首页排除要求。 | 不能作为真实来源证据。 |
| `scripts/local-photo-qa-cdp.mjs` | 启动 headless Chrome、CDP 视口及触摸模拟、`DOM.setFileInputFiles`、截图、请求拦截；限制外部网络及业务写请求。 | 不提供馆藏检索能力；手机视口模拟不等于手机浏览器实际保存。 |
| `scripts/photo-preparation-browser-smoke.mjs` | 在 390×844 模拟视口使用测试夹具；校验几何、像素、EXIF、格式、无上传、旧输出清除和夹具哈希。通过 `image()` 解码 Blob 后重绘 Canvas，并写出重新编码的 PNG。 | 并未以合格馆藏文件分别完成手机及桌面真实下载；重绘 PNG 与下载原字节不能等同。不可直接把该脚本的 AI 交接分支用于案例操作。 |
| `scripts/photo-first-fold-smoke.mjs` | 默认可包括工具页；视口为 1366×768、1440×900、390×844、360×640，包含 fresh/saved Cookie 状态、按钮几何、命中与溢出检查。 | 缺少 320×568；工具页没有首页专有的完整选图验证。脚本存在不代表已执行或通过。 |

## 6. 上一轮执行限制与 Shipsite 所需能力

针对上一轮 `agent_no_patch` 所反映的执行条件问题，应把素材取得、视觉核验和设备操作转交具备相应能力的执行环境，而不是扩大文本写入权限重试。当前调用只有仓库文本快照，没有网络、文件系统、命令行、图像查看或浏览器控制工具。

| 能力 | 目前缺口 | Shipsite 应补齐或转交的操作 |
| --- | --- | --- |
| 外部馆藏检索 | 无法访问目录、条目、数字对象与许可页。 | 提供可审计的外部检索及网页读取能力，由下一轮执行者主动寻找候选，核对条目和权利，记录检索日期与淘汰理由。不要要求站主代替执行者自行找图。 |
| 原始二进制读取 | 文件索引和文本不能读取图片字节、原文件大小或元数据。 | 提供按原始字节下载馆藏数字文件、读取仓库候选二进制及检查 MIME、尺寸、EXIF 的能力；保留只读母版。 |
| 二进制保存与交付 | 只读分析及 UTF-8 文本补丁不能无损交付图片。 | 提供独立的二进制资产通道或受控工作区，能保存原件、工作副本、真实下载和衍生图，向下一轮授权路径写入审核通过的公开资产，并支持回读核对。禁止用文本补丁、占位图或生成图冒充二进制交付。 |
| 图像查看与人工判断 | 无法查看全图、放大区域或设备截图。 | 提供原尺寸解码、方向识别、局部放大、并排比较及截图查看能力；由执行者逐项确认扫描床、纸张边缘、题字首尾及裁剪结果。 |
| SHA-256 与文件检查 | 当前不能计算、重算或验证任何图片文件的哈希。 | 提供可对原始字节、工作副本、设备选择文件、下载文件及公开衍生物计算 SHA-256 的执行环境，并能读取字节数和尺寸。现有清单哈希不能替用。 |
| 手机实操 | 无真实移动浏览器、文件选择和系统保存能力。 | 提供手机设备或有真实移动浏览器与文件系统的受控设备环境，能传入不被相册重编码的同一文件、选图、触控或输入坐标、导出、保存、回读并转交保存文件及截图。简单桌面缩放不足。 |
| 桌面实操 | 无桌面浏览器、下载目录及回读能力。 | 提供获准的隔离站点构建或预览、桌面浏览器和文件选择器、独立下载目录、截图与下载回读能力。不得连接生产业务写入或提交 AI 任务。 |
| 页面验证 | 不能运行 SSR、构建、首屏或交互检查。 | 由下一轮浏览器环境和仓库 CI 承担，补充 320×568 与桌面首屏、真实链接和当前页面交互证据。 |

外部检索应与隔离的编辑器验证环境分开。不能通过关闭现有 QA 的网络隔离来取得图片，也不应将凭据、会话、签名下载链接、用户上传或生产运行数据写入仓库。

## 7. 下一轮素材与证据输入格式

建议按一个不可变 `case_id` 组织一份 UTF-8 JSON 清单及对应的二进制证据包。以下是字段协议，不是已采集的记录。证据包可放在 Shipsite 受控工件存储中；不是本轮新增文件，也不要求把所有原始证据公开部署。

### 7.1 文件及目录约定

| 建议相对位置 | 内容 |
| --- | --- |
| `manifest.json` | 以下字段、归属关系、复核结果和证据引用。 |
| `source/` | 馆方原始文件、可核实的条目和权利说明存档引用。原件只读。 |
| `working/` | 两端共用的唯一工作文件；若有必要的格式转换或缩小，保留过程记录。 |
| `runs/mobile/`、`runs/desktop/` | 各端独立操作记录、选图与预览截图、实际下载文件、重新打开后的截图。 |
| `details/` | 原扫描与真实输出对应的题字局部图，附区域映射、方向及倍率。 |
| `publication/` | 允许公开的原扫描展示图、实际输出展示图、局部对照和署名文本；与内部审核材料分离。 |
| `verification/` | 实施后首屏截图、尺寸和命中记录、指南与本页返回验证记录。 |

所有文件引用采用相对路径或可稳定取回的工件标识。每个图片文件统一记录 `path`、`sha256`（原始文件字节的 64 位小写十六进制值）、`bytes`、`mime`、`width_px`、`height_px`、`exif_orientation`（不存在时明确记为 null）。涉及衍生物时增加 `parent_sha256`、`operations`。每个日期时间采用含时区的 ISO 8601 格式。禁止把缺失字段写成虚构值或将未知记为通过。

### 7.2 清单对象与必填字段

| JSON 字段 | 必要内容 |
| --- | --- |
| `case_id`, `schema_version`, `base_commit`, `tool_path` | 唯一案例编号、协议版本、实际实操构建的源码版本、`/tools/crop-rotate-photo/`。 |
| `source` | `institution`、`collection`、`item_id`、`title`、`creator`、`date`、`item_url`、`digital_object_url`、`retrieved_at`、`original_file`。作者或年代不详时按条目原意记录，不推测。稳定链接须能定位到本件而非馆藏首页。 |
| `rights` | `rights_statement_url`、`license_name`、`license_version`、`license_url` 或明确的公有领域依据链接、`evidence_excerpt`、`checked_at`、`commercial_use`、`adaptation`、`redistribution`、`digital_file_terms`、`attribution_required`、`credit_line`、`modification_notice`、`other_conditions`、`reviewer`。前三项权限必须分别获得肯定依据。 |
| `visual_review` | `sideways_after_decode`、`scanner_bed_visible`、`paper_edges_visible`、`inscription_complete`、`orientation_evidence`、`paper_edge_coordinates`、`inscription_region`、`evidence_files`、`reviewer`。用真实像素区域和说明支撑判断，区分相纸内白边和纸外背景。 |
| `working_copy` | `file`、`parent_sha256`、`preparation_steps`、`source_to_working_transform`、`same_file_on_both_devices`。若逐字节复制原件，文件哈希应一致；若转换，明确工具、版本、参数、缩放比例及原因。不得提前完成本页要展示的旋转和裁边。 |
| `runs.mobile`, `runs.desktop` | 必须各有一份完整记录，字段见下节。两端的 `selected_file_sha256` 必须等于 `working_copy.file.sha256`。 |
| `detail_pairs` | 每对记录 `region_id`、`source_file_sha256`、`output_file_sha256`、`run_id`、`source_rect_px`、`output_rect_px`、`rotation_deg`、`scale`、`source_detail_file`、`output_detail_file`、`review_notes`。至少覆盖同一题字最靠近裁边的笔画及周围纸边。 |
| `publication_assets` | 每个公开文件及其父文件哈希、用途、实际转换过程、英文图注和 alt、署名展示位置、许可链接、所对应的实操端。不得另行制作理想化 After。 |
| `verification` | 实施后记录 `build_commit`、`viewports`、`cookie_states`、`picker_checks`、`guide_link`、`return_anchor`、`screenshots`、`reviewed_at` 和待解决问题。实操构建与页面实施构建不同的，应说明差异并在最终构建复核。 |

### 7.3 每端操作记录

每份 `runs` 记录须包含：

- **环境**：`run_id`、`device_class`、`device_model`、`os_version`、`browser_version`、`viewport_css_px`、`device_pixel_ratio`、`build_commit`、`page_url`、`started_at`、`completed_at`。环境标识须去除敏感参数。
- **同文件输入**：`selected_file_sha256`、`selected_file_bytes`、`decoded_width_px`、`decoded_height_px`、`initial_orientation`。传入手机后重新核对文件原始字节，避免照片应用自动转换。记录 `data-testid=local-original` 对应的界面信息，不能只用文件名证明同图。
- **操作**：按时间顺序保存 `actions`，包括实际选择、顺时针旋转次数、编辑器 `rotation_deg`、最终 `crop_rect_px`（`x`、`y`、`width`、`height`）、预览确认、导出格式、实际下载操作和系统保存行为。坐标以所选文件经浏览器定向后的左上角为原点。使用相同的最终选区与方向便于复核；差异必须解释并重新确认。
- **边界判断**：`crop_rationale`、`removed_scanner_bed_only`、`paper_edge_preserved`、`inscription_preserved` 和引用截图。沿纸张外缘裁剪，仅去除纸外扫描床；纸边模糊、照片歪斜或题字贴边时宁可多留外侧空白，不牺牲纸角和笔画。若无法可靠分辨则该候选不能作为标准示例。
- **真实副本**：`export_format`、`suggested_filename`、`actual_saved_filename`、`save_ui_observed`、`downloaded_file`、`reopened_dimensions_px`、`reopened_orientation`、`reopened_review`。优先用两端均可验证的 PNG。必须保留点击下载后落盘的原始字节，不用 Blob 链接、界面截图、Canvas 重编码或外部编辑器结果替代。独立文件名或目录避免覆盖原件。
- **完整性**：`original_sha256_before`、`original_sha256_after`、`working_sha256_before`、`working_sha256_after`、`original_unchanged`、`working_copy_unchanged`、`output_sha256`。每端操作前后重新读取文件核验；母版前后相等，工作副本前后相等，输出独立存在。两端输出编码可能不同，不以两个输出字节完全相同为唯一判据；分别绑定真实文件，核对方向、尺寸、选区及内容一致性。
- **佐证**：`screenshots`、`download_receipt`、`network_review`、`reviewer`、`issues`。保留选入横放图、调整选区、正向预览、实际保存和重新打开的记录。仅记录必要的非敏感信息，确认未调用图片上传或 AI 作业。

旋转 90°/270° 时实际输出宽高应为选区高、宽，0°/180° 则为选区宽、高。对照原件和输出的题字区域时，记录由母版到工作文件的缩放关系、选区原点偏移及旋转映射，不能机械使用相同的 x/y。两张放大图展示同一段题字和可比范围，必要时仅为阅读方向旋转原件局部并明确说明。保留未调整的原扫描全图作为方向证据。不锐化、不补字、不重绘，也不把不同设备或不同文件的局部误称为同一输出。

## 8. 下一轮执行顺序与最小修改范围

### 阶段 A：取得和审查素材

由 Shipsite 配置有外部访问与二进制处理能力的执行者，主动检索有条目级权利信息的馆藏。取得原始数字文件，独立审核使用权，记录原件 SHA-256，查看全图及题字原尺寸局部。选择本来就横放、有明确扫描床空白、完整纸张边缘和可辨识题字的扫描件。任一视觉或许可条件不足则更换候选，不做替代示例。

### 阶段 B：复用现有工具完成实操

从只读母版制作一个工作副本，核实输入限制，将完全相同的文件交给手机和桌面。在获准的隔离环境中打开现有目标页面，实际转正、沿原照外缘裁掉扫描床空白、各自导出并另存。回读两份真实输出，复核原件未变，再从原扫描与实际保存结果取得同一题字的局部图。先形成证据包并审核，不先写假定设备行为的页面文案。

### 阶段 C：仅在证据合格后实施英文页面

最小范围建议如下，均为下一轮候选改动，不属于本轮写入：

1. `apps/web/src/pages/PhotoPreparation.tsx`：保留原标题、H1、现有编辑器及既有内容；压缩标题下提示；在编辑器外增加常驻本页锚点。将新案例作为 `</header>` 后的独立内容区，位于工具下方，保留两个原有 `growth-copy` 区块。文章末尾只增加返回本地编辑器的操作链接。无需将新案例放进包含隐私遮罩的编辑器树。
2. 新案例的英文叙述依次说明原扫描及署名、实际转正与纸外空白裁剪、同一题字放大对照、何时保留更多边缘、另存与原件保护、题字已截断时重新取图。自然分布 `crop and rotate a scanned photo`、`crop white borders from a scanned photo`、`rotate a sideways scan`，明确白色相纸边不一定是可裁的扫描床。不要增加重复的格式、尺寸和一般操作清单。
3. 将重新扫描建议连至 `/guides/how-to-scan-old-photos/`。手机和桌面保存说明只描述两端确实观察到的行为，不推断统一的系统文件夹、分享菜单或下载名称。不承诺扫描、恢复缺失文字或人脸重建。保留现有其他指南、隐私和可选 AI 说明，但新案例结尾不引导至其他工具。
4. `apps/web/src/styles/archival.css`：仅在确有布局需要时增加 `.photo-preparation` 限定样式，处理对照图、图注、窄屏和锚点滚动偏移。优先不改 `app.css` 及任何全局规则。
5. 经许可审核后，为本案例申请独立的本地静态资产目录，例如 `apps/web/public/assets/examples/crop-rotate-scan/`。只放可公开的必要图片；采用独立证据工件保留母版与双端原始下载。是否可公开母版须以具体授权决定。
6. 下一轮另行授权后，可增加目标页 SSR 与证据关联测试，并为 `scripts/photo-first-fold-smoke.mjs` 增加针对工具的 320×568 检查，或由独立浏览器验收执行。真实保存仍须有设备级验证，不以自动化夹具替代。本轮不修改测试。

不需要修改 Worker、两端入口、元数据、`GrowthPage`、共享指南、`LocalPhotoEditor`、编辑器核心、AI 上传流程、合成示例数据或其他页面。若后续实际操作暴露编辑器缺陷，应单独记录、评估及申请范围，不在内容扩展中顺带重写。保留站主其他修改、现有 GitHub 分支、生产目标、追踪、价格、隐私和部署配置。

## 9. 最终页面验收与发布门槛

以下为下一轮必须取得的验证结果，不是本轮已完成的检查。

- **首屏**：至少覆盖 320×568、1366×768，并建议补充 1440×900 及真实手机原生视口。每个视口检查首次访问与已保存 Cookie 选择两种状态。在 `scrollY=0`、字体及水合完成后，记录 H1、`[data-editor-ready=true]`、`[data-primary-action=local-edit]` 的矩形和截图。按钮应完全处于可见区域、可点击，未被 sticky 页头或 Cookie 层挡住，无横向溢出，且实际能打开原有文件选择器。
- **结构与内容**：`<title>` 和唯一 H1 不变，H1 到编辑器之间至多一句短提示。完整案例位于工具下，不重复现有三步及尺寸说明。原有页面内容和本地编辑体验不被替换，英文图片说明、图注、署名与实际素材相符。
- **图像**：所有公开展示文件可解码、比例正常，无遮挡或意外截边。原图与输出可追溯到同一输入；题字局部明确对应同一位置，最外笔画、纸边和必要留白在手机及桌面都可查看。
- **导航**：工具正式路径和原扫描指南可达；从题字截断建议能进入正确指南，指南既有回链仍指向本工具。文章末尾的唯一新增操作回到当前页常驻工具锚点，返回时不清空已选文件。
- **保存与完整性**：两端使用同一工作文件哈希，分别有真实下载副本、重新打开核验、母版及工作文件前后哈希和完整实操记录。设备保存文案与记录相符，不以代码存在代替实测。
- **范围**：仅实施本页及其必要的页面限定样式与获准资产，保留其他页面、站主变更和所有现有业务策略。由 Shipsite 按原 GitHub 流程处理后续集成、部署及生产核验，不新建部署目标。

**停止条件：** 来源、许可、署名、原件字节及哈希、纸张与题字视觉证据、同文件双端操作、实际下载副本、原件不变校验、同题字对照或最终页面验收中，任何关键证据缺失、无法复核或存在冲突，都不得新增展示本案例的保存说明，不得发布本次页面扩展。已有页面的一般性说明保持原状。先补齐缺口再继续，不能用免责声明、合成图片、测试结果或本报告代替缺失证据。
