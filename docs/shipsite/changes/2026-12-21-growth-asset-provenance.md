# 2026-12-21 增长任务：实拍素材溯源与实施边界

固定基准：`4318aaf61bbf247aa82f08599c0141fdb4e741aa`（平台记录为默认分支当前 HEAD）。

本报告仅依据该提交所提供的可读文本及文件索引，记录素材来源、处理流程、页面引用和未闭合的凭据。没有读取照片像素、执行素材脚本、调用修复服务或进行页面验收。

## 结论

| 策略任务 | 页面 | 素材结论 | 实施决定 |
| --- | --- | --- | --- |
| `strat-2026-12-21-4c53b1be` | `/guides/how-to-scan-old-photos` | 缺证暂停：同一实体旧照的两次独立扫描、对应裁切、采集记录和展示依据均未能闭合 | 不进入前端实施 |
| `strat-2026-12-21-844e0aa9` | `/restore-blurry-face-photo` | 缺证暂停：未能闭合实拍来源、处理及展示许可、本站同图人脸增强输出与眼部对应关系 | 不进入前端实施 |

**本轮通过页面：0。** 现有合成示例具有一定的处理记录，但真实处理输出不等于真实拍摄输入；相同画幅或裁切也不等于独立扫描。两项结论互不替代。

### 历史基准及证据口径

- 两个 `strat-` 标识是策略编号，不是 Git 提交。其后缀不能作为历史提交或素材变更依据。
- **记录不可读取：** 本次快照未提供可定位的 12 月 16 日暂停时素材清单、对应提交或完整历史审计记录。无法判定哪些凭据在该日之后新增，也不能声称没有新增。
- **已证实：** 下文明确引用的清单字段、任务合同、脚本处理方向、页面声明及源码引用关系。脚本表示处理方法，任务合同表示要求或授权范围，测试源码表示预期；均不自动证明一次运行已完成。
- **未发现凭据：** 指当前可读记录中未找到足以闭合指定条件的材料，不代表全仓库或外部记录中不存在。
- **记录不可读取：** 指被引用但未提供正文的记录，不能从文件名、目录、公开 URL、当前展示、相似构图或通用发布授权推断内容及权利。
- 下文 SHA-256、尺寸和状态均为记录所载值或脚本规定的校验字段，不是本轮对二进制文件重新计算的结果。

## 一、扫描指南：`strat-2026-12-21-4c53b1be`

**页面：** `/guides/how-to-scan-old-photos`  
**判定：缺证暂停。**

### 1. 必要凭据逐项核对

| 必要条件 | 可读记录中的发现 | 判定 |
| --- | --- | --- |
| 同一实体旧照 | 现行西方旧照示例明确为虚构人物生成输入，未发现可将两份扫描绑定至同一纸质原件的档案条目或实体标识 | 未证实 |
| 两次独立扫描 | 已定位的配对为生成输入与修复输出、模拟退化或同一对文件的显示衍生版本；未发现两个独立采集事件及各自原始文件记录 | 未证实 |
| 同裁切对应关系 | 存在相同坐标的人脸裁切脚本，但来源为旧示例的 Before/After，不是两个扫描原件；无两次实扫到同一区域的坐标映射 | 未证实 |
| 采集记录 | 未发现可将同一原件、两次采集时间或记录编号、设备与设置、原始文件尺寸及哈希关联起来的记录 | 未发现凭据 |
| 展示依据 | 未发现覆盖该实体旧照、两份扫描及公开裁切展示的许可、公有领域依据或适用署名记录 | 未发现凭据 |

即便同一张图片能导出两个尺寸或两个同坐标裁切，也不能证明发生过两次独立扫描。单次采集后调整清晰度、压缩、缩放、模拟退化或修复，均不能满足此项。

### 2. 现有素材对应关系与排除依据

#### 已有整照示例：不是实扫对照

`assets/home-refresh/generation-correction.md` 记录首批四张生成图因模型别名回落而仅供审计，不进入权威示例清单。该文件同时说明后续权威记录单独保存在 `assets/home-refresh/gpt-image2/`。不能将早期请求标签当作实际来源证明。

