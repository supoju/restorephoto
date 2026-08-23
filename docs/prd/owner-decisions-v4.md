# Face Photo Restorer — Owner 待决策清单 v4（G1 候选输入）

- project_slug：`face-photo-restorer`
- 阶段：03-prd（v4 候选，取代 v1 / v2 / v3 已被否定的候选）
- 角色：苏策 / `suyy-pm`
- 用途：Owner 在收到 PRD v4 + 模型红队合同 v3 + 验收 / 追溯矩阵 v4 后，按 **§A G1_REQUIRED_NOW** 一次性确认。`FUTURE_NOT_BLOCKING_G1` 项不阻塞 G1，可在后续阶段由对应角色在对应 Owner 闸门（G2 / G3 等）确认。
- 取代关系：
  - v1（`docs/prd/owner-decisions-v1-superseded.md`）审计文件名原样保留。
  - v2（`docs/prd/owner-decisions-v2.md`）审计文件名原样保留。
  - v3（`docs/prd/owner-decisions-v3.md`）审计文件名原样保留。
  - 本 v4 维持 v3 的 3 项 G1_REQUIRED_NOW 收窄；明确 04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是；OD-11..16 / OD-06..10 是 04A / 04B 的**输出**而非**入口**。

> 本文件只列决策项，不发起任何对外 / 生产动作。任何动作前 Owner 必须给出显式布尔。

---

## A. G1_REQUIRED_NOW（Owner 在 G1 必答；3 项）

> **v4 修复（DAG 入口边界）**：v3 §A 把 04A / 04B 入口分别写为 “G1 通过 + ODE-11..16 布尔” / “G1 通过 + ODE-06..10 布尔”。这与 v4 PRD §16.2 单一权威顺序（“04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是”）自相矛盾 —— ODE-11..16 / ODE-06..10 是 04A / 04B 的**输出**，不可能在 04A / 04B 启动前已决定。v4 §A 改为：04A 入口**仅** G1-2 = 是；04B 入口**仅** G1-3 = 是。

| ID    | 项                                          | 默认建议                       | Owner 必须确认的内容                                       | 阻塞什么                                                                       |
|-------|---------------------------------------------|--------------------------------|----------------------------------------------------------|--------------------------------------------------------------------------------|
| G1-1  | PRD v4 方向与范围                           | 接受（按 PRD v4 现状）          | 批准 / 拒绝 / 要求修改                                     | 03-prd `DONE_ACCEPTED`；不通过则返修或回到 §18 缺陷对照                        |
| G1-2  | 授权 04A 定价分析启动（**04A 入口仅此一项**） | 接受                           | 是 / 否 / 暂缓。**注意**：04A 启动**不要求** OD-11..16 已决定；OD-11..16 是 04A 输出 | 04A 苏账                                                                       |
| G1-3  | 授权 04B 合规 / 安全分析启动（**04B 入口仅此一项**） | 接受                  | 是 / 否 / 暂缓。**注意**：04B 启动**不要求** OD-06..10 已决定；OD-06..10 是 04B 输出 | 04B 苏盾                                                                       |

G1 通过后的并行启动范围**仅限** 04A + 04B。其他下游（苏笔 05、苏设计 06、后端 07、08 实现、09 复核、10 QA、G3、11 部署、12 复盘）均需后续独立闸门。

---

## B. FUTURE_NOT_BLOCKING_G1（不阻塞 G1；后续阶段在对应 Owner 闸门处理）

> 下列项由 Owner 在 G2 / G3 等后续闸门显式确认；**G1 不必**为这些项给出布尔。

### B.1 品牌 / 域名 / 实体（G3 或之前解）

| ID     | 项                | 默认建议                                                                                       | 决定方   | 阻塞什么                                              |
|--------|-------------------|------------------------------------------------------------------------------------------------|----------|-------------------------------------------------------|
| OD-01  | 最终品牌名        | `UNKNOWN_PENDING_OWNER`（见 `brand-domain-candidate-ledger.md` 五个家族）                       | Owner    | `/about`、OG、llms.txt 品牌定义、社交账号             |
| OD-02  | 最终主域名        | `UNKNOWN_PENDING_OWNER`（推荐 `.com`，备选 `.app` / `.ai`）                                     | Owner    | 所有 canonical、OG url、sitemap host                  |
| OD-03  | 备用域名 / 备用 TLD | `UNKNOWN_PENDING_OWNER`                                                                       | Owner    | 启动就绪度                                            |
| OD-04  | 注册商            | `UNKNOWN_PENDING_OWNER`                                                                         | Owner    | 实际购买 / DNS 绑定                                    |
| OD-05  | 联系邮箱域名      | 与主域名一致                                                                                   | Owner    | 邮件可达性 + 品牌一致性                                |

