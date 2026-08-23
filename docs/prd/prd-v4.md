# Face Photo Restorer — PRD v4（中文，自包含，可开发）

- project_slug：`face-photo-restorer`
- 阶段：03-prd（v4 候选，取代 v1 / v2 / v3 已被否定的候选）
- 角色：苏策 / `suyy-pm`
- 强制 Skill：`product-definition-prd`
- 上游 Gate：`docs/gates/seo-ia-gate-accepted.md`（`DONE_ACCEPTED`，2026-08-16）
- 目标市场 / 语言：US / English
- 站点类型：AI 图片修复工具站（face-first、family-photo legacy）
- 状态：候选 v4，等待独立 orchestrator 语义 Gate（`WAITING_ORCHESTRATOR_PRODUCT_GATE`）→ Owner G1；不进入实现、定价、合规、文案、设计、部署；不调度任何下游。
- 取代关系：
  - v1（`docs/prd/prd-v1-superseded.md` 及其同批 `*-v1-superseded.*`）已被 orchestrator 否定；审计文件保留为 baseline，不授权任何下游读取。
  - v2（`docs/prd/prd-v2.md`、`model-benchmark-contract-v1.md`、`acceptance-matrix-v2.csv`、`traceability-matrix-v2.csv`、`owner-decisions-v2.md`、`handoff-to-owner-g1-v2.md`、`prd-v2-validation-report.md`）已被独立 orchestrator 语义 Gate 否定；审计文件名按既有保留，**不重命名**。
  - v3（`docs/prd/prd-v3.md`、`model-benchmark-contract-v2.md`、`acceptance-matrix-v3.csv`、`traceability-matrix-v3.csv`、`owner-decisions-v3.md`、`handoff-to-owner-g1-v3.md`、`prd-v3-validation-report.md`）已被独立 orchestrator 语义 Gate 否定；审计文件名按既有保留，**不重命名**。
  - 本 v4 修复 v3 的 8 项剩余缺陷（§17 列出）；v1 / v2 / v3 文件均**不被删除 / 不被重命名**。
- 上游权威哈希（与 SEO/IA Gate 完全一致；`2026-08-16` 重新核验）：
  - `seo-ia-strategy.md` `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3`
  - `route-contract.csv` `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669`
  - `keyword-page-map.csv` `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6`
  - `brand-domain-candidate-ledger.md` `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6`
  - `handoff-to-suyy-pm.md` `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff`

> 本 PRD 严格继承上游 Gate。所有事实陈述必须回溯到上游证据；没有证据则按 §3 “证据状态账本” 标记为 `HYPOTHESIS` / `UNKNOWN` / `REJECTED`，不得编造。本文档不发起域名购买、DNS、模型 / API 实际调用、真实用户照片处理、生产部署、支付、索引、公开发布。
>
> **审计命名诚实性**：本节明确说明 v1 / v2 / v3 审计文件按其现有审计文件名保留（`*-v1-superseded.*` 与 v2 / v3 文件名原样），不被删除或重命名。**任何后续步骤均不得重命名既有审计文件。**

---

## 1. 一句话定位

```text
{Brand} 是一个以“身份保真”为首要产品原则的 AI 人脸照片修复工具，
帮助普通用户修复父母、祖父母与家族老照片中模糊、褪色、受损的人脸，
让结果更清晰，同时尽可能保留本人身份特征，并对 AI 可能“合理编造”
的细节保持透明披露。
```

- 差异化锚点（**已选产品假设 / wedge，等待红队和用户验证**）：身份保真 + 用户可控（Faithful / Balanced / Creative 三档强度、人脸范围选择、逐脸重试、失败关门）。
  - **证据状态（v4 维持 v3 修复）**：差异化锚点是**已选产品原则与 wedge**，其商业 / 用户层面效果（“用户是否愿意为身份保真付费”、“三档强度是否真的减少身份漂移”）仍属 `HYPOTHESIS`，必须由 03A 红队数据 + 苏笔 Copy Freeze + 苏盾 04B 边界共同验证后，方可进入商业承诺层。任何 `identity preserving` / `high fidelity` / `natural` 类词在上线前必须配以 “designed to prioritize / AI may add plausible details not in the original” 安全帽（§4.1、§5.5）。
- 不做的事（NOT-DO，见 §5.5）：法证级身份还原、`100% accurate` 宣称、换脸、虚构头像、综合 Photoshop 编辑器、首期程序化 SEO 薄页。

---

## 2. 站点类型与首页角色（含首页冻结阻塞）

### 2.1 站点类型与第一阶段路由

- 站点类型：**单核心工具站**（一个 Do 意图 = 一个强 indexable 页）。
- 第一阶段 indexable 入口：`/`（首页 + 核心工具）。
- 第一阶段附属 indexable 页：`/pricing`、`/privacy`、`/terms`、`/refund`、`/contact`、`/about`；`/faq` 仅在内容与首页 FAQ 块显著不同时才可索引。
- 第一阶段永远 noindex：`/account`、`/history`、`/api/*`、`/robots.txt`、`/sitemap.xml`、`/llms.txt`。
- 第二阶段场景 / 比较 / 指南页壳：见 `docs/seo/route-contract.csv`，全部维持 `no-until-capability-ships` / `no-until-evidence`，本 PRD 不授权开放。
- 禁止同义 / 薄页 / 营销 landing 路由：见 `route-contract.csv` forbidden 行（`/ai-face-photo-restoration`、`/restore-old-face-photos`、`/face-restorer`、`/face-photo-restore`、`/restore-old-photos`、`/restore-blurry-face-photo`、`/identity-preserving-photo-restoration`），本期**禁止创建**（状态语义：forbidden = “不创建”，**不等于** “创建后 noindex”）。

### 2.2 首页冻结阻塞（v4 维持 v3 修复）

`/` **不是**无阻塞。`/` 在 §7 中给出“其上线实现必须满足以下前置条件”：

```text
PREREQUISITES_BEFORE_RELEASE_OF_ROOT = [
  模型红队 / benchmark 阈值冻结 — model-benchmark-contract-v3.md §10,
  定价合同 — 苏账 04A — owner-decisions-v4.md §C,
  合规边界 — 苏盾 04B — owner-decisions-v4.md §B,
  英文 SEO-Copy Freeze — 苏笔 05 — owner-decisions-v4.md §F,
  视觉真源 — 苏设计 06 — owner-decisions-v4.md §D,
  API / Data Contract — 后端 07 — 含状态机、幂等键、删除级联,
  Triple Gate 复核 — 苏策 + 苏引 + 苏盾 — 09,
  Owner G3 显式布尔 — 见 owner-decisions-v4.md §G ODE-33..37,
]
```

阶段 03-prd 自身**不改**任何上述前置条件；本节只冻结“首页实现必须排队满足以上八项。任何一项未交付即上线 `/` 视为越过 v4 闸门”。

---

## 3. 证据状态账本（Evidence Status Ledger）

> 重要：本文对每一项产品断言显式记录 `FACT` / `HYPOTHESIS` / `UNKNOWN` / `REJECTED`；`FACT` 必须有 `source/path`，`UNKNOWN` 不可用于架构决策，`HYPOTHESIS` 必须有 validator 与 Owner 显式放行，`REJECTED` 记录被否决的原因。

