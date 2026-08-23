# Face Photo Restorer — PRD（中文，自包含，可开发；首页 IA + 页面矩阵自包含）

- project_slug：`face-photo-restorer`
- 阶段：03-prd（Owner G1 候选输入；待 Owner 显式确认方向 / 范围 + 是否启动 04A 定价 + 04B 合规）
- 角色：苏策 / `suyy-pm`
- 目标市场 / 语言：US / English
- 站点类型：AI 图片修复工具站（face-first、family-photo legacy）
- 上游 Gate：`docs/gates/seo-ia-gate-accepted.md`（`DONE_ACCEPTED`）
- 状态：等待 Owner G1 显式确认；不进入实现、定价、合规、文案、设计、API、部署；不调度任何下游。

> 本 PRD 严格继承上游 SEO / IA Gate 与立项简报（`docs/control/source-implementation-brief.md`）。所有事实陈述必须回溯到上游证据；没有证据则按 §3 证据状态账本标记 `FACT` / `HYPOTHESIS` / `UNKNOWN` / `REJECTED`，不得编造。本文档不发起域名购买、DNS、模型 / API 实际调用、真实用户照片处理、生产部署、支付、索引、公开发布。

---

## 1. 一句话定位

```text
{Brand} 是一个以"身份保真"为首要产品原则的 AI 人脸照片修复工具，
帮助普通用户修复父母、祖父母与家族老照片中模糊、褪色、受损的人脸，
让结果更清晰，同时尽可能保留本人身份特征，并对 AI 可能"合理编造"
的细节保持透明披露。
```

- 差异化锚点：身份保真 + 用户可控（Faithful / Balanced / Creative 三档强度、人脸范围选择、逐脸重试、失败关门）。
- NOT-DO：法证级身份还原、`100% accurate` 宣称、换脸、虚构头像、综合 PS 编辑器、首期程序化 SEO 薄页（详见 §5.5）。

---

## 2. 站点类型与首页角色

### 2.1 站点类型与第一阶段路由

- 站点类型：**单核心工具站**（一个 Do 意图 = 一个强 indexable 页）。
- 第一阶段 indexable HTML 入口：`/`（首页 + 核心工具）。
- 附属 indexable HTML 页：`/pricing`、`/privacy`、`/terms`、`/refund`、`/contact`、`/about`；`/faq` 仅在内容与首页 FAQ 块显著不同时才可索引。
- 永远 noindex 的私有端点：`/account`、`/history`、`/api/*`（鉴权 + noindex）。
- 机器可读资源：`/robots.txt`、`/sitemap.xml`、`/llms.txt` 是**机器可读资源**，**不是** HTML 内容页；用 HTTP 200 + 内容正确表达 "可被合法抓取"，**不**写 `noindex`，**不**进入 HTML 页的 `index/noindex` 列。
- 第二阶段 / 禁止同义薄页：见 `docs/seo/route-contract.csv`，本 PRD 不授权开放。

### 2.2 首页阻塞 + 机器资源 vs HTML index 白话

`/` **不是**无阻塞：上线 `/` 必须排队满足 `PREREQUISITES_BEFORE_RELEASE_OF_ROOT`（详见 §13 / §16）。`index/noindex` 开关**只**对 HTML 内容页有意义；机器可读资源用 HTTP 200 表达可抓取，**不**用 `noindex`。临时预览域 HTML 页面 noindex，sitemap 可空或不列预览 URL，canonical 指未来正式域；正式域只有 Owner Release Gate 明确 `index=true` 才公开索引并提交 GSC / Bing。私有账户 / API / 历史页继续 noindex + 鉴权。

> **禁止同义薄页白话**：不为多个近义关键词复制几乎相同的页面（`/face-restorer`、`/face-photo-restore`、`/restore-old-face-photos` 等）；P0 由 `/` 承接同一 Do 意图，近义词由正文 / FAQ 自然覆盖；新建独立页必须过 SEO Gate（独立用户任务、独立能力、独特证据、独立搜索意图）。

---

## 3. 证据状态账本 + 当前规则

每项断言显式标 `FACT` / `HYPOTHESIS` / `UNKNOWN` / `REJECTED`。`FACT` 必有 `source/path`；`UNKNOWN` 不可作架构决策；`HYPOTHESIS` 必有 validator + Owner 放行；`REJECTED` 记否决原因。

| 断言 ID | 类型 | 证据来源 | 决定方 |
|---|---|---|---|
| `EVID-001` `face photo restorer` US SERP 10/10 工具落地页 | `FACT` | `research-evidence-report.md` §3.1 + `serp-ledger.csv` | 苏引 SEO Gate 已接受 |
| `EVID-004` 5 个相邻查询与精确词 5–6/10 域名重叠 | `FACT` | `research-evidence-report.md` §5.1 | 苏引 SEO Gate 已接受 |
| `EVID-016` 阶段 2 路由 6 条 gated | `FACT` | `route-contract.csv` 行 13–18, 27 | 苏引 SEO Gate 已接受 |
| `EVID-005` 身份保持是真实用户痛点 | `HYPOTHESIS` | `research-evidence-report.md` §7.1–7.2 | 用户痛点验证 = 后续私有实验 + 行为证据 + 定价漏斗；**不**由 benchmark / FAQ / 指南页独立证明 |
| `EVID-015` 默认档营销强度 "designed to prioritize identity; AI may add plausible details" | `HYPOTHESIS` | `seo-ia-strategy.md` §5.2 | 模型红队阈值 + 苏笔 Copy Freeze 共同验证 |
| `EVID-002/003` Top-10 / KD / CPC / 身份相似度基准 | `UNKNOWN` | `research-evidence-report.md` §2.1 / §4.2 | Owner 放行真实 API + 苏策 benchmark 后可补 |
| `EVID-006` 单张 1–10 USD 付费区间 | `REJECTED` | — | 价格仅市场形态输入，具体由苏账 04A 测算 |
| `EVID-007..009` 分享拉动转化 / 批量 pack / 高 LTV | `REJECTED` | — | 单元经济 / ICP / 经济假设，由苏账 04A 测算 |
| `EVID-018` 把 "身份保真" 与 benchmark 红队 / 合规 / 文案冻结 单独一项视为完全互证 | `REJECTED`（EVID-018 = REJECTED） | — | 验证职责 split（§4.2）；三者**不**互相承担；用户付费意愿 / 商业效果必须后续私有实验 + 定价漏斗证据 |

