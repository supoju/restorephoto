# Face Photo Restorer 工具站：立项与实施交接书

- 文档状态：**已决定建设，进入前期定义与开发流水线**
- 目标市场：US / English
- 项目类型：AI 图片修复工具站
- 核心切入词：`face photo restorer`
- 日期：2026-08-16
- 负责人决策：不再讨论“做不做”，后续重点是“如何做好并验证”

---

## 1. 已冻结的项目决策

### 1.1 建站策略

采用：

> **宽品牌域名 + 窄关键词首页切入 + 独立内页逐步扩张**

- 域名和品牌不得限制在 `face`，要为整个 photo restoration 品类保留空间。
- 第一阶段首页 `/` 直接承接 `face photo restorer`，不另建同意图内页。
- 第一阶段不让首页硬打 `AI photo restoration`、`old photo restoration` 等高竞争宽词。
- 后续通过独立工具页、场景页和指南页扩展相邻意图。
- 只有产品真正形成多功能照片修复平台后，才重新评估首页是否升级为宽品类首页。

### 1.2 首页定位

- 核心任务：修复老照片中模糊、褪色或损坏的人脸。
- 核心用户价值：让照片更清晰，同时尽量保持人物身份特征。
- 核心差异化：**Identity-preserving restoration**。
- 英文价值主张候选：

```text
Restore clarity without losing identity.
```

### 1.3 竞争原则

不复制 restorephotos.io 的简单 GFPGAN 上传外壳。必须在以下方面形成整体优势：

1. 身份保真与结果可控；
2. 免登录首次体验；
3. 多人脸与局部重试；
4. 隐私、删除机制和价格透明；
5. 完整的 SEO / GEO / AEO 页面与技术基线；
6. 真实测试样本、限制说明和可信结果展示。

---

## 2. 产品定义

### 2.1 一句话定义

```text
{Brand} is an identity-preserving AI face photo restorer that helps people repair blurry, faded, and damaged faces in old family photos.
```

### 2.2 目标用户

- 修复父母、祖父母和家庭老照片的普通用户；
- 家谱、genealogy 和家庭档案用户；
- 婚礼、纪念册、葬礼及追思场景用户；
- 照片扫描、摄影和档案数字化服务商；
- 有批量、高分辨率需求的专业用户。

### 2.3 核心使用场景

1. 修复模糊的老年人脸或儿童照片；
2. 修复褪色、低分辨率的家庭肖像；
3. 修复多人合照中的多个脸部；
4. 为打印、纪念册或家庭档案生成高清版本；
5. 在不主动着色的情况下保留黑白照片风格。

### 2.4 明确不做的事情（MVP）

- 不做综合 Photoshop 编辑器；
- 不做 AI 换脸；
- 不做虚构人物或头像生成；
- 不承诺法证级身份还原；
- 不承诺 `100% accurate`、`perfect restoration`；
- 不在 MVP 同时上线大量重复的程序化 SEO 页面。

---

## 3. MVP 功能范围

### 3.1 P0：上线必须具备

1. 图片上传：JPG、JPEG、PNG、WEBP；
2. 上传前显示最大尺寸、文件大小和隐私提示；
3. 自动检测一张或多张人脸；
4. 执行 AI 人脸修复；
5. 显示处理进度、超时和明确错误状态；
6. 原图/修复图对比滑杆；
7. 支持局部放大检查脸部；
8. 下载结果图；
9. 移动端完整可用；
10. 服务端校验 MIME、文件头、大小和分辨率；
11. 上传文件和生成结果有明确自动删除机制；
12. 用户可主动删除上传和结果；
13. 记录匿名漏斗事件，但不得记录图片内容和敏感人脸数据到分析工具。

### 3.2 P0：首次体验策略

推荐流程：

```text
进入首页
→ 免登录上传一张照片
→ 生成一次预览
→ 查看前后对比
→ 高清下载、更多次数或批量处理时再注册/购买
```