| 断言 ID                                                                                                                                                        | 类型 | 证据来源 / 路径                                                                                            | 状态                                                | 触发验证 / 决定方                                                                                |
|-----------------------------------------------------------------------------------------------------------------------------------------------------------------|------|------------------------------------------------------------------------------------------------------------|-----------------------------------------------------|--------------------------------------------------------------------------------------------------|
| `EVID-001` 顶级查询 `face photo restorer` US SERP 10/10 工具落地页                                                                                          | `FACT` | `research-evidence-report.md` §3.1 + `serp-ledger.csv` rows 1-10                                             | `FACT`                                               | 苏引 SEO Gate 已接受。**v4 修复（使用边界）**：仅用于 SERP 现状与首页 Do intent 锁定；不再用作 MIME 校验 / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求的证据 |
| `EVID-002` Google US Top-10 / Volume / KD / CPC                                                                                                              | —    | `research-evidence-report.md` §2.1、§9                                                                     | `UNKNOWN`                                            | 必须 Owner 放行真实 SERP API / 关键词 API 才可补                                                  |
| `EVID-003` 竞品身份相似度基准 / 同人参考 / 失败率                                                                                                            | —    | `research-evidence-report.md` §4.2                                                                         | `UNKNOWN`                                            | 必须苏策 benchmark 跑通后才可补                                                                  |
| `EVID-004` 精确 SERP 5 个相邻查询与精确词 5–6/10 域名重叠                                                                                                    | `FACT` | `research-evidence-report.md` §5.1                                                                         | `FACT`                                               | 苏引 SEO Gate 已接受                                                                              |
| `EVID-005` 身份保持是真实用户痛点                                                                                                                            | `HYPOTHESIS` | `research-evidence-report.md` §7.1、§7.2                                                            | `HYPOTHESIS`                                         | 由苏策 benchmark + 苏笔 FAQ + `/guides/does-ai-photo-restoration-change-faces` 阶段 2 页面共同验证 |
| `EVID-006` 单张 1–10 USD 付费区间                                                                                                                            | —    | —                                                                                                          | `REJECTED`                                           | 本 v4 明确删除；竞品价格仅作市场形态输入，不作本项目定价。来源 `research-evidence-report.md` §8 “给苏策的最小输入”、§4.2 |
| `EVID-007` “社交分享拉动免费用户向付费转化”                                                                                                                  | —    | —                                                                                                          | `REJECTED`                                           | 无证据；属单元经济范畴，由苏账 04A 测算                                                          |
| `EVID-008` “批量 pack 意愿较强”                                                                                                                              | —    | —                                                                                                          | `REJECTED`                                           | 无证据；属 ICP / 经济假设，由苏账 04A 测算                                                      |
| `EVID-009` 摄影师 / B2B 高 LTV                                                                                                                                | —    | —                                                                                                          | `REJECTED`                                           | 无证据；属 ICP / 经济假设，由苏账 04A 与 Owner G3 商业决定                                      |
| `EVID-010` CodeFormer 商业可用 = `是`                                                                                                                         | —    | `model-benchmark-contract-v3.md` §6 + 官方 LICENSE                                                        | `REJECTED`                                           | CodeFormer 官方 LICENSE 文本明示 “non-commercial use only … commercial use requires contacting contributors”。本 v4 明确 `否` 作为商业可用 |
| `EVID-011` GFPGAN 商业可用 = `是`                                                                                                                            | —    | `model-benchmark-contract-v3.md` §6 + 官方 LICENSE                                                        | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`  | 仓库 LICENSE：Apache-2.0，但官方 README 提示代码含 InsightFace / facexlib 等第三方依赖；权重许可与训练数据许可需另做 component-level triage |
| `EVID-012` FFHQ 公开子集可作商业基准测试                                                                                                                      | —    | `model-benchmark-contract-v3.md` §3.1                                                                      | `UNKNOWN_PER_ASSET`                                  | FFHQ 原始许可条款仅限非商业研究；任何逐图使用需逐图记录 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`，v4 把 FFHQ 标为 `dataset candidate, UNKNOWN_PER_ASSET`，**不**推荐其作为 “已批准商业样本” |
| `EVID-013` benchmark §4 与 §5.8 协议冲突                                                                                                                     | —    | `model-benchmark-contract-v1-superseded.md` §4.3 vs §5.8                                                  | `REJECTED`                                           | v2 在 `model-benchmark-contract-v1.md` §4 改为 “fixed-seed quality run ×1 + reliability repetition ×3；质量指标取 fixed-seed run，可靠性指标取三次重复”；v3 合同 v3 §4 维持此分离并新增 `seed_control=UNAVAILABLE` 表达 |
| `EVID-014` “≥ 23 张测试集” 代表 23 张**唯一**合法样本                                                                                                       | —    | `model-benchmark-contract-v1-superseded.md` §3.2                                                          | `REJECTED`                                           | v3 错误地把 “各类别下限的最大值” 等同于 “23 张唯一样本的数学证明”。v4 严格区分：**唯一图像 ID 集合的基数 ≥ 23 是独立的硬下限**（hard floor），各类别下限是策划准则不是数学证明；任何一类的实际样本数都不得低于其自身下限；类别标签可重叠。**禁止** 任何 “max(各类别下限) = 23” 或 “类别求和 = 23” 类论断；**禁止** 任何 “类别下限之和 = 23” 之类的总计行 |
| `EVID-015` 默认档营销强度 `designed to prioritize identity; AI may add plausible details not in the original`                                                | `HYPOTHESIS` | `seo-ia-strategy.md` §5.2 + `handoff-to-suyy-pm.md` §4                                       | `HYPOTHESIS`                                         | 由模型红队阈值 + 苏笔 Copy Freeze 共同验证                                                      |
| `EVID-016` 阶段 2 页面（`/old-photo-restorer` / `/group-photo-face-restoration` / `/black-and-white-photo-restoration` / `/compare/gfpgan-vs-codeformer` / `/guides/does-ai-photo-restoration-change-faces` / `/guides/how-to-restore-an-old-family-photo`） | `FACT` | `route-contract.csv` 行 13-18，27 行 gated | `FACT` | 苏引 SEO Gate 已接受 |
| `EVID-017` 任何 Owner-only 动作（域名 / DNS / 部署 / 真实支付 / 真实用户照片 / 索引 / 公开发布）                                                              | —    | `project-control.md` “Explicitly not authorized”                                                          | `FACT`                                               | 强制清单，不接受任何 R3 越权                                                                     |
| `EVID-018` **v4 新增**：产品 wedge / 商业效果 / 用户付费意愿可由 “benchmark + Copy Freeze + 合规” 共同证明                                                  | —    | —                                                                                                          | `REJECTED`                                           | v3 §1 / §4.1 / §17 隐含此结论；v4 显式 split：技术 identity drift / control claims = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据，**不是** benchmark / copy review |

---

## 4. 价值主张与文案合同

### 4.1 价值主张候选（v4 维持 v3 “HYPOTHESIS 待验证” 标签）

```text
Value Prop (HYPOTHESIS EVID-015):
Restore clarity without losing identity.
```

> 营销强度限制：在模型红队数据未到位前（`EVID-005`、`EVID-015`），所有 `identity preserving` / `high fidelity` / `natural` 类词必须配以 “designed to prioritize / AI may add plausible details not in the original” 安全帽，不得写成已证明能力。

### 4.2 首页文案冻结候选（SEO-Copy 锚；正式 Copy Freeze 由 苏笔 05 完成）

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

### 4.3 首屏必备元素（顺序由 `source-implementation-brief.md` §5.4 冻结）

1. Hero + 上传工具
2. Before / After 示例（仅 `EVID-005` / `EVID-015` 通过后，并使用合法授权样本）
3. What is an AI face photo restorer（Know 块，不抢 Do 词）
4. How it works（三步：上传 → 自动检测 → 对比下载）
5. Identity preservation 与三档强度（Faithful / Balanced / Creative，默认 Faithful）
6. 常见使用场景
7. 多人脸和黑白照片能力（在不背离 noindex 闸门的前提下做“功能预告 + 红队后真做”）
8. 隐私与自动删除
9. 使用限制（AI 可能合理编造细节）
10. FAQ（与 `/faq` 不重复时不另建独立 FAQ 页）
11. Pricing CTA
12. AI-citable Key Facts
13. Footer + 法律页

### 4.4 首页 FAQ 必答问题（10 题，全部与真实实现对齐）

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

每条答案必须能在实现中找到真实代码或真实合同出处；不得提前承诺尚未实现的隐私、价格或功能。

### 4.5 验证方法语义边界（v4 新增；split 验证职责）

| 验证问题                                                | 负责路径                                                                 | 不可承担路径 |
|---------------------------------------------------------|--------------------------------------------------------------------------|--------------|
| 技术身份漂移 / 控制（identity drift / control claims）    | benchmark（`model-benchmark-contract-v3.md` §5.1 + §5.3 + §8）           | compliance / copy review |
| 合法 / 文案边界（lawful / claim boundary）              | compliance（苏盾 04B）+ Copy Freeze（苏笔 05）                            | benchmark |
| 用户需求 / 付费意愿（user demand / willingness-to-pay）  | 后续私有产品实验 + 定价漏斗证据（苏账 04A 测算 + Owner G3 商业决定）     | benchmark / copy review |
| 失败关门 / 状态机正确性                                 | benchmark §7 + 后端 Data Contract 07 + 状态机 QA 端到端                  | 单一路径不能完成 |

> **v4 修复（语义 split）**：v3 §1 / §4.1 / §17 隐含 “产品 wedge / 商业效果 / 用户付费意愿可由 benchmark + Copy Freeze + compliance 共同证明”。v4 显式拒绝这一断言（`EVID-018 = REJECTED`）；任何 “用户是否愿意付费” 类结论的来源必须标注为后续私有产品实验 + 定价漏斗证据，且不得作为 PRD 阶段的可发布断言。

---

## 5. MVP / P0 / P1 / NOT-DO

### 5.1 P0（上线必须）

> **v4 修复（EVID-001 使用边界）**：v3 §5.1 把 `EVID-001`（SERP 10/10 工具落地页）误绑定到 MIME 校验 / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求等实现 / 安全行。v4 改为：这些行的 `证据形态` 列为 `PRODUCT_REQUIREMENT` + 真实源合同（`source-implementation-brief.md` / `competitor-capability-ledger.csv` / `research-evidence-report.md` / `route-contract.csv`）；EVID-001 **不**出现在这些行的 `关联 EVID` 列。