**当前规则**：benchmark §4 协议 = `fixed-seed quality ×1 + reliability ×3`；`seed_control=UNAVAILABLE` 显式表达。唯一样本硬下限 `unique_sample_count_min = 23`（类目下限是策划准则不是数学证明，**禁止**"类别下限之和 = 23"或"max 类目下限 = 23"式论断）。验证职责 split：技术 identity drift / control claims = benchmark；lawful / claim boundary = 合规 + Copy Freeze；user demand / willingness-to-pay = 后续私有实验 + 定价漏斗（**不**可由 benchmark + Copy + 合规单独证明）。benchmark 入口 = BA1 + 04A + 04B + 法律样本清单 + 许可证 gate + 预算边界；**不**要求 OD-37（真实用户照片）。命名：benchmark 执行授权 = `BA1`（独立闸门），**不**称 "G2"；标准 G2 = Owner Design/Implementation Gate。

---

## 4. 价值主张与文案合同

### 4.1 价值主张 / 首屏 / FAQ

```text
Value Prop (EVID-015): Restore clarity without losing identity.
Title:    Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
H1:       Restore Old Face Photos with AI
Meta:     Restore blurry, faded, or damaged faces in old family photos with
          identity-preserving AI. Preview online and compare before and after.
定义句:    {Brand} is an AI face photo restorer for blurry, faded, and damaged
          faces in old family photos. Improves clarity while prioritizing identity.
```

**首屏 13 块**：Hero+Upload；Before/After（仅 `EVID-005/015` 通过 + 合法样本）；What is Know 块；How it works（3 步）；Identity preservation + 三档（默认 Faithful）；使用场景；多人脸 / 黑白功能预告（不背离 noindex 闸门）；隐私与自动删除；使用限制（"AI may add plausible details…"）；FAQ；Pricing CTA；AI-citable Key Facts；Footer + 法律页。

**FAQ 必答 10 题**：(1) What is a face photo restorer? (2) How does AI restore old faces? (3) Will AI change identity? (4) Multiple faces? (5) B&W without colorizing? (6) Free to try? (7) How long are uploaded photos stored? (8) Used to train? (9) What if face too blurry/damaged? (10) What formats/sizes? 每条答案必须能在实现中找到真实代码或合同出处；不得提前承诺未实现的隐私 / 价格 / 功能。

**营销强度限制**：`EVID-005/015` 未到位前，`identity preserving` / `high fidelity` / `natural` 类词必须配安全帽 "designed to prioritize / AI may add plausible details"。

### 4.2 验证职责 split

| 验证问题 | 负责路径 | 不可承担路径 |
|---|---|---|
| 技术身份漂移 / control claims | benchmark §5.1 + §5.3 + §8 | compliance / copy |
| lawful / claim boundary | 合规（苏盾 04B）+ Copy Freeze（苏笔） | benchmark |
| user demand / willingness-to-pay | 后续私有实验 + 定价漏斗（苏账 + Owner G3） | benchmark / copy / compliance |
| 失败关门 / 状态机 | benchmark §7 + 后端 Data Contract + 端到端 QA | 单一路径不能完成 |

---

## 5. MVP / P0 / P1 / NOT-DO

### 5.1 P0（上线必须）

| 域 | 能力 | 验收 |
|---|---|---|
| 上传 | JPG/JPEG/PNG/WEBP + 尺寸 / 大小 / 隐私前置 | AC-P0-UPLOAD-FORMATS / SERVER-VALIDATION |
| 校验 | 服务端 MIME + magic bytes + 大小 + 像素 四重 | 拦截所有类型伪装；上传成功率进埋点 |
| 检测 | 自动检测多脸；失败明确 | 失败 → `no_face_detected` |
| 处理 | AI 人脸修复（默认 Faithful） | 红队通过门槛（§10 + benchmark） |
| 进度 | 上传 / 排队 / 处理中 / 成功 / 失败 / 超时 | 状态机 §6 |
| 对比 | 原图 / 修复图滑杆 + 局部放大 | 移动端可用 |
| 下载 | 高清下载；签名 URL 短时有效 | §6、§10 |
| 删除 | 级联：原图 + 生成图 + 缩略 + 缓存 + DB 引用 | 级联删除测试 |
| 隐私 | 上传前提示；图片保留时间公开；`/privacy` `/terms` `/refund` 200 | 漏斗事件不含图片 URL / 内容 / 敏感字段 |
| 移动端 | 上传 / 对比 / 下载走通 | 桌面 + 移动双截图 |
| SEO | `/` Title/H1/canonical/OG/Twitter/schema；FAQ 块；机器资源 HTTP 200 | SEO 端到端 |
| 分析 | 漏斗事件见 §8；图片内容不上 Analytics | 客户端 + 服务端双向校验 |

### 5.2 首次体验（P0）

```text
首页 → 免登录上传 → 生成一次低分辨率预览 → 前后对比 → 高清下载 / 更多次数 / 批量时再注册或购买
```

强制登录的前置条件：仅当苏账 04A 完成 unit economics + Owner 显式放行才允许在看到结果前强制登录；Owner 未授权前按 "免登录 + 低分辨率预览 + 高清下载付费" 默认路径。

### 5.3 P1（核心差异化，红队通过后开启）

Faithful / Balanced / Creative 三档（默认 Faithful）；`/old-photo-restorer`（phase2 / P1，整图 scratch / crease / fade 最小必需能力）；仅修人脸 / 修复整图切换；多人脸逐脸选择 + 单脸局部重试；同图 2–3 候选；黑白保留 / 自然着色显式开关；处理前弹窗 "AI may add plausible details"。

### 5.4 P2（扩展）

批量家庭相册 / 高分辨率打印输出 / 专业队列 + API / 人工复核 / 高级修复增购 / 大批量高分辨率 scratch-crease 可选扩展（最小必需 scratch / crease 已在 P1）。

### 5.5 NOT-DO（首期禁止）

