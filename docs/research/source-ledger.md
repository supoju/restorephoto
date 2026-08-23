# FPR-01 来源台账

- 检索日期：2026-08-16
- 检索时间基准：UTC
- 目标市场/语言：US / English
- 原则：搜索结果、厂商声明、可见 UI、社区内容、论文证据分层记录；未上传任何照片，未购买、注册、部署或公开发布。

## 证据分级

- A1：官方产品页/官方价格页的可见文字。可证明“厂商这样声明或这样展示 UI”，不能证明实际效果。
- A2：无需上传即可观察的产品 UI（上传控件、登录墙、文件限制、价格入口）。不能证明推理质量。
- B1：学术论文摘要或模型项目资料，证明技术问题存在，不替具体产品背书。
- B2：独立/社区页面或搜索摘要，作为用户痛点信号；未做样本代表性推断。
- C1：DDG Lite `kl=us-en` 的当日自然结果，用于 SERP 形态观察；不是 Google US。
- D：受阻或不可审计来源，只记录缺口，不用于结论。

## SERP 来源

| 层级 | 来源 | URL | 访问日期 | 用途与限制 |
|---|---|---|---|---|
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=face%20photo%20restorer&kl=us-en | 2026-08-16 | `face photo restorer` 原样查询 Top 10；DDG 会按域名去重，不能替代 Google US。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=restore%20old%20face%20photos&kl=us-en | 2026-08-16 | 相邻任务词 Top 10，独立记录。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=restore%20blurry%20face%20photo&kl=us-en | 2026-08-16 | 相邻任务词 Top 10，独立记录。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=old%20photo%20restorer&kl=us-en | 2026-08-16 | 宽品类词 Top 10，独立记录。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=AI%20face%20photo%20restoration&kl=us-en | 2026-08-16 | 相邻词 Top 10，独立记录。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=does%20AI%20photo%20restoration%20change%20faces&kl=us-en | 2026-08-16 | 身份漂移信息意图 Top 10。 |
| C1 | DuckDuckGo Lite US-English | https://lite.duckduckgo.com/lite/?q=identity%20preserving%20photo%20restoration&kl=us-en | 2026-08-16 | 混合学术/商业意图 Top 10。 |
| D | Google US 自动化检索 | https://www.google.com/search?q=%22face+photo+restorer%22&hl=en&gl=us&pws=0&num=10 | 2026-08-16 | 返回 Google `sorry`/captcha；未取得可审计 Top 10。不能把阻断解释为竞争弱。 |
| D | Bing US-English via r.jina.ai | https://r.jina.ai/https://www.bing.com/search?q=face%20photo%20restorer&setlang=en&cc=us&count=20 | 2026-08-16 | 上游连接 reset，未取得结果。 |

完整逐条结果见 `serp-ledger.csv`。

## 官方产品与价格来源

以下页面均在 2026-08-16 访问。多数通过 `r.jina.ai` reader proxy 读取渲染后的公开页面文字；因此只按 A1/A2 记录，不将营销文案当作实测能力。

