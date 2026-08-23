# Face Photo Restorer — PRD v1（中文，自包含，可开发）

- project_slug：`face-photo-restorer`
- 阶段：03-prd
- 角色：苏策 / `suyy-pm`
- 强制 Skill：`product-definition-prd`
- 上游 Gate：`docs/gates/seo-ia-gate-accepted.md`（`DONE_ACCEPTED`，2026-08-16）
- 目标市场 / 语言：US / English
- 站点类型：AI 图片修复工具站（face-first、family-photo legacy）
- 状态：等待 Owner G1 确认；不允许进入实现、定价、合规、文案、设计、部署
- 上游权威哈希（与 SEO/IA Gate 完全一致）：
  - `seo-ia-strategy.md` `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3`
  - `route-contract.csv` `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669`
  - `keyword-page-map.csv` `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6`
  - `brand-domain-candidate-ledger.md` `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6`
  - `handoff-to-suyy-pm.md` `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff`

> 本 PRD 严格继承上游 Gate。所有事实陈述必须回溯到上游证据；没有证据则标 `[待确认]` 或 `[假设]`。本文档不发起域名购买、DNS、模型 / API 实际调用、真实用户照片处理、生产部署、支付、索引、公开发布。

---

## 1. 一句话定位

```text
{Brand} 是一个以“身份保真”为首要产品原则的 AI 人脸照片修复工具，
帮助普通用户修复父母、祖父母与家族老照片中模糊、褪色、受损的人脸，
让结果更清晰，同时尽可能保留本人身份特征，并对 AI 可能“合理编造”
的细节保持透明披露。
```

- 差异化锚点：身份保真 + 用户可控（Faithful / Balanced / Creative 三档强度、人脸范围选择、逐脸重试、失败关门）。
- 不做的事（NOT-DO，见 §5）：法证级身份还原、100% 准确、换脸、虚构头像、综合 Photoshop 编辑器、首期即批量程序化 SEO。

---

## 2. 站点类型与首页角色

- 站点类型：**单核心工具站**（一个 Do 意图 = 一个强 indexable 页）。
- 第一阶段入口：`/`（首页 + 核心工具）。
- 第一阶段附属 indexable 页：`/pricing`、`/privacy`、`/terms`、`/refund`、`/contact`、`/about`；`/faq` 仅在内容与首页 FAQ 块显著不同时才可索引。
- 第一阶段永远 noindex：`/account`、`/history`、`/api/*`、`/robots.txt`、`/sitemap.xml`、`/llms.txt`。
- 第二阶段场景 / 比较 / 指南页壳：见 `docs/seo/route-contract.csv`，全部维持 `no-until-capability-ships` / `no-until-evidence`，不在本 PRD 内授权开放。
- 禁止同义 / 薄页 / 营销 landing 路由：见 `route-contract.csv` forbidden 行（`/ai-face-photo-restoration`、`/restore-old-face-photos`、`/face-restorer`、`/face-photo-restore`、`/restore-old-photos` 等），本期禁止创建。

---

## 3. ICP / JTBD（基于上游 accepted facts）

| ICP 段 | 痛点 | JTBD | 触发场景 | 付费意愿 / 可触达 | 优先级 |
|---|---|---|---|---|---|
| A 普通家庭用户 | 父母 / 祖父母老照片模糊或褪色，想“清晰一点”又怕“变了个人” | “上传一张旧照，得到一张更清楚、看起来还是 ta 的版本” | 家庭相册整理、纪念册、追思、周年 | 单张 1–10 USD 等价区间；社交分享拉动；公开可触达 | 主 ICP |
| B 家谱 / 档案用户 | 高分辨率版本、批量、家族多人脸 | “把一个家族谱里的多代头像批量做高清一致版本” | 家谱项目、纪念展、扫描数字化 | 批量包意愿较强；偏向订阅或 pack；可触达但 LTV 需测算 | 次 ICP |
| C 摄影师 / 档案数字化服务商 | 商业使用、需要可审计、可追溯、不侵权 | “批量、低成本、可标注保留期与版权边界的修复工具” | 影楼、档案馆、博物馆数字化 | 高 LTV 但对许可证与 SLA 要求高；首期不承诺 | 观察 |