不得在用户看到结果之前强制 Google 登录，除非成本测算证明无法承受；如必须登录，PRD 必须记录理由和替代方案。

### 3.3 P1：核心差异化

- `Faithful / Balanced / Creative` 三档修复强度；
- 默认选择 `Faithful`；
- 只修人脸 / 修复整张照片切换；
- 多人脸逐脸检测和选择；
- 单个人脸局部重试；
- 同一照片输出 2–3 个候选版本；
- 黑白保留 / 自然着色选项；
- 处理前提示“AI 可能生成原图中不存在的细节”。

### 3.4 P2：扩展能力

- 批量家庭相册；
- 划痕与折痕修复；
- 整图去噪、去模糊和超分辨率；
- 高分辨率打印输出；
- 专业用户队列和 API；
- 人工复核或高级修复增购。

---

## 4. 模型与效果验收

### 4.1 模型选型要求

至少比较：

- GFPGAN；
- CodeFormer；
- 1–2 个可商用的当前替代模型或 API。

不得仅根据模型宣传页选型。统一测试相同图片、相同输出尺寸和相近参数。

### 4.2 红队测试集

建立至少 20 张有合法使用权的内部测试图，覆盖：

- 单人正脸；
- 单人侧脸；
- 多人合照；
- 儿童与老年人；
- 黑白照片；
- 褪色照片；
- 强噪声；
- 严重模糊；
- 划痕、折痕、缺损；
- 非人脸或无法识别的人脸；
- 不同肤色、眼镜、胡须、帽子等特征。

### 4.3 统一评分维度

每张图记录：

- 身份相似度；
- 清晰度提升；
- 是否生成虚假五官或纹理；
- 多人脸一致性；
- 背景破坏程度；
- 处理耗时；
- 单张推理成本；
- 失败与重试率。

### 4.4 MVP 质量闸门

上线前必须证明：

- 默认模式不会频繁改变明显身份特征；
- 多人合照不会漏掉或混淆主要人脸；
- 失败时不给用户伪装成成功的结果；
- 用户能看见限制、选择其他强度或重试；
- 输出图不包含第三方水印；
- 使用模型和 API 的许可证允许计划中的商业用途。

具体通过阈值由苏策在模型红队数据完成后冻结，不得提前编造。

---

## 5. 首页 SEO-Copy Contract

### 5.1 URL 与关键词

```text
URL: /
Primary keyword: face photo restorer
Secondary keywords:
- face photo restore
- restore face photo
- restore old face photos
- AI face photo restoration
- restore blurry face photo
```

### 5.2 推荐 Metadata

```text
Title:
Face Photo Restorer – Restore Old & Blurry Faces with AI | {Brand}

Meta description:
Restore blurry, faded, or damaged faces in old family photos with identity-preserving AI. Preview the result online and compare before and after.

H1:
Restore Old Face Photos with AI
```

Title 在 SEO-Copy Freeze 后不得随意调整。允许根据产品能力和 GSC 数据做有记录的小幅优化，但不得突然改成完全不同的宽泛意图。

### 5.3 首屏合同

首屏必须包含：

- 清晰 H1；
- 一句直接定义；
- 上传入口；
- 支持格式和限制；
- 隐私/删除简短说明；
- 一组可信 before/after；
- 明确 CTA。

首屏定义文案候选：

```text
{Brand} is an AI face photo restorer for blurry, faded, and damaged faces in old family photos. It improves clarity while prioritizing identity preservation.
```

### 5.4 首页内容块顺序

1. Hero + 上传工具；
2. Before/after 示例；
3. What is an AI face photo restorer；
4. How it works；
5. Identity preservation 与三个强度档位；
6. 常见使用场景；
7. 多人脸和黑白照片能力；
8. 隐私与自动删除；
9. 使用限制与可能生成细节的说明；
10. FAQ；
11. Pricing CTA；
12. AI-citable Key Facts；
13. Footer + 法律页。

### 5.5 首页 FAQ

至少回答：