以下三组均可通过该目录的 `manifest.json` 中 `rows[].id` 与同名 `<id>-generation.json`、`<id>-restoration.json` 对照。生成记录的 `prompt` 明确要求虚构成年人及合成 Before，`tool_response.success` 为真；描述扫描外观的提示词不是扫描采集记录。

| `id` | 整照修复 `request_id` | 输入 SHA-256 前 16 位 | 输出 SHA-256 前 16 位 | `public_base` |
| --- | --- | --- | --- | --- |
| `garden-family` | `01a246ab-c9a2-7540-bab9-0ec26f73f1fc` | `1179d1f0af60df52` | `f4aa8d74e3dc87ca` | `/assets/old-photo-western/garden-family/` |
| `wedding-couple` | `01a246ac-68c7-7be0-8454-57ae88e9d9c9` | `8d9871cf1904c123` | `4dff5b4f109dd8d2` | `/assets/old-photo-western/wedding-couple/` |
| `american-portrait` | `01a246ac-c86d-7b10-8044-f5239cca6646` | `595ac741862c19f3` | `fc38b20478880188` | `/assets/old-photo-western/american-portrait/` |

三行完整哈希见清单的 `input_sha256`、`output_sha256`。共同字段为 `source_model=fal-ai/gpt-image-2`、`model=fal-ai/image-apps-v2/photo-restoration`、`state=COMPLETED`、`synthetic_input=true`、`customer_photo=false`、`source_request_id=null`。输入为 1024×768，输出为 4096×3072。`parameters.remove_scratches=true`；仅 `american-portrait` 的 `fix_colors=true`。

- `scripts/generate-western-before.py` 定义三个虚构场景及生成步骤；`scripts/restore-western-examples.py` 将各生成结果用于整照修复，并分别从输入、输出生成 480/960 宽的展示版本。两档宽度是显示衍生，不是两次采集。
- `apps/web/src/lib/old-photo-demos.ts` 将三者映射为 `OLD_PHOTO_EXAMPLES`，使用 `old-photo-<id>` 和上述公开目录，明确披露合成输入与对应真实整照修复输出。
- `apps/web/src/components/ToolWorkspace.tsx` 在 `wholePhoto=true` 时选择该数组并使用 `old_photo`。`apps/web/src/pages/Scenario.tsx` 与 `apps/web/src/lib/scenario-content.ts` 中的 `exampleIndex` 将划痕页映射到 0（garden-family）、褪色页映射到 2（american-portrait）、婚照页映射到 1（wedding-couple）。这不是两次实扫的比较流程。
- `apps/web/tests/old-photo-example-authenticity.test.tsx` 的断言针对三组**合成输入与整照修复输出**的清单、哈希、公开版本及披露，并非实拍或扫描授权测试。

#### 其他候选

| 证据位置 | 能确认的事实 | 不能据此认定 |
| --- | --- | --- |
| `apps/web/public/assets/old-photo-pilot/` | 索引含 `dust`、`photo`、`recover` 与 `family`、`mono`、`picnic` 组合的九个目录，各有 Before/After 和 480/960 版本 | 未提供对应采集台账、处理回执、权利记录及完整渲染映射；不能凭目录名认定真实扫描或具体处理方法 |
| `apps/web/src/pages/Growth.tsx` | `/examples` 引用 `OldPhotoPreview` | 该组件正文不在本次可读材料中；无法核实其内部是否引用上述 pilot 文件及具体对应关系 |
| `assets/private-design/generated-test-images/README.md` | 灯塔及小屋测试输入明确为无人物合成图，属于私有测试范围 | 不能作为实体旧照或公开展示授权；也不能仅凭相似命名将私有小屋与公开 `examples/synthetic-cottage-v2/` 文件认定为同一字节来源 |
| `scripts/build_before_simulated_degraded.py` | 从既有 After 制作模拟退化 Before，详见第二节 | 不是扫描采集，不能用作重扫前后对照 |
| `scripts/build-face-detail-crops.py` | 对既有公开配对进行同坐标无损裁切 | 是衍生操作，不产生第二次采集 |

### 3. 当前页面及后续最小入口（仅供凭据通过后定位）