| 类别 | 禁止项 | 理由 |
|---|---|---|
| 产品 | 法证级身份还原、`100% accurate`、`perfect restoration` | 身份保持仍是持续挑战 |
| 产品 | 换脸、虚构人物 / 头像生成、综合 PS 编辑器 | ICP / 合规偏离 |
| SEO | 第一阶段批量制造程序化近义 Do 页；首页硬打宽词 | `route-contract.csv` forbidden |
| 商业 | 默认强制月订阅；内定单价 / 批量 pack / LTV | 长尾量级未证 |
| 合规 | 强制登录前不显示结果（除非苏账豁免 + Owner 放行） | §5.2 |
| 营销 | `100% free` / `unlimited` / `always free` / `perfect restoration` | 苏笔 Copy Freeze 闸门禁 |
| 数据 | 图片 URL / 原文件名 / 人脸特征进 Analytics | §8 隐私禁 |
| 许可 | CodeFormer / GFPGAN 标 `commercial_use = 是`；FFHQ 标 "已批准商业样本" | §10 |
| 验证 | 把"用户付费意愿"与 benchmark + Copy + 合规混为一谈；OD-37 作 benchmark 入口 | §4.2 |
| 命名 | 把 benchmark 执行授权称为 "G2" | 标准 G2 = Owner Design/Implementation Gate |

---

## 6. 用户流程与状态机

### 6.1 关键任务流（KJF）

- **KJF-1 免费预览（主路径）**：`landing_view` → `upload_started` → `upload_validated`（MIME/magic/size/pixel）→ `face_detection_started` → `face_detection_succeeded` / `no_face_detected`（UI 引导重传）→ `generation_started` → `succeeded` / `failed` / `timed_out` → `comparison_interacted` → `download_clicked`（低分辨率水印或付费后无水印）。
- **KJF-2 付费下载 HD（P1 触发，本 PRD 仅冻结接口不冻结价格）**：KJF-1 成功 → `signup_started`（optional）→ `signup_completed` → `pricing_viewed` → `checkout_started` → `purchase_completed` → `download_clicked(HD)`。
- **KJF-3 删除**：`delete_requested`（来自 `/contact` 或 `/account`）→ `delete_verified` → `delete_completed`（原图 / 生成 / 缩略 / 缓存 / DB 引用全清）。

### 6.2 Job 状态机

```text
created → upload_validated → queued → processing
 → succeeded | failed | timed_out | rejected
 → downloaded → deleted | expired
```

扣费规则：`created` / `upload_validated` / `queued` / `processing` 不扣费；`succeeded` 仅在 `downloaded` 时按合同扣费；`failed` / `timed_out` 不扣费（可重试 1 次，`OD-23`）；`rejected` 不扣费 + 审计；`deleted` 退还未消耗 credits（如合同允许）；`expired` 不返还。已扣费但失败的阈值与通知模板由苏账 + 苏盾在 G1 后冻结。

**Phase2 Gate 硬顺序**：`BA1`（benchmark 授权）→ `04A accepted` + `04B accepted`（并行）→ `03A benchmark 阈值冻结` → `05 Copy Freeze` → `06 Visual Source` → `G2 Design/Implementation` → `07 API/Data Contract` → `08 实现` → `09 Triple Gate` → `10 独立 QA` → `G3 Release` → `11 部署 / 索引 / 复盘`。

---

## 7. 上传 / 删除 / 隐私（P0）

上传控件前端显示：最大尺寸（像素 + MB）、支持格式、隐私 / 删除简短提示。服务端校验顺序：magic bytes → MIME → 文件大小 → 像素尺寸 → 人脸检测可行性；任一失败 → `rejected`。文件名随机化（UUIDv4 等不可逆命名，**不**用用户原文件名）。存储默认私有桶；对外仅签名 URL（TTL 由 Data Contract 冻结，建议 ≤ 15 分钟）。删除级联：原图 + 生成图（含候选）+ 缩略图 + 缓存 + DB 引用 + 分析事件中 `image_url` 字段 → 全清；操作写 `AuditEvent`。保留期默认值 `UNKNOWN_PENDING_OWNER`（OD-06 / OD-07）；PRD 文本冻结为 "Retention period is published on /privacy and enforced by automated deletion"。训练用途：`/privacy` 明确 "不使用用户上传照片训练我们的模型"；未来需要必须 Owner 二次确认 + DPA 更新 + UI 重新提示。

---

## 8. 埋点设计与分析 / 验证指标

埋点 = 如何采集；分析 / 验证指标 = 如何计算与判断。两者互相依赖但**不**等价。

### 8.1 事件字典（埋点合同）

**事件集合（20）**：`landing_view` / `upload_started` / `upload_validated` / `upload_rejected` / `moderation_passed` / `moderation_rejected` / `face_detection_succeeded` / `face_detection_failed` / `generation_started` / `generation_succeeded` / `generation_failed` / `preview_viewed` / `compare_interacted` / `download_clicked` / `download_completed` / `pricing_viewed` / `checkout_started` / `purchase_completed` / `delete_requested` / `delete_completed`。

**允许属性**：`page_path` / `referrer_host` / `utm_source|medium|campaign`（粗粒度，**不**含 `utm_term|content`）/ `session_id` / `device_class` / `file_size_bucket` / `file_format` / `pixel_bucket` / `client_upload_id` / `asset_id`（不可逆 UUID）/ `validated_*` / `upload_rejected.reason` / `moderation_endpoint` / `moderation_latency_ms` / `moderation_categories_flagged`（类目名 + 布尔值，**非**分数；可进入受限安全审计的最小类目 / 布尔，**不**进入 Analytics） / `moderation_rejected.reason|route` / `moderation_call_id` / `face_count` / `face_count_bucket` / `model_version` / `model_id`（`fal-ai/codeformer`）/ `fidelity` / `upscale_factor` / `intensity_tier` / `latency_ms` / `billable_mp` / `cost_usd_cents` / `generation_failed.reason` / `retry_count` / `has_compare_slider` / `interaction_count_bucket` / `zoom_used` / `download.tier` / `credits_required` / `signed_url_ttl_seconds` / `signed_url_id` / `price_tier_id` / `currency` / `credits_amount` / `order_id` / `credits_granted` / `payment_provider` / `deletion_request_id` / `delete.scope` / `delete_completed.cascade_targets`。

