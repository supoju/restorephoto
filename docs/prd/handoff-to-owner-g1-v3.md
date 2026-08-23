# FPR-03R2 — PRD v3 交付 → Owner G1 交接（WAITING_ORCHESTRATOR_PRODUCT_GATE）

- project_slug：`face-photo-restorer`
- 阶段：03-prd → G1（v3 候选）
- from：苏策 / `suyy-pm`
- to：hunter / Owner（PRD 确认）
- 状态：`WAITING_ORCHESTRATOR_PRODUCT_GATE`
- last_updated：`2026-08-16`
- 取代关系：
  - v1（`docs/prd/prd-v1-superseded.md` + `docs/prd/*-v1-superseded.*`）审计文件名原样保留。
  - v2（`docs/prd/prd-v2.md` + `docs/prd/model-benchmark-contract-v1.md` + `docs/prd/acceptance-matrix-v2.csv` + `docs/prd/traceability-matrix-v2.csv` + `docs/prd/owner-decisions-v2.md` + `docs/prd/handoff-to-owner-g1-v2.md` + `docs/prd/prd-v2-validation-report.md`）审计文件名原样保留。**v1 / v2 文件均不删除、不重命名**。
  - 本 v3 修复 v2 的 12 项语义 / 数学 / 流程缺陷（`task-03r2-prd-v3-repair.md` 修复项 1–12）。

---

## 1. 状态

| 阶段 | 状态 | 备注 |
|---|---|---|
| 03-prd | `DONE_DRAFT_CANDIDATE` | 已交付七份产物（v3 候选），等待独立 orchestrator 语义 Gate |
| G1 Owner PRD | `WAITING_DEPENDENCY` | 详见 `docs/prd/owner-decisions-v3.md` §A（仅 3 项 G1_REQUIRED_NOW） |

---

## 2. 本次交付产物（全部位于 `docs/prd/`）

| 文件 | 角色 | 状态 | 取代 |
|---|---|---|---|
| `prd-v3.md` | 中文自包含可开发 PRD v3 | 候选 v3，等待 G1 | `prd-v2.md`（审计保留） |
| `model-benchmark-contract-v2.md` | 模型红队 / benchmark 合同 v2 | 合同冻结；阈值待红队数据；实际执行在 04A + 04B 之后 | `model-benchmark-contract-v1.md`（审计保留） |
| `acceptance-matrix-v3.csv` | P0 / P1 / P2 / NOT-DO 验收矩阵 v3 | 64 行；新增 v3 修复项 + 证据来源列 | `acceptance-matrix-v2.csv`（审计保留） |
| `traceability-matrix-v3.csv` | PRD ↔ benchmark ↔ 路由 ↔ 关键词追溯 v3 | 44 行；新增 v3 修复项 + 阶段 / 状态列 | `traceability-matrix-v2.csv`（审计保留） |
| `owner-decisions-v3.md` | Owner 待决策 v3（G1 仅 3 项 + FUTURE_NOT_BLOCKING_G1） | 3 + 38 + 6 + 4 + 5 项 | `owner-decisions-v2.md`（审计保留） |
| `handoff-to-owner-g1-v3.md` | 本文件 | 提交 | `handoff-to-owner-g1-v2.md`（审计保留） |
| `prd-v3-validation-report.md` | v3 验证报告 | 提交 | `prd-v2-validation-report.md`（审计保留） |

> **审计命名诚实性**：v1 文件保留为 `*-v1-superseded.*`（v0 / v1 的审计基线）；v2 文件保留为 `prd-v2.md` + `model-benchmark-contract-v1.md`（合同 v1 命名）+ `acceptance-matrix-v2.csv` 等 v2 文件名。本 v3 引入 `model-benchmark-contract-v2.md` 作为合同 v2（**不**重命名 `model-benchmark-contract-v1.md`，后者按既有审计文件名保留）。本任务过程**未**重命名 / 删除任何既有审计文件；详见 `prd-v3-validation-report.md` §6 byte-for-byte 校验。