### B.2 隐私 / 数据保留（**04B 输出**；由苏盾起草，Owner 在 04B 交付后确认）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-06  | 上传图片自动删除期限                     | `UNKNOWN_PENDING_OWNER`（建议 24 小时自动清理）       | Owner            | `/privacy` 文案、Data Contract retention       |
| OD-07  | 生成图片自动删除期限                     | `UNKNOWN_PENDING_OWNER`（建议 ≤ 7 天，或下载后 24h） | Owner            | `/privacy`、Data Contract                       |
| OD-08  | 是否使用上传图片训练模型                 | **不使用**（硬规则）                                | Owner            | `/privacy` 文案、UI 任何 “改进模型” 提示       |
| OD-09  | NSFW / 违法内容处理                      | 检测命中即拒绝 + 记录审计                            | Owner            | `/terms`、后端策略                              |
| OD-10  | 未成年人 / 第三方照片上传权              | 用户确认拥有上传和处理权利                          | Owner            | `/terms`、`/refund`                            |

### B.3 首次体验 / 商业（**04A 输出**；由苏账起草，Owner 在 04A 交付后确认）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-11  | 是否允许 “免登录低分辨率预览”            | **是**（默认路径）                                   | Owner            | `/` KJF-1                                       |
| OD-12  | 免费预览分辨率                           | `UNKNOWN_PENDING_OWNER`（建议 ≤ 1024 px 长边 + 水印） | Owner            | KJF-1、UI                                       |
| OD-13  | 免费预览次数 / 时段                      | `UNKNOWN_PENDING_OWNER`（建议每 IP 24h 1 次）        | Owner            | KJF-1、rate limit                              |
| OD-14  | Credits 包与价格                         | `UNKNOWN_PENDING_SUZHANG`（苏账 04A 冻结）          | 苏账 + Owner     | `/pricing`、`/refund`                          |
| OD-15  | 支付服务                                 | `UNKNOWN_PENDING_OWNER`（建议 Stripe）                | Owner            | `/pricing`、KJF-2                               |
| OD-16  | 月订阅是否首期默认                       | **否**（按来源实现简报 §9.1）                       | Owner            | `/pricing`                                       |
| OD-17  | 退款 / 失败任务返还规则                  | `UNKNOWN_PENDING_SUZHANG`（苏账 04A 冻结）          | 苏账 + Owner     | `/refund`                                        |

> 本节禁止在 PRD 阶段出现任何单价 / LTV / 留存数字（`prd-v4.md` §3 EVID-006..009 全部 `REJECTED`）。苏账 04A 输入不接受 “行业平均 1–10 USD” 类假设。**用户付费意愿 / 商业效果**类结论由 04A + 后续私有产品实验 + 定价漏斗证据承担（`EVID-018 = REJECTED`，见 `prd-v4.md` §4.5）。

### B.4 技术栈 / 运维（G2 解；需后端 + 苏运维输入）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-18  | 生产技术栈                               | `UNKNOWN_PENDING_OWNER`（候选 Cloudflare Pages + Workers + D1 + R2 + Queues） | Owner | 部署合同 |
| OD-19  | Auth 服务                                | `UNKNOWN_PENDING_OWNER`（可选 after first preview） | Owner            | `/account`                                      |
| OD-20  | Analytics 服务                           | `UNKNOWN_PENDING_OWNER`（GA4 / Plausible / Umami）   | Owner            | 漏斗事件                                        |
| OD-21  | 错误监控                                 | `UNKNOWN_PENDING_OWNER`（隐私友好配置）             | Owner            | 监控合同                                        |
| OD-22  | 失败队列 / 重试策略                      | 最多 1 次重试，最终失败显式状态                      | Owner            | 状态机、扣费                                    |