**禁止字段（跨所有事件）**：原图 / 原图 URL / 原图 base64 / 原图缩略图；人脸坐标 / embedding / 关键点；审核命中的具体分数（仅保留类目名 + 布尔值）；用户原文件名 / 相机 EXIF / 精确 IP；可被反向识别特定个人的指纹；signed URL 本身（只记 `signed_url_id`）。

**去重 / 关联 ID**：`session_id` / `client_upload_id+reason` / `asset_id+moderation_call_id` / `asset_id+detection_call_id` / `job_id` / `job_id+retry_count` / `job_id+session_id` / `job_id+signed_url_id` / `session_id+price_tier_id` / `order_id` / `deletion_request_id`。

### 8.2 渠道归因（privacy-safe）

**渠道归因（privacy-safe 外部来源）**：至少保留 origin + UTM 粗粒度（**不**含 `utm_term|content`）。删除 `pathname` 中 query / search / credentials。删除 referrer 中凭证 / token / 私有 query。仅区分 Organic / Referral / Social / Direct。

### 8.3 漏斗公式

`landing_to_upload = upload_started / landing_view`；`upload_success_rate = upload_validated / upload_started`；`moderation_pass_rate = moderation_passed / (moderation_passed + moderation_rejected)`；`face_detect_success_rate = face_detection_succeeded / upload_validated`；`generation_success_rate = generation_succeeded / generation_started`；`p50/p95_latency`；`cost_per_job_usd = sum(cost_usd_cents) / generation_succeeded / 100`；`compare_interaction_rate = compare_interacted / preview_viewed`；`preview_to_paid = download_completed(tier=hd_full) / preview_viewed`；`signup_conversion_rate = signup_completed / landing_view`；`paid_conversion_rate = purchase_completed / pricing_viewed`；`refund_rate = refund_completed / purchase_completed`；`revisit_7d/30d`；`willingness_to_pay_validation` 必须后续私有实验 + 定价漏斗（**不**可由 benchmark + Copy + 合规单独证明）。**目标值上线后基于真实基线冻结，不编造**。

### 8.4 SEO 观察词

`face photo restorer` / `face photo restore` / `restore face photo` / `restore old face photos` / `restore blurry face photo` / `AI face photo restoration`。宽词只作趋势 / 扩张信号，**不**作首页成败唯一标准。

---

## 9. NSFW / 违法内容（fail-closed，分层）

明确采用分层、fail-closed，**不**把单一模型当法律裁判。任何一项失效 → 默认不放行 fal、不生成、不扣费。

1. **上传前权利确认**：UI 弹窗 "你拥有上传和处理照片的权利" + 链接 `/terms` 禁止项；勾选后才能上传。
2. **基础校验**：服务端 magic bytes → MIME → 文件大小 → 像素尺寸 → 简易 malware 校验；任一失败 → `rejected`。
3. **第一层图像审核**：图片进入 fal 推理**之前**，服务端调用 OpenAI `omni-moderation-latest` moderation endpoint 做图像审核。OpenAI 官方文档称 moderation endpoint 免费、支持文本与图像（图像最大 20MB）。该层负责 sexual / violence / graphic / self-harm 等主要类目初筛。
4. **OpenAI API 独立**：ChatGPT Plus（$20/月）**不**包含 API；必须独立 OpenAI API 项目和 API key。**不**得用 "Plus 账号额度" 调用 moderation endpoint。
5. **覆盖范围限制**：OpenAI 图像审核覆盖**有限**类目，**不**应声称为完整的未成年人 / CSAM / 违法识别。命中 sexual / violence / graphic / self-harm 等类目，或审核不可用 / 超时，默认**不**送 fal、不生成、不扣费；边界按 §9.1 守策略进入受限人工复核。
6. **辅助与法律流程**：违法内容无法由模型完全自动判定。补充：abuse report / takedown 通道（`/contact` 显式可见）；重复滥用封禁（按 IP + 设备 + 行为聚类，由苏盾 04B 起草阈值）；速率限制（每 IP / 每设备 / 每时段，由苏盾 04B 起草阈值）；最小审计元数据（审核调用 id、时间、类目命中布尔值，**不**含原图 / 内容）；合法执法请求流程（苏盾 04B 起草 + Owner 二次确认）。
7. **fal `fal-ai/imageutils/nsfw`（可选辅助）**：可作 fal 推理完成后的第二信号 / 降级候选，**不**是 P0 必需，**不**能替代 OpenAI 审核与法律流程。
8. **被拒原图**：除非法律要求，不保留被拒原图；**不**得把任何敏感内容（包括审核命中类目名）发到 Analytics（命中具体 category / score 不进 Analytics；可进入受限安全审计的最小类目 / 布尔，二者区分清楚）。

### 9.1 守策略与受限人工复核

边界情况（类目命中但分数接近阈值、模型超时、审核版本过期）按"保守拒绝或受限人工复核"处理；人工复核在受限内部后台进行，**不**得在普通客服界面暴露原图。复核记录必须含审核调用 id、时间、复核结论（pass/reject）、复核员不可逆 id；原图复核窗口结束后必须清理。普通客服界面与 `/contact` 表单**不**接受敏感图片上传；删除请求走独立渠道（鉴权 + 一次性 token）。

### 9.2 不进入审核 / 不进入分析字段清单

原图 / 原图 URL / 原图 base64 / 原图缩略图；人脸坐标 / embedding / 关键点；审核命中具体分数（仅保留类目名 + 布尔值）；用户原文件名 / 相机 EXIF / 精确 IP；可反向识别特定个人的指纹。

---

## 10. 模型 / API 合同（已选 = `fal-ai/codeformer`）

Owner 已明确选择 `fal-ai/codeformer` 作为执行候选；本节冻结使用合同。

### 10.1 调用形态