| 域         | 能力                                                                                                       | 验收                                                                                          | 关联 EVID | 证据形态 |
|------------|------------------------------------------------------------------------------------------------------------|------------------------------------------------------------------------------------------------|-----------|----------|
| 上传       | JPG / JPEG / PNG / WEBP，最大尺寸 / 文件大小 / 隐私提示前置                                                | `acceptance-matrix-v4.csv` AC-P0-UPLOAD-FORMATS / AC-P0-UPLOAD-SERVER-VALIDATION              | —         | `PRODUCT_REQUIREMENT` + 来源 `research-evidence-report.md` §3.1 / `competitor-capability-ledger.csv` rows 4, 9, 12, 16 |
| 校验       | 服务端 MIME、magic bytes、文件大小、像素尺寸四重校验                                                        | 拦截所有类型伪装；上传成功率进入埋点                                                            | —         | `PRODUCT_REQUIREMENT`（must-match 实现要求，非 EVID-001）  |
| 检测       | 自动检测一张或多张人脸；检测失败明确状态                                                                    | 检测失败 → `no_face_detected`                                                                   | —         | `PRODUCT_REQUIREMENT` + `EVID-005`（`HYPOTHESIS`）  |
| 处理       | AI 人脸修复（默认 Faithful 强度）                                                                            | 见 `model-benchmark-contract-v3.md` 红队通过门槛                                               | —         | `EVID-005` / `EVID-015`（`HYPOTHESIS`）  |
| 进度       | 上传 / 排队 / 处理中 / 成功 / 失败 / 超时状态完整                                                            | 状态机见 §6                                                                                    | —         | `PRODUCT_REQUIREMENT` + 来源 `source-implementation-brief.md` §8.3  |
| 对比       | 原图 / 修复图滑杆 + 局部放大                                                                                | 移动端可用                                                                                      | —         | `PRODUCT_REQUIREMENT` + 来源 `research-evidence-report.md` §4.2  |
| 下载       | 高清结果下载；签名 URL 短时有效                                                                              | 见 §6、§10                                                                                     | —         | `PRODUCT_REQUIREMENT`（Data Contract 冻结 TTL）  |
| 删除       | 自动删除 + 用户主动删除（覆盖原图、生成图、缩略图、缓存、数据库引用）                                       | 级联删除测试用例                                                                                | —         | `PRODUCT_REQUIREMENT`（must-match 实现要求，非 EVID-001）  |
| 隐私       | 上传前简短隐私提示；图片保留时间公开；`/privacy`、`/terms`、`/refund` 均 200                                | 漏斗事件不含图片 URL / 内容 / 敏感字段                                                          | —         | `PRODUCT_REQUIREMENT` + 来源 `source-implementation-brief.md` §3.x / 苏盾 04B 起草  |
| 移动端     | 上传、对比、下载走通                                                                                        | 桌面 + 移动双截图证据                                                                           | —         | `PRODUCT_REQUIREMENT` + 来源 `research-evidence-report.md` §4.2（must-match，非 EVID-001） |
| SEO        | `/` Title / H1 / canonical / OG / Twitter / schema 与 §4.2 一致；FAQ 块在首页；`robots.txt`、`sitemap.xml`、`llms.txt` 200 | SEO 端到端检查 | `EVID-001` / `EVID-016` | `PRODUCT_REQUIREMENT` + 上游 SEO Gate 锚（**`EVID-001` 只用于 SERP 锁定 + 首页 Do intent**，不用于其他实现行） |
| 分析       | 漏斗事件见 §8；图片内容不上 Analytics                                                                        | 客户端 + 服务端双向校验                                                                          | —         | `PRODUCT_REQUIREMENT`（苏盾 04B 起草，非 EVID-001）  |

> **v4 修复（证据形态列语义）**：v3 表格虽已把 “证据形态” 与 “关联 EVID” 分列，但 `EVID-001` 仍出现在多行的 “关联 EVID” 列。v4 把 `EVID-001` 从所有 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求行的 `关联 EVID` 列移除；这些行的 `关联 EVID` 列改为 `—`，`证据形态` 列明确 `PRODUCT_REQUIREMENT` + 真实源合同（实现 / 简报 / 竞品契约 / 上游 SEO 决策）。**任何 product requirement 必须能引用 `competitor-capability-ledger.csv` / `research-evidence-report.md` / `source-implementation-brief.md` / `route-contract.csv` 之一为源合同 / 竞品契约 / 上游 SEO 决策**。

### 5.2 首次体验策略（P0）

```text
首页 → 免登录上传 → 生成一次低分辨率预览 → 前后对比 → 高清下载 / 更多次数 / 批量时再注册或购买
```

强制登录的前置条件：仅当苏账 04A 完成 unit economics、Owner 显式布尔放行时，才允许在看到结果前强制登录；本 PRD 阶段**不接受**任何 “强制登录” 默认实现（v1 §5.2 重复冻结）。Owner 未授权前按“免登录 + 低分辨率预览 + 高清下载付费”默认路径实现。

### 5.3 P1（核心差异化，红队通过后开启）

- Faithful / Balanced / Creative 三档强度，默认 Faithful
- 仅修人脸 / 修复整张照片切换
- 多人脸逐脸检测与选择
- 单个人脸局部重试
- 同一照片输出 2–3 个候选版本
- 黑白保留 / 自然着色显式开关
- 处理前弹窗 “AI may add plausible details not in the original”

### 5.4 P2（扩展能力）

- 批量家庭相册
- 划痕 / 折痕修复
- 整图去噪、去模糊、超分辨率
- 高分辨率打印输出
- 专业用户队列 + API
- 人工复核 / 高级修复增购

### 5.5 NOT-DO（首期禁止范围）

| 类别 | 禁止项                                                                                                              | 理由                                                                                              |
|------|---------------------------------------------------------------------------------------------------------------------|---------------------------------------------------------------------------------------------------|
| 产品 | 法证级身份还原、`100% accurate`、`perfect restoration`                                                              | 论文与多产品承认身份保持仍是持续挑战（EVID-005）                                                  |
| 产品 | 换脸、虚构人物 / 头像生成、综合 PS 编辑器                                                                          | 与 ICP 与合规偏离                                                                                  |
| SEO  | 第一阶段批量制造程序化近义 Do 页                                                                                    | 与 `route-contract.csv` forbidden / thin-shell 规则冲突                                            |
| SEO  | 首期首页硬打 `AI photo restoration` / `old photo restoration` 等宽词                                              | 与 `seo-ia-strategy.md` §2.1 同义 Do 内嵌策略冲突                                                  |
| 商业 | 默认强制月订阅                                                                                                      | 长尾量级未证（`source-implementation-brief.md` §9.1 + EVID-007）                                  |
| 商业 | 在本 PRD 阶段内定 `单价 1–10 USD` / `批量 pack 意愿` / `LTV` 数字                                                  | EVID-006、EVID-008、EVID-009 全部 `REJECTED`；数字由苏账 04A 测算                                |
| 合规 | 强制登录前不显示结果（除非苏账测算豁免 + Owner 放行）                                                              | 见 §5.2                                                                                            |
| 营销 | `100% free` / `unlimited` / `always free` / `perfect restoration` 类未证表达                                       | 苏笔 Copy Freeze 闸门禁止                                                                          |
| 数据 | 将图片 URL、原文件名、人脸特征发送到 Analytics                                                                     | §8 隐私禁止                                                                                        |
| 许可 | 把 CodeFormer 标记为 `commercial_use = 是`                                                                          | EVID-010                                                                                           |
| 许可 | 把 GFPGAN 标记为 `commercial_use = 是`，未做 component-level triage                                               | EVID-011                                                                                           |
| 许可 | 把 FFHQ 公开子集作为 “已批准商业样本” / 称 FFHQ 为 “公开子集推荐”                                                 | EVID-012                                                                                           |
| 验证 | 把 “用户付费意愿 / 商业效果” 与 “benchmark + Copy Freeze + 合规” 混为一谈                                          | EVID-018；见 §4.5 验证职责 split                                                                   |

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

| 状态         | 触发                          | 终止条件                | 扣费 / 返还规则（与苏账合同冻结后生效）                |
|--------------|-------------------------------|-------------------------|--------------------------------------------------------|
| created      | 用户提交上传                  | 入库成功                | 不扣费                                                 |
| upload_validated | 四重校验通过             | 进入队列                | 不扣费                                                 |
| queued       | 任务入队                      | Worker 取出             | 不扣费                                                 |
| processing   | Worker 处理中                  | succeeded / failed / timed_out | 不扣费                                        |
| succeeded    | 模型推理完成                  | 用户下载 / 自动过期     | 仅在下载时按合同扣费；失败不扣                         |
| failed       | 模型拒绝 / 校验后处理失败     | 进入失败队列            | 不扣费；按苏盾 + 苏账退款口径处理                      |
| timed_out    | 超过处理超时阈值              | 进入失败队列            | 不扣费；可重试 1 次                                    |
| rejected     | 上传内容违反内容策略          | 立即结束                | 不扣费；记录审计                                       |
| downloaded   | 用户下载                      | 进入保留倒计时          | 一次性扣费；credits 消耗按合同                         |
| deleted      | 用户主动 / 自动过期           | 级联清理                | 退还未消耗 credits（如合同允许）                       |
| expired      | 保留期到                      | 级联清理                | 不返还                                                 |

> 任何“已扣费但失败”情形由苏账 + 苏盾在 G1 之后冻结具体阈值与通知模板；本 PRD 仅冻结规则形状。

---

## 7. 上传 / 删除 / 隐私要求（P0）

- 上传控件前端必须显示：最大尺寸（像素 + MB）、支持格式、隐私 / 删除简短提示。
- 服务端校验顺序：magic bytes → MIME → 文件大小 → 像素尺寸 → 人脸检测可行性；任一失败 → `rejected`。
- 文件名随机化：不得使用用户原文件名；UUIDv4 / 等价不可逆命名。
- 存储默认私有桶；对外仅签名 URL；签名 URL TTL 由后端 Data Contract 冻结（建议 ≤ 15 分钟）。
- 删除级联：原图 + 生成图（含候选）+ 缩略图 + 缓存 + 数据库引用 + 分析事件中的 `image_url` 字段 → 全部清理；删除操作写入 `AuditEvent`。
- 保留期默认值 `UNKNOWN_PENDING_OWNER`（`owner-decisions-v4.md` ODE-06/ODE-07）；PRD 文本冻结为 “Retention period is published on /privacy and enforced by automated deletion”。
- 训练用途：`/privacy` 必须明确 “不使用用户上传照片训练我们的模型”；如未来需要，必须 Owner 二次确认 + DPA 更新 + UI 重新提示。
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

### 8.2 业务指标（命名 + 维度占位，**禁止编造数字**）

- 首页到上传转化率（P50 / 时间窗 `UNKNOWN_PENDING_DATA`）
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