理由（accepted facts）：
- 全部精确 Top-10 是工具 / 产品落地页（`research-evidence-report.md` §3.1）。
- 当前没有任何竞品公开身份相似度 benchmark、统一测试集、失败率或同人参考对照（`research-evidence-report.md` §4）。
- `does AI photo restoration change faces` 已有独立 Know SERP，说明身份风险本身可形成内容资产（`seo-ia-strategy.md` §3.5）。
- 暂未观察到“无需注册即可完成高清下载”统一证据；首期按“不强推月订阅、credits + 免费低分辨率预览”设计（来源实现简报 §9.1）。

NOT-DO / 不要为以下 ICP 在 MVP 设计路径：商业法证用途、未成年人独自上传争议、换脸 / 虚构人物 / 综合 PS 编辑器。

---

## 4. 价值主张与文案合同

### 4.1 英文文案冻结候选（SEO-Copy 锚；正式 Copy Freeze 由 苏笔 在 05 完成）

```text
Title:    Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}
Meta:     Restore blurry, faded, or damaged faces in old family photos with
          identity-preserving AI. Preview the result online and compare
          before and after.
H1:       Restore Old Face Photos with AI
定义句:    {Brand} is an AI face photo restorer for blurry, faded, and damaged
          faces in old family photos. It improves clarity while prioritizing
          identity preservation.
```

> 营销强度限制：在模型红队数据未到位前，所有 `identity preserving` / `high fidelity` / `natural` 类词必须配以“designed to prioritize / AI may add plausible details not in the original”安全帽，不得写成已证明能力（见 `seo-ia-strategy.md` §5.2、`handoff-to-suyy-pm.md` §4）。

### 4.2 首屏必备元素（顺序由 `source-implementation-brief.md` §5.4 冻结）

1. Hero + 上传工具
2. Before / After 示例（仅使用合法授权样本）
3. What is an AI face photo restorer（Know 块，不抢 Do 词）
4. How it works（三步：上传 → 自动检测 → 对比下载）
5. Identity preservation 与三档强度（Faithful / Balanced / Creative，默认 Faithful）
6. 常见使用场景
7. 多人脸和黑白照片能力（在不背离 noindex 闸门的前提下做“功能预告 + 红队后真做”）
8. 隐私与自动删除
9. 使用限制（AI 可能合理编造细节）
10. FAQ（与 `/faq` 不重复时不另建独立 FAQ 页）
11. Pricing CTA
12. AI-citable Key Facts（结构化 Key facts 段）
13. Footer + 法律页

### 4.3 首页 FAQ 必答问题（10 题，全部与真实实现对齐）

1. What is a face photo restorer?
2. How does AI restore old faces?
3. Will AI change the person’s identity?
4. Can it restore multiple faces in one photo?
5. Can it restore black-and-white photos without colorizing them?
6. Is the tool free to try?
7. How long are uploaded photos stored?
8. Are uploaded photos used to train AI models?
9. What happens when a face is too blurry or damaged?
10. What image formats and sizes are supported?

每条答案必须能在实现中由真实代码或真实合同找到出处；不得提前承诺尚未实现的隐私、价格或功能。

---

## 5. MVP / P0 / P1 / NOT-DO

### 5.1 P0（上线必须）

| 域 | 能力 | 验收 |
|---|---|---|
| 上传 | JPG / JPEG / PNG / WEBP，最大尺寸 / 文件大小 / 隐私提示前置 | `acceptance-matrix.csv` P0 行 |
| 校验 | 服务端 MIME、magic bytes、文件大小、像素尺寸四重校验 | 拦截所有类型伪装；上传成功率进入埋点 |
| 检测 | 自动检测一张或多张人脸；检测失败明确状态 | 检测失败 → `no_face_detected` |
| 处理 | AI 人脸修复（默认 Faithful 强度） | 见 `model-benchmark-contract.md` 红队通过门槛 |
| 进度 | 上传 / 排队 / 处理中 / 成功 / 失败 / 超时状态完整 | 状态机见 §9 |
| 对比 | 原图 / 修复图滑杆 + 局部放大 | 移动端可用 |
| 下载 | 高清结果下载；签名 URL 短时有效 | 详见 §9、§10 |
| 删除 | 自动删除 + 用户主动删除（覆盖原图、生成图、缩略图、缓存、数据库引用） | 级联删除测试用例 |
| 隐私 | 上传前简短隐私提示；图片保留时间公开；`/privacy`、`/terms`、`/refund` 均 200 | 漏斗事件不含图片 URL / 内容 / 敏感字段 |
| 移动端 | 上传、对比、下载走通 | 桌面 + 移动双截图证据 |
| SEO | `/` Title / H1 / canonical / OG / Twitter / schema 与 §4.1 一致；FAQ 块在首页；`robots.txt`、`sitemap.xml`、`llms.txt` 200 | SEO 端到端检查 |
| 分析 | 漏斗事件见 §12；图片内容不上 Analytics | 客户端 + 服务端双向校验 |