现有扫描指南由 `apps/web/src/lib/growth-content.ts` 的 `GROWTH_PAGES` 和 `apps/web/src/pages/Growth.tsx` 的扫描指南分支构成。该分支已有保护原件、分辨率表、母版及工作副本、手机反光与透视、修复后检查、备份和来源说明。它没有绑定符合本任务要求的两次扫描示例。`/guides` 分支已有区分无 AI 扫描与可选修复的英文内容，但不是本页实扫证据。

若未来同一组可核验记录完整满足本节五项条件，才可重新评估以下入口：

1. 保留英文内容与 `scan and restore old photos` 意图，自然覆盖 `no AI photo scanning`。页面关键部分必须依次为：`Quick answer: save an untouched scan without AI` → `Same print, same crop: rescan or keep it?` → `Stop at the master, or restore a copy`。
2. 第一部分说明可关闭自动增强并保留未经编辑的母版；第二部分只能展示有采集及许可依据的同一实体原件两次独立扫描的同区域；第三部分允许直接停止在母版。仅在确需修复时指向现有 `/#restore-photo` 整照修复入口，处理独立受支持副本，不要求上传母版。
3. `Growth.tsx` 的 `showSharedCtas`、页首链接和 `Start` 目前会向扫描指南提供通用修复入口。后续需核对该页的引导时机，不把扫描或存档说成必须修复，不影响其他页面及现有统计标识。
4. 复用 `apps/web/src/components/ScanWorkingCopyGuidance.tsx` 与 `apps/web/src/lib/product-facts.ts` 的边界：修复副本为 JPG、PNG 或 WebP，最大 20 MB；TIFF 可留作母版，不是上传格式。裁切旋转工具的 12 MP、每边 8,192 像素及裁切前检查限制与修复处理尺寸规则分开说明。保留 `/tools/crop-rotate-photo/` 现有链接及副本示例。
5. 样式定位：`apps/web/src/styles/archival.css` 的 `.growth-page`、`.growth-hero`、`.growth-copy`、`.growth-table`、`.growth-pair-grid` 和移动端规则。`apps/web/src/components/PhotoComparison.tsx` 当前固定使用合成输入、修复输出及 Before/After 语义，不可直接作为两次扫描的事实标签。
6. 回归入口：`apps/web/tests/scan-working-copy.test.tsx`、`apps/web/tests/growth-pages.test.tsx`、`scripts/growth-browser-smoke.mjs`。需要分别关注工作副本限制、原路由及 canonical、内容顺序、条件式引导和窄屏布局。现有测试不构成双扫描来源证明。

**解除暂停的判断标准：** 同一实体标识须能够追溯至两个独立扫描事件及其原始文件，两份展示图须分别有原图到相同区域的坐标或配准记录，并能核对展示许可范围及必要署名。上述链条目前未闭合，不安排素材替代或提前修改页面。

## 二、模糊人脸页：`strat-2026-12-21-844e0aa9`

**页面：** `/restore-blurry-face-photo`  
**判定：缺证暂停。**

### 1. 必要凭据逐项核对

| 必要条件 | 可读记录中的发现 | 判定 |
| --- | --- | --- |
| 实拍原图来源 | 当前 `portrait` 被工具明确标为合成人像；family、wedding 在示例页同样披露为合成且经过有意柔化。历史设计来源也不足以证明实拍 | 未证实 |
| 处理及公开展示授权 | 可读授权限于特定生成、修复试验或改版；未发现绑定某一实拍原图并覆盖原图、增强结果及眼部展示的有效权利依据 | 未发现凭据 |
| 本站同图人脸增强输出 | 有合成样例的处理流程记录及整照修复回执；未发现一份获准实拍原图与本站 Face Enhancer 成功任务的输入输出完整绑定 | 未证实 |
| 眼部对应关系 | 可定位现有三组人脸裁切的源码坐标，但其上游不是合格实拍配对；未发现合格原图及对应本站输出的眼部裁切映射与展示依据 | 未证实 |

人脸仍可辨认是引导试修的前提，不是来源或授权凭据。真实人脸增强输出不能以整照修复输出替代，也不能以相似场景的另一张照片拼成对照。

### 2. 历史来源、许可范围与处理方向

#### 已有溯源阻塞记录