| 层级 | 产品/来源 | URL | 证据用途 | 限制 |
|---|---|---|---|---|
| A1/A2 | restorephotos.io | https://www.restorephotos.io/ | 用户量/推荐语声明 | 未见模型、质量或身份基准。 |
| A2 | restorephotos.io restore | https://www.restorephotos.io/restore | Google 登录墙、免费一次声明 | 未登录、未上传。 |
| A1/A2 | NPGEN | https://npgen.com/tools/face-restoration | 文件限制、多人脸、免费/免账号、重建与 hallucination 文案 | 未上传；“Recover True Identity”与“hallucinate pores/iris”并存。 |
| A1 | EzRemove | https://ezremove.ai/photo-restoration/ | 修复、增强、着色、免登录/无水印声明 | 未实测。 |
| A1 | EzRemove Pricing | https://ezremove.ai/pricing/ | 免费额度、订阅和一次性 credits | 动态促销可能变化。 |
| A1/A2 | The Photo Restore | https://www.thephotorestore.com/restore | 四种修复工具、上传控件、登录入口 | FAQ 答案部分未在 reader 输出。 |
| A1 | The Photo Restore Pricing | https://www.thephotorestore.com/pricing | 年付与一次性 credits | 每个功能实际 credits 消耗未完整披露。 |
| A1/A2 | Imagy | https://imagy.app/ai-photo-restoration/ | 10 张批处理、face toggle、模型披露、文件限制、保留期声明 | Pro 价格未在本页获取；未上传。 |
| A1 | EzEnhancer | https://ezenhancer.ai/photo-restoration/ | 修复能力声明 | 未实测。 |
| A1 | EzEnhancer Pricing | https://ezenhancer.ai/pricing | 免费日额度和月订阅价格 | 每次修复 credits 消耗待查。 |
| A1/A2 | ImageHub | https://imagehub.ai/ai-photo-restoration/ | 无登录/无水印/单图流程和限制文案 | 页面出现 human verification；未上传。 |
| A1 | EditThisPic | https://editthispic.com/edit/restore | 免注册试用、损伤类型、保真提醒 | 未取得独立结果质量证据。 |
| A1/A2 | Restore Photo co | https://restorephoto.co/ai-face-restoration | 登录墙、多人脸、2x、2 credits/次、身份声明 | “保留身份”没有公开基准。 |
| A1 | Restore Photo co Pricing | https://restorephoto.co/pricing | 月费与 credits | 页面同时提及一次性包但未完整列出。 |
| A1 | Refini | https://refini.ai/ | 自然纹理、tiny-face、4x、免费试用 | 未取得身份指标或失败率。 |
| A1 | Refini Pricing | https://refini.ai/pricing | 一次性 credit packs、免费试用/HD 升级 | 促销与加赠会变化。 |
| A1/A2 | REVIVAL.photo | https://revival.photo/ | identity-preserving 声明、上传入口、免费预览、$7.49 下载 | 样例与评分均为第一方；未实测。 |
| A1 | RecolorLife | https://recolorlife.com/ | identity-preserving、删除、按张付费声明 | 未实测，隐私/质量声明未独立验证。 |
| A1 | RecolorLife Pricing | https://recolorlife.com/pricing | $2.99/3、$7.99/12、$19.99/35 credits | 动态价格，后续定价阶段需复核。 |

## 身份保真/用户痛点来源

| 层级 | 来源 | URL | 访问日期 | 可接受事实与限制 |
|---|---|---|---|---|
| B1 | Reference-Guided Identity Preserving Face Restoration | https://arxiv.org/abs/2505.21905 | 2026-08-16 | 摘要把身份保留称为 diffusion restoration 的“critical yet persistent challenge”。只证明技术挑战，不证明任何消费产品已解决。 |
| B1 | GFP-GAN project | https://xinntao.github.io/projects/gfpgan.html | 2026-08-16 | 搜索摘要明确讨论 realness/fidelity 平衡及前方法的身份保持困难；未在本任务做模型实测。 |
| B2 | Photomyne 教育页 | https://photomyne.com/articles/does-ai-photo-restoration-change-faces-1784706170_en | 2026-08-16 | 厂商教育内容承认预测缺失细节时可能改变小的面部特征；仍属第一方教育声明。 |
| B2 | Reddit r/estoration 讨论 | https://www.reddit.com/r/estoration/comments/11q2jg3/i_am_looking_to_get_a_better_restored_image_ive/ | 2026-08-16 | DDG 摘要出现“different photo”担忧；未验证整帖、样本量和代表性，仅作为痛点信号。 |
| C1 | “does AI photo restoration change faces” SERP | https://lite.duckduckgo.com/lite/?q=does%20AI%20photo%20restoration%20change%20faces&kl=us-en | 2026-08-16 | Top 10 中多篇专门讨论 face drift、hallucinated details、看起来不像本人，说明该问题具有独立信息检索形态；搜索量 UNKNOWN。 |

## 关键词指标来源与阻断

| 来源 | 尝试 | 结果 | 处理 |
|---|---|---|---|
| discoverkeywords.co API（已配置 key） | 自定义 seeds，缓存模式 | 返回 200 个与本项目无关的共享缓存词，目标词未出现，也无可审计 Volume/KD/CPC 字段 | 不使用。 |
| discoverkeywords.co API | 同一 seeds，`--no-cache` | HTTP 409 Conflict | Volume/KD/CPC 全部记 `UNKNOWN`。 |
| Google Trends | 未取得可审计导出 | 无可引用数值 | 不估计趋势量级；后续需人工或 API 复核。 |

## 不得越界推断

1. DDG Lite Top 10 不是 Google US Top 10。
2. 页面写“preserve identity”“high fidelity”“natural”不等于通过身份相似度测试。
3. 可见上传控件不等于匿名流程一定能完成；登录/付费墙可能在提交后出现。
4. Before/after、用户数、评分和推荐语若只有厂商页面，均是第一方声明。
5. 未上传测试图，因此本报告没有任何竞争者实际输出质量、时延、失败率或多人脸准确率结论。