### B.5 模型与红队（G2 解；需苏策红队输入；与 `model-benchmark-contract-v3.md` §11 流水线一致）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-23  | 是否允许采购商用模型 / API（benchmark §2 C3/C4） | **否**（Owner 同意前不调用）                | Owner            | benchmark 实际跑通                             |
| OD-24  | 测试集授权                               | FFHQ `dataset candidate, UNKNOWN_PER_ASSET`（逐图 triage）+ 自有 CC0 | Owner | benchmark §3 |
| OD-25  | 默认档 Faithful 文案方向                 | “designed to prioritize identity preservation; AI may add plausible details not in the original” | Owner | PRD v4 §4.1、Copy Freeze |
| OD-26  | 红队报告是否对外披露版本号 / 脚本哈希    | 仅内部                                              | Owner            | `/compare/gfpgan-vs-codeformer`                |
| OD-27  | 是否在 PRD 阶段即冻结最终模型            | **否**（待红队数据 + Owner 二次确认）              | Owner            | benchmark → model 选型                         |

### B.6 模型许可证 Triage（G1 / G2 之间解；苏盾 04B 必须先完成 per-asset triage）

| ID     | 项                                       | 默认建议                                            | Owner 必须确认的内容                                       | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------------------------------------------------|------------------------------------------------|
| LID-01 | CodeFormer 商业可用                      | **否**（仓库 LICENSE 明示 “non-commercial use only; commercial use requires contacting contributors”） | 是否拿到 sczhou 显式书面授权并归档                          | 任何把 CodeFormer 当默认档或 P1 档的选型       |
| LID-02 | GFPGAN 商业可用                          | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`（仓库 LICENSE: Apache-2.0，但含 InsightFace / facexlib 等第三方依赖；权重与训练数据需另做 component-level triage） | 是否完成 component-level triage 并归档                      | 任何把 GFPGAN 标记为 `commercial_use = 是` 的选型 |
| LID-03 | FFHQ 商业用途                            | `UNKNOWN_PER_ASSET`（`dataset candidate`；原始许可为非商业研究；逐图需 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`） | 是否完成每张样本的逐图许可证归档                            | 把 FFHQ 设为 “已批准商业样本”                  |
| LID-04 | 商用 API #1（基准 §2 C3）商业可用        | `UNKNOWN_PENDING_OWNER_TOS_REVIEW`                  | ToS 复核 + 金额 / 时间窗                                    | 接入                                            |
| LID-05 | 商用 API #2（基准 §2 C4）商业可用        | `UNKNOWN_PENDING_OWNER_TOS_REVIEW`                  | ToS 复核 + 金额 / 时间窗                                    | 接入                                            |
| LID-06 | 自研 / 微调（C5）商业可用                | `UNKNOWN_PENDING_OWNER`                              | 仅在 C1–C4 不达标时启用                                     | 启用                                            |

### B.7 SEO / GEO / AEO（G2 解；需苏引 + 苏笔 输入）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-28  | 首页 Title / H1 / Meta 是否冻结          | **是**（已与 SEO/IA Gate 哈希一致）                 | Owner            | `/` 上线                                       |
| OD-29  | 是否启用 `/faq` 独立索引                 | 仅当内容与首页 FAQ 显著不同时                        | Owner            | `/faq`                                          |
| OD-30  | 是否同意 Phase-2 页面维持 noindex 直到闸门通过 | **是**                                         | Owner            | P1 页面 index                                   |
| OD-31  | 是否同意营销强度用语按 “designed to prioritize + 合理编造细节” 安全帽上线 | **是** | Owner            | Copy Freeze                                     |
| OD-32  | 是否接受禁止同义 / 薄页 / 营销 landing 路由规则 | **是**                                       | Owner            | route-contract.csv forbidden                   |

### B.8 合规 / 公开动作（G3 解；Owner 显式布尔）