- What is a face photo restorer?
- How does AI restore old faces?
- Will AI change the person’s identity?
- Can it restore multiple faces in one photo?
- Can it restore black-and-white photos without colorizing them?
- Is the tool free to try?
- How long are uploaded photos stored?
- Are uploaded photos used to train AI models?
- What happens when a face is too blurry or damaged?
- What image formats and sizes are supported?

所有答案必须与真实实现一致，不能提前承诺尚未实现的隐私、价格或功能。

### 5.6 AI-citable Key Facts 模板

```text
Key facts
- {Brand} is an AI face photo restoration tool for old family photos.
- It is designed to improve blurry, faded, or damaged faces while prioritizing identity preservation.
- Users can compare the original and restored versions before downloading.
- Supported formats, retention period, pricing, and technical limits are published on the site.
- Last updated: {date}.
```

---

## 6. 信息架构与 Route Contract

### 6.1 第一阶段路由

| URL | 页面角色 | 主关键词/任务 | Index |
|---|---|---|---|
| `/` | 首页+核心工具 | `face photo restorer` | Yes |
| `/pricing` | 定价 | credits / pay per restoration | Yes |
| `/privacy` | 隐私 | 数据、图片、第三方处理 | Yes |
| `/terms` | 条款 | 使用规则、AI限制、用户内容 | Yes |
| `/refund` | 退款 | 失败任务、credits、退款条件 | Yes |
| `/contact` | 联系 | 支持与数据删除请求 | Yes |
| `/about` | 实体说明 | 品牌、产品定义、团队/运营方 | Yes |
| `/faq` | 支持/AEO | 核心问题 | Yes，若内容独立 |
| `/account` | 用户账户 | 登录后信息 | Noindex |
| `/history` | 私人任务历史 | 用户私有内容 | Noindex |
| `/api/*` | API | 系统接口 | Noindex/不入 sitemap |

### 6.2 第二阶段页面

```text
/old-photo-restorer
/restore-blurry-face-photo
/restore-old-family-photos
/restore-damaged-portrait
/group-photo-face-restoration
/black-and-white-photo-restoration
```

每个页面必须有不同的搜索意图、功能配置、样例、FAQ 和输出。不得通过变量替换批量制造薄页面。

### 6.3 第三阶段页面

```text
/photo-scratch-remover
/old-photo-colorizer
/guides/does-ai-photo-restoration-change-faces
/compare/gfpgan-vs-codeformer
```

比较页必须使用真实测试数据，不得根据营销材料编造结论。

---

## 7. 品牌与域名要求

### 7.1 命名原则

- 不把品牌锁死在 `face`；
- 能覆盖未来的 photo restoration 产品矩阵；
- 易读、易拼、易记；
- 避免与已知照片品牌、模型和竞品混淆；
- 避免包含 `official`、`Google`、`Adobe` 等可能误导的表达；
- 域名与品牌可以宽，首页 Title 保持当前窄任务定位。

### 7.2 域名验证

正式购买前必须复核：

- 商标和竞品混淆；
- RDAP；
- DNS、HTTP 和历史内容；
- 垃圾外链或惩罚历史；
- 注册商真实首年与续费价格；
- 社交账号可用性。

付款、域名购买和 DNS 绑定必须由 owner 明确确认。

---

## 8. 推荐技术架构

最终技术方案由后端和苏策根据成本及模型验证冻结。默认候选：

```text
Frontend: Next.js or equivalent SSR/SSG app
Hosting: Cloudflare Pages
API: Cloudflare Workers
Database: D1 or managed PostgreSQL
Object storage: R2 with private buckets and signed URLs
Queue: Cloudflare Queues or equivalent
Auth: optional after first preview; provider TBD
Payment: Stripe or equivalent, owner confirmation required
AI inference: selected model/API after red-team benchmark
Analytics: GA4/Plausible/Umami; never send uploaded images
Error monitoring: privacy-safe configuration
```

### 8.1 安全要求