### 5.2 首次体验策略（P0）

```text
首页 → 免登录上传 → 生成一次低分辨率预览 → 前后对比 → 高清下载 / 更多次数 / 批量时再注册或购买
```

强制登录的前置条件：仅当模型推理成本、滥用成本测算证明无法承受免费低分辨率预览时，才允许在看到结果前强制登录；PRD 必须记录理由、替代方案与 unit economics。Owner 未授权前按“免登录 + 低分辨率预览 + 高清下载付费”默认路径实现。

### 5.3 P1（核心差异化，红队通过后开启）

- Faithful / Balanced / Creative 三档强度，默认 Faithful
- 仅修人脸 / 修复整张照片切换
- 多人脸逐脸检测与选择
- 单个人脸局部重试
- 同一照片输出 2–3 个候选版本
- 黑白保留 / 自然着色显式开关
- 处理前弹窗“AI 可能生成原图中不存在的细节”

### 5.4 P2（扩展能力）

- 批量家庭相册
- 划痕 / 折痕修复
- 整图去噪、去模糊、超分辨率
- 高分辨率打印输出
- 专业用户队列 + API
- 人工复核 / 高级修复增购

### 5.5 NOT-DO（首期禁止范围）

| 类别 | 禁止项 | 理由 |
|---|---|---|
| 产品 | 法证级身份还原、`100% accurate`、`perfect restoration` | 论文与多产品承认身份保持仍是持续挑战（`research-evidence-report.md` §4） |
| 产品 | 换脸、虚构人物 / 头像生成、综合 PS 编辑器 | 与 ICP 与合规偏离 |
| SEO | 第一阶段批量制造程序化近义 Do 页 | 与 `route-contract.csv` forbidden / thin-shell 规则冲突 |
| SEO | 首期首页硬打 `AI photo restoration` / `old photo restoration` 等宽词 | 与 `seo-ia-strategy.md` §2.1 同义 Do 内嵌策略冲突 |
| 商业 | 默认强制月订阅 | 长尾量级未证（`source-implementation-brief.md` §9.1） |
| 合规 | 强制登录前不显示结果（除非成本测算豁免） | 拉低首页到上传转化；`source-implementation-brief.md` §3.2 |
| 营销 | `100% free` / `unlimited` / `always free` 类未证表达 | 苏笔 Copy Freeze 闸门禁止 |
| 数据 | 将图片 URL、原文件名、人脸特征发送到 Analytics | §12 隐私禁止 |

---

## 6. 用户流程与状态机

### 6.1 关键任务流（KJF）

KJF-1 免费预览流（主路径）

```text
landing_view
 → upload_started
 → upload_validated            (MIME/magic bytes/size/pixel)
 → face_detection_started
 → face_detection_succeeded    (≥1 face) / no_face_detected (UI 引导重传)
 → generation_started
 → generation_succeeded | generation_failed | timed_out
 → comparison_interacted
 → download_clicked (低分辨率水印版，或付费后无水印)
```

KJF-2 付费下载高清流（P1 触发；本 PRD 仅冻结接口，不冻结价格）

```text
KJF-1 成功
 → signup_started (optional)
 → signup_completed
 → pricing_viewed
 → checkout_started
 → purchase_completed
 → download_clicked (HD)
```

KJF-3 删除流

```text
delete_requested (来自 /contact 或 /account)
 → delete_verified (用户确认 / 鉴权)
 → delete_completed (原图 / 生成图 / 缩略图 / 缓存 / DB 引用全部清理)
```

### 6.2 Job 状态机（必须由后端实现；任何状态转移必须可被审计日志回溯）

```text
created
 → upload_validated
 → queued
 → processing
 → succeeded | failed | timed_out | rejected
 → downloaded
 → deleted | expired
```