---

## 3. v3 修复 v2 的 12 项缺陷（详细证据见 `prd-v3-validation-report.md` 与 `task-03r2-prd-v3-repair.md`）

| # | v2 缺陷 | v3 修复位置 |
|---|---|---|
| 1 | 证据状态内部矛盾：§1 写 “身份保真 + 用户可控 已经过证据验证”，但 EVID-005 / EVID-015 = HYPOTHESIS | `prd-v3.md` §1 + §4.1 显式标 “已选产品原则 / wedge + HYPOTHESIS”，与 §3 EVID-005 / EVID-015 对齐 |
| 2 | 23 张样本数学证明错误（max(category minima) = 23） | `prd-v3.md` §3 EVID-014 + `model-benchmark-contract-v2.md` §3.2 明确 “len(unique_image_id) ≥ 23 是独立硬下限；类别下限是策划准则；禁止 max/求和 = 23 论断” |
| 3 | benchmark 实际执行被排在 04A / 04B 之前 | `prd-v3.md` §16.3 + `model-benchmark-contract-v2.md` §11 流水线顺序：03-prd 合同冻结 → G1 → 04A + 04B → 03A-real-execution → §11 thresholds → claims |
| 4 | 候选无条件 `必跑`（CodeFormer / GFPGAN / C3 / C4） | `model-benchmark-contract-v2.md` §2 新增 `运行资格` 列；CodeFormer `GATED—NO_BY_DEFAULT`，GFPGAN `GATED—component triage`，C3/C4 `GATED—Owner budget + ToS + paid API` |
| 5 | FFHQ 标 “公开子集” 推荐 | `model-benchmark-contract-v2.md` §2.1 + §3.1 删除 “公开子集推荐”；FFHQ 维持 per-asset gated；优先 CC0 / 自有 / 合成带 provenance |
| 6 | benchmark 协议：P50 / P95 口径模糊；未处理 seed_control；未记录 raw hash | `model-benchmark-contract-v2.md` §4.5 seed_control 三态（FIXED / RANDOM_PER_CALL / UNAVAILABLE）+ §4.6 raw_request_sha256 + raw_response_sha256 + service_version + call_timestamp_utc；§5.6 明确 “≥ 23 × 3 = 69 次观察的 aggregate P50 / P95” |
| 7 | EVID-001 (SERP 10/10 工具落地) 被当作几乎所有 P0 项的证据 | `prd-v3.md` §5.1 新增 `证据形态` 列；显式区分 `PRODUCT_REQUIREMENT` + 实际源合同 / 竞品契约 / 上游 SEO 决策 |
| 8 | Owner G1 必须解决 38 项决策 | `owner-decisions-v3.md` §A 收窄到 3 项（G1-1 / G1-2 / G1-3）；其余 35 项降级为 `FUTURE_NOT_BLOCKING_G1` §B |
| 9 | §13 竞品最小竞争表 “强制登录前必须先看结果” 列语义颠倒（must-match 写成 “免登录 KJF-1”） | `prd-v3.md` §13 该行改为 `intentionally-not-match (pre-result mandatory login wall)`；并在每行执行 “恰有一列被填写” 的列语义卫生 |
| 10 | `EVID-\`HYPOTHESIS\`` 语法错误（反引号嵌套） | `prd-v3.md` §3 全部改为纯文本 `EVID-NNN = HYPOTHESIS`；无反向引号嵌套 |
| 11 | 阶段 2 / forbidden 路由被 v2 §14 改为 P1 / P2 launch 或 “创建后 noindex” 风险 | `prd-v3.md` §9.1 + §14 显式声明 ST-028..ST-040 与 `route-contract.csv` 1:1 对齐；forbidden 状态语义 = “不创建”，不是 “创建后 noindex” |
| 12 | 审计命名诚实性（v3 应说 v1/v2 按现有审计文件名保留，不是 “原文件名不变”） | `prd-v3.md` 取代关系段 + `prd-v3-validation-report.md` §6 列出 md5sum 列表；本任务**未**重命名任何既有审计文件 |