| ID     | 项                                       | 默认建议                                            | 决定方           | 阻塞什么                                       |
|--------|------------------------------------------|-----------------------------------------------------|------------------|------------------------------------------------|
| OD-33  | 是否允许 G3 之后的 DNS / 生产部署        | **否**（Owner 显式布尔）                            | Owner            | 11 部署                                         |
| OD-34  | 是否启用真实支付                          | **否**（Owner 显式布尔）                            | Owner            | KJF-2                                           |
| OD-35  | 是否提交 GSC / Bing Webmaster            | **否**（Owner 显式布尔）                            | Owner            | 11 索引                                         |
| OD-36  | 是否启用邮件 / 社媒公开发布              | **否**（Owner 显式布尔）                            | Owner            | 11 公开发布                                     |
| OD-37  | 是否启用真实用户照片处理                  | **否**（Owner 显式布尔）                            | Owner            | 红队 / 上线                                     |
| OD-38  | 是否同意 `/privacy`、`/terms`、`/refund` 由苏盾生成后直发 Owner 复核 | **是**                                | Owner            | 04B                                              |

### B.9 决策授权线（与 v3 §B.9 等价；保留）

| ID     | 项                                       | 规则                                                  |
|--------|------------------------------------------|-------------------------------------------------------|
| DA-01  | 任何 Owner 决策必须显式布尔              | 沉默 = 阻塞，不允许默认推进                            |
| DA-02  | 任何 “免登录 / 强制登录” 改动必须 Owner 二次确认 | 与 `prd-v4.md` §5.2 共锁                            |
| DA-03  | 任何单价 / 留存 / LTV 数字出现即视为越权  | PRD 阶段禁止任何数字                                  |
| DA-04  | 任何 “FOR REVIEW” 状态不等于 “APPROVED”  | G1 / G2 / G3 各自独立                                |
| DA-05  | 任何 “04A 启动需 OD-11..16 已决定” / “04B 启动需 OD-06..10 已决定” 类断言即视为越权 | OD-11..16 / OD-06..10 是 04A / 04B 的**输出**而非**入口**；与 `prd-v4.md` §16.2 共锁 |

### B.10 数据与降级规则（与 v3 §B.10 等价；保留）

| ID     | 项                                       | 规则                                                  |
|--------|------------------------------------------|-------------------------------------------------------|
| DD-01  | `UNKNOWN_PENDING_RED_TEAM_DATA` 不可作为架构决策 | 阈值未冻结前不进入 §8 通过                       |
| DD-02  | 任意 Owner 决策未填 → 默认 “阻塞\"        | “沉默 = NO\"                                          |
| DD-03  | 任何 forbidden 路由被新建 → 立即 BLOCKED + 全量回滚 | 路由层 + QA 同步                                  |
| DD-04  | 任何 `UNKNOWN_PER_ASSET` 资产未逐图 triage → 不进入 benchmark 正式样本 | benchmark §3.1                |
| DD-05  | 任何 Owner 决策回填后必须同步至 `prd-v4.md` §11 与 `acceptance-matrix-v4.csv` | 追溯同步                  |

---

## C. 苏策 / 苏账 / 苏盾 当前未提交项目（非阻塞 G1）

下列项由对应角色在 04A / 04B / 后续阶段提交，**不阻塞 G1 PRD 确认**：

- 苏账 04A：成本与单位经济（每张推理成本、credits 包、毛利、退款阈值）。**输入不预设任何单价 / LTV / 留存数字。**
- 苏盾 04B：Privacy / Terms / Refund / Cookie 草案 + 第三方映射 + 训练用途边界 + **benchmark 法律样本清单 + 预算边界**（供 §11 流水线使用）。
- 苏笔 05：英文 SEO-Copy Freeze（基于 PRD v4 §4.2 + 苏账 + 苏盾）。
- 苏设计 06：上传、对比、局部放大、多人脸、失败、下载的桌面 + 移动端设计（基于 PRD v4 §15 视觉 brief）。
- 后端 07：API / Data Contract、状态机实现细节、幂等键、删除级联。
- 苏运维：部署、DNS、GSC、Bing、Analytics 接入。

---

## D. Owner 反馈回填位

```text
G1-1 PRD v4 方向与范围:        [批准 / 拒绝 / 修改（说明）]
G1-2 04A 定价分析授权:           [是 / 否 / 暂缓]
G1-3 04B 合规 / 安全分析授权:    [是 / 否 / 暂缓]
```

`FUTURE_NOT_BLOCKING_G1` 项在此处**不**要求回填；由后续 Owner 闸门处理。

---

[WAITING_ORCHESTRATOR_PRODUCT_GATE]