- API Key 仅保存在服务端 secrets；
- R2/对象存储桶默认私有；
- 使用短时 signed URLs；
- 上传文件随机命名，不能暴露原文件名和用户身份；
- MIME、magic bytes、文件大小、像素尺寸四重校验；
- 对上传、生成、下载和删除接口做 rate limiting；
- 删除原图时同步清理缩略图、生成图、缓存和数据库引用；
- 日志不得记录 signed URL、图片内容或身份敏感数据；
- 私有任务页面必须鉴权且 `noindex`；
- 失败队列、超时、重复扣费和幂等必须有明确处理。

### 8.2 建议数据对象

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

后端必须在实现前输出 Data Contract，包括：字段、状态机、保留时间、失败码、幂等键和删除级联规则。

### 8.3 Job 状态机候选

```text
created
→ upload_validated
→ queued
→ processing
→ succeeded | failed | timed_out | rejected
→ downloaded
→ deleted | expired
```

扣费发生点、失败返还和重试规则必须在 PRD 与后端合同中冻结。

---

## 9. 定价与单位经济

### 9.1 推荐商业模式

优先评估：

- 免费低分辨率预览；
- credits 购买高清下载或更多次数；
- 家庭相册批量包；
- 专业版：批量、高分辨率、优先队列、商业使用；
- 高级人工修复增购。

精确长尾量级较小，第一阶段不要默认只做强制月订阅。

### 9.2 定价前置数据

必须测算：

- 单张推理成本；
- 存储与流量成本；
- 平均重试率；
- 免费预览成本；
- 支付手续费；
- 欺诈和滥用成本；
- 每 credits 包毛利；
- 失败任务退款成本。

没有真实成本前，不冻结价格，也不写 `100% free` 或 `unlimited`。

---

## 10. 隐私与合规合同

该产品处理用户上传的人脸和家庭照片，必须将合规前置，而不是上线前补页面。

### 10.1 数据清单必须覆盖

- 登录信息；
- 原始上传图片；
- 生成图片；
- 人脸检测中间数据；
- IP、设备和安全日志；
- 支付与 credits 记录；
- Analytics 事件；
- 客服与删除请求。

### 10.2 第三方映射

对每个第三方服务记录：

- 服务名称；
- 处理的数据；
- 使用目的；
- 处理地区；
- 保留期限；
- 删除方式；
- 是否用于训练；
- Privacy/Terms 链接。

### 10.3 P0 合规要求

- `/privacy`、`/terms`、`/refund` 不得 404；
- 上传前可见简短隐私提示；
- 明确原图和结果的保留期限；
- 提供删除机制；
- AI 可能生成不存在细节的限制说明；
- 用户确认拥有上传和处理照片的权利；
- 未成年人、违法内容和滥用规则；
- NSFW/违法内容处理边界；
- 付费、失败任务和退款规则与代码一致。

法律文本必须基于最终数据流和第三方服务生成，不能直接复制竞品模板，也不能表述为律师意见。

---

## 11. 技术 SEO / GEO / AEO 上线闸门

### 11.1 必须返回 200

```text
/robots.txt
/sitemap.xml
/llms.txt
/privacy
/terms
/refund
/contact
```

### 11.2 每个索引页面必须具备

- 唯一且准确的 Title；
- 唯一 Meta description；
- 恰好一个主 H1；
- 自引用 canonical；
- OG title、description、image；
- Twitter Card；
- 可见且可抓取的核心文字；
- 图片 alt；
- 相关内部链接；
- 正确 200 状态；
- 不存在意外 `noindex`。

### 11.3 Schema

首页候选：

- `Organization`；
- `WebSite`；
- `WebPage`；
- `SoftwareApplication` 或 `WebApplication`；
- `FAQPage`（只标记页面真实可见 FAQ）。

不得编造评分、评论数、价格或用户数量。

### 11.4 性能目标

- LCP < 2.5s；
- CLS < 0.1；
- INP < 200ms；
- 首屏文本不依赖复杂客户端 JS 才可见；
- Before/after 图片压缩并指定尺寸；
- 非关键图片 lazy-load；
- 移动端完成上传、比较和下载全流程。