- **P0 执行候选 / 技术选型**：fal Model API，endpoint `fal-ai/codeformer`。
- **仅允许服务端代理调用**；`FAL_KEY` 不得进入浏览器或客户端 bundle。
- 使用 fal queue / webhook 或客户端轮询；状态映射 §6.2 产品状态机。
- 网络异常 / 推理超时 / 429 / 5xx 按 §6.2 状态机；最多重试 1 次（`OD-23`）。

### 10.2 公开参数

| 参数 | 含义 | 默认 | 用户可见档位 |
|---|---|---|---|
| `fidelity` | 0–1，权衡"清晰度 vs 身份保持" | `0.5`（fal 官方默认） | UI 三档（faithful / balanced / creative）→ 与参数值映射 **PENDING_BENCHMARK**；**禁止**在 PRD 阶段假设 `faithful ~0.7 / balanced ~0.5 / creative ~0.3` 等映射值 |
| `upscale_factor` | 输出分辨率倍数 | `2` | UI 三档 `1x` / `2x` / `4x`（`4x` 仅 P2） |
| `aligned` | 是否对齐人脸 | `true` | 默认开，不暴露 |
| `only_center_face` | 仅处理画面正中一张脸 | `false` | 多脸场景默认 false，逐脸选择时按用户选择 |
| `face_upscale` | 是否对检测到的人脸执行额外放大（默认 true） | `true` | UI 开关 |
| `seed` | 随机种子（固定可复现） | 随机 | 仅 debug |

### 10.3 成本公式（敏感性估算，假设按输出像素）

- 当前 fal 官方定价：**USD 0.0021 / megapixel**；同页还写 "约 476 张标准 512×512 restoration / $1"。
- 公式：`cost_usd = billable_MP × 0.0021 + storage + queue + moderation + failed_retry_cost`。
- 按 2x 输出像素的**敏感性估算**（**非**账单实测）：512×512 → 1024×1024 ≈ **$0.002202 / 张**；1024×1024 → 2048×2048 ≈ **$0.008808 / 张**；2048×2048 → 4096×4096 ≈ **$0.035232 / 张**。
- 文档标注："**假设按输出像素、无最低计费**的敏感性估算，**不**冒充账单事实"。真实单价由苏账 04A 用 fal 实际账单 / pricing API 冻结。

### 10.4 许可证与商业使用（fail-closed）

- fal `fal-ai/codeformer` 模型页面只写 "License: Check model page for current terms"；fal ToS 要求合法且不侵权。
- 上游 CodeFormer（`sczhou/CodeFormer`）仓库 LICENSE 明示 "non-commercial use only; commercial use requires contacting contributors"。**不得**把 `fal-ai/codeformer` 自动声称为已可商业使用。
- fal 托管 / 收费**本身不**自动证明本项目已获得底层模型商业权利。
- **上线付费前**：必须由苏盾 04B 取得 fal / 权利方书面澄清，或切换到许可证允许商业用途的模型（C3 / C4 商用 API 在 Owner 授权后接入；C5 自研 / 微调在 C1–C4 不达标时启用）。
- 私有 benchmark 可单独授权（**不**构成公开商业使用授权）。

### 10.5 推理失败的回退

- 模型返回 reject / 低质量：进入 `failed` 状态（不扣费），UI 提示降低 `upscale_factor`、切换 `intensity_tier`、或换图重试。
- 服务端超时 / 5xx：进入 `timed_out`，最多重试 1 次（`OD-23`），仍失败 → `failed`。
- moderation 命中：根本不到 fal；按 §9 处理。

---

## 11. Schema / NFR

- **Schema（首页候选，苏笔 Copy Freeze 复核）**：`Organization` / `WebSite` / `WebPage` / `SoftwareApplication` 或 `WebApplication` / `FAQPage`（仅标记可见 FAQ）/ `BreadcrumbList`（root）。**禁止**编造 `aggregateRating` / `review count` / `price` / `user count`。
- **性能 NFR**：LCP < 2.5s，CLS < 0.1，INP < 200ms；首屏文本不依赖复杂客户端 JS；Before/After 压缩并指定 width/height；非关键图 lazy-load；移动端完成上传 → 对比 → 下载全流程。
- **无障碍 NFR**：上传控件键盘可达 + 标签可见；对比滑杆键盘左右切换；Before/After 提供 alt；颜色对比度 WCAG AA；错误提示不仅靠颜色。

---

## 12. 安全与后端合同占位（后端 07 冻结 Data Contract）

API Key 仅在服务端 secrets；前端不暴露。R2 / 对象存储桶默认私有。Signed URL TTL 短时（≤ 15 分钟）。MIME + magic bytes + size + pixel 四重校验。上传 / 生成 / 下载 / 删除四接口均 rate-limit。日志不记 signed URL / 图片内容 / 用户身份敏感字段。私有任务页面鉴权 + noindex。失败队列、超时、重复扣费、幂等键必须有明确处理（阈值由后端合同冻结）。

建议数据对象（仅形状）：`User` / `RestorationJob` / `UploadedAsset` / `GeneratedAsset` / `CreditTransaction` / `Payment` / `DeletionRequest` / `AuditEvent`。

---

## 13. 关键决策清单（分层）

### 13.1 Owner G1 必答（3 项）

| ID | 项 | Owner 必须确认 |
|---|---|---|
| G1-1 | PRD 方向与范围 | 批准 / 拒绝 / 要求修改 |
| G1-2 | 启动 04A 定价分析 | 是 / 否 / 暂缓 |
| G1-3 | 启动 04B 合规 / 安全分析 | 是 / 否 / 暂缓 |

G1 通过后并行启动范围**仅限** 04A + 04B。

### 13.2 专业团队先起草，Owner 后确认（FUTURE_NOT_BLOCKING_G1）

| 类别 | 默认 / 项 | 起草方 |
|---|---|---|
| 隐私 / 数据 | 自动删除期限 `UNKNOWN_PENDING_OWNER`；训练用途=不使用；§9 全文；未成年人 / 第三方照片上传权=用户自确认 | 苏盾 04B |
| 商业 | 首次预览分辨率 / 次数 `UNKNOWN_PENDING_OWNER`；Credits 包 / 退款 / benchmark 预算 = `UNKNOWN_PENDING_SUZHANG`；月订阅默认=否 | 苏账 04A |
| 技术栈 | Cloudflare Pages + Workers + D1 + R2 + Queues（候选）；Auth / Analytics = `UNKNOWN_PENDING_OWNER` | 后端 + 苏运维 + 苏盾 |
| 模型 / 许可 | CodeFormer / GFPGAN / FFHQ 商业许可 = **fail-closed**；`fal-ai/codeformer` 上线付费前书面澄清 = **必须** | 苏盾 04B + Owner |

