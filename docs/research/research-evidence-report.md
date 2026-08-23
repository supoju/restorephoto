# Face Photo Restorer 研究证据报告

- 阶段：01-research
- 项目状态：Owner 已决定建设；本报告不重新讨论 build/no-build
- 目标市场/语言：US / English
- 核心查询：`face photo restorer`
- 观察日期：2026-08-16
- 证据边界：公开 SERP、公开产品页、公开价格页、论文/社区线索；未注册、未购买、未上传任何真实或测试照片

## 1. 执行结论

1. `face photo restorer` 在当日 DDG Lite US-English 原样查询中呈现明确的 **Do/工具型意图**：Top 10 全部是可上传照片的工具或产品落地页，没有定义页、新闻页或纯教程页占位。
2. 该 SERP 不是空白：restorephotos.io 以精确词标题居首，其余为 NPGEN、EzRemove、The Photo Restore、Imagy、EzEnhancer、ImageHub、EditThisPic、Restore Photo co、Refini。竞争形态以垂直工具和多工具 AI 图片站为主，而非 Wikipedia/媒体内容。
3. 首页继续承接 `face photo restorer` 符合已冻结方向。`restore old face photos`、`restore blurry face photo`、`AI face photo restoration` 与精确词结果域名重叠 5–6 个，说明它们与首页任务高度相近；第一阶段不应各建一个同质工具页。
4. “修清楚但不像本人”是值得进入产品质量闸门的真实问题：论文称身份保持是持续技术挑战；独立信息 SERP 出现多篇 face drift/hallucination 内容；社区摘要出现“变成另一张照片”的担忧。
5. 竞争者已经广泛使用 `high fidelity`、`preserve identity`、`natural` 等词，但在本次公开证据中，**没有一个精确 Top-10 产品公开提供可审计的身份相似度基准、同人参考对照、失败率或模型间统一测试集**。因此 identity preservation 可作为产品方向，但上线前不能作为已证明效果宣称。
6. Volume、KD、CPC 均为 `UNKNOWN`。已配置关键词 API 的缓存返回与目标词无关；绕过缓存返回 HTTP 409。没有可审计数值，故不估算。

## 2. 方法与证据等级

### 2.1 SERP

- Google US 自动化检索返回 `sorry`/captcha，Google Top 10 未取得。
- Bing US-English reader proxy 连接 reset，Bing Top 10 未取得。
- 按 fallback protocol 使用 DDG Lite，参数 `kl=us-en`，分别采集每个查询的 Top 10。
- 所有查询独立记录在 `serp-ledger.csv`，没有把不同查询拼成一个 Top 10。
- DDG 会进行域名去重，其排序不能被称为 Google 排名，也不能单独证明“低竞争”。

### 2.2 竞品

- `OFFICIAL_CLAIM`：公开产品/价格页的第一方说法。
- `OBSERVED_UI`：无需上传即可看到的登录墙、上传控件、文件限制和价格入口。
- 未执行图片处理，因此没有 `OBSERVED_OUTPUT_QUALITY` 记录。
- 所有能力、价格和摩擦证据见 `competitor-capability-ledger.csv`。

## 3. 精确查询：`face photo restorer`

### 3.1 当日 DDG Lite US-English Top 10

| 排名 | 结果 | 页面形态 | 关键入口观察 |
|---:|---|---|---|
| 1 | restorephotos.io | 单用途 face photo restorer | Google 登录后免费一次 |
| 2 | NPGEN Face Restoration | 单用途人脸修复工具 | 上传控件；称免费且无需账户 |
| 3 | EzRemove Photo Restoration | 多工具站内修复页 | 称免注册/无水印；同时有 credits 体系 |
| 4 | The Photo Restore | 垂直修复套件 | 上传控件；四个修复选项；登录入口 |
| 5 | Imagy Photo Restoration | 多工具站内批处理页 | 最多 10 张；face toggle；免费日 credits |
| 6 | EzEnhancer | 多工具站内修复页 | 免费日额度 + 订阅 |
| 7 | ImageHub | 多工具站内单图页 | 称无需登录；出现 human verification |
| 8 | EditThisPic | 通用 AI 编辑器的 restore route | 称免费试用、无需注册 |
| 9 | Restore Photo co | 垂直照片修复页 | 开始前要求登录；2 credits/次 |
| 10 | Refini | 人像增强/老照片修复产品 | 免费试用；高清下载升级 |

