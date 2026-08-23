# FPR-01 → 苏引（suyy-arch）研究交接

- 项目：Face Photo Restorer
- 目标市场/语言：US / English
- Owner 决策：已决定建设，不得重开 build/no-build
- 首页冻结方向：`/` 承接 `face photo restorer`
- 证据日期：2026-08-16

## Accepted facts（可直接接收）

### 搜索意图与 SERP

1. DDG Lite `kl=us-en` 对原样查询 `face photo restorer` 返回 10/10 工具或产品落地页，属于 Do/工具型意图。
2. 当日 DDG Top 10 域名依次为：restorephotos.io、npgen.com、ezremove.ai、thephotorestore.com、imagy.app、ezenhancer.ai、imagehub.ai、editthispic.com、restorephoto.co、refini.ai。
3. Google 自动化检索被 captcha 阻断，Bing reader reset；因此 Google US 和 Bing US Top 10 均未验证。
4. `restore old face photos`、`restore blurry face photo` 与精确词各有 6/10 域名重叠；`AI face photo restoration` 与精确词有 5 个域名重叠。
5. `old photo restorer` 与精确词只重叠 3/10，并出现 BeFunky、Fotor、Picsart、VanceAI、PixelBin 等更宽品类参与者。
6. `does AI photo restoration change faces` 呈独立 Know/指南型 SERP；`identity preserving photo restoration` 呈论文、研究项目与少数商业产品混合 SERP。
7. 所有查询的 Volume/KD/CPC 均为 `UNKNOWN`；不得估算。

### 产品与竞争

1. 市场常见入口包括免费一次/每日额度、credits、一次性包与订阅。
2. 免登录不是无人覆盖的空白：NPGEN、ImageHub、EzRemove 等公开声称免登录；restorephotos.io 和 Restore Photo co 存在明确登录墙。
3. 常见基础能力包括：上传、前后对比、人脸增强、划痕/折痕/模糊/褪色处理、可选着色、高清下载/放大。
4. Imagy 公开提供 face toggle，并建议脸显得过于平滑或人工时关闭后重试；这是可控性证据，不是身份保真效果证明。
5. 本次未找到任何精确 Top-10 产品公开发布可审计的身份相似度 benchmark、统一测试集、失败率或同人参考测试。

### Identity preservation

1. arXiv 论文摘要把身份保持描述为 diffusion face restoration 的关键且持续挑战。
2. 专门查询 `does AI photo restoration change faces` 出现多篇 face drift/hallucination 内容。
3. Reddit 搜索摘要出现 AI 重建可能把结果变成“different photo”的用户担忧；该证据层级低，只能作为痛点信号。
4. 多个产品使用 `high fidelity`、`preserve identity`、`natural` 等词，但这些均是第一方声明。

## Hypotheses（可用于规划，但必须标假设）

1. 首页以“face-first、identity-risk-aware、可控重试”为核心，比再做一个一键 GFPGAN 壳更有产品区分度。
2. 身份风险指南可能承接独立 Know 意图并反向内链首页；需要模型红队数据后才能形成可信内容。
3. 多人脸逐脸选择/局部重试可能形成独立场景页价值；目前缺该 exact-query 的指标和 Top 10。
4. 宽词 `old photo restorer` 更适合整图修复能力成熟后的 P1 页面，而非第一阶段首页改词。

## Unknowns（不得补写为事实）

1. Google US 的实际 Top 10、广告、AI Overview、PAA、Featured Snippet。
2. 任一目标词的 US Volume、KD、CPC 与趋势数值。
3. 各竞品真实输出质量、身份相似度、失败率、多人脸一致性、时延和实际单位成本。
4. 竞品“免登录”是否能完成高清下载，还是在提交/下载阶段出现登录或付费墙。
5. `group photo face restoration`、`black and white photo restoration` 的真实搜索需求和 SERP。
6. 品牌名、正式域名、最终模型、价格、保留期、账户和支付方案。

## IA questions（苏引需要冻结）

1. 是否明确规定第一阶段所有近义 Do 词只由 `/` 承接，并把 `/ai-face-photo-restoration`、`/restore-old-face-photos` 列为禁止路由？建议：是。
2. `/restore-blurry-face-photo` 何时满足独立索引资格？建议闸门：专属去模糊配置 + 独特样例 + 独特 FAQ + 与首页不同的结果说明；否则仅做首页场景锚点。
3. 身份风险内容是先放首页 FAQ/限制块，还是建立 `/guides/does-ai-photo-restoration-change-faces`？建议：无模型红队数据前先放首页；有真实失败/边界证据后再建指南。
4. `/old-photo-restorer` 的 index 闸门是什么？建议：整图划痕/折痕/褪色/着色/打印输出能力真实上线后才 index。
5. `/group-photo-face-restoration` 是否等待逐脸选择、漏检状态、局部重试和多人一致性 benchmark 后再进入 P1？建议：是。
6. `identity-preserving photo restoration` 是否作为独立 landing page？建议：当前不做；先作为产品原则、方法/证据块和未来指南主题。
7. 如何确保 P0/P1 页面拥有不同输入条件、功能配置、样例、FAQ、Schema 和内链，避免变量替换型薄页？

## 建议 IA 优先级

- P0：`/` — `face photo restorer`，承接近义 Do 词。
- P0 支持块：首页 identity preservation/limitations/FAQ，不单独抢 Do 词。
- P0/P1（有红队证据后）：`/guides/does-ai-photo-restoration-change-faces`，Know 意图。
- P1（整图能力后）：`/old-photo-restorer`。
- P1（多人脸可控后）：`/group-photo-face-restoration`。
- P1/P2（风格控制后）：`/black-and-white-photo-restoration`。
- 暂不做：`/ai-face-photo-restoration`、`/restore-old-face-photos`、无独特功能的 `/restore-blurry-face-photo`、`/identity-preserving-photo-restoration`。

## 必读文件

1. `/home/projects/face-photo-restorer/docs/research/research-evidence-report.md`
2. `/home/projects/face-photo-restorer/docs/research/serp-ledger.csv`
3. `/home/projects/face-photo-restorer/docs/research/competitor-capability-ledger.csv`
4. `/home/projects/face-photo-restorer/docs/research/source-ledger.md`
5. `/home/projects/face-photo-restorer/docs/control/source-implementation-brief.md`

## 下一阶段建议

- 建议由苏引基于以上 accepted facts 冻结首页唯一主意图、禁止同义路由、P1 页面 index 闸门与内链关系。
- Google US Top 10 和 Volume/KD/CPC 仍需后续人工/正式 API 补证，但不得因此改写已接受的 DDG 观察为 Google 事实。
- 完成 IA 后，再由苏策把身份漂移、模型红队、多人脸和失败处理转成 PRD 验收合同。

## 风险假设

- P0：把第一方 `preserve identity` 文案写成已证明能力。
- P0：在同一 Do 意图上创建多个索引工具页，造成首页蚕食。
- P1：用 DDG 排名替代 Google US 复核。
- P1：无独特产品能力时提前建立宽词/场景页。
- P2：把社区单帖外推为用户总体比例。

[DONE]