---

## 4. 关键判断（基于已接受证据）

1. **单核心工具站**：第一阶段只 `/` 一个 indexable Do 页，承接 `face photo restorer` 主词 + 五个 frozen 二级词；其余 Do 近义词按 `route-contract.csv` forbidden / thin-shell 规则禁止创建（PRD v3 §2.1、`seo-ia-strategy.md` §2.1）。
2. **身份保真是产品原则 + 质量门槛，不在 Copy Freeze 前当成已证明效果**：所有 `identity preserving` / `high fidelity` 类词必须配 “designed to prioritize / AI may add plausible details not in the original” 安全帽（PRD v3 §1 / §4.1 / §5.5）；`EVID-015` = `HYPOTHESIS`。
3. **首页 `/` 不是无阻塞**：必须满足 8 项前置条件（`prd-v3.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT）才能上线。
4. **P0 失败关门 + KJF 状态机**：免费低分辨率预览 → 高清下载付费；状态机含 9 个状态 + 扣费 / 返还规则形状（具体扣费数字由苏账冻结，PRD v3 §6）。
5. **NOT-DO 明确**：法证级还原、换脸、虚构头像、综合 PS、首期程序化同义 Do 页、未证营销强度用语、未证聚合评分 / 价格 / 评论数、首期强制月订阅（PRD v3 §5.5 + §12 NOT-DO 表）。
6. **Phase-2 页面继续 noindex 直到闸门通过**：6 个页壳全部维持 `route-contract.csv` 的 `owner_phase=phase2` + `priority=P1` / `P2-gated` + `indexable=no`（PRD v3 §14 ST-028..ST-033 + §9.1 + `route-contract.csv`）。
7. **数字经济（单价 / pack / LTV / 留存）全部 `REJECTED`**：v1 候选中的 `1–10 USD` / `social sharing` / `bulk pack willingness` / `high LTV` 全部删除；任何数字由苏账 04A 测算（`prd-v3.md` §3 EVID-006..009）。
8. **商业许可证 fail-closed + 候选运行资格 gating**：
   - CodeFormer 商业可用 = **否** + `GATED—NO_BY_DEFAULT`
   - GFPGAN 商业可用 = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` + `GATED—component/weight/dependency triage`
   - FFHQ = `UNKNOWN_PER_ASSET` + `NOT pre-approved`（删除 “公开子集推荐” 表述）
   - C3 / C4 = `GATED—Owner budget + ToS + paid API authorization required`
9. **任何 Owner-only 动作由 Owner 显式布尔放行**；G1 仅 3 项；其余决策按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门（G2 / G3 等）解。
10. **benchmark 实际执行（03A-real-execution）必须在 04A + 04B 完成且 Owner 授权后才发生**；本阶段只**冻结合同**，不发起任何实际推理 / API 调用 / 数据集采集（`model-benchmark-contract-v2.md` §11 流水线顺序）。

---

## 5. 风险与不确定性（已写入 PRD v3 §17）

- 首要产品风险：身份漂移（PRD v3 R-PRD-01），由 `model-benchmark-contract-v2.md` §5.1 / §5.3 + 默认 Faithful 档门槛缓解。
- 首要 SEO 风险：同义 Do 页蚕食（PRD v3 R-PRD-05），由 `route-contract.csv` + `keyword-page-map.csv` + forbidden 规则（语义为 “不创建”） + QA 端到端检查缓解。
- 首要合规风险：隐私 / 训练用途漂移（PRD v3 R-PRD-03 / R-PRD-08），由苏盾 Compliance Gate + `/privacy` 硬规则 + Owner 二次确认闸门缓解。
- 首要商业风险：免费预览成本失控（PRD v3 R-PRD-04），由苏账测算 + rate-limit + 水印缓解。
- 首要许可风险：CodeFormer / GFPGAN / FFHQ 误标 commercial use 或绕过 gating（PRD v3 R-PRD-12 + AC-ND-C3-C4-PAID-AUTH），由 `model-benchmark-contract-v2.md` §2 + §6 + `owner-decisions-v3.md` §B.6 LID-01..06 缓解。
- 流水线顺序错位风险：实际 benchmark 在 04A / 04B 之前执行（PRD v3 R-PRD-13），由 `model-benchmark-contract-v2.md` §11 + `prd-v3.md` §16.3 缓解。
- 暂未知（仍标 `UNKNOWN`，不得补造）：Google US Top 10、各查询 Volume/KD/CPC、竞品真实输出质量、竞品 “免登录” 是否能完成高清下载、商业模型 / API 商业可用最终授权。