### 3.2 SERP 组成判断

- 工具/产品落地页：10/10。
- 精确词标题匹配最强：restorephotos.io；其余多数使用 `AI Face Restoration` 或 `AI Photo Restoration` 近义表达。
- 站点形态：单用途工具、垂直照片修复套件、多工具 AI 图片站三类并存。
- 商业化形态：免费一次/每日额度、credits、按次包、订阅混合存在。
- 进入摩擦：既有免登录路线，也有强制登录路线；低摩擦并非行业空白，但仍是基础竞争要求。
- SERP 缺口不是“没人做”，而是“多数页面以一键增强和营销承诺为主，缺少可审计的身份保真证据与用户可控性”。

### 3.3 不能从本次 SERP 推断的事项

- Google US 的实际 Top 10、AI Overview、广告和 Featured Snippet 状态。
- 任何域名的真实流量、反链、Domain Rating 或转化率。
- 这些站点实际输出是否比 GFPGAN 壳更好。

## 4. 竞品产品形态、能力、价格与摩擦

### 4.1 代表产品摘要

#### restorephotos.io

- 第一方声明：869,000+ 用户及多条推荐语。
- 可见入口：`/restore` 要求先用 Google 登录；免费恢复一张。
- 证据缺口：未见公开模型、身份相似度、多人脸、局部重试或保留期限基准。
- 产品启示：精确词心智强，但登录墙给“免登录先看结果”留下对比空间。

#### NPGEN

- 第一方声明：划痕/折痕修复、自动着色、模糊修正、一个或多个人脸、免费无需账号。
- 关键矛盾：一边写 `Recover True Identity`，一边明确说模型会参考大量高分辨率人脸来 **hallucinate** 皮肤毛孔和虹膜细节。
- 产品启示：必须把“生成合理细节”与“恢复真实身份细节”分开表述；不能用清晰度掩盖身份不确定性。

#### Imagy

- 第一方声明：最多 10 张、逐图预览和缩放、ZIP 下载、face enhancement toggle、划痕开关、着色、2x。
- 模型透明度：免费使用 Real-ESRGAN + GFPGAN，Pro 使用 SeedVR2。
- 风险处理：明确提示如果脸过于平滑或略显人工，可关闭 face toggle 重试。
- 产品启示：这是本次证据中较实质的“可控性”设计，但仍不是身份保真证明；MVP 至少应有强度/关闭/重试路径。

#### Restore Photo co

- 第一方声明：所有人脸同时增强、2x、无水印、30–60 秒、身份和表情保持。
- 摩擦/价格：开始前必须登录；一次 face restoration 消耗 2 credits；公开月费档为 $1/2 credits、$5/15、$14/50。
- 证据缺口：没有公开身份测试集、相似度指标、失败样例或保留期限数值。

#### Refini

- 第一方声明：真实皮肤纹理、tiny-face 重建、最高 4x/4K、老照片划痕和着色；免费试用，高清下载升级。
- 价格：一次性 packs 为 $9.99、$19.99、$39.99，credits 永不过期（促销加赠会变）。
- 证据缺口：公开文案强调 natural texture，不等同于本人身份一致；未见 identity benchmark。

#### REVIVAL.photo 与 RecolorLife（相邻 `identity preserving` SERP）

- 两者直接以 identity-preserving/“without changing who they are” 定位。
- REVIVAL：免费预览、数字下载 $7.49。
- RecolorLife：按张付费，无订阅；$2.99/3、$7.99/12、$19.99/35 credits；声称 48 小时删除。
- 判断：说明“身份保真”已经成为可商业化表达，不是无人使用的概念；但本次只见第一方样例和声明，未见可复核基准。

### 4.2 市场 table stakes

公开页面反复出现的基础项：

1. 上传 JPG/PNG/WebP；
2. 一键处理和前后对比；
3. 免费试用或每日额度；
4. 人脸增强 + 整图修复；
5. 划痕、折痕、模糊、褪色处理；
6. 可选着色；
7. 高清下载/放大；
8. 隐私和自动删除声明；
9. 移动浏览器可用的低门槛流程。