### 13.3 每次必须 Owner 显式确认

域名购买；付费 / API 预算（首次启用付费 API、单次支出上限突破、时间窗延长）；真实用户照片生产处理；生产部署（DNS 绑定、上线、版本切换）；开启 index（正式域正式公开索引提交 GSC / Bing）；真实支付（启用 Stripe live key、切换到真实支付）；外部发布（社媒、投稿、目录提交、邮件营销）。**不**允许任何"专业团队自行决定"。

### 13.4 已明确、不再询问

P0 模型 / API 选型 = `fal-ai/codeformer`（§10）；但**商业上线许可**仍是合规 Gate，不要求 Owner 重新选模型。

---

## 14. 风险登记（当前真实风险）

| ID | 风险 | 缓解 | Owner |
|---|---|---|---|
| R-PRD-01 | "修清楚但不像本人" | Faithful 默认 + 失败关门 + 红队门槛 | 苏策 |
| R-PRD-02 | SEO 营销强度用语提前上线 | 苏笔 Copy Freeze + Schema 禁编造 | 苏笔 |
| R-PRD-03 | 合规 `/privacy` 与真实数据流漂移 | 苏盾 Compliance Gate + QA 端到端 | 苏盾 |
| R-PRD-04 | 免费预览成本失控 | 苏账测算 + rate-limit + 水印 | 苏账 |
| R-PRD-05 | SEO 同义 Do 页蚕食 | route-contract + QA noindex | 苏策 QA |
| R-PRD-06 | 第三方模型许可证不允许商业用途 | §10.4 + benchmark §6/§12 | 苏策 |
| R-PRD-07 | 状态机不一致导致重复扣费 | Data Contract + 失败返还测试 | 后端 |
| R-PRD-08 | 真实用户照片被用作训练 | `/privacy` 硬规则 + Owner 二次确认 | 苏盾 |
| R-PRD-09 | 用户拿结果做法律 / 移民用途 | NOT-DO + `/about` `/terms` 显式限制 | 苏盾 |
| R-PRD-10 | 强制登录墙拉低首页转化 | §5.2 默认 + unit economics 豁免 | 苏策 |
| R-PRD-11 | PRD 阶段编造数字 / 营销强度 | §3 证据账本 + 苏引 + 苏盾 复核 | 苏策 |
| R-PRD-12 | DAG 范围切除静默降低 SEO 优先级或重写路由 | 切除可延后实现 + 维持 phase2 noindex；**不**降低 accepted P1/P2 优先级，**不**重写路由，**不**创建 forbidden 路由；调整需新 SEO/IA + Gate | 苏引 + 苏策 |
| R-PRD-13 | moderation 不可用 / 超时仍送 fal | §9.1：不可用 / 超时默认不放行；边界进受限人工复核 | 苏盾 |
| R-PRD-14 | fal `fal-ai/codeformer` 报价假设与账单不一致 | §10.3 标注敏感性估算；苏账 04A 用真实账单 / pricing API 冻结 | 苏账 |

---

## 15. 视觉风格简报

> 给苏设计 06 的 brief 输入，不是最终设计。Owner / 苏设计可在 06 中推翻 / 细化，但**禁止**出现违反 §15.1–§15.3 的内容。

### 15.1 视觉原则 / 语气 / 信任外观

- **克制的工具感**：不"AI 强营销"（霓虹 / 渐变 / 3D 拟物）；倾向简约 / 中性 / 印刷质感。
- **说明先于装饰**：每张图 / 每条声明旁**强制** `<figcaption>` 或等价"可读解释"；视觉不能掩盖身份不确定性。
- **暖色优先于亮色**：黑白 / 褪色老照片主要情绪；高对比色仅用于状态 / 错误反馈。
- **语气**：主 `designed to prioritize identity preservation`；副 `AI may add plausible details not in the original`。**禁用** `100% accurate` / `perfect restoration` / `unblur any photo` / `always free` / `unlimited`。
- **首页层级**：H1 → Hero + Upload CTA → Before/After → Identity Preservation（三档 + 默认 Faithful）→ How it works（3 步）→ Limitations → FAQ → Footer + Legal。
- **信任外观**：Before/After 图压缩到 webp/avif + width/height；全部示例图有 `figcaption` 写明合法授权 / 合成样例 / 经过某模型；客服 / 安全 / 隐私相关文案不喧宾夺主但可达。

### 15.2 Before/After + 移动端 + 错误 / 低置信度外观

- **Before/After**：默认滑杆对比（左原图 / 右修复）；必须支持键盘左右切换、放大 / 缩小、移动端滑块；服务端未提供对比图时显示静态 placeholder + 重试按钮。**禁止**把疑似"整容级别"前后对比作默认样例；示例必须标拍摄 / 修复参数。
- **移动端**：系统级 file picker（iOS HEIC / Android WebView）；360px 宽度滑块单手可操作；加载态必须有非动画替代（prefers-reduced-motion）；行高 ≥ 1.5；触摸目标 ≥ 44px。
- **错误 / 低置信度 + 无障碍**：失败关门用例（`no_face_detected` / `multi_face_partial` / 严重模糊 / 推理失败 / 超时）必须有显式失败外观，不与成功共用；失败文案避免颜色作为唯一信号（颜色 + 图标 + 文本）；`low_confidence` 角标可关闭、可重试，不遮挡核心面部；颜色对比度 WCAG AA；全部交互键盘可达；图像提供等价 alt，示例图 alt 不得含不可理解 model id。

### 15.3 禁止视觉 pattern

`100%` / `perfect` / `military-grade` / `government-grade` / `forensic-grade` 视觉徽章；celebrity / newspaper 引用类营销图（除非书面授权并归档）；与上游 SEO/IA Gate frozen schema 矛盾的视觉（如自写 `aggregateRating` 星星）；"一键换脸 / 变年轻 / 变美"类副效果暗示。