`assets/home-refresh/face-portrait-provenance.md` 对应 `task_8845c8c6a1114e39b971` / `strat-2026-12-11-f11338fd`，记录此前对 `american-portrait`、`hero-restore-v2` 和 `examples/face-details` 的审查结果：未取得同时具备可核验出处、处理权、展示权与本站人像工具同图输出的真实旧人像。该历史记录还说明当时没有适用的获准隔离环境，已有预览不用于生成素材。

该文件是可读的历史阻塞依据，不是 12 月 16 日基准，也不能据此推定之后的环境状态或凭据增量。

#### Hero 历史任务

| 证据路径 | 可复核字段或约束 | 对本任务的含义 |
| --- | --- | --- |
| `control/tasks/12f-b-real-paired-hero-assets.md` | 2026-08-27 授权链为一次 ChatGPT 虚构人物生成与一次对应 CodeFormer 修复，禁止真实用户数据 | 标题中的 real 表示配对处理要求，不表示实拍人物 |
| `control/tasks/12f-b2-fal-restore-from-frozen-source.md` | 取代旧任务；冻结输入 1536×1024 RGB、1,683,128 字节，SHA-256 `dfe7bd34f2ad016748ac9f31914081d61b5a4dc879c7d9f917c5dd53db866624`；明确为已生成的虚构成年女性；只授权该输入的一次成功修复 | 要求产出 `before-chatgpt-blurry.png` 与 `after-fal-codeformer.png`，不是实拍授权或本站实拍任务回执 |
| `control/tasks/12f-g1-manual-audit-asset-gate.md` | 要求确认虚构成年人、构图及裁切一致、生成来源及一次修复；仅限定后续前端修复权限 | 是审计要求，不能当作已执行的通过记录，更不授权真实数据或公开增长用途 |
| `control/tasks/06-asset-r3-faithful-hero-pair-2026-08-21.md` | 来源为私有 Stitch Mobile 背景，512×279，SHA-256 `164926d9bef81143c45a099758d32e0daec7193084bc298100cba6a615bddc98`；规定 CodeFormer 试验 | 明确要求 `PRIVATE_DESIGN_ASSET`、`owner_override_not_licensed=true`、`NOT_PUBLIC_RELEASE_CLEARED`，不能认定有公开展示权 |
| `control/tasks/06-asset-r3b-deterministic-hero-pair-2026-08-21.md` | 相同来源哈希，规定仅确定性图像操作，禁止人脸修复网络及外部模型调用 | 不属于本站 Face Enhancer 输出；同样限定私有且未获公开许可 |

`control/home-refresh-contract.md` 明确区分首页 `old_photo` 与独立 Face Enhancer，并要求西方人物旧照示例使用虚构成年人。`control/home-refresh-release-authorization.md` 为站点改版及部署范围的授权，不是具体实拍照片的许可文件，也不改变上述私有素材限制。

#### 模拟退化与真实修复的区别

`scripts/build_before_simulated_degraded.py` 中 `SOURCE_FILENAME=after-fal-codeformer.png`，`OUTPUT_FILENAME=before-simulated-degraded.png`，规定的源 SHA-256 为 `cc0180e68ce9bd8f72ef9c35069f33e72aab4f878e5087f61f2d7d718687d08c`，源尺寸 1536×1024。实际 `PARAMS` 包含模糊半径 6、JPEG 质量 65、饱和度 0.8、对比度 0.85；脚本将结果登记为 `simulated_degradation_derivative`。

这里的方向是 **既有 After → 模拟 Before**，不能倒置为自然模糊原图 → 实际增强。脚本顶部说明与当前参数的部分细节不同，判断以源、目标、`PARAMS` 及处理函数为依据。没有可读证据将每个 `r9-*` 文件逐字节绑定至该模拟链或历史冻结 PNG，因此不把 `r9` 武断归为某一具体衍生版本；其当前合成披露已足以排除实拍资格。

### 3. 当前页面、示例及裁切映射