> 业务指标命名与维度可冻结，但 **任何数值都必须由上线后真实数据填充**；本 PRD 不得写任何数字。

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

| URL                                       | 角色             | Index      | Owner            | 阻塞                                                                |
|-------------------------------------------|------------------|------------|------------------|---------------------------------------------------------------------|
| `/`                                       | 首页 + 核心工具  | yes        | 苏笔 Copy Freeze | 详见 §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT                       |
| `/pricing`                                | 定价             | yes        | 苏账 + 苏笔      | 苏账未冻结                                                          |
| `/privacy`                                | 隐私             | yes        | 苏盾             | 苏盾未冻结                                                          |
| `/terms`                                  | 条款             | yes        | 苏盾             | 苏盾未冻结                                                          |
| `/refund`                                 | 退款             | yes        | 苏盾 + 苏账      | 二者均未冻结                                                        |
| `/contact`                                | 联系 + 删除请求  | yes        | 苏盾             | 苏盾未冻结                                                          |
| `/about`                                  | 实体说明         | yes        | Owner（品牌名）  | 品牌未冻结                                                          |
| `/faq`                                    | AEO              | conditional | 苏笔             | 与首页 FAQ 重复则不 index                                            |
| `/account`                                | 用户账户         | noindex    | 后端             | 鉴权                                                                |
| `/history`                                | 私有任务历史     | noindex    | 后端             | 鉴权                                                                |
| `/api/*`                                  | 后端 API         | noindex    | 后端             | signed URL                                                          |
| `/robots.txt`、`/sitemap.xml`、`/llms.txt` | ops 资源         | 否，200    | 后端 / 苏运维    | —                                                                   |

> **v4 修复（阶段 / 状态一致性）**：`route-contract.csv` 中阶段 2 页面（`/old-photo-restorer`、`/group-photo-face-restoration`、`/black-and-white-photo-restoration`、`/compare/gfpgan-vs-codeformer`、`/guides/does-ai-photo-restoration-change-faces`、`/guides/how-to-restore-an-old-family-photo`）的 `owner_phase` 均为 `phase2`、`priority` 均为 `P1`、`indexable` 均为 `no`、`noindex_reason` 均为 `no-until-capability-ships` 或 `no-until-evidence` 或 `no-until-unique-content`。**v4 不得**根据功能或特性热情把任何一条改成 `P1 launch` / `P2 launch` 或把 `indexable=no` 改成 `indexable=yes`。forbidden 路由（`/ai-face-photo-restoration` 等）按 `route-contract.csv` 的 `owner_phase=forbidden` 维持原状；状态语义为 “**不创建**”，不是 “创建后 noindex”。本表 §14 ST-028..ST-040 与 `route-contract.csv` 1:1 对齐。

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

| 项                                                         | 当前状态                          | 决定方                       | 阻塞                                                                |
|------------------------------------------------------------|-----------------------------------|------------------------------|---------------------------------------------------------------------|
| 品牌名                                                     | `UNKNOWN_PENDING_OWNER`           | Owner                        | `/about`、OG、llms.txt、社交账号                                    |
| 正式域名                                                   | `UNKNOWN_PENDING_OWNER`（来源实现简报 §7.2 闸门未通过前禁止购买） | Owner | 所有 canonical、OG url、sitemap host                                  |
| 推理模型 / API                                             | `UNKNOWN_PENDING_BENCHMARK`（EVID-010 / EVID-011） | 苏策（红队后） + Owner        | 模型选型 §12                                                         |
| Image Auto-Delete 上传保留期                                | `UNKNOWN_PENDING_OWNER`           | Owner + 苏盾                 | `/privacy` 文案、Data Contract retention                              |
| Image Auto-Delete 生成保留期                                | `UNKNOWN_PENDING_OWNER`           | Owner + 苏盾                 | `/privacy`、Data Contract retention                                   |
| 首次预览分辨率 / 次数                                      | `UNKNOWN_PENDING_OWNER_AND_SUZHANG` | Owner + 苏账                 | 漏斗阈值；EVID-006 / EVID-007 不接受猜测                              |
| 账户系统强制与否                                           | `UNKNOWN_PENDING_OWNER`           | Owner                        | 鉴权、KJF-2；详见 §5.2                                                |
| Credits / 价格 / 退款规则                                  | `UNKNOWN_PENDING_SUZHANG`         | 苏账                         | `/pricing`、`/refund`                                                |
| 支付服务                                                   | `UNKNOWN_PENDING_OWNER`           | Owner + 苏账                 | checkout 集成                                                        |
| Analytics 服务                                             | `UNKNOWN_PENDING_OWNER`           | Owner + 苏盾                 | 漏斗事件接入                                                         |
| 生产技术栈                                                 | `UNKNOWN_PENDING_OWNER`           | Owner + 后端 + 苏运维        | 部署合同                                                             |
| 第三方 AI 服务训练用途                                     | 默认 “不训练”                     | Owner 二次确认前不改变        | `/privacy`                                                            |

> 数字经济（单价 / 批量 pack / LTV / 留存曲线）**全部由苏账 04A 测算**，本 PRD 阶段不出现任何数字（EVID-006 / EVID-007 / EVID-008 / EVID-009）。**用户付费意愿 / 商业效果**类结论 `EVID-018 = REJECTED`，必须由后续私有产品实验 + 定价漏斗证据承担（见 §4.5）。

---

## 12. 模型与商业许可证 Triage（v4 维持 v3 修复）

| 候选                | License                                                                                              | 商业用途                                       | 训练 / 微调 | 备注 |
|---------------------|------------------------------------------------------------------------------------------------------|------------------------------------------------|-------------|------|
| GFPGAN              | 仓库 LICENSE：Apache-2.0（旧版本）；见 `https://github.com/TencentARC/GFPGAN`                        | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | 限制        | 官方 README 提示代码使用 InsightFace / facexlib 等第三方依赖；权重许可证与训练数据许可证需另做 component-level triage。**禁止**在 PRD / IA 阶段就将 GFPGAN 标注为 `commercial_use = 是` |
| CodeFormer          | 官方 LICENSE（`https://github.com/sczhou/CodeFormer`）                                                | **否**（官方 LICENSE 明示 “non-commercial use only; commercial use requires contacting contributors”） | 限制        | **禁止**把 CodeFormer 标记为 `commercial_use = 是`，除非 Owner 拿到 sczhou 显式书面授权并归档 |
| FFHQ                | `https://github.com/NVlabs/ffhq-dataset`（ffhq-dataset LICENSE）                                     | `UNKNOWN_PER_ASSET`                            | 限制        | 逐图记录 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`；FFHQ 是 `dataset candidate, UNKNOWN_PER_ASSET`，**不**推荐其作为 “已批准商业测试样本”；**不**称其为 “公开子集推荐” |
| C3 当前 SOTA 商用 API #1 | 服务条款                                                                                            | `UNKNOWN_PENDING_OWNER_TOS_REVIEW`             | 否          | 仅在 Owner 确认后接入                                                  |
| C4 当前 SOTA 商用 API #2 | 服务条款                                                                                            | `UNKNOWN_PENDING_OWNER_TOS_REVIEW`             | 否          | 仅在 Owner 确认后接入                                                  |
| C5 自研 / 微调       | 自托管                                                                                                | `UNKNOWN_PENDING_OWNER`                        | 限制        | 仅在 C1–C4 不达标时启用                                               |

> **v4 修复（benchmark 候选 fail-closed）**：v4 同时按 `model-benchmark-contract-v3.md` §2 的运行资格进一步约束：
> - CodeFormer：`GATED—NO_BY_DEFAULT; written commercial permission required`。
> - GFPGAN：`GATED—component/weight/dependency triage required`。
> - C3 / C4：`GATED—Owner budget + ToS + paid API authorization required`。
> - FFHQ 维持 `dataset candidate, UNKNOWN_PER_ASSET`；**不**称其为 “公开子集” / 推荐；优先 CC0 / 自有 / 合成（带 provenance）候选。
>
> 本节文字不是法律意见；归档的责任由 Owner + 苏盾在 G1 / G2 之间处理。

权威来源 URL / 检索日期（2026-08-16）：

- GFPGAN：`https://github.com/TencentARC/GFPGAN`（LICENSE 与 README）
- CodeFormer：`https://github.com/sczhou/CodeFormer`（LICENSE）
- FFHQ：`https://github.com/NVlabs/ffhq-dataset`（LICENSE）

---

## 13. 竞品最小竞争表（v4 维持 v3 列语义修复）

> 必须回应：在一个 Do 意图（`face photo restorer`）下，竞品公开证据普遍达到什么、我们是否可以低于 / 高于 / 故意不匹配。证据源：`competitor-capability-ledger.csv`（`OFFICIAL_CLAIM` / `OBSERVED_UI` / `RESEARCH_EVIDENCE`），`research-evidence-report.md` §4。
>
> **v4 维持 v3 列语义**：每一行严格做到 “must-match / outperform / intentionally-not-match 三列中恰有一列被填写（除明确注释行外）”；`强制登录前必须先看结果` 行 verdict 仅在 `intentionally-not-match` 列下填写。

