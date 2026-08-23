# Face Photo Restorer — Owner 待决策清单 v2（G1 候选输入）

- project_slug：`face-photo-restorer`
- 阶段：03-prd（v2 候选，取代 v1 已被否定的候选）
- 角色：苏策 / `suyy-pm`
- 用途：在 Owner 收到 PRD v2 + 模型红队合同 v1 + 验收 / 追溯矩阵 v2 后，按本清单一次性确认。所有 `UNKNOWN_PENDING_OWNER` 项必须 Owner 显式同意后才能进入 04A / 04B。
- 取代关系：v1（`docs/prd/owner-decisions-v1-superseded.md`）被 orchestrator 否定。本 v2 保持 38 项决策不变（与 v1 列表完全一致），新增 / 严化 LID-* 许可证决策（CodeFormer / GFPGAN / FFHQ）、DA-* 决策授权线、DD-* 数据与降级规则。所有数值 / 商业 / 许可事实均按 `prd-v2.md` §3 证据状态账本标记。

> 本文件只列决策项，不发起任何对外 / 生产动作。任何动作前 Owner 必须给出显式布尔。

---

## A. 品牌 / 域名 / 实体（owner-decision）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-01 | 最终品牌名 | `UNKNOWN_PENDING_OWNER`（见 `brand-domain-candidate-ledger.md` 五个家族） | 选定的家族 / 候选 + 商标 + RDAP + Wayback + 社交账号 + 邮件 MX 检查结果 | `/about`、OG、llms.txt 品牌定义、社交账号 |
| OD-02 | 最终主域名 | `UNKNOWN_PENDING_OWNER`（推荐 `.com`，备选 `.app` / `.ai`） | 选定域名 + 注册商 + 续费价 | 所有 canonical、OG url、sitemap host |
| OD-03 | 备用域名 / 备用 TLD | `UNKNOWN_PENDING_OWNER` | 列表 + 备份策略 | 启动就绪度 |
| OD-04 | 注册商 | `UNKNOWN_PENDING_OWNER` | 注册商名 + 实名联系人 | 实际购买 / DNS 绑定 |
| OD-05 | 联系邮箱域名 | 与主域名一致 | MX / SPF / DKIM / DMARC 计划 | 邮件可达性 + 品牌一致性 |

## B. 隐私 / 数据保留（owner-decision，需要 苏盾 输入）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-06 | 上传图片自动删除期限 | `UNKNOWN_PENDING_OWNER`（建议 24 小时自动清理） | 数值 + 是否向用户提示倒计时 | `/privacy` 文案、Data Contract retention |
| OD-07 | 生成图片自动删除期限 | `UNKNOWN_PENDING_OWNER`（建议 ≤ 7 天，或下载后 24h） | 数值 | `/privacy`、Data Contract |
| OD-08 | 是否使用上传图片训练模型 | **不使用**（硬规则） | Owner 二次确认 | `/privacy` 文案、UI 任何 “改进模型” 提示 |
| OD-09 | NSFW / 违法内容处理 | 检测命中即拒绝 + 记录审计 | 是否启用更激进的人审升级 | `/terms`、后端策略 |
| OD-10 | 未成年人 / 第三方照片上传权 | 用户确认拥有上传和处理权利 | UI 文案 + 接受条款 | `/terms`、`/refund` |

## C. 首次体验 / 商业（owner-decision，需要 苏账 输入）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-11 | 是否允许 “免登录低分辨率预览” | **是**（默认路径） | 是否启用强制登录豁免条款 | `/` KJF-1 |
| OD-12 | 免费预览分辨率 | `UNKNOWN_PENDING_OWNER`（建议 ≤ 1024 px 长边 + 水印） | 数值 | KJF-1、UI |
| OD-13 | 免费预览次数 / 时段 | `UNKNOWN_PENDING_OWNER`（建议每 IP 24h 1 次） | 数值 | KJF-1、rate limit |
| OD-14 | Credits 包与价格 | `UNKNOWN_PENDING_SUZHANG`（苏账 04A 冻结） | 价格表 + 退款规则 | `/pricing`、`/refund` |
| OD-15 | 支付服务 | `UNKNOWN_PENDING_OWNER`（建议 Stripe） | 服务 + 是否启用订阅 | `/pricing`、KJF-2 |
| OD-16 | 月订阅是否首期默认 | **否**（按来源实现简报 §9.1） | 是否做订阅 | `/pricing` |
| OD-17 | 退款 / 失败任务返还规则 | `UNKNOWN_PENDING_SUZHANG`（苏账 04A 冻结） | 阈值与通知模板 | `/refund` |