| 状态 | 触发 | 终止条件 | 扣费 / 返还规则（与苏账合同冻结后生效） |
|---|---|---|---|
| created | 用户提交上传 | 入库成功 | 不扣费 |
| upload_validated | 四重校验通过 | 进入队列 | 不扣费 |
| queued | 任务入队 | Worker 取出 | 不扣费 |
| processing | Worker 处理中 | succeeded / failed / timed_out | 不扣费 |
| succeeded | 模型推理完成 | 用户下载 / 自动过期 | 仅在下载时按合同扣费；失败不扣 |
| failed | 模型拒绝 / 校验后处理失败 | 进入失败队列 | 不扣费；按苏盾 + 苏账退款口径处理 |
| timed_out | 超过处理超时阈值 | 进入失败队列 | 不扣费；可重试 1 次 |
| rejected | 上传内容违反内容策略 | 立即结束 | 不扣费；记录审计 |
| downloaded | 用户下载 | 进入保留倒计时 | 一次性扣费；credits 消耗按合同 |
| deleted | 用户主动 / 自动过期 | 级联清理 | 退还未消耗 credits（如合同允许） |
| expired | 保留期到 | 级联清理 | 不返还 |

> 任何“已扣费但失败”情形由苏账 + 苏盾在 G1 之后冻结具体阈值与通知模板；本 PRD 仅冻结规则形状。

---

## 7. 上传 / 删除 / 隐私要求（P0）

- 上传控件前端必须显示：最大尺寸（像素 + MB）、支持格式、隐私 / 删除简短提示。
- 服务端校验顺序：magic bytes → MIME → 文件大小 → 像素尺寸 → 人脸检测可行性；任一失败 → `rejected`。
- 文件名随机化：不得使用用户原文件名；UUIDv4 / 等价不可逆命名。
- 存储默认私有桶；对外仅签名 URL；签名 URL TTL 由后端 Data Contract 冻结（建议 ≤ 15 分钟）。
- 删除级联：原图 + 生成图（含候选）+ 缩略图 + 缓存 + 数据库引用 + 分析事件中的 image_url 字段 → 全部清理；删除操作写入 `AuditEvent`。
- 保留期默认值 `[待确认]`（Owner 决策）；PRD 文本冻结为 “Retention period is published on /privacy and enforced by automated deletion”。
- 第三方处理映射由苏盾在 04B 冻结后注入；本 PRD 引用 `source-implementation-brief.md` §10.2 占位字段。
- 训练用途：`/privacy` 必须明确“不使用用户上传照片训练我们的模型”；如未来需要，必须 Owner 二次确认 + DPA 更新 + UI 重新提示。
- NSFW / 违法内容处理边界：检测命中 → `rejected` + UI 友好解释 + 不向 Analytics 发送原图。

---

## 8. 分析 / 验证指标（不收集敏感数据）

### 8.1 漏斗事件（仅事件名 + 计数 / 时间，**不得含图片内容**）

```text
landing_view
upload_started
upload_validated
upload_rejected
face_detection_started
face_detection_succeeded
no_face_detected
generation_started
generation_succeeded
generation_failed
comparison_interacted
download_clicked
signup_started
signup_completed
pricing_viewed
checkout_started
purchase_completed
delete_requested
delete_completed
```

### 8.2 业务指标

- 首页到上传转化率
- 上传成功率 / 拒绝率（按原因拆分）
- 生成成功率 / 失败率（按模型 + 强度）
- 平均处理时间（P50 / P95）
- 对比交互率
- 预览到下载转化率
- 免费到注册 / 免费到付费转化率
- 单用户推理成本（含重试）
- 退款 / 失败返还率
- 7 / 30 天复访
- 按页面与查询拆分的 GSC impressions / CTR / position

### 8.3 SEO 观察词（首页优先）

```text
face photo restorer
face photo restore
restore face photo
restore old face photos
restore blurry face photo
AI face photo restoration
```

宽词只作为趋势 / 扩张信号，不作为首期首页成败唯一标准。

---

## 9. 路由 / Schema / 元数据合同（继承 route-contract.csv）

### 9.1 第一阶段路由

| URL | 角色 | Index | Owner | 阻塞 |
|---|---|---|---|---|
| `/` | 首页 + 核心工具 | yes | 苏笔 Copy Freeze | 无 |
| `/pricing` | 定价 | yes | 苏账 + 苏笔 | 苏账未冻结 |
| `/privacy` | 隐私 | yes | 苏盾 | 苏盾未冻结 |
| `/terms` | 条款 | yes | 苏盾 | 苏盾未冻结 |
| `/refund` | 退款 | yes | 苏盾 + 苏账 | 二者均未冻结 |
| `/contact` | 联系 + 删除请求 | yes | 苏盾 | 苏盾未冻结 |
| `/about` | 实体说明 | yes | Owner（品牌名） | 品牌未冻结 |
| `/faq` | AEO | conditional | 苏笔 | 与首页 FAQ 重复则不 index |
| `/account` | 用户账户 | noindex | 后端 | 鉴权 |
| `/history` | 私有任务历史 | noindex | 后端 | 鉴权 |
| `/api/*` | 后端 API | noindex | 后端 | signed URL |
| `/robots.txt`、`/sitemap.xml`、`/llms.txt` | ops 资源 | 否，200 | 后端 / 苏运维 | — |