这些是最低竞争线，不应被包装成独家差异化。

### 4.3 仍有证据支持的产品缺口

1. **身份证据缺口**：公开 identity-similarity 分数、同一人物跨照片参考、不同模型统一测试和失败案例。
2. **可控性缺口**：Faithful/Balanced/Creative、face-only、局部人脸重试、多人脸逐脸选择、候选结果对比。
3. **失败诚实度缺口**：明确标记“细节是推断的”、严重缺损时 abstain/fail-closed，而非总是输出“成功”。
4. **结果审查缺口**：局部放大、面部区域差异、原图/结果切换、可撤销某个人脸增强。
5. **隐私可验证缺口**：具体保留期、主动删除、第三方处理映射，而不只是 `secure/private`。

## 5. 相邻查询与页面优先级

### 5.1 SERP 重叠（按域名）

- `restore old face photos` 与精确词重叠 6/10。
- `restore blurry face photo` 与精确词重叠 6/10。
- `AI face photo restoration` 与精确词重叠 5 个精确词域名（该 SERP 共 9 个唯一域名）。
- `old photo restorer` 与精确词仅重叠 3/10，且出现 BeFunky、Fotor、Picsart、VanceAI、PixelBin 等更宽品类竞争者。
- `does AI photo restoration change faces` 与精确词只重叠 1 个域名，主要是解释/评测内容。
- `identity preserving photo restoration` 与精确词没有域名重叠，SERP 混合论文、研究项目和少数商业产品。

### 5.2 推荐优先级（不改变首页已冻结决策）

#### P0：首页 `/`

- Primary：`face photo restorer`。
- Secondary 仅自然覆盖：`face photo restore`、`restore face photo`、`restore old face photos`、`restore blurry face photo`、`AI face photo restoration`。
- 页面任务：上传并修复老照片中的脸；公开限制和身份风险；支持可控重试。
- 原因：相邻 Do 查询 SERP 高重叠，拆页会制造同意图竞争。

#### P0：身份风险解释内容（可先作为首页区块，后续独立指南）

- 候选：`/guides/does-ai-photo-restoration-change-faces`。
- 意图：Know，不与首页 Do 意图相同。
- 证据：该查询形成独立内容 SERP；论文与社区线索支持问题存在。
- 上线前条件：必须引用实际模型红队、展示会改变身份的失败例，并写清不可法证使用；若没有实测数据，先保留首页 FAQ/限制块，不发布空泛指南。

#### P1：`/old-photo-restorer`

- 意图：宽整图修复，不只人脸。
- SERP：与精确词重叠低，且有 Fotor/Picsart/BeFunky 等大产品。
- 独特价值要求：划痕/折痕、褪色、整图去噪、可选着色、打印输出；不能只是首页换标题。
- 结论：等待整图能力真实可用后再建，不提前让首页打宽词。

#### P1：`/group-photo-face-restoration`

- 搜索量和 Top 10 尚未审计，故为产品驱动假设。
- 独特价值要求：多人脸检测、逐脸选择、局部重试、漏检状态和多人一致性测试。
- 若 MVP 无逐脸控制，不应建立索引页或承诺“每张脸都修复”。

#### P1/P2：`/black-and-white-photo-restoration`

- 必须支持“保留黑白”与“自然着色”明确选择，并有不同示例/FAQ。
- 若产品默认自动着色且不可关闭，不可用该页面承诺风格保留。

#### 暂不独立建页

- `/ai-face-photo-restoration`：与首页同义，蚕食风险高。
- `/restore-old-face-photos`：与首页同一 Do 任务，Top 10 高重叠。
- `/restore-blurry-face-photo`：第一阶段先作为首页场景和锚点；只有存在专属去模糊配置、测试样例和独立 FAQ 后再评估独立页。
- `/identity-preserving-photo-restoration`：当前 SERP 混合学术和商业，Volume/KD/CPC 未知；更适合作为产品原则、证据页或方法说明，不宜先做精确词落地页。

## 6. 首页关键词蚕食风险

高风险组合：

1. 首页 `face photo restorer` vs `/ai-face-photo-restoration`；
2. 首页 vs `/restore-old-face-photos`；
3. 首页 vs 没有独特功能的 `/restore-blurry-face-photo`；
4. 首页 identity-preserving 区块 vs 只复述营销词的 `/identity-preserving-photo-restoration`。