| 能力 | must-match | outperform | intentionally-not-match | 证据源 | 用户可见承诺 | 验收 ID | 当前证明状态 |
|---|---|---|---|---|---|---|---|
| 公开支持 JPG/PNG/WEBP 上传 | must-match | — | — | `competitor-capability-ledger.csv` rows 4, 9, 12, 16 | `/` 上传控件 | AC-P0-UPLOAD-FORMATS | pending-implementation |
| 一键处理 + 前后对比 | must-match | — | — | 同上 | `/` 对比滑杆 | AC-P0-CONTRAST-UI | pending-implementation |
| 移动端流程走通 | must-match | — | — | `research-evidence-report.md` §4.2 | `/` 移动端 | AC-P0-MOBILE-E2E | pending-implementation |
| 失败 / 缺损不伪装成功 | — | outperform | — | `research-evidence-report.md` §4.3 “失败诚实度缺口” | `/` 失败状态 + 关单 | AC-P0-FAIL-CLOSED | pending-implementation |
| 身份保真可见：本地红队分数 + 失败样例 | — | outperform | — | `research-evidence-report.md` §4.3 “身份证据缺口” | `/` 限制块 + 后续 `/compare/gfpgan-vs-codeformer`（阶段 2） | AC-P0-GENERATION-FAITHFUL / AC-RISK-IDENTITY-CLAIM | pending-benchmark-data |
| 用户可控：三档强度 / face-only / per-face retry | — | outperform | — | `research-evidence-report.md` §4.3 “可控性缺口” | P1 `/` 三档开关 | AC-P1-THREE-INTENSITY-TIERS / AC-P1-FACE-ONLY-TOGGLE / AC-P1-MULTI-FACE-PER-FACE | pending-benchmark-data |
| 不向 Analytics 发送图片内容 | must-match | — | — | `source-implementation-brief.md` §8.1 | `/` 漏斗事件结构 | AC-P0-NOIMG-IN-ANALYTICS | pending-implementation |
| 强制登录前必须先看结果（即 “结果前强制登录墙”） | — | — | intentionally-not-match（`intentionally-not-match` 列下文字：pre-result mandatory login wall；我们故意**不**实现“看到结果前强制登录”，按 `prd-v4.md` §5.2 默认 “免登录 + 低分辨率预览 + 高清下载付费”） | `source-implementation-brief.md` §3.2 + `research-evidence-report.md` §4.2 “行业低摩擦为基本要求” | `/` 免登录 KJF-1 | AC-ND-MANDATORY-LOGIN | pending-implementation |
| 真人审 / 高级修复增购 | — | — | intentionally-not-match（P2 才考虑） | `source-implementation-brief.md` §3.4 | P2 `/` 增购块 | AC-P2-PRO-API | pending-owner |
| `100% free` / `unlimited` / `always free` 表达 | — | — | intentionally-not-match | `source-implementation-brief.md` §9.1 | `/` / `/pricing` 文案 | AC-ND-UNLIMITED-FREE | pending-copy-freeze |
| 阶段 1 程序化同义 Do 页 | — | — | intentionally-not-match | `route-contract.csv` forbidden + `seo-ia-strategy.md` §2.8 | `noindex` 强制 | AC-ND-PROGRAMMATIC-SYNONYM | pending-implementation |
| `/ai-face-photo-restoration` / `/restore-old-face-photos` / `/face-restorer` / `/face-photo-restore` / `/restore-old-photos` / `/restore-blurry-face-photo` / `/identity-preserving-photo-restoration` | — | — | intentionally-not-match（路由层不创建；状态语义为 forbidden = “不创建”，不是 “创建后 noindex”） | `route-contract.csv` rows 19-25 | 路由层不创建 | AC-ND-PROGRAMMATIC-SYNONYM | pending-implementation |

---

## 14. 页面 / 屏幕 / 状态矩阵（自包含；Owner 打开 PRD 即可读）

> 每行：route/screen + phase/index state + 任务 + 数据 / 素材依赖 + 状态 (error/empty/loading/success) + owner + blocker + 验收 ID。
>
> **v4 修复（阶段 / 状态一致性）**：本表所有 phase2 行（ST-028..ST-033）维持 `route-contract.csv` 的 `owner_phase=phase2` + `priority=P1`（其中 `ST-033 /guides/how-to-restore-an-old-family-photo` 由 v3 的 `phase2 / P2-gated` 改为 `phase2 / P1`，与 `route-contract.csv` 一致）+ `indexable=no`；forbidden 行（ST-034..ST-040）维持 `owner_phase=forbidden` + `priority=P-forbidden` + 状态语义为 “不存在 / 不创建”。