> 本节禁止在 PRD 阶段出现任何单价 / LTV / 留存数字（`prd-v2.md` §3 EVID-006..009 全部 `REJECTED`）。苏账 04A 输入不接受 “行业平均 1–10 USD” 类假设。

## D. 技术栈 / 运维（owner-decision，需要 后端 + 苏运维 输入）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-18 | 生产技术栈 | `UNKNOWN_PENDING_OWNER`（候选 Cloudflare Pages + Workers + D1 + R2 + Queues） | 选型 + 成本预估 | 部署合同 |
| OD-19 | Auth 服务 | `UNKNOWN_PENDING_OWNER`（可选 after first preview） | 是否启用 + 选型 | `/account` |
| OD-20 | Analytics 服务 | `UNKNOWN_PENDING_OWNER`（GA4 / Plausible / Umami） | 选型 + 数据保留 + cookie 策略 | 漏斗事件 |
| OD-21 | 错误监控 | `UNKNOWN_PENDING_OWNER`（隐私友好配置） | 选型 + 不收集图片 | 监控合同 |
| OD-22 | 失败队列 / 重试策略 | 最多 1 次重试，最终失败显式状态 | 阈值 | 状态机、扣费 |

## E. 模型与红队（owner-decision，需要 苏策 红队输入）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-23 | 是否允许采购商用模型 / API（benchmark §2 C3/C4） | **否**（Owner 同意前不调用） | 金额上限 + 时间窗 + 服务条款确认 | benchmark 实际跑通 |
| OD-24 | 测试集授权 | FFHQ `UNKNOWN_PER_ASSET`（逐图 triage）+ 自有 CC0 | Owner 复核每张来源 license | benchmark §3 |
| OD-25 | 默认档 Faithful 文案方向 | “designed to prioritize identity preservation; AI may add plausible details not in the original” | 是否接受 | PRD §4.1、Copy Freeze |
| OD-26 | 红队报告是否对外披露版本号 / 脚本哈希 | 仅内部 | 是否对外 | `/compare/gfpgan-vs-codeformer` |
| OD-27 | 是否在 PRD 阶段即冻结最终模型 | **否**（待红队数据 + Owner 二次确认） | 决定点 | benchmark → model 选型 |

### E.1 模型许可证 Triage（新增强化决策）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| LID-01 | CodeFormer 商业可用 | **否**（仓库 LICENSE 明示 “non-commercial use only; commercial use requires contacting contributors”） | 是否拿到 sczhou 显式书面授权并归档 | 任何把 CodeFormer 当默认档或 P1 档的选型 |
| LID-02 | GFPGAN 商业可用 | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`（仓库 LICENSE: Apache-2.0，但含 InsightFace / facexlib 等第三方依赖；权重与训练数据需另做 component-level triage） | 是否完成 component-level triage 并归档 | 任何把 GFPGAN 标记为 `commercial_use = 是` 的选型 |
| LID-03 | FFHQ 商业用途 | `UNKNOWN_PER_ASSET`（原始许可为非商业研究；逐图需 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`） | 是否完成每张样本的逐图许可证归档 | 把 FFHQ 设为 “已批准商业样本” |
| LID-04 | 商用 API #1（基准 §2 C3）商业可用 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | ToS 复核 + 金额 / 时间窗 | 接入 |
| LID-05 | 商用 API #2（基准 §2 C4）商业可用 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | ToS 复核 + 金额 / 时间窗 | 接入 |
| LID-06 | 自研 / 微调（C5）商业可用 | `UNKNOWN_PENDING_OWNER` | 仅在 C1–C4 不达标时启用 | 启用 |

## F. SEO / GEO / AEO（owner-decision，需要 苏引 + 苏笔 输入）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-28 | 首页 Title / H1 / Meta 是否冻结 | **是**（已与 SEO/IA Gate 哈希一致） | 是否同意 SEO-Copy 锚 | `/` 上线 |
| OD-29 | 是否启用 `/faq` 独立索引 | 仅当内容与首页 FAQ 显著不同时 | Owner 是否要求拆分 | `/faq` |
| OD-30 | 是否同意 Phase-2 页面维持 noindex 直到闸门通过 | **是** | 是否提前开放 | P1 页面 index |
| OD-31 | 是否同意营销强度用语按 “designed to prioritize + 合理编造细节” 安全帽上线 | **是** | 任何例外必须 Owner 二次确认 | Copy Freeze |
| OD-32 | 是否接受禁止同义 / 薄页 / 营销 landing 路由规则 | **是** | 是否提前开放 | route-contract.csv forbidden |

## G. 合规 / 公开动作（owner-decision，必须 Owner 显式布尔）

