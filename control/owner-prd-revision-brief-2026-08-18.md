# Owner PRD 返修任务（2026-08-18）

## 目标
基于 `docs/prd/prd-v7.md` 的有效产品内容，重写一份供 Owner 再次审核的中文、自包含 PRD：

- 输出：`docs/prd/prd-owner-review.md`
- 这是完整重写，不是 delta/勘误/附录。
- 文件正文不得出现“上一版/旧版/v1-v7 保留/取代/本版修复/修改记录/曾经错误/审计历史”等版本沿革噪声。
- 不删除任何历史文件，但正文不讨论历史。
- 删除重复段落、内部修复叙事、冗长自检史；保留真正影响产品、设计、开发、QA、Owner 决策的内容。

## Owner 明确反馈，必须全部吸收

### 1. 埋点设计 vs 分析/验证指标
必须明确二者不是一个意思，但互相依赖：
- 埋点设计 = 如何采集：事件名、触发时机、客户端/服务端来源、属性、禁止属性、去重/幂等、身份/匿名规则、渠道归因、验收方法。
- 分析/验证指标 = 如何计算和判断：漏斗公式、成功率、耗时、成本、复访、付费意愿假设验证。

新增可直接开发的“分析与埋点合同”，至少包括：
- 事件字典：landing_view、upload_started、upload_validated、upload_rejected、moderation_passed、moderation_rejected、face_detection_succeeded、generation_started、generation_succeeded、generation_failed、preview_viewed、compare_interacted、download_clicked/download_completed、pricing_viewed、checkout_started、purchase_completed、delete_requested/delete_completed。
- 每个事件写：触发、客户端/服务端、关键允许属性、禁止字段、去重键或关联 ID。
- 禁止上传图片、图片 URL、原文件名、面部 embedding、自由文本、精确 IP 到 Analytics。
- 渠道归因不得关闭：至少保留 privacy-safe 的外部来源域名/origin 与 UTM 粗粒度字段，删除 path/query/search term/credentials，区分 Organic/Referral/Social/Direct。
- 写漏斗公式及与产品假设的对应关系；数字目标上线后基于真实基线冻结，不编造。
- 埋点在前端/后端实现之前冻结最小事件合同；实现阶段接入；QA 阶段验证真实 payload 和去重。

### 2. NSFW / 违法内容方法
明确采用分层、fail-closed，不把单一模型当法律裁判：
1. 上传前权利确认与 Terms 禁止项。
2. MIME/magic bytes/size/pixel/malware 基础校验。
3. 图片进入 fal 推理前，服务端调用 OpenAI `omni-moderation-latest` 做第一层图片审核；官方文档称 moderation endpoint 免费，支持文本和图片（图片最大 20MB）。
4. ChatGPT Plus 不包含 API；需独立 OpenAI API 项目和 API key。不得写成“用 Plus 账号额度”。
5. OpenAI 图片审核覆盖有限；尤其不能把它声称为完整的未成年人/CSAM/违法识别。命中 sexual、violence/graphic、自残等类别，或审核不可用/超时，默认不送 fal、不生成、不扣费；对边界情况按保守策略拒绝或进入受限人工复核（不得在普通客服界面暴露图片）。
6. 违法内容无法由模型完全自动判定。补充 abuse report/takedown、重复滥用封禁、速率限制、最小审计元数据、合法执法请求流程。除非法律要求，不保留被拒原图；不得把敏感内容发到 Analytics。
7. 可把 fal `fal-ai/imageutils/nsfw` 作为后续第二信号/降级候选，但不是 P0 必需，也不能替代 OpenAI审核与法律流程。

权威来源：
- https://platform.openai.com/docs/guides/moderation （`omni-moderation-latest`；moderation endpoint free；images up to 20MB）
- https://help.openai.com/en/articles/6950777-what-is-chatgpt-plus （Plus $20/月；API usage separate and billed independently）
- https://docs.fal.ai/serverless/tutorials/text-to-video-model （示例使用 `fal-ai/imageutils/nsfw`）