| ID     | 路由 / 屏幕                                              | Index           | 阶段                  | 用户任务                                  | 数据 / 素材依赖                                              | 状态集                                                                | Owner                | Blocker                              | 验收 ID                                                |
|--------|----------------------------------------------------------|-----------------|-----------------------|-------------------------------------------|--------------------------------------------------------------|------------------------------------------------------------------------|----------------------|--------------------------------------|--------------------------------------------------------|
| ST-001 | `/` (Hero + Upload)                                       | yes             | P0                    | 进入首页，看到定义 + 上传控件              | 文案冻结（§4.2 + 苏笔 05）、上传控件组件                    | loading（首屏渲染）/ loaded / error（首屏 JS 失败 fallback）             | 苏笔 + 苏设计 + 后端 | Copy Freeze / Visual Source          | AC-P0-SEO-METADATA                                     |
| ST-002 | `/` (Before/After)                                        | yes             | P0                    | 看到合法授权样本对比                      | 合法授权样本（含 FFHQ 逐图 `EVID-012` 与 / 或 CC0 替代）     | empty（未准备样例）/ loaded                                              | 苏设计 + 苏策        | 合法样本                             | AC-P0-CONTRAST-UI                                      |
| ST-003 | `/` (How it works)                                        | yes             | P0                    | 了解三步流程                              | 文案 / 示意图                                                | loaded                                                                  | 苏笔                 | Copy Freeze                          | AC-P0-SEO-METADATA                                     |
| ST-004 | `/` (Identity Preservation Block)                         | yes             | P0                    | 看到三档强度 + 安全帽                      | 文案 + 图形                                                  | loaded                                                                  | 苏笔 + 苏设计        | Copy Freeze / Visual Source          | AC-P0-FAQ-ANSWERS-TRUTHFUL                             |
| ST-005 | `/` (FAQ block)                                           | yes             | P0                    | 看到 10 题答案                            | 答案与真实实现一致                                          | loaded                                                                  | 苏笔                 | Copy Freeze                          | AC-P0-FAQ-ANSWERS-TRUTHFUL                             |
| ST-006 | `/` (Pricing CTA)                                         | yes             | P0                    | 进入 `/pricing`                            | `/pricing` 至少占位 200                                      | loaded                                                                  | 苏笔 + 苏盾          | `/pricing` 占位                      | AC-P0-LEGAL-PAGES-200                                  |
| ST-007 | `/` (AI-citable Key Facts)                                | yes             | P0                    | 检索引擎 / 智能体可读                      | Key Facts 表述与 §4.2 / §7 一致                              | loaded                                                                  | 苏笔 + 苏引          | Copy Freeze                          | AC-P0-SEO-METADATA                                     |
| ST-008 | 上传控件 submit                                            | —               | P0                    | 提交文件                                  | `File`                                                       | idle / submitting / accepted / rejected（type / size / pixel）           | 后端                 | §7 实现                              | AC-P0-UPLOAD-FORMATS / AC-P0-UPLOAD-SERVER-VALIDATION  |
| ST-009 | 检测                                                       | —               | P0                    | 自动检测人脸                              | 推理前置                                                     | running / succeeded（≥1 face）/ no_face_detected                        | 后端                 | 模型 / 检测器                        | AC-P0-DETECTION-MULTI-FACE                             |
| ST-010 | 生成                                                       | —               | P0                    | 按 Faithful 强度推理                       | 模型权重 + 推理服务                                          | queued / processing / succeeded / failed / timed_out                    | 后端                 | EVID-010 / EVID-011 / EVID-005       | AC-P0-GENERATION-FAITHFUL / AC-P0-FAIL-CLOSED         |
| ST-011 | 前端对比滑杆                                               | yes (在 `/`)    | P0                    | 原图 / 修复图对比                          | 原图 + 修复图 signed URL                                     | loading / loaded / zoomed / error                                        | 前端 + 苏设计        | 视觉资源                             | AC-P0-CONTRAST-UI                                      |
| ST-012 | 下载                                                       | —               | P0                    | 下载高清结果                              | signed URL TTL                                              | requesting / granted / forbidden / expired                              | 后端                 | Data Contract                        | AC-P0-DOWNLOAD-SIGNED-URL                             |
| ST-013 | 删除 (用户主动)                                            | —               | P0                    | 删除原图 / 生成图 / 缓存                    | 鉴权 + 级联                                                  | requested / verified / completed / partial                              | 后端 + 苏盾          | §7 实现                              | AC-P0-DELETE-CASCADE                                    |
| ST-014 | 删除 (自动过期)                                            | —               | P0                    | 保留期到自动清理                          | TTL job                                                     | scheduled / running / completed                                         | 后端                 | ODE-06 / ODE-07                      | AC-P0-RETENTION-PUBLISHED                              |
| ST-015 | `/pricing`                                                  | yes             | P0                    | 看到价格 / 订阅                            | 苏账 04A 数字                                                | placeholder / forked / published                                         | 苏账 + 苏笔          | 苏账未冻结                           | AC-P0-LEGAL-PAGES-200                                  |
| ST-016 | `/privacy`                                                  | yes             | P0                    | 看到隐私政策                              | 苏盾 04B 草案                                                | placeholder / forked / published                                         | 苏盾                 | 苏盾未冻结                           | AC-P0-LEGAL-PAGES-200 / AC-P0-RETENTION-PUBLISHED / AC-ND-TRAINING-USE |
| ST-017 | `/terms`                                                    | yes             | P0                    | 看到条款                                  | 苏盾 04B                                                    | placeholder / forked / published                                         | 苏盾                 | 苏盾未冻结                           | AC-P0-LEGAL-PAGES-200                                  |
| ST-018 | `/refund`                                                   | yes             | P0                    | 看到退款规则                              | 苏盾 + 苏账 04A/04B                                          | placeholder / forked / published                                         | 苏盾 + 苏账          | 双方均未冻结                          | AC-P0-LEGAL-PAGES-200                                  |
| ST-019 | `/contact`                                                  | yes             | P0                    | 提交联系 / 删除请求                        | 真实联系方式 + 删除请求 channel                              | loaded / submitted / failed                                              | 苏盾                 | 苏盾未冻结                           | AC-P0-LEGAL-PAGES-200                                  |
| ST-020 | `/about`                                                    | yes             | P0                    | 看到品牌 / 实体说明                        | 品牌名 + 实体文案                                            | placeholder / forked / published                                         | Owner + 苏笔          | 品牌未冻结                           | AC-P0-LEGAL-PAGES-200                                  |
| ST-021 | `/faq`                                                      | conditional     | P0                    | FAQ 与首页不同时独立                      | FAQ 内容                                                     | placeholder / forked / published / noindex                              | 苏笔                 | Copy Freeze                          | AC-P0-FAQ-ANSWERS-TRUTHFUL                             |
| ST-022 | `/account`                                                  | noindex         | P0                    | 鉴权后用户账户                            | cookie / session                                             | unauth / auth / error                                                   | 后端                 | 鉴权                                 | n/a（noindex）                                          |
| ST-023 | `/history`                                                  | noindex         | P0                    | 鉴权后任务列表                            | 用户 + 任务记录                                              | unauth / auth / empty / loaded / error                                  | 后端                 | 鉴权                                 | n/a（noindex）                                          |
| ST-024 | `/api/*`                                                    | noindex         | P0                    | 上传 / 生成 / 下载 / 删除                  | API key / signed URL                                         | 401 / 429 / 2xx / 4xx / 5xx                                             | 后端                 | API Key                              | n/a（noindex）                                          |
| ST-025 | `/robots.txt`                                               | 200，非 HTML   | P0                    | 抓取规则                                  | 静态文件                                                     | 200                                                                     | 后端 + 苏运维        | —                                    | AC-P0-OPS-RESOURCES-200                                |
| ST-026 | `/sitemap.xml`                                              | 200，非 HTML   | P0                    | sitemap                                   | 路由索引                                                     | 200                                                                     | 后端 + 苏运维        | —                                    | AC-P0-OPS-RESOURCES-200                                |
| ST-027 | `/llms.txt`                                                 | 200，非 HTML   | P0                    | AI-citable Key Facts                      | Key Facts 结构化                                              | 200                                                                     | 苏笔 + 后端          | Copy Freeze                          | AC-P0-OPS-RESOURCES-200                                |
| ST-028 | `/old-photo-restorer`                                       | noindex         | phase2 / P1            | 整图修复场景                              | 整图能力                                                     | gated（保持 no-until-capability-ships）                                  | 苏策 + 苏设计        | 整图能力                             | AC-P2-SCRATCH-CREASE                                    |
| ST-029 | `/group-photo-face-restoration`                            | noindex         | phase2 / P1            | 多人脸场景                                | per-face 选择 + benchmark                                    | gated（保持 no-until-capability-ships）                                  | 苏策 + 苏设计        | 多人脸 benchmark                     | AC-P1-MULTI-FACE-PER-FACE                              |
| ST-030 | `/black-and-white-photo-restoration`                       | noindex         | phase2 / P1            | 黑白保留 / 着色                          | benchmark                                                    | gated（保持 no-until-capability-ships）                                  | 苏策 + 苏设计        | B&W keep + colorize                  | AC-P1-BW-KEEP-AND-COLORIZE                             |
| ST-031 | `/compare/gfpgan-vs-codeformer`                            | noindex         | phase2 / P1            | 模型对比                                  | 真实红队数据                                                 | gated（保持 no-until-evidence）                                          | 苏策                 | EVID-010 / EVID-011                  | AC-ND-FAKE-AGGREGATE-RATING                            |
| ST-032 | `/guides/does-ai-photo-restoration-change-faces`           | noindex         | phase2 / P1            | 身份风险 Know                            | 真实失败样例 + 引用                                          | gated（保持 no-until-evidence）                                          | 苏策                 | EVID-005                             | AC-RISK-IDENTITY-CLAIM                                  |
| ST-033 | `/guides/how-to-restore-an-old-family-photo`               | noindex         | phase2 / P1            | HowTo Know                               | 独特 HowTo 内容                                              | gated（保持 no-until-unique-content）                                    | 苏笔 + 苏策          | 独特内容                             | AC-P0-CONTRAST-UI（间接）                               |
| ST-034 | `/ai-face-photo-restoration`                               | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | forbidden                            | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-035 | `/restore-old-face-photos`                                 | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | forbidden                            | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-036 | `/face-restorer`                                           | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | forbidden                            | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-037 | `/face-photo-restore`                                      | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | forbidden                            | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-038 | `/restore-old-photos`                                      | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | forbidden                            | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-039 | `/restore-blurry-face-photo`                               | 不存在（除唯一解） | forbidden-then-P1-conditional / P-forbidden | —         | —                                                            | —                                                                        | 苏引 + 苏策          | 唯一配置 + 样本 + FAQ                | AC-ND-PROGRAMMATIC-SYNONYM                             |
| ST-040 | `/identity-preserving-photo-restoration`                  | 不存在（不创建） | forbidden / P-forbidden | —                                       | —                                                            | —                                                                        | 苏引 + 苏策          | product principle not landing        | AC-ND-PROGRAMMATIC-SYNONYM                             |

> 任何不在本矩阵内的新路由 / 屏幕，必须先回写 `route-contract.csv` + `keyword-page-map.csv` 并通过 SEO Gate。

---

## 15. 视觉风格简报（Visual Style Brief）

> 本节是给苏设计 06 的 brief 输入，不是最终设计。Owner / 苏设计可在 06 中推翻 / 细化，但**禁止**出现违反 15.1 — 15.9 的内容。

### 15.1 视觉原则（原则层）

- **克制的工具感**：第一阶段不要 “AI 强营销” 视觉（霓虹 / 渐变 / 3D 拟物），与 “identity preserving” 的产品语义直接冲突；倾向 简约 / 中性 / 印刷质感。
- **说明先于装饰**：在每张图 / 每条声明旁，**强制**配 `<figure>` + `<figcaption>` 或等价的“可读解释”。视觉不能掩盖身份不确定性。
- **暖色优先于亮色**：黑白 / 褪色家庭老照片的主要情绪；高对比色仅用于状态 / 错误反馈。

### 15.2 语气（与 §4.2 共锁）

- 主：designed to prioritize identity preservation
- 副：AI may add plausible details not in the original
- 禁用：`100% accurate`、`perfect restoration`、`unblur any photo`、`always free`、`unlimited`

### 15.3 视觉层级

```
H1（品牌 / 行为）
│
├── Hero + Upload CTA（最高层级）
│
├── Before / After（视觉 + 解释并重）
│
├── Identity Preservation（三档强度 + 默认 Faithful）
│
├── How it works（3 步）
│
├── Limitations（“AI may add plausible details…”）
│
├── FAQ（AEO 友好）
│
└── Footer + Legal
```

### 15.4 信任外观

- Before / After 图必须**压缩**到合理 webp/avif，**始终带 width/height**。
- 全部示例图必须有 `figcaption` 写明：是否为合法授权 / 是否为合成样例 / 是否经过某模型。
- 客户支持 / 安全 / 隐私相关文案必须在视觉上**不喧宾夺主**但**可达**（不藏在 footer 折叠里）。

### 15.5 Before / After 呈现

- 默认展示一条滑杆对比（左侧原图 / 右侧修复图）。
- 必须支持键盘左右切换、放大 / 缩小、移动端滑块。
- 必须具备**视觉降级**能力：服务端未提供对比图时，显示静态 placeholder + 用户主动重试按钮。
- **禁止**把疑似 “整容级别” 前后对比作为默认样例；示例必须标注拍摄 / 修复参数。

### 15.6 移动端行为

- 上传控件使用系统级 file picker（iOS HEIC / Android WebView）。
- 对比滑杆在 360px 宽度下仍可单手操作。
- 加载状态：必须有非动画替代方案（prefers-reduced-motion）。
- 字体行高 ≥ 1.5；触摸目标 ≥ 44px。

### 15.7 错误 / 低置信度外观

- 失败关门用例（`no_face_detected` / `multi_face_partial` / 严重模糊 / 推理失败 / 超时）必须有显式失败外观，**不得**与成功状态共用视觉。
- 失败文案必须**避免**颜色作为唯一信号（颜色 + 图标 + 文本）。
- 显著低置信度（`low_confidence`）角标必须可关闭、可重试，且**不遮挡**核心面部。
- 错误页 / 异常页必须包含返回首页 / 联系客服的可达 CTA。

### 15.8 无障碍

- 颜色对比度 WCAG AA。
- 全部交互控件键盘可达。
- 错误提示不仅靠颜色。
- 图像提供等价的 alt 文本；示例图 alt 不得包含不可被人理解的 model id。

### 15.9 禁止视觉 pattern

- 任何 `100%` / `perfect` / `military-grade` / `government-grade` / `forensic-grade` 视觉徽章。
- 任何 “celebrity / newspaper 引用” 类营销图（除非有书面授权并归档）。
- 与上游 SEO/IA Gate frozen schema 矛盾的视觉（如自己写 `aggregateRating` 星星）。
- “一键换脸 / 变年轻 / 变美” 类副效果暗示。