| ID | 项 | 默认建议 | Owner 必须确认的内容 | 阻塞什么 |
|---|---|---|---|---|
| OD-33 | 是否允许 G3 之后的 DNS / 生产部署 | **否**（Owner 显式布尔） | 域名 + 部署目标 + 维护窗口 | 11 部署 |
| OD-34 | 是否启用真实支付 | **否**（Owner 显式布尔） | 支付服务 + 金额 | KJF-2 |
| OD-35 | 是否提交 GSC / Bing Webmaster | **否**（Owner 显式布尔） | 站点所有权方式 | 11 索引 |
| OD-36 | 是否启用邮件 / 社媒公开发布 | **否**（Owner 显式布尔） | 内容 + 渠道 | 11 公开发布 |
| OD-37 | 是否启用真实用户照片处理 | **否**（Owner 显式布尔） | 来源 + 授权 | 红队 / 上线 |
| OD-38 | 是否同意 `/privacy`、`/terms`、`/refund` 由苏盾生成后直发 Owner 复核 | **是** | 苏盾交付后 Owner 复核 | 04B |

### G.1 决策授权线（新增强化）

| ID | 项 | 规则 |
|---|---|---|
| DA-01 | 任何 Owner 决策必须显式布尔 | 沉默 = 阻塞，不允许默认推进 |
| DA-02 | 任何 “免登录 / 强制登录” 改动必须 Owner 二次确认 | 与 `prd-v2.md` §5.2 共锁 |
| DA-03 | 任何单价 / 留存 / LTV 数字出现即视为越权 | PRD 阶段禁止任何数字 |
| DA-04 | 任何 “FOR REVIEW” 状态不等于 “APPROVED” | G1 / G2 / G3 各自独立 |

### G.2 数据与降级规则

| ID | 项 | 规则 |
|---|---|---|
| DD-01 | UNKNOWN_PENDING_RED_TEAM_DATA 不可作为架构决策 | 阈值未冻结前不进入 §8 通过 |
| DD-02 | 任意 Owner 决策未填 → 默认 “阻塞” | “沉默 = NO” |
| DD-03 | 任何 forbidden 路由被新建 → 立即 BLOCKED + 全量回滚 | 路由层 + QA 同步 |
| DD-04 | 任何 UNKNOWN_PER_ASSET 资产未逐图 triage → 不进入 benchmark 正式样本 | benchmark §3.1 |
| DD-05 | 任何 Owner 决策回填后必须同步至 `prd-v2.md` §11 与 `acceptance-matrix-v2.csv` | 追溯同步 |

## H. 苏策 / 苏账 / 苏盾 当前未提交项目（非阻塞 G1）

下列项由对应角色在 04A / 04B / 后续阶段提交，**不阻塞 G1 PRD 确认**：

- 苏账 04A：成本与单位经济（每张推理成本、credits 包、毛利、退款阈值）。**输入不预设任何单价 / LTV / 留存数字。**
- 苏盾 04B：Privacy / Terms / Refund / Cookie 草案 + 第三方映射 + 训练用途边界。
- 苏笔 05：英文 SEO-Copy Freeze（基于 PRD v2 §4.2 + 苏账 + 苏盾）。
- 苏设计 06：上传、对比、局部放大、多人脸、失败、下载的桌面 + 移动端设计（基于 PRD v2 §15 视觉 brief）。
- 后端 07：API / Data Contract、状态机实现细节、幂等键、删除级联。
- 苏运维：部署、DNS、GSC、Bing、Analytics 接入。

## I. Owner 反馈回填位

```text
OD-01 品牌:        [Owner]
OD-02 主域名:      [Owner]
OD-06 上传保留期:  [Owner]
OD-07 生成保留期:  [Owner]
OD-08 训练用途:    [Owner 默认不训练]
OD-12 预览分辨率:  [Owner]
OD-13 预览次数:    [Owner]
OD-14 Credits/价:  [苏账 04A 后冻结]
OD-18 技术栈:      [Owner + 后端]
OD-23 模型采购:    [Owner 同意前不调用]
OD-25 Faithful 文案:[Owner 默认同意安全帽版本]
OD-33 G3 部署:     [Owner 显式布尔]
OD-34 真实支付:    [Owner 显式布尔]
LID-01 CodeFormer:  [Owner 接受 否 / 拿到授权]
LID-02 GFPGAN:    [Owner 接受 UNKNOWN_PENDING_TRIAGE / 完成后归档]
LID-03 FFHQ:      [Owner 接受 UNKNOWN_PER_ASSET / 逐图归档]
```

---

[WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE]