---

## 16. 里程碑（timebox + 入口 / 出口 + 范围切除规则）

### 16.1 时间盒

| ID | 阶段 | 入口 | 出口 | 业务验收权威 |
|---|---|---|---|---|
| 04A | 定价合同（5d） | G1-2 = 是 | 独立 Pricing Gate | 苏策 + orchestrator（**不**= 苏盾） |
| 04B | 合规合同（5d） | G1-3 = 是 | 独立 Compliance Gate | 苏盾 + orchestrator（**不**= 苏账；04B **不**拥有 benchmark 预算） |
| BA1 | Owner Benchmark Execution Authorization | 04A + 04B accepted + `legal_sample_manifest` + benchmark 预算-支出边界（OD-18） | 仅记录批准候选 IDs / 法律样本清单 hash / paid API allowed + 支出上限 / 时间窗 / 边界。**沉默 = 不执行**；**不**授权实现 / 部署 / 支付激活 / 公开声明 / 索引 / 真实用户照片 | Owner |
| 03A | 实际 benchmark / 阈值冻结（7d） | BA1 + 04A + 04B + 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权 | `model-benchmark-contract` §10 阈值 + 苏笔 §15.2 安全帽初稿 | 苏策 |
| 05 | Copy Freeze（3d） | 04A + 04B + 03A | 苏笔全部 §4 / 安全帽文案冻结 | 苏笔 |
| 06 | Visual Source（5d） | 05 | 苏设计视觉真源 + 桌面 / 移动双截图 | 苏设计 |
| G2 | Owner Design/Implementation Gate | accepted 06 + frozen 上游 PRD / Copy / Pricing / Compliance（**不含** 07） | 授权创建 07；BA1 与 G2 严格区分 | Owner |
| 07 | API / Data Contract（7d） | **G2 显式布尔后**（权威链 `06 → G2 → 07 → 08`） | 状态机 + 幂等键 + 删除级联 + 字段冻结 | 后端 |
| 08 | 前后端实现（14d） | G2 + 07 + 06 done | 候选 build | 前端 + 后端 |
| 09 | Triple Gate 复核（3d） | 08 | 苏策 + 苏引 + 苏盾 三道 Gate 全 PASS | 苏策 + 苏引 + 苏盾 |
| 10 | 独立 QA（5d） | 09 | QA GO + 缺陷 P0 关闭 | QA |
| G3 | Release | 10 | Owner 显式布尔 OD-33..38 | Owner |
| 11 | 部署 / 索引 / 复盘（3d） | G3 | 上线 + 7/30 天复盘 | 苏运维 |

### 16.2 范围切除规则

- 超出 timebox 一倍未推进 → 自动将后续 P1/P2 切片降级为 backlog，`project-control.md` 记录；phase2 路由维持 `noindex`。
- 任何 P0 缺陷 → 阻塞当前阶段 Go；不可绕过。
- 任何 Owner-only 动作未授权 → 取消 / 暂停；不进入下一阶段。
- 任何上游哈希校验失败 → 立刻 BLOCKED；不修改上游 Gate。
- **范围切除绝不降低 accepted route-contract.csv 的 P1/P2 优先级，不重写路由，不创建 forbidden 路由**。
- 任何"默认档可用 / 文案可上线 / P1 能力可上线"论证必须在 benchmark §10 阈值冻结之后；阈值未冻结即下结论 = 越权。

### 16.3 不可切除的硬约束

域名 / DNS / 部署 / 真实支付 / 真实用户照片 / 索引 / 公开发布 — **全部 Owner 显式布尔**。不在 PRD 阶段写任何单价 / LTV / 留存数字；不在 PRD 阶段把 CodeFormer 标 `commercial_use = 是`；不在 PRD 阶段把 FFHQ 推荐为 "已批准商业样本"；不在 PRD 阶段把"产品 wedge / 商业效果 / 用户付费意愿"与 "benchmark + Copy + 合规"混为一谈（§4.2）；不在 PRD / benchmark 阶段把 OD-37（真实用户照片处理）列作 benchmark 入口条件；不在 PRD / Owner 文档把 benchmark 执行授权称为 "G2"（标准 G2 = Owner Design/Implementation Gate；benchmark 授权 = 独立 BA1）。

---

## 17. 竞品最小竞争表

> 必须回应：在 Do 意图（`face photo restorer`）下，竞品公开证据普遍达到什么、我们是否低于 / 高于 / 故意不匹配。证据源：`competitor-capability-ledger.csv`、`research-evidence-report.md` §4。每一行严格做到 must-match / outperform / intentionally-not-match 三列中恰有一列被填写。

| 能力 | verdict | 验收 ID |
|---|---|---|
| 公开支持 JPG/PNG/WEBP 上传 | **must-match** | AC-P0-UPLOAD-FORMATS |
| 一键处理 + 前后对比 | **must-match** | AC-P0-CONTRAST-UI |
| 移动端流程走通 | **must-match** | AC-P0-MOBILE-E2E |
| 身份保真可见：本地红队分数 + 失败样例 | **outperform** | AC-P0-GENERATION-FAITHFUL / AC-RISK-IDENTITY-CLAIM |
| 用户可控：三档强度 / face-only / per-face retry | **outperform** | AC-P1-THREE-INTENSITY-TIERS / AC-P1-FACE-ONLY-TOGGLE / AC-P1-MULTI-FACE-PER-FACE |
| 强制登录前必须先看结果 | **intentionally-not-match**（故意**不**实现"看到结果前强制登录"，按 §5.2 默认"免登录 + 低分辨率预览 + 高清下载付费"） | AC-ND-MANDATORY-LOGIN |
| `100% free` / `unlimited` / `always free` 表达 | **intentionally-not-match** | AC-ND-UNLIMITED-FREE |

附加 must-match（不挤入上表但在证据集中）：不向 Analytics 发图片内容（AC-P0-NOIMG-IN-ANALYTICS）；失败 / 缺损不伪装成功（AC-P0-FAIL-CLOSED）。附加 intentionally-not-match：阶段 1 程序化同义 Do 页 + forbidden 路由（AC-ND-PROGRAMMATIC-SYNONYM）。