---

## 16. 里程碑（timebox + 入口 / 出口 + 范围切除规则）

### 16.1 时间盒（timebox）

> **v4 修复（DAG 单一权威顺序）**：v3 §16.1 timebox 把 `03A 模型红队 / 阈值冻结` 排在第一行（PRD v3 接受即启动），与 §16.3 “实际 benchmark 在 04A + 04B 之后” 自相矛盾。v4 §16.1 timebox **唯一顺序**：`04A 定价合同` + `04B 合规合同` 并列第一；`03A-real-execution 实际 benchmark` 在 04A + 04B 均 `DONE_ACCEPTED` 之后启动；不再出现 “03A 入口 = PRD accepted” 的措辞。

| 阶段                                          | Timebox | 入口条件                                                                                                                                       | 出口条件（gate）                                                                                            |
|-----------------------------------------------|---------|------------------------------------------------------------------------------------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------|
| 04A 定价合同                                  | 5 天    | G1-2 = 是（04A 入口**仅**要求 G1-2 = 是；OD-11..16 是 04A 的**输出**而非**入口**）                                                              | 苏账 `?` + 苏盾 `?` thresholds + Owner ODE-11..16 布尔                                                        |
| 04B 合规合同                                  | 5 天    | G1-3 = 是（04B 入口**仅**要求 G1-3 = 是；OD-06..10 是 04B 的**输出**而非**入口**）                                                              | 苏盾 §10 数据清单 + 第三方映射 + 保留期 + 训练用途                                                          |
| 03A-real-execution 实际 benchmark / 阈值冻结 | 7 天    | 04A `DONE_ACCEPTED` + 04B `DONE_ACCEPTED` + 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权齐备                              | `model-benchmark-contract-v3.md` §10 阈值填写 + 苏笔完成 §15.1 / §15.2 安全帽文案初稿                      |
| 05 Copy Freeze                                | 3 天    | 04A + 04B + 03A-real-execution 阈值冻结                                                                                                       | 苏笔 全部 §4.2 / §4.3 / 安全帽文案冻结                                                                      |
| 06 Visual Source                              | 5 天    | 05                                                                                                                                            | 苏设计 视觉真源 + 桌面 / 移动双截图                                                                          |
| 07 API / Data Contract                        | 7 天    | 05 + 06                                                                                                                                        | 后端 状态机 + 幂等键 + 删除级联 + 字段冻结                                                                  |
| 08 前端 + 后端实现                            | 14 天   | 06 + 07                                                                                                                                        | 候选 build                                                                                                  |
| 09 Triple Gate 复核                           | 3 天    | 08                                                                                                                                            | 苏策 + 苏引 + 苏盾 三道 Gate 全部 PASS                                                                       |
| 10 独立 QA                                    | 5 天    | 09                                                                                                                                            | QA GO + 缺陷 P0 关闭                                                                                       |
| G3 Release                                    | —       | 10                                                                                                                                            | Owner 显式布尔 ODE-33..37                                                                                   |
| 11 部署 / 索引 / 复盘                         | 3 天    | G3                                                                                                                                            | 上线 + 7 / 30 天复盘                                                                                         |

> 本表 timebox 是建议；不为每张卡强制硬截止。**任何超出 timebox 一倍未推进 → 触发 §16.4 范围切除评估**。

### 16.2 依赖入口 / 出口（v4 修复）

- 03-prd 出口：本 PRD `DONE_ACCEPTED` + Owner G1
- 04A 入口：**仅** G1-2 = 是（**不**要求 OD-11..16 已决定；OD-11..16 是 04A 的输出不是入口）
- 04B 入口：**仅** G1-3 = 是（**不**要求 OD-06..10 已决定；OD-06..10 是 04B 的输出不是入口）
- 03A-real-execution 入口：04A `DONE_ACCEPTED` + 04B `DONE_ACCEPTED` + 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权齐备
- 05 入口：04A + 04B `DONE_ACCEPTED` + 03A-real-execution 阈值冻结
- 06 入口：05 `DONE_ACCEPTED`
- 07 入口：05 + 06 `DONE_ACCEPTED` + G2 显式布尔
- 08 入口：06 + 07 `DONE_ACCEPTED`
- 09 入口：08 候选 build
- 10 入口：09 PASS
- 11 入口：G3 显式布尔

### 16.3 模型 benchmark / 阈值冻结在断言之前的强制顺序（v4 单一权威）

```
Product Gate PASS
   → Owner G1 (3 项: G1-1 PRD 方向 / G1-2 04A 授权 / G1-3 04B 授权)
   → 04A 苏账 定价合同 启动 (入口仅要求 G1-2 = 是)
   → 04B 苏盾 合规合同 启动 (入口仅要求 G1-3 = 是)
   → 04A accepted + 04B accepted
   → 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权
   → 03A-real-execution 实际 benchmark (model-benchmark-contract-v3.md §3 + §4)
   → 阈值冻结 (model-benchmark-contract-v3.md §10 / §11)
   → 断言 / 模型选型
```

> **v4 修复（单一权威顺序）**：v3 §16.3 与 §16.1 / §16.2 之间存在先后措辞不一致。v4 §16.1 / §16.2 / §16.3 三者共同表达**同一**流水线顺序，不再出现 “03A 入口 = PRD accepted” 或 “03A 排在 04A / 04B 之前” 的措辞。本阶段只**冻结合同**（`model-benchmark-contract-v3.md`），不发起任何实际推理 / API 调用 / 数据集采集。
>
> **04A 入口仅要求 G1-2 = 是**；不要求 OD-11..16（定价细节）已决定，因为 OD-11..16 是 04A 的**输出**而非**入口**。
>
> **04B 入口仅要求 G1-3 = 是**；不要求 OD-06..10（保留期 / 训练用途）已决定，因为 OD-06..10 是 04B 的**输出**而非**入口**。
>
> 任何关于 “默认档可用”、“文案可上线”、“P1 能力可上线” 的论证，必须在 **`model-benchmark-contract-v3.md` §10 阈值填写** 之后；阈值未冻结即下结论 = 越权。

### 16.4 范围切除规则（scope cut）

- 超出 timebox 一倍未推进 → 自动将后续 P1 / P2 切片降级为 backlog，并在 `project-control.md` 记录。
- 任何 P0 缺陷 → 阻塞当前阶段 Go；不可绕过。
- 任何 Owner-only 动作未授权 → 取消 / 暂停；不进入下一阶段。
- 任何上游哈希校验失败 → 立刻 BLOCKED；不修改上游 Gate。

### 16.5 不可切除的硬约束（与 §11 / §G 重锁）

- 域名 / DNS / 部署 / 真实支付 / 真实用户照片 / 索引 / 公开发布 — **全部 Owner 显式布尔**。
- 不在 PRD 阶段写任何单价 / LTV / 留存数字。
- 不在 PRD 阶段把 CodeFormer 标记为 `commercial_use = 是`。
- 不在 PRD 阶段把 FFHQ 推荐为 “已批准商业样本” / “公开子集”。
- 不在 PRD 阶段把 “产品 wedge / 商业效果 / 用户付费意愿” 与 “benchmark + Copy Freeze + 合规” 混为一谈（`EVID-018 = REJECTED`，见 §4.5）。

---

## 17. 风险登记

| ID         | 类别 | 风险                                                                                          | 触发条件                                                              | 缓解                                                                                                              | Owner    |
|------------|------|-----------------------------------------------------------------------------------------------|-----------------------------------------------------------------------|-------------------------------------------------------------------------------------------------------------------|----------|
| R-PRD-01   | 产品 | “修清楚但不像本人”被用户视为失败                                                              | 模型默认档输出身份漂移明显                                          | Faithful 默认 + 失败关门 + 限制文案 + 红队门槛                                                                   | 苏策     |
| R-PRD-02   | SEO  | 营销强度用语提前上线                                                                          | Copy 未冻结前落地                                                    | 苏笔 Copy Freeze 闸门 + Schema 禁编造                                                                            | 苏笔     |
| R-PRD-03   | 合规 | `/privacy` 与真实数据流漂移                                                                  | 后端实现与文案分裂                                                  | 苏盾 Compliance Gate + QA 端到端                                                                                   | 苏盾     |
| R-PRD-04   | 商业 | 免费预览成本失控                                                                              | 滥用 + 高分辨率免费                                                  | 苏账测算 + rate-limit + 水印                                                                                       | 苏账     |
| R-PRD-05   | SEO  | 同义 Do 页蚕食 `/`                                                                            | 误创建 forbidden route                                              | route-contract.csv + QA noindex 检查                                                                               | 苏策 QA  |
| R-PRD-06   | 模型 | 第三方模型许可证不允许商业用途                                                              | 选型未做 License Triage                                              | `model-benchmark-contract-v3.md` §6 + §12                                                                          | 苏策     |
| R-PRD-07   | 工程 | 状态机不一致导致重复扣费                                                                      | 后端实现未冻结幂等                                                    | Data Contract + 失败返还测试                                                                                       | 后端     |
| R-PRD-08   | 数据 | 真实用户照片被用作训练                                                                        | 未授权变更数据用途                                                  | `/privacy` 硬规则 + Owner 二次确认闸门                                                                             | 苏盾     |
| R-PRD-09   | 法证 | 用户拿结果做法律 / 移民用途                                                                  | 站点未明确限制                                                      | NOT-DO 列表 + `/about` / `/terms` 显式限制                                                                         | 苏盾     |
| R-PRD-10   | 体验 | 强制登录墙拉低首页转化                                                                        | Owner 误决策                                                        | §5.2 默认路径 + unit economics 豁免条款                                                                            | 苏策     |
| R-PRD-11   | 法证 | 在 PRD 阶段编造数字 / 营销强度                                                                | 缺证据                                                              | §3 证据状态账本 + 苏引 + 苏盾 复核                                                                                 | 苏策     |
| R-PRD-12   | 许可 | 把 CodeFormer / GFPGAN / FFHQ 错误标记为商业可用                                              | 选型未做 License Triage                                              | §12 + `model-benchmark-contract-v3.md` §6                                                                          | 苏策     |
| R-PRD-13   | 流程 | 阈值未冻结即下结论                                                                            | 顺序错位                                                            | §16.3 强制顺序（单一权威）                                                                                          | 苏策     |
| R-PRD-14   | 公共 | 忽略 forbidden 路由创建 `/restore-blurry-face-photo` 薄页                                     | 误开新路由                                                          | 路由层 + QA + route-contract.csv                                                                                    | 苏引 + 苏策 |
| R-PRD-15   | 验证 | **v4 新增**：把 “用户付费意愿 / 商业效果” 当作可由 benchmark + Copy Freeze + 合规 共同证明     | §4.5 验证职责 split 缺失 / §1 §4.1 §17 隐含混一                       | §4.5 显式 split：技术 identity drift = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（`EVID-018 = REJECTED`） | 苏策     |
| R-PRD-16   | DAG   | **v4 新增**：03A 入口被错写为 “PRD accepted”                                                   | timebox 表第一行写 “03A 入口 = PRD accepted”                          | §16.1 / §16.2 / §16.3 单一权威顺序；04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是；03A-real-execution 在 04A + 04B accepted 之后 | 苏策     |