规避规则：

- 一个 Do 意图只保留一个主工具入口；第一阶段就是 `/`。
- 场景页必须有独立输入条件、功能配置、样例、FAQ 和结果说明。
- Know 意图指南必须回答风险/方法/限制，不复制首页销售文案。
- 宽词页只有整图能力可用后才 index。
- 首页 canonical 自引用；不要建立同义 slug 再 canonical 回首页来制造薄页。

## 7. Identity preservation：痛点与竞争应对

### 7.1 可接受事实

- 论文公开摘要称身份保持是 diffusion-based face restoration 的关键且持续挑战。
- `does AI photo restoration change faces` 的当日 DDG Top 10 主要是专门解释 face drift、hallucinated details 和“看起来不像本人”的内容。
- Reddit 搜索摘要中出现“AI-recreated version”可能让结果变成“different photo”的担忧。
- NPGEN 自己公开承认会 hallucinate 毛孔和虹膜；Imagy 承认脸可能过于平滑/略显人工，并建议关闭人脸增强重试。

### 7.2 判断

- 这是 **真实且与购买/信任相关的用户风险**，足以进入 P0 产品、文案和 benchmark。
- 但现有证据不能量化痛点人群比例，也不能证明 `identity preserving photo restoration` 有多大搜索量。
- 应把“身份保真”先落成 **测试标准 + 用户控制 + 限制披露**，再决定营销强度。

### 7.3 竞争者是否实质解决

- 实质 UX 缓解：Imagy 的 face toggle/off-and-retry；部分产品提供 before/after、preview、zoom。
- 有能力声明但无公开验证：NPGEN、Restore Photo co、Refini、REVIVAL、RecolorLife。
- 本次未找到：公开身份相似度阈值、同人参考照片模式、不同模型统一基准、按脸局部撤销/重试的完整证据。
- 结论：竞争者已认识到问题，但公开证据不足以证明其“实质解决”。下游不得把营销词当已验证能力。

## 8. 页面与产品机会分桶

> 本分桶用于排序，不重新讨论 Owner 已冻结的建设决定。

### 值得做（当前阶段）

1. 首页 `/` 继续承接 `face photo restorer` 及高度重叠的近义 Do 词。
2. 把 identity preservation 落为产品合同：保真优先模式、可见限制、before/after、局部检查、重试/关闭增强、严重缺损时不伪装成功。
3. 建立统一模型红队和身份相似度/幻觉/多人脸基准，作为后续 PRD 验收与文案证据。
4. 首页先加入“Will AI change the person’s identity?” FAQ 和限制块，但只写可由模型测试与实现支持的内容。

### 可观察（证据或能力满足后排期）

1. `/guides/does-ai-photo-restoration-change-faces`：有独立 Know 意图；等待真实红队失败样例与引用后发布。
2. `/old-photo-restorer`：等待整图划痕、折痕、褪色、着色和打印输出能力成熟。
3. `/group-photo-face-restoration`：等待独立关键词证据，以及逐脸选择/局部重试/多人一致性测试。
4. `/black-and-white-photo-restoration`：等待“保留黑白/自然着色”真实可控且有独特样例。

### 不值得做（第一阶段）

1. `/ai-face-photo-restoration`、`/restore-old-face-photos`：与首页同义，蚕食风险高。
2. 没有专属配置和样例的 `/restore-blurry-face-photo`：只会成为换标题薄页。
3. `/identity-preserving-photo-restoration` 精确词 landing page：当前意图混合、指标未知，且产品尚无公开可审计 benchmark。
4. 只复制 GFPGAN 上传壳、用 `perfect/true identity/100% accurate` 等无证据承诺的方案。

### 给 PRD 的最小输入

1. 默认体验应优先免登录预览，但需根据真实推理成本冻结；竞品同时存在免登录和登录墙两种路线。
2. P0 必须定义身份漂移、虚假细节、多人脸漏检/串脸、过度平滑、失败/超时的状态和用户可选动作。
3. 模型验收必须统一输入、输出尺寸和相近参数，记录 identity similarity、清晰度、hallucination、多人脸一致性、背景破坏、时延、成本和失败率。
4. 不得提前冻结“身份保持已实现”；阈值必须由合法测试集的实测数据决定。
5. 竞品价格仅作为市场形态输入，不作为本项目定价；本项目价格等待单位经济数据。