---

## 6. 与上游 SEO/IA Gate 的一致性（已机器核验，2026-08-16）

| 文件 | 期望 SHA-256 | 实际 SHA-256 | 结果 |
|---|---|---|---|
| `seo-ia-strategy.md` | `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3` | 一致 | 通过 |
| `route-contract.csv` | `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669` | 一致 | 通过 |
| `keyword-page-map.csv` | `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6` | 一致 | 通过 |
| `brand-domain-candidate-ledger.md` | `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6` | 一致 | 通过 |
| `handoff-to-suyy-pm.md` | `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff` | 一致 | 通过 |

> PRD v3 不重写上述任何 SEO/IA 决策；所有 indexable 页面与 forbidden 路由均与 `route-contract.csv` 对齐。

---

## 7. 下游启动摘要

### 7.1 G1 通过后并行启动（仅限两项）

| 阶段 | 角色 | 依赖 | 启动条件 |
|---|---|---|---|
| 04A 定价 | 苏账 / `suyy-qa` | G1 | Owner G1-2 = “是”；且 Owner 在 `owner-decisions-v3.md` §B.3 给出成本 / 价格输入或放行苏账测算（不接受 PRD 阶段的数字假设） |
| 04B 合规 | 苏盾 / `suyy-devops` | G1 | Owner G1-3 = “是”；且 Owner 在 `owner-decisions-v3.md` §B.2 给出保留期 / 训练用途 / NSFW 决策 |

### 7.2 必须等待 04A / 04B 的下游（不在 G1 解锁范围内）

| 阶段 | 角色 | 阻塞 |
|---|---|---|
| 03A-real-execution 实际 benchmark | 苏策 / `suyy-pm` | G1 + 04A + 04B + Owner G2 显式布尔（OD-23 模型采购 / LID-* 许可证授权 / ODE-06..07 保留期 / ODE-37 真实用户照片处理） + 法律样本清单 + 预算边界 |
| 05 Copy Freeze | 苏笔 / `suyy-ui` | 04A 定价 + 04B 合规 + PRD v3（已交付） |
| 06 Design Source | 苏设计 / `suyy-design` | 05 Copy Freeze + PRD v3 §15 视觉 brief |
| 07 API / Data Contract | 后端 / `suyy-back` | G2 Owner 实现授权 + 04A/04B + PRD v3 |
| 08 前端 / 后端实现 | `suyy-front` + `suyy-back` | G2 + 05 + 06 + 07 |

### 7.3 任何 Owner 显式布尔未到前禁止的动作（强制清单）

- 域名购买、RDAP、注册商绑定（OD-01 / OD-02 / OD-04）
- DNS 解析、生产部署、Cloudflare Pages / Workers / R2 / D1 / Queues 实际写入（OD-18 + OD-33）
- 真实支付服务启用（OD-15 / OD-34）
- 真实用户照片 / 家族照片处理（OD-37）
- 模型 / API 实际推理调用（OD-23 + LID-04 / LID-05 + AC-ND-C3-C4-PAID-AUTH）
- GSC / Bing Webmaster / Analytics 接入（OD-20 + OD-35）
- 邮件 / 社媒 / 外链 / 投稿等公开发布（OD-36）
- 单价 / LTV / 留存数字出现（DA-01..04）
- 把 CodeFormer / GFPGAN / FFHQ 错误标记为商业可用（LID-01..03）
- 实际 benchmark 在 04A / 04B 之前执行（§11 流水线顺序）