### 9.2 Schema（首页候选，由苏笔在 Copy Freeze 时复核）

- `Organization`、`WebSite`、`WebPage`、`SoftwareApplication` 或 `WebApplication`、`FAQPage`（仅标记可见 FAQ）、`BreadcrumbList`（root）。
- 禁止编造 `aggregateRating`、`review count`、`price`、`user count`。

### 9.3 性能 NFR

- LCP < 2.5s，CLS < 0.1，INP < 200ms
- 首屏文本不依赖复杂客户端 JS 才可见
- Before / After 图片必须压缩并指定 width / height
- 非关键图片 lazy-load
- 移动端完成上传 → 对比 → 下载全流程

### 9.4 无障碍 NFR

- 上传控件键盘可达，标签可见
- 对比滑杆支持键盘左右切换
- Before / After 提供 alt 文本
- 颜色对比度满足 WCAG AA
- 错误提示不仅靠颜色

---

## 10. 安全与后端合同占位（由后端在 07 冻结 Data Contract）

- API Key 仅在服务端 secrets；前端永不暴露
- R2 / 对象存储桶默认私有
- Signed URL TTL 短时（≤ 15 分钟）
- MIME + magic bytes + size + pixel 四重校验
- 上传 / 生成 / 下载 / 删除四接口均 rate-limit
- 日志不得记录 signed URL、图片内容、用户身份敏感字段
- 私有任务页面鉴权 + noindex
- 失败队列、超时、重复扣费、幂等键必须有明确处理（具体阈值由后端合同冻结）

建议数据对象（仅形状，具体字段由后端冻结）：

```text
User
RestorationJob
UploadedAsset
GeneratedAsset
CreditTransaction
Payment
DeletionRequest
AuditEvent
```

---

## 11. 关键决策清单（Owner / 苏账 / 苏盾 在 G1 之后冻结）

| 项 | 当前状态 | 决定方 | 阻塞 |
|---|---|---|---|
| 品牌名 | `[待确认]` | Owner | `/about`、OG、llms.txt、社交账号 |
| 正式域名 | `[待确认]`（来源实现简报 §7.2 闸门未通过前禁止购买） | Owner | 所有 canonical、OG url、sitemap host |
| 推理模型 / API | `[待确认]` | 苏策（红队后） | 模型选型 §13 |
| 图片自动删除期限 | `[待确认]` | Owner + 苏盾 | `/privacy` 文案、Data Contract |
| 首次预览分辨率 / 次数 | `[待确认]` | Owner + 苏账 | 漏斗阈值 |
| 账户系统强制与否 | `[待确认]` | Owner | 鉴权、KJF-2 |
| Credits / 价格 / 退款规则 | `[待确认]` | 苏账 | `/pricing`、`/refund` |
| 支付服务 | `[待确认]` | Owner + 苏账 | checkout 集成 |
| Analytics 服务 | `[待确认]` | Owner + 苏盾 | 漏斗事件接入 |
| 生产技术栈 | `[待确认]` | Owner + 后端 + 苏运维 | 部署合同 |
| 第三方 AI 服务训练用途 | 默认“不训练” | Owner 二次确认前不改变 | `/privacy` |

---

## 12. 风险登记

