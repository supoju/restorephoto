# FPR-03R3 — PRD v4 交付 → Owner G1 交接（WAITING_ORCHESTRATOR_PRODUCT_GATE）

- project_slug：`face-photo-restorer`
- 阶段：03-prd → G1（v4 候选）
- from：苏策 / `suyy-pm`
- to：hunter / Owner（PRD 确认）
- 状态：`WAITING_ORCHESTRATOR_PRODUCT_GATE`
- last_updated：`2026-08-16`
- 取代关系：
  - v1（`docs/prd/prd-v1-superseded.md` + `docs/prd/*-v1-superseded.*`）审计文件名原样保留。
  - v2（`docs/prd/prd-v2.md` + `docs/prd/model-benchmark-contract-v1.md` + `docs/prd/acceptance-matrix-v2.csv` + `docs/prd/traceability-matrix-v2.csv` + `docs/prd/owner-decisions-v2.md` + `docs/prd/handoff-to-owner-g1-v2.md` + `docs/prd/prd-v2-validation-report.md`）审计文件名原样保留。
  - v3（`docs/prd/prd-v3.md` + `docs/prd/model-benchmark-contract-v2.md` + `docs/prd/acceptance-matrix-v3.csv` + `docs/prd/traceability-matrix-v3.csv` + `docs/prd/owner-decisions-v3.md` + `docs/prd/handoff-to-owner-g1-v3.md` + `docs/prd/prd-v3-validation-report.md`）审计文件名原样保留。**v1 / v2 / v3 文件均不删除、不重命名**。
  - 本 v4 修复 v3 的 8 项剩余缺陷（`task-03r3-prd-v4-cleanup.md` 修复项 1–8）。

---

## 1. 状态

| 阶段              | 状态                       | 备注                                                          |
|-------------------|----------------------------|---------------------------------------------------------------|
| 03-prd            | `DONE_DRAFT_CANDIDATE`     | 已交付八份产物（v4 候选），等待独立 orchestrator 语义 Gate       |
| G1 Owner PRD      | `WAITING_DEPENDENCY`       | 详见 `docs/prd/owner-decisions-v4.md` §A（仅 3 项 G1_REQUIRED_NOW） |

---

## 2. 本次交付产物（全部位于 `docs/prd/`）

| 文件                                       | 角色                              | 状态                                                                 | 取代                                                                  |
|--------------------------------------------|-----------------------------------|----------------------------------------------------------------------|-----------------------------------------------------------------------|
| `prd-v4.md`                                | 中文自包含可开发 PRD v4           | 候选 v4，等待 G1                                                       | `prd-v3.md`（审计保留）                                               |
| `model-benchmark-contract-v3.md`           | 模型红队 / benchmark 合同 v3      | 合同冻结；阈值待红队数据；实际执行在 04A + 04B 之后                  | `model-benchmark-contract-v2.md`（审计保留）                          |
| `acceptance-matrix-v4.csv`                 | P0 / P1 / P2 / NOT-DO 验收矩阵 v4 | 69 行；新增 v4 修复项 + 证据形态列                                    | `acceptance-matrix-v3.csv`（审计保留）                                |
| `traceability-matrix-v4.csv`               | PRD ↔ benchmark ↔ 路由 ↔ 关键词追溯 v4 | 46 行；新增 v4 修复项 + 阶段 / 状态列                                | `traceability-matrix-v3.csv`（审计保留）                              |
| `owner-decisions-v4.md`                    | Owner 待决策 v4（G1 仅 3 项 + FUTURE_NOT_BLOCKING_G1） | 3 + 38 + 5 + 7 项                                       | `owner-decisions-v3.md`（审计保留）                                   |
| `handoff-to-owner-g1-v4.md`                | 本文件                            | 提交                                                                  | `handoff-to-owner-g1-v3.md`（审计保留）                               |
| `prd-v4-validation-report.md`              | v4 验证报告                        | 提交                                                                  | `prd-v3-validation-report.md`（审计保留）                             |
| `scripts/prd-v4-checks.py`                 | 持久化负面探针 v4                  | 提交                                                                  | `scripts/prd-v3-checks.py`（审计保留）                                |