---

## 8. G1 决策建议最小集合（owner-decisions-v3.md §D）

如果 Owner 想要走 “最小反馈路径”，请仅给出以下 3 个布尔（其余 35+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门解）：

```text
G1-1 PRD v3 方向与范围:        [批准 / 拒绝 / 修改（说明）]
G1-2 04A 定价分析授权:           [是 / 否 / 暂缓]
G1-3 04B 合规 / 安全分析授权:    [是 / 否 / 暂缓]
```

未收到 G1 之前，本任务保持 `WAITING_ORCHESTRATOR_PRODUCT_GATE`，不进入 04A / 04B / 任何下游。

---

## 9. 大内总管 / 独立 orchestrator 复核建议

请复核：

1. **结构**：v3 PRD 通过 `validate_prd.py`（exit 0）；显式包含 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` / `NOT-DO`（§14、§21、§22、§23、§5.5）。
2. **语义一致性**：§1 §4.1 叙事层与 §3 EVID-005 / EVID-015 的 `HYPOTHESIS` 状态**一致**；身份保真**不再**被描述为 “已经过证据验证”，而作为 “已选产品原则 / wedge”。
3. **样本量数学**：§3 EVID-014 + `model-benchmark-contract-v2.md` §3.2 明确 “len(unique_image_id) ≥ 23 是独立硬下限；类别下限是策划准则”；**禁止** “max(各类别下限) = 23” 或 “类别求和 = 23” 论断。
4. **流水线顺序**：§16.3 + `model-benchmark-contract-v2.md` §11 明确 “03-prd 合同冻结 → G1 → 04A + 04B → 03A-real-execution → §11 阈值 → claims / 选型”。
5. **fail-closed gating**：`model-benchmark-contract-v2.md` §2 运行资格列对 CodeFormer / GFPGAN / C3 / C4 / C5 全部 gating；FFHQ 移除 “公开子集推荐” 表述。
6. **竞品最小竞争表列语义**：§13 每行 “恰有一列被填写（除注释行外）”；“强制登录前必须先看结果” 行仅在 `intentionally-not-match` 列下填写。
7. **页面 / 屏幕 / 状态矩阵**：§14 ST-001..ST-040 不依赖 CSV 即可读；ST-028..ST-040 与 `route-contract.csv` 1:1 对齐；forbidden 状态语义 = “不创建”。
8. **视觉风格 brief**：§15 9 节，原则 + 语气 + 层级 + 信任 + Before/After + 移动端 + 错误 / 低置信度 + a11y + 禁止 pattern。
9. **里程碑**：§16 timebox + 入口 / 出口 + 范围切除 + 强制顺序（合同冻结 → G1 → 04A + 04B → 实际 benchmark → 阈值冻结 → 断言 / 选型）。
10. **首页路由阻塞**：§2.2 不再写 “无”，列举 8 项前置条件。
11. **许可证 fail-closed**：§12 CodeFormer = 否；GFPGAN = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`；FFHQ = `UNKNOWN_PER_ASSET`（**非** “公开子集推荐”）。
12. **P0 证据形态**：§5.1 区分 `PRODUCT_REQUIREMENT` 与 `EVID-NNN`；不把 EVID-001 误用作 “几乎所有 P0 项的支撑”。
13. **G1 最小决策集**：`owner-decisions-v3.md` §A 仅 3 项；其余 35+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续闸门解。
14. **审计命名诚实性**：v1 / v2 审计文件**未**被删除 / 重命名；`prd-v3-validation-report.md` §6 列出 md5sum 校验。
15. **授权边界**：§11 / §16.5 / §B.9 / §B.10 全部 Owner 显式布尔；DA-01 / DA-03 明确禁止 “沉默 = 默认推进” / 数字出现。

---

[WAITING_ORCHESTRATOR_PRODUCT_GATE]