---

## 18. 验收清单自检（v4 修复 v3 残留）

- [x] PRD 不只是关键词说明，而是可开发产品（包含用户流程、状态机、NFR、接口占位、风险、视觉 brief）。
- [x] 每个 indexable 页面有真实价值与用户任务（与 `route-contract.csv` 对齐）。
- [x] NOT-DO 明确（§5.5 + §12）。
- [x] 设计 / 文案 / 前后端都知道交付边界（§5–§10、§11、§13、§15、§16）。
- [x] 不存在未经证据证明的效果宣称（§3、§4.1、§12）。
- [x] 与上游 SEO/IA Gate 哈希一致（首行）。
- [x] 不包含域名购买、DNS、生产、支付、真实用户数据、索引、公开发布等 Owner-only 动作（§11 / §G 全部标记 `UNKNOWN_PENDING_OWNER`）。
- [x] 包含明确证据状态账本（§3：FACT / HYPOTHESIS / UNKNOWN / REJECTED）。
- [x] 包含竞品最小竞争表（§13）。
- [x] 包含自包含页面 / 屏幕 / 状态矩阵（§14，不依赖 CSV）。
- [x] 包含视觉风格简报（§15）。
- [x] 包含里程碑时间盒 + 入口 / 出口 + 范围切除规则（§16）。
- [x] 包含显式 `validate_prd.py` 通过证据（见 `prd-v4-validation-report.md`）。
- [x] 修复 CodeFormer / GFPGAN / FFHQ 许可证表述（§12 + §5.5）。
- [x] 修复首页路由阻塞（§2.2 + §16.3）。
- [x] 修复 v1 中被拒绝的 `1–10 USD` / `social sharing` / `bulk pack` / `LTV` 断言（§3 EVID-006..009 + §11）。
- [x] 修复 v2 中 “身份保真 + 用户可控” 与 EVID-005 / EVID-015 的状态不一致：v4 §1 维持 v3 “已选产品原则 + HYPOTHESIS”，与 §3 一致。
- [x] 修复 v2 中 “各类别下限的最大值 = 23” 的数学错误：v4 §3 EVID-014 + `model-benchmark-contract-v3.md` §3.2 删除类别下限总计行，仅保留 `len(unique_image_id) ≥ 23` 独立硬下限。
- [x] 修复 v3 中 benchmark 实际执行被排在 04A / 04B 之前：v4 §16.1 / §16.2 / §16.3 单一权威顺序；04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是。
- [x] 修复 v3 §13 “强制登录前必须先看结果” 列语义颠倒：v4 §13 维持 “intentionally-not-match（pre-result mandatory login wall）”。
- [x] 修复 v3 中 `EVID-\`HYPOTHESIS\`` 语法错误：v4 §3 全部维持纯文本状态。
- [x] 修复 v3 中 EVID-001 误用作 “几乎所有 P0 项的支撑”：v4 §5.1 把 `关联 EVID` 列在 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求行改为 `—`，`证据形态` 列明确 `PRODUCT_REQUIREMENT` + 真实源合同。
- [x] **v4 新增**：修复 v3 类别下限总和行（`策划下限总和 = 23` 暗示类别算术）：v4 整行删除；§3.2 文档化 “不公布任何类别下限总计行”。
- [x] **v4 新增**：修复 v3 候选优先级列无条件 `必跑`：v4 §2 把 “评测优先级” 改为 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE`。
- [x] **v4 新增**：修复 v3 §14 ST-033 `/guides/how-to-restore-an-old-family-photo` 标 `phase2 / P2-gated` 与 `route-contract.csv` `phase2 / P1` 不一致：v4 §14 ST-033 改为 `phase2 / P1`。
- [x] **v4 新增**：修复 v3 §1 / §4.1 / §17 隐含 “产品 wedge / 商业效果可由 benchmark + Copy Freeze + 合规 共同证明”：v4 §4.5 显式 split 验证职责；§3 EVID-018 = REJECTED；§17 R-PRD-15 列入风险登记。

---

## 19. 与 SEO/IA / Route Contract 的追溯

- 所有 indexable 页面均与 `docs/seo/route-contract.csv` 行对齐；任何新增页必须先回写 CSV 并经 SEO Gate。
- 所有 keyword 映射必须出现在 `docs/seo/keyword-page-map.csv`；新增 / 调整关键词同样需要回写。
- 阶段 2 页面（`/old-photo-restorer`、`/group-photo-face-restoration`、`/black-and-white-photo-restoration`、`/compare/gfpgan-vs-codeformer`、`/guides/does-ai-photo-restoration-change-faces`、`/guides/how-to-restore-an-old-family-photo`）在本 PRD 内仅冻结其 index 闸门，不授权开放。
- 完整追溯见 `docs/prd/traceability-matrix-v4.csv`。

---

## 20. 下游交接（Owner G1 候选）

下一阶段：等待 Owner 对 PRD v4 + 模型红队合同 v3 + 验收矩阵 v4 + 追溯矩阵 v4 的 G1 确认。

**G1 通过后并行启动**：

- 苏账（04A）定价与单位经济（不得在 PRD 阶段做）
- 苏盾（04B）合规边界（不得在 PRD 阶段做）

**G1 最小决策集（owner-decisions-v4.md §A）**：仅 3 个决策项：

1. 批准 / 拒绝 / 要求修改 PRD v4 方向与范围；
2. 授权 04A 定价分析（**04A 入口仅此一项**；OD-11..16 是 04A 输出不是入口）；
3. 授权 04B 合规 / 安全分析（**04B 入口仅此一项**；OD-06..10 是 04B 输出不是入口）。

**未授权范围（直到后续 Owner 显式布尔）**：

- 品牌 / 域名、价格数字、保留期、支付、模型选型、benchmark 实际执行、技术栈、DNS / 部署 / 索引 / 公开发布均**不**在 G1 必答范围。
- 苏笔 05 Copy Freeze（依赖定价 + 合规）
- 苏设计 06（依赖 Copy Freeze）
- 后端 07 API/Data Contract（依赖 G2 Owner 实现授权）
- 前端 / 后端 08 实现
- 09 PM/SEO/Compliance 复核
- 10 独立 QA
- G3 Release、11 部署、12 复盘

详细交接格式见 `docs/prd/handoff-to-owner-g1-v4.md`。

---

## 21. 交付物（Deliverables）

```text
docs/prd/prd-v4.md                            本文件
docs/prd/model-benchmark-contract-v3.md       model benchmark contract v3
docs/prd/acceptance-matrix-v4.csv             验收矩阵 v4
docs/prd/traceability-matrix-v4.csv           追溯矩阵 v4
docs/prd/owner-decisions-v4.md                Owner 待决策 v4
docs/prd/handoff-to-owner-g1-v4.md            G1 handoff v4
docs/prd/prd-v4-validation-report.md          验证报告
```

---

## 22. 验收清单（Acceptance Checklist）

```text
[x] NOT-DO 显式列出（§5.5 + §12 NOT-DO 表）
[x] 首页 IA（§14 矩阵中 ST-001..ST-007 + §15 视觉层级）
[x] SEO 页面矩阵（§14 完整 ST-001..ST-040 + §9.1 表 + 阶段 2 gated）
[x] 交付物（§21）
[x] 验收清单（§18 + §22）
[x] 下游交接（§20）
```

---

## 23. 下游交接（Downstream Handoff）

下一阶段：Owner G1 确认（v4）。Owner G1 最小决策集见 `docs/prd/owner-decisions-v4.md` §I（3 项）。G1 通过后并行启动 苏账 04A + 苏盾 04B；其他 Owner 决策在后续 Owner 显式布尔到位后才进入 05 / 06 / 07 / 08 / 09 / 10 / G3 / 11 / 12。本阶段不发起任何下游任务。

---

[WAITING_ORCHESTRATOR_PRODUCT_GATE]