| ID | 类别 | 风险 | 触发条件 | 缓解 | Owner |
|---|---|---|---|---|---|
| R-PRD-01 | 产品 | “修清楚但不像本人”被用户视为失败 | 模型默认档输出身份漂移明显 | Faithful 默认 + 失败关门 + 限制文案 + 红队门槛 | 苏策 |
| R-PRD-02 | SEO | 营销强度用语提前上线 | Copy 未冻结前落地 | 苏笔 Copy Freeze 闸门 + Schema 禁编造 | 苏笔 |
| R-PRD-03 | 合规 | `/privacy` 与真实数据流漂移 | 后端实现与文案分裂 | 苏盾 Compliance Gate + QA 端到端 | 苏盾 |
| R-PRD-04 | 商业 | 免费预览成本失控 | 滥用 + 高分辨率免费 | 苏账测算 + rate-limit + 水印 | 苏账 |
| R-PRD-05 | SEO | 同义 Do 页蚕食 `/` | 误创建 forbidden route | route-contract.csv + QA noindex 检查 | 苏策 QA |
| R-PRD-06 | 模型 | 第三方模型许可证不允许商业用途 | 选型未做 License Triage | model-benchmark-contract.md §6 | 苏策 |
| R-PRD-07 | 工程 | 状态机不一致导致重复扣费 | 后端实现未冻结幂等 | Data Contract + 失败返还测试 | 后端 |
| R-PRD-08 | 数据 | 真实用户照片被用作训练 | 未授权变更数据用途 | `/privacy` 硬规则 + Owner 二次确认闸门 | 苏盾 |
| R-PRD-09 | 法证 | 用户拿结果做法律 / 移民用途 | 站点未明确限制 | NOT-DO 列表 + /about / /terms 显式限制 | 苏盾 |
| R-PRD-10 | 体验 | 强制登录墙拉低首页转化 | Owner 误决策 | 5.2 默认路径 + unit economics 豁免条款 | 苏策 |

---

## 13. 里程碑（与 stage-dag.md 对齐）

```text
PRD v1 冻结（本文档）                     —— 苏策 / Owner G1
定价合同冻结                              —— 苏账（04A）
合规合同冻结                              —— 苏盾（04B）
英文 SEO-Copy Freeze                      —— 苏笔（05）
视觉真源冻结                              —— 苏设计（06）
API / Data Contract                       —— 后端（07）
前端 + 后端并行实现                       —— 08
PM / SEO / Compliance 复核                —— 09
独立 QA + Re-QA                           —— 10
Owner Release Gate                        —— G3
部署 / DNS / Index / Analytics / Email    —— 11
7 / 30 天复盘                             —— 12
```

---

## 14. 与 SEO/IA / Route Contract 的追溯

- 所有 indexable 页面均与 `docs/seo/route-contract.csv` 行对齐；任何新增页必须先回写 CSV 并经 SEO Gate。
- 所有 keyword 映射必须出现在 `docs/seo/keyword-page-map.csv`；新增 / 调整关键词同样需要回写。
- 阶段 2 页面（`/old-photo-restorer`、`/group-photo-face-restoration`、`/black-and-white-photo-restoration`、`/compare/gfpgan-vs-codeformer`、`/guides/does-ai-photo-restoration-change-faces`、`/guides/how-to-restore-an-old-family-photo`）在本 PRD 内仅冻结其 index 闸门，不授权开放。
- 完整追溯见 `docs/prd/traceability-matrix.csv`。

---

## 15. 验收清单自检

- [x] PRD 不是“关键词说明”，而是可开发产品（包含用户流程、状态机、NFR、接口占位、风险）。
- [x] 每个 indexable 页面有真实价值与用户任务（与 `route-contract.csv` 对齐）。
- [x] NOT-DO 明确（§5.5）。
- [x] 设计 / 文案 / 前后端都知道交付边界（§5–§10、§11、§13）。
- [x] 不存在未经证据证明的效果宣称（§4.1、§5.5）。
- [x] 与上游 SEO/IA Gate 哈希一致（首行）。
- [x] 不包含域名购买、DNS、生产、支付、真实用户数据、索引、公开发布等 Owner-only 动作（§11 全部 `[待确认]`）。

---

## 16. 下游交接（Owner G1）

下一阶段：等待 Owner 对 PRD v1 + 模型红队合同 + 验收矩阵的 G1 确认。G1 通过后并行启动：

- 苏账（04A）定价与单位经济
- 苏盾（04B）合规边界

不授权范围（直到 G3 通过 Owner 明确布尔）：

- 苏笔 05 Copy Freeze（依赖定价 + 合规）
- 苏设计 06（依赖 Copy Freeze）
- 后端 07 API/Data Contract（依赖 G2 Owner 实现授权）
- 前端 / 后端 08 实现
- 09 PM/SEO/Compliance 复核
- 10 独立 QA
- G3 Release、11 部署、12 复盘

详细交接格式见 `docs/prd/handoff-to-owner-g1.md`。

---

[WAITING_OWNER_PRD_CONFIRMATION]