> **审计命名诚实性**：v1 文件保留为 `*-v1-superseded.*`（v0 / v1 的审计基线）；v2 文件保留为 `prd-v2.md` + `model-benchmark-contract-v1.md`（合同 v1 命名）+ `acceptance-matrix-v2.csv` 等 v2 文件名；v3 文件保留为 `prd-v3.md` + `model-benchmark-contract-v2.md`（合同 v2 命名）+ `acceptance-matrix-v3.csv` 等 v3 文件名。本 v4 引入 `model-benchmark-contract-v3.md`（合同 v3）+ `acceptance-matrix-v4.csv` + `traceability-matrix-v4.csv` + `owner-decisions-v4.md` + `handoff-to-owner-g1-v4.md` + `prd-v4-validation-report.md` + `scripts/prd-v4-checks.py`。本任务过程**未**重命名 / 删除任何既有审计文件；详见 `prd-v4-validation-report.md` §6 byte-for-byte 校验。

---

## 3. v4 修复 v3 的 8 项剩余缺陷（详细证据见 `prd-v4-validation-report.md` 与 `task-03r3-prd-v4-cleanup.md`）

| #  | v3 缺陷                                                                                                                                                              | v4 修复位置                                                                                                                                              |
|----|-----------------------------------------------------------------------------------------------------------------------------------------------------------------------|----------------------------------------------------------------------------------------------------------------------------------------------------------|
| 1  | `model-benchmark-contract-v2.md` §3.2 表末尾保留 “策划下限总和 = 23” 行，暗示类别算术                                                                              | `model-benchmark-contract-v3.md` §3.2 整行删除；§2.1 文档化 “不公布任何类别下限总计行”                                                                  |
| 2  | DAG / timebox 自相矛盾：§16.1 / §16.2 写 “03A 入口 = PRD accepted” 与 §16.3 “03A 在 04A / 04B 之后” 共存                                                              | `prd-v4.md` §16.1 / §16.2 / §16.3 单一权威顺序；04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是；`owner-decisions-v4.md` §A 与 §DA-05 共锁                       |
| 3  | EVID-001 (SERP 10/10 工具落地) 被绑定到 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求等实现 / 安全行                                                          | `prd-v4.md` §5.1 把这些行的 `关联 EVID` 列改为 `—`；`证据形态` 列明确 `PRODUCT_REQUIREMENT` + 真实源合同；只有 SEO 行合法引用 EVID-001（仅用于 SERP 锁定 + Do intent） |
| 4  | §14 ST-033 `/guides/how-to-restore-an-old-family-photo` 标 `phase2 / P2-gated`，但 `route-contract.csv` 是 `phase2 / P1 / noindex`                                       | `prd-v4.md` §14 ST-033 改为 `phase2 / P1`；`prd-v4-checks.py` §d 强制一致                                                                              |
| 5  | 候选优先级列仍写 `必跑`（无条件 must-run），与运行资格 gating 列自相矛盾                                                                                            | `model-benchmark-contract-v3.md` §2 改为 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE`                    |
| 6  | §1 / §4.1 / §17 隐含 “产品 wedge / 商业效果可由 benchmark + Copy Freeze + 合规 共同证明”                                                                              | `prd-v4.md` §4.5 显式 split：技术 identity drift = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（**不是** benchmark / copy review）；§3 EVID-018 = REJECTED；§17 R-PRD-15 列入风险登记 |
| 7  | FFHQ 仍称 “公开子集” / “公开数据集”                                                                                                                                    | `model-benchmark-contract-v3.md` §2.1 + §3.1 + §6 全部改为 `dataset candidate, UNKNOWN_PER_ASSET`                                                          |
| 8  | 探针缺：① 类别总和行；② `03A entry = PRD accepted` 措辞；③ EVID-001 错位；④ phase2 路由状态偏差；⑤ `必跑` 在 v4 候选优先级单元格；⑥ 验证职责混一；⑦ T-044 或重复 ID；⑧ 未解析 acceptance ref | `prd-v4-checks.py` 新增 §a–§h + 复用 v3 §1–§13 探针                                                                                                  |

---

## 4. 关键判断（基于已接受证据）

1. **单核心工具站**：第一阶段只 `/` 一个 indexable Do 页，承接 `face photo restorer` 主词 + 五个 frozen 二级词；其余 Do 近义词按 `route-contract.csv` forbidden / thin-shell 规则禁止创建（PRD v4 §2.1、`seo-ia-strategy.md` §2.1）。
2. **身份保真是产品原则 + 质量门槛，不在 Copy Freeze 前当成已证明效果**：所有 `identity preserving` / `high fidelity` 类词必须配 “designed to prioritize / AI may add plausible details not in the original” 安全帽（PRD v4 §1 / §4.1 / §5.5）；`EVID-015` = `HYPOTHESIS`。
3. **首页 `/` 不是无阻塞**：必须满足 8 项前置条件（`prd-v4.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT）才能上线。
4. **P0 失败关门 + KJF 状态机**：免费低分辨率预览 → 高清下载付费；状态机含 9 个状态 + 扣费 / 返还规则形状（具体扣费数字由苏账冻结，PRD v4 §6）。
5. **NOT-DO 明确**：法证级还原、换脸、虚构头像、综合 PS、首期程序化同义 Do 页、未证营销强度用语、未证聚合评分 / 价格 / 评论数、首期强制月订阅（PRD v4 §5.5 + §12 NOT-DO 表）。
6. **Phase-2 页面继续 noindex 直到闸门通过**：6 个页壳全部维持 `route-contract.csv` 的 `owner_phase=phase2` + `priority=P1`（v4 修复：ST-033 之前误标 P2-gated，现改为 P1 与 route-contract 一致）+ `indexable=no`（PRD v4 §14 ST-028..ST-033 + §9.1 + `route-contract.csv`）。
7. **数字经济（单价 / pack / LTV / 留存）全部 `REJECTED`**：v1 候选中的 `1–10 USD` / `social sharing` / `bulk pack willingness` / `high LTV` 全部删除；任何数字由苏账 04A 测算（`prd-v4.md` §3 EVID-006..009）。
8. **商业许可证 fail-closed + 候选运行资格 gating**：
   - CodeFormer 商业可用 = **否** + `GATED—NO_BY_DEFAULT`
   - GFPGAN 商业可用 = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` + `GATED—component/weight/dependency triage`
   - FFHQ = `dataset candidate, UNKNOWN_PER_ASSET` + `NOT pre-approved`（v4 修复：删除 “公开子集推荐” / “公开数据集推荐” 表述）
   - C3 = `CONDITIONAL_COMPARE_AFTER_GATE` + `GATED—Owner budget + ToS + paid API authorization`
   - C4 = `OPTIONAL_AFTER_GATE` + `GATED—Owner budget + ToS + paid API authorization`
9. **任何 Owner-only 动作由 Owner 显式布尔放行**；G1 仅 3 项；其余决策按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门（G2 / G3 等）解。
10. **benchmark 实际执行（03A-real-execution）必须在 04A + 04B 完成且 Owner 授权后才发生**；本阶段只**冻结合同**，不发起任何实际推理 / API 调用 / 数据集采集（`model-benchmark-contract-v3.md` §11 流水线顺序）。
11. **DAG 单一权威顺序**（v4 修复）：Product Gate PASS → Owner G1（3 项）→ 04A + 04B 并行（G1-2 / G1-3 = 是 即可启动；OD-11..16 / OD-06..10 是 04A / 04B 的**输出**而非**入口**）→ 04A + 04B accepted → 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权齐备 → 03A-real-execution 实际 benchmark → 阈值冻结 → 断言 / 模型选型。
12. **验证职责 split**（v4 修复）：技术 identity drift / control claims = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（`EVID-018 = REJECTED`）。**任何 Owner-Only 动作未授权 → 不进入下一阶段。**

---

## 5. 风险与不确定性（已写入 PRD v4 §17）

- 首要产品风险：身份漂移（PRD v4 R-PRD-01），由 `model-benchmark-contract-v3.md` §5.1 / §5.3 + 默认 Faithful 档门槛缓解。
- 首要 SEO 风险：同义 Do 页蚕食（PRD v4 R-PRD-05），由 `route-contract.csv` + `keyword-page-map.csv` + forbidden 规则（语义为 “不创建”） + QA 端到端检查缓解。
- 首要合规风险：隐私 / 训练用途漂移（PRD v4 R-PRD-03 / R-PRD-08），由苏盾 Compliance Gate + `/privacy` 硬规则 + Owner 二次确认闸门缓解。
- 首要商业风险：免费预览成本失控（PRD v4 R-PRD-04），由苏账测算 + rate-limit + 水印缓解。
- 首要许可风险：CodeFormer / GFPGAN / FFHQ 误标 commercial use 或绕过 gating（PRD v4 R-PRD-12 + AC-ND-C3-C4-PAID-AUTH），由 `model-benchmark-contract-v3.md` §2 + §6 + `owner-decisions-v4.md` §B.6 LID-01..06 缓解。
- 流水线顺序错位风险：实际 benchmark 在 04A / 04B 之前执行（PRD v4 R-PRD-13 / R-PRD-16），由 `model-benchmark-contract-v3.md` §11 + `prd-v4.md` §16.1 / §16.2 / §16.3 缓解。
- **验证职责混一风险**（PRD v4 R-PRD-15）：把 “用户付费意愿 / 商业效果” 当作可由 benchmark + Copy Freeze + 合规 共同证明，由 `prd-v4.md` §4.5 + §3 EVID-018 缓解。
- 暂未知（仍标 `UNKNOWN`，不得补造）：Google US Top 10、各查询 Volume/KD/CPC、竞品真实输出质量、竞品 “免登录” 是否能完成高清下载、商业模型 / API 商业可用最终授权。

---

## 6. 与上游 SEO/IA Gate 的一致性（已机器核验，2026-08-16）

| 文件                              | 期望 SHA-256                                                            | 实际 SHA-256 | 结果 |
|-----------------------------------|-------------------------------------------------------------------------|--------------|------|
| `seo-ia-strategy.md`              | `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3`        | 一致         | 通过 |
| `route-contract.csv`              | `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669`        | 一致         | 通过 |
| `keyword-page-map.csv`            | `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6`        | 一致         | 通过 |
| `brand-domain-candidate-ledger.md` | `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6`        | 一致         | 通过 |
| `handoff-to-suyy-pm.md`           | `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff`        | 一致         | 通过 |

> PRD v4 不重写上述任何 SEO/IA 决策；所有 indexable 页面与 forbidden 路由均与 `route-contract.csv` 对齐。

---

## 7. 下游启动摘要

### 7.1 G1 通过后并行启动（仅限两项）

| 阶段     | 角色              | 依赖                                          | 启动条件                                                                                                                |
|----------|-------------------|-----------------------------------------------|--------------------------------------------------------------------------------------------------------------------------|
| 04A 定价 | 苏账 / `suyy-qa`   | G1                                            | Owner G1-2 = “是”；**仅此一项**。04A 启动**不要求** OD-11..16 已决定；OD-11..16 是 04A 输出                              |
| 04B 合规 | 苏盾 / `suyy-devops` | G1                                          | Owner G1-3 = “是”；**仅此一项**。04B 启动**不要求** OD-06..10 已决定；OD-06..10 是 04B 输出                              |

### 7.2 必须等待 04A / 04B 的下游（不在 G1 解锁范围内）

| 阶段                                       | 角色                | 阻塞                                                                                                                                |
|--------------------------------------------|---------------------|-------------------------------------------------------------------------------------------------------------------------------------|
| 03A-real-execution 实际 benchmark         | 苏策 / `suyy-pm`     | G1 + 04A `DONE_ACCEPTED` + 04B `DONE_ACCEPTED` + 法律样本清单 + 许可证 gate + 预算边界 + 任何 paid/API Owner 授权齐备                |
| 05 Copy Freeze                             | 苏笔 / `suyy-ui`     | 04A 定价 + 04B 合规 + PRD v4（已交付）                                                                                              |
| 06 Design Source                           | 苏设计 / `suyy-design` | 05 Copy Freeze + PRD v4 §15 视觉 brief                                                                                            |
| 07 API / Data Contract                      | 后端 / `suyy-back`   | G2 Owner 实现授权 + 04A/04B + PRD v4                                                                                              |
| 08 前端 / 后端实现                          | `suyy-front` + `suyy-back` | G2 + 05 + 06 + 07                                                                                                            |

### 7.3 任何 Owner 显式布尔未到前禁止的动作（强制清单）

- 域名购买、RDAP、注册商绑定（OD-01 / OD-02 / OD-04）
- DNS 解析、生产部署、Cloudflare Pages / Workers / R2 / D1 / Queues 实际写入（OD-18 + OD-33）
- 真实支付服务启用（OD-15 / OD-34）
- 真实用户照片 / 家族照片处理（OD-37）
- 模型 / API 实际推理调用（OD-23 + LID-04 / LID-05 + AC-ND-C3-C4-PAID-AUTH）
- GSC / Bing Webmaster / Analytics 接入（OD-20 + OD-35）
- 邮件 / 社媒 / 外链 / 投稿等公开发布（OD-36）
- 单价 / LTV / 留存数字出现（DA-01..04 + DA-05）
- 把 CodeFormer / GFPGAN / FFHQ 错误标记为商业可用（LID-01..03）
- 实际 benchmark 在 04A / 04B 之前执行（§11 流水线顺序 + DA-05）
- 把 “用户付费意愿 / 商业效果” 与 “benchmark + Copy Freeze + 合规” 混为一谈（DA-01..04 + `EVID-018`）

---

## 8. G1 决策建议最小集合（owner-decisions-v4.md §D）

如果 Owner 想要走 “最小反馈路径”，请仅给出以下 3 个布尔（其余 35+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门解）：

```text
G1-1 PRD v4 方向与范围:        [批准 / 拒绝 / 修改（说明）]
G1-2 04A 定价分析授权:           [是 / 否 / 暂缓]
G1-3 04B 合规 / 安全分析授权:    [是 / 否 / 暂缓]
```

未收到 G1 之前，本任务保持 `WAITING_ORCHESTRATOR_PRODUCT_GATE`，不进入 04A / 04B / 任何下游。

---

## 9. 大内总管 / 独立 orchestrator 复核建议

请复核：

1. **结构**：v4 PRD 通过 `validate_prd.py`（exit 0）；显式包含 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` / `NOT-DO`（§14、§21、§22、§23、§5.5）。
2. **语义一致性**：§1 §4.1 叙事层与 §3 EVID-005 / EVID-015 / EVID-018 的 `HYPOTHESIS` / `REJECTED` 状态**一致**；身份保真**不再**被描述为 “已经过证据验证”，而作为 “已选产品原则 / wedge”。
3. **样本量数学**：§3 EVID-014 + `model-benchmark-contract-v3.md` §3.2 明确 “len(unique_image_id) ≥ 23 是独立硬下限；类别下限是策划准则”；**禁止** “max(各类别下限) = 23” 或 “类别求和 = 23” 或 “类别下限之和 = 23” 论断；**类别下限总计行已整行删除**。
4. **流水线顺序**：§16.1 / §16.2 / §16.3 + `model-benchmark-contract-v3.md` §11 明确 “Product Gate PASS → G1 (3 项) → 04A (G1-2 = 是) + 04B (G1-3 = 是) 并行 → 04A + 04B accepted → 法律样本清单 + 许可证 gate + 预算边界 + paid/API 授权 → 03A-real-execution → §11 阈值 → claims / 选型”。**不再**出现 “03A 入口 = PRD accepted” 或 “03A 排在 04A / 04B 之前” 的措辞。
5. **fail-closed gating + 优先级无 must-run**：`model-benchmark-contract-v3.md` §2 候选优先级用 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE`（**无**无条件 `必跑`）；运行资格 gating 列对 CodeFormer / GFPGAN / C3 / C4 / C5 全部 gating；FFHQ 改为 `dataset candidate, UNKNOWN_PER_ASSET`，移除 “公开子集推荐” 表述。
6. **竞品最小竞争表列语义**：§13 每行 “恰有一列被填写（除注释行外）”；“强制登录前必须先看结果” 行仅在 `intentionally-not-match` 列下填写。
7. **页面 / 屏幕 / 状态矩阵**：§14 ST-001..ST-040 不依赖 CSV 即可读；ST-028..ST-033 与 `route-contract.csv` 1:1 对齐（**ST-033 已从 `phase2 / P2-gated` 改为 `phase2 / P1`**，与 route-contract 一致）；forbidden 状态语义 = “不创建”。
8. **验证职责 split**：§4.5 显式 split：技术 identity drift = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（**不是** benchmark / copy review）；§3 EVID-018 = REJECTED；§17 R-PRD-15 列入风险登记。
9. **视觉风格 brief**：§15 9 节，原则 + 语气 + 层级 + 信任 + Before/After + 移动端 + 错误 / 低置信度 + a11y + 禁止 pattern。
10. **里程碑**：§16 timebox + 入口 / 出口 + 范围切除 + 单一权威顺序（**04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是**；OD-11..16 / OD-06..10 是 04A / 04B 输出而非入口）。
11. **首页路由阻塞**：§2.2 不再写 “无”，列举 8 项前置条件。
12. **许可证 fail-closed**：§12 CodeFormer = 否；GFPGAN = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`；FFHQ = `dataset candidate, UNKNOWN_PER_ASSET`（**非** “公开子集推荐” / “公开数据集推荐”）。
13. **P0 证据形态**：§5.1 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求行的 `关联 EVID` 列改为 `—`；只有 SEO 行合法引用 EVID-001（仅用于 SERP 锁定 + Do intent）；其他行的 `证据形态` 列明确 `PRODUCT_REQUIREMENT` + 真实源合同。
14. **G1 最小决策集**：`owner-decisions-v4.md` §A 仅 3 项；其余 35+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续闸门解。
15. **审计命名诚实性**：v1 / v2 / v3 审计文件**未**被删除 / 重命名；`prd-v4-validation-report.md` §6 列出 md5sum 校验。
16. **授权边界**：§11 / §16.5 / §B.9 / §B.10 全部 Owner 显式布尔；DA-01..DA-05 明确禁止 “沉默 = 默认推进” / 数字出现 / “04A 需 OD-11..16 已决定” 类断言。

---

[WAITING_ORCHESTRATOR_PRODUCT_GATE]