`apps/web/src/pages/Growth.tsx` 在模糊人脸路由渲染 `<ToolWorkspace/>`。`apps/web/src/components/ToolWorkspace.tsx` 默认选择 `RESTORATION_EXAMPLES[0]`，使用 `restorationType='face'` 和 `#restore-photo`，并将说明设为 `Synthetic portrait; actual corresponding face-enhancement output. Not a customer photo.`。这是工具类型和当前披露的直接证据，不是实拍任务回执。

`apps/web/src/lib/restoration-examples.ts` 定义以下三组，`scripts/build-face-detail-crops.py` 的 `PAIRS` 规定分别读取对应 `before-960.webp` 与 `after-960.webp`，在两侧应用相同坐标。下表为脚本映射，不代表本轮核验了实际像素。

| 示例 | 公开源前缀 | `crop_box`（左、上、右、下） | 输出尺寸 | 页面关系 |
| --- | --- | --- | --- | --- |
| `portrait` | `/assets/hero-restore-v2/r9-` | `(330,60,630,360)` | 300×300 | 当前人脸工具主示例；另在 `/examples` 展示细节 |
| `family` | `/assets/examples/family-20260923/` | `(300,35,520,255)` | 220×220 | `/examples` 合成家庭照示例及细节 |
| `wedding` | `/assets/examples/wedding-20260923/` | `(220,70,460,310)` | 240×240 | `/examples` 合成婚照示例及细节 |

输出映射为 `/assets/examples/face-details/<id>-before.webp` 和 `<id>-after.webp`。脚本使用同坐标无损裁切，不新增增强、锐化或缩放，规定的记录字段包括 `source`、`source_sha256`、`crop_box`、`dimensions`、`output`、`sha256`。它只能说明已有配对如何派生人脸局部，不能独立证明眼部区域的真实来源、许可、可辨认程度或处理真实性。

- `Growth.tsx` 的 `FaceDetails` 仅在 `/examples` 的示例循环中调用，替代文本明确区分 synthetic input 和 actual restoration output。`apps/web/tests/growth-pages.test.tsx` 明确期望当前模糊人脸页不包含 `/assets/examples/face-details/`。现有图库局部不能被视为该页已具备合格眼部对照。
- `apps/web/src/lib/growth-content.ts` 的 `/examples` 描述及 `ImageObject` 说明将这三组输入标作合成。`Growth.tsx` 的图库正文还说明 family 和 wedding 在修复前曾有意柔化。
- `scripts/growth-demo-assets.py` 为 20260922 的 family、wedding 定义虚构人物合成源及 CodeFormer 处理流程，输入最长边缩至 512，衍生 480/960 宽版本。脚本将候选保留为待审核的私有结果；不能从同名公开目录推出发布许可，也不能将它当成当前 20260923 版本的直接回执。
- `scripts/restorephoto-demo-model-20260923.py` 明确限定两组合成 CodeFormer 示例，规定从 `input.jpg` 到 `fal-output.png`，回执字段含 `request_id`、`model`、`parameters`、`input_sha256`、`status`、`output_sha256`。`scripts/restorephoto-demo-derivatives-20260923.py` 要求 `status=COMPLETED` 及输入输出哈希匹配，分别导出 960×540、480×270 的公开 WebP。它证明脚本设计的对应关系，不证明一次获准实拍照片的本站处理。
- 第一节所列 `american-portrait` 虽为人像构图，仍是合成输入及整照修复输出。其 `request_id` 和完整哈希不能挪作 `face` 模式凭据。

### 4. 当前不可读取的补充记录

下列路径来自已读任务或脚本中的引用，本次没有相应正文，未将其计为已核验结果，也不据此断言文件不存在：

| 被引用记录 | 无法进一步核实的内容 |
| --- | --- |
| `docs/design/hero-restore-v2-provenance.json` | 原始生成、规范化、修复及模拟衍生的完整哈希、请求和视觉审核链；不能据此补推 `r9` 版本的来源 |
| `docs/design/hero-r3-asset-ledger.json`、`docs/design/hero-r3b-asset-ledger.json` | 私有试验执行结果及输出身份；任务合同已明确限制公开使用 |
| `docs/design/growth-demo-20260922/{family,wedding}/receipt.json` | 20260922 候选对应的实际回执值 |
| `docs/design/growth-demo-20260923/{family,wedding}/receipt.json`、`docs/design/growth-demo-20260923/published-assets.json` | 20260923 两组处理及公开衍生文件的实值绑定 |
| `docs/design/face-detail-crops.json` | 每个裁切文件实际记录的源哈希、输出哈希及坐标 |