## 9. 指标表

| 关键词 | Volume | KD | CPC | 当日可接受结论 |
|---|---:|---:|---:|---|
| face photo restorer | UNKNOWN | UNKNOWN | UNKNOWN | DDG US-English 为纯工具型 Top 10；Google US 未复核 |
| restore old face photos | UNKNOWN | UNKNOWN | UNKNOWN | 与首页精确词域名重叠 6/10 |
| restore blurry face photo | UNKNOWN | UNKNOWN | UNKNOWN | 与首页精确词域名重叠 6/10 |
| AI face photo restoration | UNKNOWN | UNKNOWN | UNKNOWN | 与首页意图高度相近 |
| old photo restorer | UNKNOWN | UNKNOWN | UNKNOWN | 更宽、更强品牌参与；适合后续独立能力页 |
| does AI photo restoration change faces | UNKNOWN | UNKNOWN | UNKNOWN | 独立 Know 意图；身份痛点内容机会 |
| identity preserving photo restoration | UNKNOWN | UNKNOWN | UNKNOWN | 学术/商业混合；不宜据此推断交易量 |

API 尝试和失败记录见 `source-ledger.md`。

## 10. 给苏引与苏策的证据边界

### 苏引不得假设

1. DDG 排名等于 Google US 排名。
2. 相邻词各自需要独立工具页。
3. `identity preserving photo restoration` 是已验证高量交易词。
4. 首页可同时主攻 `old photo restorer` 等宽词。
5. 仅换标题/示例即可避免页面蚕食。

### 苏策不得假设

1. 任一竞品真的保持身份，只因页面写了 `high fidelity` 或 `preserve identity`。
2. GFPGAN/CodeFormer/SeedVR2 任一模型已满足本项目质量门槛。
3. 多人脸“自动检测”意味着逐脸可控、不会漏脸或串脸。
4. `secure`/`auto-delete` 文案已证明实际数据流和删除级联。
5. 免费额度、保留期、时延和价格可以照抄竞品。

## 11. 待补证据与下一步

P0 待补：

1. 人工登录浏览器或正式 SERP API 复核 Google US 原样查询 Top 10、广告、AI Overview、PAA 和 SERP features。
2. 用可审计关键词工具取得 US Volume/KD/CPC；未取得前保持 UNKNOWN。
3. 使用合法 20+ 测试图，对 GFPGAN、CodeFormer、SeedVR2/当前替代 API 统一测试，包含 identity similarity、清晰度、hallucination、多人脸、背景、时延、成本、失败率。
4. 对最接近产品（至少 restorephotos.io、Imagy、Restore Photo co、REVIVAL/RecolorLife）执行统一无真实用户数据的真机红队；本报告没有实测输出。

P1 待补：

1. `group photo face restoration`、`black and white photo restoration` 的独立 exact-query Top 10 与指标。
2. 竞品真实 credits 消耗、免费流程末端是否登录/付费、删除操作是否可见。
3. 身份痛点的定性访谈或社区样本编码，避免把少量帖子外推为总体比例。

## 12. 交付物与验收自检

- `research-evidence-report.md`：本报告。
- `serp-ledger.csv`：7 个查询、每个独立 Top 10，共 70 条；含引擎、地区、日期和摘要。
- `competitor-capability-ledger.csv`：厂商声明、可见 UI、论文和社区信号分级记录。
- `source-ledger.md`：来源层级、URL、日期、阻断与限制。
- `handoff-to-suyy-arch.md`：只含 accepted facts、hypotheses、unknowns 和 IA questions。

自检：

- [x] 未重开 Owner build/no-build 决策。
- [x] 查询和引擎分开记录；未混合 Top 10。
- [x] 未编造 Volume/KD/CPC。
- [x] 第一方声明与 UI 观察分开。
- [x] 所有关键来源带 URL 和访问日期。
- [x] 未上传照片、注册、购买、部署、改 DNS、索引或外部发布。
- [x] 明确写出 Google US、真实模型效果和指标缺口。

[DONE]