### 3. 模型冻结为 fal.ai 的 `fal-ai/codeformer`
Owner 已明确选择使用 `fal-ai/codeformer`，因此 PRD 不得继续把“最终模型未知”写成需要 Owner 再选；应写：
- P0 执行候选/技术选型：fal Model API，endpoint `fal-ai/codeformer`。
- 只允许服务端代理调用；`FAL_KEY` 不得进入浏览器。
- 使用 queue/webhook 或队列轮询；状态映射到产品状态机。
- 公开参数：`fidelity` 默认 0.5、`upscale_factor` 默认 2、`aligned`、`only_center_face`、`face_upscale`、`seed`；产品的 Faithful/Balanced/Creative 映射仍必须经 benchmark 冻结，不要擅自把参数值等同营销档位。
- 当前官方价格：USD 0.0021/megapixel。官方页同时写约 476 个标准 512×512 restoration / $1；成本模型仍要以 fal pricing API/账单实测确认“计费按输入还是输出分辨率、是否有最小 1MP、失败/重试是否计费”。
- 成本公式：billable_MP × $0.0021 + 存储/队列/审核/失败重试成本。若按 2x 输出像素估算：512输入→1024输出约$0.002202；1024输入→2048输出约$0.008808；2048输入→4096输出约$0.035232。必须标为“假设按输出像素，无最低计费”的敏感性估算，不冒充账单事实。
- fal 模型页只写“License: Check model page for current terms”；fal ToS 要求合法且不侵权；上游 CodeFormer 仓库许可存在非商业限制。fal 托管/收费本身不自动证明我们已获得底层模型商业权。上线付费前仍由 04B 获取 fal/权利方书面澄清或替换模型；私有 benchmark 可单独授权。

权威来源：
- https://fal.ai/models/fal-ai/codeformer
- https://fal.ai/models/fal-ai/codeformer/api
- https://fal.ai/docs/documentation/model-apis/pricing
- https://fal.ai/terms.html

### 4. SEO 文件与 index 解释必须修正
不得再写“`robots.txt`、`sitemap.xml`、`llms.txt` 永远 noindex”。正确表述：
- 它们是机器可读资源，不是要参与搜索结果排名的 HTML 内容页，因此不应与 HTML 页 `index/noindex` 混在一列。
- 从预览/第一阶段部署起就应返回 HTTP 200、可抓取、内容正确。
- `robots.txt` 指示抓取；`sitemap.xml` 只列允许公开索引的 canonical URL；`llms.txt` 提供 AI crawler 可读说明（不保证被搜索引擎采用）。
- 临时预览域：所有 HTML 页面 noindex，sitemap 可为空或不列预览 URL，canonical 指向未来正式域/按发布合同处理，禁止向 GSC 提交。
- 正式域：只有在 Product/Compliance/SEO/QA GO + Owner Release Gate 明确 `index=true` 后，解除允许公开页面的 noindex，生成正式 canonical/sitemap/robots，并提交 GSC/Bing。私有账户/API/历史页继续 noindex/鉴权。
- “放开 index”指允许搜索引擎把合格 HTML 页面收录并展示，不是让 robots/sitemap/llms 自己去排名。

### 5. “禁止同义 / 薄页 / 营销 landing 路由”用白话解释
必须保留规则，但解释清楚：
- 不要为了多个近义关键词复制多张几乎相同的页面；例如 `/face-restorer`、`/face-photo-restore`、`/restore-old-face-photos` 若只是换标题和关键词，用户任务和工具能力相同，会造成关键词蚕食、重复/低价值内容和维护负担。
- P0 由 `/` 承接同一“修复人脸照片”的 Do 意图，近义词自然覆盖在正文/FAQ。
- 只有当新页面有独立用户任务、真实不同能力、独特示例/证据和独立搜索意图，并通过 SEO Gate，才可创建并开放索引。

### 6. 关键决策清单分层
明确不是所有决策现在都要 Owner 指示：
- 现在只需 Owner 审核 PRD 方向/范围，并决定是否启动 04A 定价与 04B 合规安全。
- 专业团队先起草、Owner 后确认：保留期、价格/credits/退款、moderation 阈值、支付/Analytics/技术栈、模型商业许可处置。
- 每次必须 Owner 显式确认：域名购买、付费/API预算、真实用户图片生产处理、生产部署、DNS、开启 index、真实支付、外部发布。
- 已明确、不再询问：P0 使用 `fal-ai/codeformer` 作为执行候选；但商业上线许可仍是合规 Gate，不要求 Owner 重新选模型。

## 质量要求
- 中文、自包含、可开发；目标市场 US/English 可保留。
- 保留 ICP/JTBD、用户旅程、P0/P1/P2/NOT-DO、页面/状态矩阵、数据与安全合同、NFR、视觉 brief、风险、里程碑、验收与 Owner 决策。
- 可显著缩短：不要写历史修复清单、旧版本名、取代关系、重复的 Gate 解释、数十行版本自检。
- 不删除权威旧文件。
- 不启动定价、合规、文案、设计、开发、API 调用、benchmark、部署或索引。

## 交付与验证
- 写入 `docs/prd/prd-owner-review.md`。
- 输出一个轻量验证报告 `docs/prd/prd-owner-review-validation.md`，检查上述 6 组反馈全部出现，且正文没有版本沿革噪声。
- 运行现有 `validate_prd.py`（如其只接受特定命名，可复制到临时路径或写明兼容限制）并做文本负向检查。
- 任务最后以 `[DONE]` 或 `[BLOCKED]` 收口。