以上路径只用于解释证据边界。即使补全合成示例的运行回执，也不能将合成输入转为实拍或产生新的展示许可。

### 5. 后续最小入口（仅供凭据通过后定位）

如未来出现可核验的合格实拍配对，才可重新评估：

1. 内容与渲染入口为 `apps/web/src/lib/growth-content.ts`、`apps/web/src/pages/Growth.tsx` 的模糊人脸分支及 `apps/web/src/components/ToolWorkspace.tsx`。保持 `restore blurry face photo` 意图、现有英文内容和独立 `face` 工具。H1 后至多一句短提示；现有页首描述、工作区标题和引导段落应一并纳入首屏审查。
2. 320×568 及桌面首屏均须实际看见并能操作选图入口，不能以可见锚点或其他 CTA 代替输入。工具下依次为 `Quick answer: get a better source or try this face?` → `Compare the eyes in the original and the copy` → `When to retake, rescan or try face enhancement`。
3. 可复用现有关于原始文件优于截图、扫描优于低质翻拍、眼睛方向与形状、表情和身份变化的判断内容。只有原图中人脸仍可辨认时才引导通过本站 Face Enhancer 试修受支持的副本。强运动模糊、遮挡或信息不足应优先重拍、重扫或寻找更好来源，不承诺还原缺失事实。选图与确认处理保持分离。
4. `PhotoComparison.tsx` 的滑块支持指针和键盘，但现有图片替代文本固定为 synthetic input，`Growth.tsx` 的 `FaceDetails` 同样固定合成语义。未来实拍对照必须与获准来源及可见说明一致，不能直接继承合成标签或复用这些合成图片。
5. 样式入口为 `apps/web/src/styles/archival.css` 的 `.growth-hero`、`.tool-workspace`、`.tool-workspace-input`、`.tool-workspace-intro`、`.face-detail-pair`、`.upload-tool-picker` 及移动端规则；`apps/web/src/styles/app.css` 的 `.upload-tool`、窄屏内边距和固定 `.cookie-banner` 也会影响首屏。仅凭源码不能判定实际首屏通过。
6. `apps/web/tests/growth-pages.test.tsx` 可定位当前比较与详细建议的顺序及图库裁切隔离；`apps/web/tests/growth-comparison.test.tsx` 为首页滑块交互参考，`apps/web/tests/first-fold-cta.test.tsx` 主要覆盖首页，不等于本页首屏验收。`scripts/growth-browser-smoke.mjs` 覆盖两条目标路由和滑块，最小宽度为 360；`scripts/photo-first-fold-smoke.mjs` 包含 360×640、桌面及新访客/已保存偏好状态，但通用 CTA 检测不能替代本页实际选图控件的 320×568 可见性与遮挡检查。

**解除暂停的判断标准：** 同一实拍原图的出处、许可范围及必要署名，须能与本站 `face` 成功处理记录的输入哈希、输出哈希、任务标识和尺寸对应；原图及输出到展示版本、同一眼部区域的映射也须可核验。现有可读材料不能完成这一链条，不安排另行处理照片或替代示例。

## 三、共同边界与本轮交付性质

- 只记录证据与最低实施入口，不启动任一页面开发，也不重复提交站主请求。
- 不以生成、模拟退化、单次扫描衍生、整照修复或既有公开示例替代指定实拍证据。不下载、不生成、不裁切、不处理未经授权的照片。
- 保留原英文内容、本地化、路由、canonical、统计及同意机制、站主编辑和现有选图、确认、处理流程；不改价格、付费、升级或产品模式，不增加模型运行位置描述。
- 不改变现有发布目标。后续如有获准实施，预览仅使用指定 Cloudflare 预览，部署仍由 GitHub 合并触发；本轮不涉及预览、部署或线上验收。
- 本报告是两个暂停任务的发现记录，不是素材通过证明、页面完成证明或发布授权。只有各自全部必要凭据独立成立，才可重新判断对应页面是否进入实施。