---

## 18. SEO 页面矩阵（页面 / 屏幕 / 状态矩阵；首页 IA 详情见 §2）

每行：route/screen + HTML index / 资源状态 + 阶段 + 用户任务 + 状态集 + Owner + 验收 ID。`HTML Index` 仅适用 HTML 内容页；机器可读资源用 `资源状态 = HTTP 200` 表达。新增必须先回写 `route-contract.csv` + `keyword-page-map.csv` 并过 SEO Gate。

### 18.1 核心路由（合并）

| ID | 路由 / 屏幕 | HTML Index / 资源状态 | 阶段 | 用户任务 | Owner | 验收 ID |
|---|---|---|---|---|---|---|
| ST-001 | `/` 首页块（Hero+Upload + Before/After + How it works + Identity + FAQ + Pricing CTA + AI-citable + Footer） | yes / n/a | P0 | 进入首页 → 上传 → 对比 → 下载 | 苏笔 + 苏设计 + 后端 | AC-P0-SEO-METADATA / AC-P0-CONTRAST-UI / AC-P0-FAQ-ANSWERS-TRUTHFUL / AC-P0-LEGAL-PAGES-200 |
| ST-002 | 上传 + 检测 + 生成 + 对比 + 下载 + 删除（自动 / 用户主动） | — / n/a | P0 | 提交流程全链路 | 后端 | AC-P0-UPLOAD-FORMATS / DETECTION-MULTI-FACE / GENERATION-FAITHFUL / FAIL-CLOSED / DOWNLOAD-SIGNED-URL / DELETE-CASCADE / RETENTION-PUBLISHED |
| ST-003 | `/pricing` `/privacy` `/terms` `/refund` `/contact` `/about` `/account` `/history` `/api/*`（法律 / 私有合并） | mixed / n/a（index for legal pages, noindex for `/account` `/history` `/api/*`） | P0 | 法律页公开 + 私有端点鉴权 | 苏账 + 苏盾 + 后端 | AC-P0-LEGAL-PAGES-200 / AC-P0-RETENTION-PUBLISHED / AC-ND-TRAINING-USE |
| ST-004 | `/robots.txt` `/sitemap.xml` `/llms.txt`（机器可读资源合并） | n/a / HTTP 200（**不**写 noindex） | P0 | 抓取规则 + sitemap + AI-citable Key Facts | 后端 + 苏运维 + 苏笔 | AC-P0-OPS-RESOURCES-200 |

### 18.2 Phase2 + forbidden

阶段 2（phase2 / P1 / `noindex`，`no-until-capability-ships` / `no-until-evidence` / `no-until-unique-content`）：`/old-photo-restorer` / `/group-photo-face-restoration` / `/black-and-white-photo-restoration` / `/compare/gfpgan-vs-codeformer` / `/guides/does-ai-photo-restoration-change-faces` / `/guides/how-to-restore-an-old-family-photo`。每个 ID 详细行见 `route-contract.csv` + 详细验收矩阵。

forbidden 路由（状态语义 = "**不创建**"，**不是** "创建后 noindex"；AC-ND-PROGRAMMATIC-SYNONYM）：`/ai-face-photo-restoration` / `/restore-old-face-photos` / `/face-restorer` / `/face-photo-restore` / `/restore-old-photos` / `/restore-blurry-face-photo` / `/identity-preserving-photo-restoration`。

---

## 19. 交付物 + 下游交接

**交付物**（本 PRD + 验证报告）：
- `docs/prd/prd-owner-review.md`（本文件）
- `docs/prd/prd-owner-review-validation.md`（验证报告）

**下一阶段**：Owner G1 确认（本 PRD + 模型红队合同 + 验收 / 追溯矩阵）。**G1 通过后并行启动**：04A 定价合同 + 04B 合规 / 安全合同。其他 Owner 决策在后续显式布尔到位后才进入 05 / 06 / 07 / 08 / 09 / 10 / BA1 / G2 / G3 / 11 / 12。本阶段不发起任何下游任务。G1 最小决策集见 §13.1（3 项）。任何超出 §13.1 的 Owner 动作在 §13.2 / §13.3 显式分层。

---

## 20. 验收清单

- [x] PRD 不只是关键词说明，而是可开发产品（用户流程、状态机、NFR、接口占位、风险、视觉 brief）。
- [x] 每个 indexable 页面有真实价值与用户任务（与 `route-contract.csv` 对齐）；NOT-DO 明确（§5.5 + §17）；设计 / 文案 / 前后端知道交付边界。
- [x] 不存在未经证据证明的效果宣称（§3、§4.1、§17）；与上游 SEO/IA Gate 哈希一致；不含域名购买 / DNS / 生产 / 支付 / 真实用户数据 / 索引 / 公开发布等 Owner-only 动作（§13 全部 `UNKNOWN_PENDING_OWNER` / 显式分层）。
- [x] 证据状态账本（§3：FACT/HYPOTHESIS/UNKNOWN/REJECTED）+ 竞品最小表（§17）+ 页面 / 屏幕 / 状态矩阵（§18，不依赖 CSV；HTML index 与资源状态分列）+ 视觉简报（§15）+ 里程碑 + 入口 / 出口 + 范围切除规则（§16）+ 埋点字典 + 漏斗公式（§8.1 + §8.3）+ NSFW fail-closed 分层（§9）+ 已选模型 `fal-ai/codeformer` 调用合同 + 成本公式（§10）。
- [x] §10 三档强度映射标 `PENDING_BENCHMARK`（**不**假设 `faithful ~0.7 / balanced ~0.5 / creative ~0.3`）；`face_upscale` 与 fal 官方定义一致：是否对检测到的人脸执行额外放大。
- [x] §8 OpenAI moderation 命中具体 category / score 不进 Analytics；可进入受限安全审计的最小类目 / 布尔（与 Analytics 区分）。
- [x] 机器可读资源 `/robots.txt` `/sitemap.xml` `/llms.txt` 仅 `HTTP 200`，**不**写 noindex；HTML 页 index/noindex 分列。

[WAITING_OWNER_G1_CONFIRMATION]