---

## 12. Analytics 与验证指标

### 12.1 漏斗事件

```text
landing_view
upload_started
upload_validated
upload_rejected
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

禁止将图片 URL、原文件名、人脸特征或敏感内容发送到 Analytics。

### 12.2 业务指标

- 首页到上传转化率；
- 上传成功率；
- 生成成功率；
- 平均处理时间；
- 对比交互率；
- 预览到下载转化率；
- 免费到注册转化率；
- 免费到付费转化率；
- 单用户推理成本；
- 退款和失败返还率；
- 7/30 天复访；
- 按页面和查询拆分的 GSC impressions、CTR、position。

### 12.3 SEO 观察词

首页优先观察：

```text
face photo restorer
face photo restore
restore face photo
restore old face photos
restore blurry face photo
AI face photo restoration
```

宽词只作为趋势和扩张信号，不作为第一阶段首页成败的唯一标准。

---

## 13. Agent 执行分工

### 苏探：研究补齐

- 补齐 US / English Volume、KD、CPC；
- 复核 Google Top10；
- 输出竞品形态、价格、流量入口和 SERP 缺口；
- 不再输出“是否做”的结论，改为给页面和产品排序。

### 苏引：品牌、域名与 IA

- 宽品牌域名候选与风险复核；
- 冻结 URL、关键词、内链和页面矩阵；
- 明确首页与内页不会关键词蚕食；
- 输出 SEO Route Contract。

### 苏策：PRD 与质量标准

- 冻结 MVP、用户流程、额度、状态机和验收标准；
- 组织统一测试集与模型红队；
- 冻结身份保真策略和失败处理；
- 输出可直接开发的 PRD。

### 苏账：成本与定价

- 计算模型、存储、带宽、支付和免费试用成本；
- 输出 credits、批量包和专业版方案；
- 冻结扣费、返还和退款规则。

### 苏盾：合规边界

- 数据与第三方映射；
- Privacy、Terms、Refund、Cookie 草案；
- 图片保留、删除、训练用途和 AI 限制口径；
- 输出合规 QA 清单。

### 苏笔：英文页面文案

- 等待 PRD、定价和合规边界；
- 按本文件的 SEO-Copy Contract 写首页及 P0 页面；
- 禁止无法证明的 `perfect`、`100% accurate`、`always free` 等表达。

### 苏设计：产品体验

- 优先设计上传、进度、对比、局部放大、多人脸选择、失败和下载；
- 同时产出桌面端和移动端；
- Before/after 不能使用无授权或误导性素材。

### 前端开发

- 严格实现 Route Contract、metadata、schema、上传和结果交互；
- 私有页面 noindex；
- 完成移动端和无障碍；
- 不在客户端暴露 API Key。

### 后端开发

- 先输出 API 与 Data Contract；
- 实现鉴权、签名上传、队列、推理、幂等、额度、删除和审计；
- 验证级联删除和失败返还；
- 不长期保存不必要的人脸数据。

### QA / SEO / Compliance 复核

- 使用真实 staging URL 和测试图片完成端到端复核；
- 检查移动端、控制台、网络、状态码、canonical、robots、sitemap、llms、schema；
- 验证隐私文案与真实数据流一致；
- 未通过不得进入生产部署。

---

## 14. 执行顺序与硬闸门

```text
1. 苏探：关键词与 SERP 补齐
2. 苏引：品牌/域名/IA/Route Contract
3. 苏策：PRD + 模型红队 + 验收标准
4. 苏账与苏盾并行：定价 + 合规
5. 苏笔：SEO-Copy Freeze
6. 苏设计：完整交互与视觉真源
7. 后端先冻结 API/Data Contract
8. 前后端并行实现
9. 苏策QA + 苏引SEO_GO + 苏盾Compliance_GO
10. Owner Review
11. Owner 明确确认后才允许生产部署、DNS、付费配置和公开发布
12. 上线后按 Analytics/GSC 做 7/30 天复盘
```

不得跳过前三个串行阶段，也不得用聊天中的临时口头决定替代 PRD、Route Contract 和 Data Contract。

---

## 15. 上线验收清单

### 产品

- [ ] 用户可免登录完成至少一次有效预览，或有经成本证明的替代方案；
- [ ] 上传、排队、处理中、成功、失败、超时状态完整；
- [ ] Before/after、局部放大、下载正常；
- [ ] 多人脸与低质量图片有明确处理；
- [ ] AI 限制清晰可见；
- [ ] 手机端完整走通。

### 安全与隐私

- [ ] 上传服务端校验完整；
- [ ] 存储默认私有；
- [ ] signed URL 有效期合理；
- [ ] 图片保留时间与代码一致；
- [ ] 删除操作覆盖原图、结果、缓存和引用；
- [ ] Analytics 不收集图片或人脸敏感信息；
- [ ] 第三方服务已在 Privacy 中披露。

### SEO/GEO/AEO

- [ ] 首页 Title/H1 与本文件合同一致；
- [ ] `robots.txt`、`sitemap.xml`、`llms.txt` 返回 200；
- [ ] canonical、metadata、OG/Twitter 正确；
- [ ] Schema 与可见内容一致；
- [ ] 法律页和 P0 页面无 404；
- [ ] 私有页面 noindex；
- [ ] 首页内容可抓取且不是只有上传控件；
- [ ] GSC、Bing Webmaster Tools 和 Analytics 已准备。

### 商业

- [ ] 单张成本和毛利已测算；
- [ ] 失败任务不错误扣费；
- [ ] credits、价格、退款口径与代码一致；
- [ ] 支付测试环境完整通过；
- [ ] 切换真实支付需 owner 确认。

### 证据

- [ ] staging URL；
- [ ] commit / build / test 输出；
- [ ] 桌面端和移动端截图；
- [ ] 统一测试集结果；
- [ ] 控制台和网络检查；
- [ ] SEO 技术文件状态码；
- [ ] QA、SEO_GO、Compliance_GO 结论。

---

## 16. 当前待确认项

这些项目不阻塞前期研究、PRD 和原型，但必须在对应阶段冻结：

- `[待确认]` 品牌名；
- `[待确认]` 正式域名；
- `[待确认]` 最终模型/API；
- `[待确认]` 图片自动删除期限；
- `[待确认]` 首次预览分辨率和次数；
- `[待确认]` 是否需要账户系统；
- `[待确认]` credits 与价格；
- `[待确认]` 支付服务；
- `[待确认]` Analytics 服务；
- `[待确认]` 生产技术栈。

正式域名购买、真实支付、DNS、生产部署、真实用户图片处理和公开发布均需 owner 明确确认。

---

## 17. 最终执行原则

1. 项目已确认建设，不再因精确词量小而停留在讨论阶段；
2. `face photo restorer` 是第一阶段获客切口，不是品牌边界；
3. 首页先打穿一个明确任务，不提前与大站正面争宽词；
4. 产品优势必须来自身份保真、结果可控、低摩擦和隐私可信；
5. 页面、数据、定价、合规和技术合同必须在开发前冻结；
6. 所有宣传、效果、隐私和价格 claim 必须能由真实实现与测试证明；
7. 生产和公开动作必须经过 Owner Review。

---

## 18. 下游启动摘要

- 当前状态：**已立项，允许启动前期研究、IA、PRD、模型红队和原型工作。**
- 第一入口：`/`，主词 `face photo restorer`。
- 核心卖点：identity-preserving face restoration。
- 首要产品风险：修清楚但不像本人。
- 首要商业风险：低频使用与推理成本不匹配。
- 首要合规风险：用户家庭照片、人脸数据、第三方 AI 与存储处理。
- 首要 SEO 风险：过早把首页改为宽词，或批量生产无独特价值的薄页面。
- 下一阶段：苏引完成品牌/域名/IA，苏策完成 PRD 与模型质量闸门。

[DONE]
