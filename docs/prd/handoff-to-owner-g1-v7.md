# FPR-03R6+ — PRD v7 交付 → Owner G1 交接（WAITING_ORCHESTRATOR_PRODUCT_GATE + post-amendment-correction）

- project_slug：`face-photo-restorer`
- 阶段：03-prd → G1（v7 候选）
- from：苏策 / `suyy-pm`
- to：hunter / Owner（PRD 确认）
- 状态：`WAITING_ORCHESTRATOR_PRODUCT_GATE`
- last_updated：`2026-08-19`
- 取代关系：
  - v1（`docs/prd/prd-v1-superseded.md` + `docs/prd/*-v1-superseded.*`）审计文件名原样保留。
  - v2（`docs/prd/prd-v2.md` + `docs/prd/model-benchmark-contract-v1.md` + `docs/prd/acceptance-matrix-v2.csv` + `docs/prd/traceability-matrix-v2.csv` + `docs/prd/owner-decisions-v2.md` + `docs/prd/handoff-to-owner-g1-v2.md` + `docs/prd/prd-v2-validation-report.md`）审计文件名原样保留。
  - v3（`docs/prd/prd-v3.md` + `docs/prd/model-benchmark-contract-v2.md` + `docs/prd/acceptance-matrix-v3.csv` + `docs/prd/traceability-matrix-v3.csv` + `docs/prd/owner-decisions-v3.md` + `docs/prd/handoff-to-owner-g1-v3.md` + `docs/prd/prd-v3-validation-report.md`）审计文件名原样保留。
  - v4（`docs/prd/prd-v4.md` + `docs/prd/model-benchmark-contract-v3.md` + `docs/prd/acceptance-matrix-v4.csv` + `docs/prd/traceability-matrix-v4.csv` + `docs/prd/owner-decisions-v4.md` + `docs/prd/handoff-to-owner-g1-v4.md` + `docs/prd/prd-v4-validation-report.md`）审计文件名原样保留。
  - v5（`docs/prd/prd-v5.md` + `docs/prd/model-benchmark-contract-v4.md` + `docs/prd/acceptance-matrix-v5.csv` + `docs/prd/traceability-matrix-v5.csv` + `docs/prd/owner-decisions-v5.md` + `docs/prd/handoff-to-owner-g1-v5.md` + `docs/prd/prd-v5-validation-report.md`）审计文件名原样保留。
  - v6（`docs/prd/prd-v6.md` + `docs/prd/model-benchmark-contract-v5.md` + `docs/prd/acceptance-matrix-v6.csv` + `docs/prd/traceability-matrix-v6.csv` + `docs/prd/owner-decisions-v6.md` + `docs/prd/handoff-to-owner-g1-v6.md` + `docs/prd/prd-v6-validation-report.md`）审计文件名原样保留。
  - **v1 / v2 / v3 / v4 / v5 / v6 文件均不删除、不重命名**。
  - 本 v7 修复 v6 的 1 项 current-authority reference 缺陷（`task-03r6-prd-v7-current-authority-repair.md` 修复项 R-PRD-24）：v6 live / current sections 仍指向 superseded v5 / v4 / v3 filenames（如 `prd-v5.md` / `owner-decisions-v5.md` / `acceptance-matrix-v5.csv` / `benchmark-test-set-v3.csv` / `benchmark-test-set-v4.csv` / `benchmark-report-v4.md` / `model-benchmark-contract-v4.md`）。v7 在所有 v7 候选文件的 live / current sections 全部改用 v7 / v6 权威命名；v5 / v6 / v4 引用仅保留在 audit-trail enumeration + 修复历史叙事（**v5 修复** / **v6 修复** blockquote + §17 R-PRD-* + §18 自检历史）。

---

## 1. 状态

| 阶段 | 状态 | 备注 |
|---|---|---|
| 03-prd | `DONE_DRAFT_CANDIDATE` | 已交付八份产物（v7 候选），等待独立 orchestrator 语义 Gate |
| G1 Owner PRD | `WAITING_DEPENDENCY` | 详见 `docs/prd/owner-decisions-v7.md` §A（仅 3 项 G1_REQUIRED_NOW） |
| BA1 Owner Benchmark Execution Authorization | `WAITING_DEPENDENCY` | 仅在 04A + 04B 均 `DONE_ACCEPTED` 之后才可能被请求；与标准 G2 严格区分；见 `owner-decisions-v7.md` §B.11 |

---

## 2. 本次交付产物（全部位于 `docs/prd/`）

| 文件 | 角色 | 状态 | 取代 |
|---|---|---|---|
| `prd-v7.md` | 中文自包含可开发 PRD v7 | 候选 v7，等待 G1 | `prd-v6.md`（审计保留） |
| `model-benchmark-contract-v6.md` | 模型红队 / benchmark 合同 v6 | 合同冻结；阈值待红队数据；实际执行在 BA1 通过后 | `model-benchmark-contract-v5.md`（审计保留） |
| `acceptance-matrix-v7.csv` | P0 / P1 / P2 / NOT-DO 验收矩阵 v7 | 70 行；v6 修复项维持 + v7 引用更新为 PRD v7 / §B.11 v7 等 + test-set name = `benchmark-test-set-v6.csv` + owner-decisions-v7.md | `acceptance-matrix-v6.csv`（审计保留） |
| `traceability-matrix-v7.csv` | PRD ↔ benchmark ↔ 路由 ↔ 关键词追溯 v7 | 53 行；v6 修复项维持 + v7 引用更新为 PRD v7 / owner-decisions-v7.md | `traceability-matrix-v6.csv`（审计保留） |
| `owner-decisions-v7.md` | Owner 待决策 v7（G1 仅 3 项 + FUTURE_NOT_BLOCKING_G1 + BA1 §B.11） | 3 + 38 + 7 项 + BA1 (7 子项)；**v7 修复**：§B.10 DD-05 / DD-06 改用 `prd-v7.md` / `acceptance-matrix-v7.csv`；**v6 修复**维持：§B.11 BA1 prerequisites 措辞 + G2 输入/输出 | `owner-decisions-v6.md`（审计保留） |
| `handoff-to-owner-g1-v7.md` | 本文件 | 提交 | `handoff-to-owner-g1-v6.md`（审计保留） |
| `prd-v7-validation-report.md` | v7 验证报告 | 提交 | `prd-v6-validation-report.md`（审计保留） |
| `scripts/prd-v7-checks.py` | 持久化负面探针 v7（44 项 = v3 #1–#13 + v4 #a–#h + v5 #i–#q + v6 #r–#v + v7 新增 #w–#ad） | 提交 | `scripts/prd-v6-checks.py`（审计保留） |

> **审计命名诚实性**：v1 文件保留为 `*-v1-superseded.*`；v2 文件保留为 `prd-v2.md` + `model-benchmark-contract-v1.md`（合同 v1 命名）+ `acceptance-matrix-v2.csv` 等 v2 文件名；v3 文件保留为 `prd-v3.md` + `model-benchmark-contract-v2.md`（合同 v2 命名）+ `acceptance-matrix-v3.csv` 等 v3 文件名；v4 文件保留为 `prd-v4.md` + `model-benchmark-contract-v3.md`（合同 v3 命名）+ `acceptance-matrix-v4.csv` 等 v4 文件名；v5 文件保留为 `prd-v5.md` + `model-benchmark-contract-v4.md`（合同 v4 命名）+ `acceptance-matrix-v5.csv` 等 v5 文件名；v6 文件保留为 `prd-v6.md` + `model-benchmark-contract-v5.md`（合同 v5 命名）+ `acceptance-matrix-v6.csv` 等 v6 文件名。本 v7 引入 `prd-v7.md` + `model-benchmark-contract-v6.md`（合同 v6 命名）+ `acceptance-matrix-v7.csv` + `traceability-matrix-v7.csv` + `owner-decisions-v7.md` + `handoff-to-owner-g1-v7.md` + `prd-v7-validation-report.md` + `scripts/prd-v7-checks.py`。本任务过程**未**重命名 / 删除任何既有审计文件；详见 `prd-v7-validation-report.md` §6 byte-for-byte 校验。

---

## 3. v7 修复 v6 的 1 项 current-authority reference 缺陷（详细证据见 `prd-v7-validation-report.md` 与 `task-03r6-prd-v7-current-authority-repair.md`）

| # | v6 残留缺陷 | v7 修复位置 |
|---|---|---|
| 1 | v6 live / current sections 仍指向 superseded v5 / v4 / v3 filenames：`model-benchmark-contract-v5.md` §3.2 输出名写 `benchmark-test-set-v4.csv` / §9 报告路径写 `benchmark-report-v4.md` / §11 03-prd 行提交 `prd-v5.md` / §11 03A-real-execution 行输出 `benchmark-report-v4.md`；`owner-decisions-v6.md` §B.10 DD-05 / DD-06 行引用 `prd-v5.md` / `acceptance-matrix-v5.csv`；`acceptance-matrix-v6.csv` G1 scope 引用 `owner-decisions-v5.md`、test-set artifact 写 `benchmark-test-set-v3.csv`；`traceability-matrix-v6.csv` T-044/T-047/T-049/T-050 行引用 `owner-decisions-v5.md`；`prd-v6.md` 历史修复叙事把 v5 修复的源文件错名为 `owner-decisions-v5.md` / `model-benchmark-contract-v4.md` | `model-benchmark-contract-v6.md` §3.2 输出名 = `benchmark-test-set-v6.csv`；§9 报告路径 = `docs/research/benchmark-report-v6.md`；§11 03-prd 行 = `prd-v7.md`；§11 03A-real-execution 行 = `benchmark-report-v6.md`；`owner-decisions-v7.md` §B.10 DD-05 / DD-06 = `prd-v7.md` / `acceptance-matrix-v7.csv`；`acceptance-matrix-v7.csv` G1 scope = `owner-decisions-v7.md`、test-set artifact = `benchmark-test-set-v6.csv`；`traceability-matrix-v7.csv` T-044 / T-047 / T-049 / T-050 = `owner-decisions-v7.md`；`prd-v7.md` 历史修复叙事准确命名源文件为 `model-benchmark-contract-v4.md` + `owner-decisions-v5.md`（v5 G2 缺陷）+ `owner-decisions-v5.md`（v5 BA1 措辞缺陷）；v7 探针 `#w / #x / #y / #z / #aa / #ab / #ac / #ad` 覆盖全部修复；§17 R-PRD-24 列入风险登记 |
| 2 | durable 探针缺：v7 修复项 1（current-authority reference） | `docs/prd/scripts/prd-v7-checks.py` 新增 #w–#ad 探针覆盖 v7 全部 current-authority reference 修复（44 项 = v3 #1–#13 + v4 #a–#h + v5 #i–#q + v6 #r–#v + v7 新增 #w–#ad），并复用 v6 / v5 / v4 / v3 全部探针 + v7 回归检查 | 44 / 44 PASS |
| 3 | v6 修复 v5 的 4 项 cross-gate wording 缺陷全部维持 | v6 4 项修复（§1 顶级叙事彻底拆开 / 04A·04B cross-Gate 验收权威分离 / G2 权威链 `06 → G2 → 07 → 08` / BA1 prerequisites 措辞）**全部维持**；v7 仅修复 v6 1 项 current-authority reference 缺陷 | 探针 #r–#u 全部 PASS |
| 4 | v5 修复 v4 的 10 项剩余缺陷全部维持 | v5 修复 v4 的 10 项剩余缺陷（顶级叙事 split / BA1 命名 / OD-37 benchmark 入口 / 04A·04B 所有权清晰 / 占位符修复 / ST-028 P1 scratch·crease / ST-033 P1 HowTo unique-content / unique_sample_count_min 冻结为 23 / scope-cut 不可静默降低 SEO 优先级 / 授权边界保留）**全部维持**；v6 维持 v5 修复；v7 维持 v6 维持 | 探针 #a–#q 全部 PASS |

---

## 4. 关键判断（基于已接受证据）

1. **单核心工具站**：第一阶段只 `/` 一个 indexable Do 页，承接 `face photo restorer` 主词 + 五个 frozen 二级词；其余 Do 近义词按 `route-contract.csv` forbidden / thin-shell 规则禁止创建（PRD v7 §2.1、`seo-ia-strategy.md` §2.1）。
2. **身份保真是产品原则 + 质量门槛，不在 Copy Freeze 前当成已证明效果**：所有 `identity preserving` / `high fidelity` 类词必须配 "designed to prioritize / AI may add plausible details not in the original" 安全帽（PRD v7 §1 / §4.1 / §5.5）；`EVID-015` = `HYPOTHESIS`。
3. **首页 `/` 不是无阻塞**：必须满足 9 项前置条件（`prd-v7.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT，含 BA1）才能上线。
4. **P0 失败关门 + KJF 状态机**：免费低分辨率预览 → 高清下载付费；状态机含 9 个状态 + 扣费 / 返还规则形状（具体扣费数字由苏账冻结，PRD v7 §6）。
5. **NOT-DO 明确**：法证级还原、换脸、虚构头像、综合 PS、首期程序化同义 Do 页、未证营销强度用语、未证聚合评分 / 价格 / 评论数、首期强制月订阅（PRD v7 §5.5 + §12 NOT-DO 表）。
6. **Phase-2 页面继续 noindex 直到闸门通过**：6 个页壳全部维持 `route-contract.csv` 的 `owner_phase=phase2` + `priority=P1` + `indexable=no`（PRD v7 §14 ST-028..ST-033 + §9.1 + `route-contract.csv`）。**v7 维持 v5 / v6**：ST-028 链接 `AC-P1-SCRATCH-CREASE`（v4 错留在 P2，v5 上移到 P1 与 accepted route-contract `whole-photo scratch/crease/fade/print` 闸门对齐）；ST-033 链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`（v5 引入直接 P1 phase-2 index / unique-content 闸门）。
7. **数字经济（单价 / pack / LTV / 留存）全部 `REJECTED`**：v1 候选中的 `1–10 USD` / `social sharing` / `bulk pack willingness` / `high LTV` 全部删除；任何数字由苏账 04A 测算（`prd-v7.md` §3 EVID-006..009）。
8. **商业许可证 fail-closed + 候选运行资格 gating**：
   - CodeFormer 商业可用 = **否** + `GATED—NO_BY_DEFAULT`
   - GFPGAN 商业可用 = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` + `GATED—component/weight/dependency triage`
   - FFHQ = `dataset candidate, UNKNOWN_PER_ASSET` + `NOT pre-approved`（删除 "公开子集推荐" / "公开数据集推荐" 表述）
   - C3 = `CONDITIONAL_COMPARE_AFTER_GATE` + `GATED—Owner budget + ToS + paid API authorization`
   - C4 = `OPTIONAL_AFTER_GATE` + `GATED—Owner budget + ToS + paid API authorization`
9. **任何 Owner-only 动作由 Owner 显式布尔放行**；G1 仅 3 项；其余决策按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门（G2 / G3 / BA1 等）解。
10. **benchmark 实际执行（03A-real-execution）必须在 04A + 04B 完成 + BA1 通过 + `legal_sample_manifest`（04B 输出）+ 预算边界（04A 输出）+ 许可证 gate + paid/API Owner 授权齐备后才发生**；本阶段只**冻结合同**，不发起任何实际推理 / API 调用 / 数据集采集（`model-benchmark-contract-v6.md` §11 流水线顺序）。
11. **DAG 单一权威顺序**（v7 维持 v5 / v6 修复 + cross-Gate 验收权威分离 + G2 权威链 `06 → G2 → 07 → 08`）：Product Gate PASS → Owner G1（3 项）→ 04A（G1-2 = 是 即可启动；04A 输出 = 成本模型 / 单位经济 / 免费-付费边界 / 最坏情况成本护栏 / benchmark 预算-支出边界 / Owner-ready 定价决策；**04A 走独立 Pricing Gate，业务验收权威 = 苏策 + orchestrator，不 = 苏盾**）+ 04B（G1-3 = 是 即可启动；04B 输出 = 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + `legal_sample_manifest`；**04B 走独立 Compliance Gate，业务验收权威 = 苏盾 + orchestrator，不 = 苏账**；**04B 不拥有 benchmark 预算所有权**）→ 04A + 04B accepted → **BA1 Owner Benchmark Execution Authorization**（独立于标准 G2 的最小范围 benchmark 授权闸门；BA1 prerequisites = 04A `DONE_ACCEPTED` + 04B `DONE_ACCEPTED` + 04B 已交付 `legal_sample_manifest` + 04A 已交付 benchmark 预算-支出边界（OD-18）；BA1 入口 = 上方 prerequisites 全部齐备）→ `legal_sample_manifest` + 预算边界 + 许可证 gate + paid/API 授权齐备 → 03A-real-execution 实际 benchmark → 阈值冻结 → 断言 / 模型选型。**权威链**：`06 → G2 → 07 → 08`；BA1 与 G2 严格区分。
12. **验证职责 split**（v7 维持 v5 / v6 修复 + 顶级叙事彻底拆开 + 移除伞形措辞）：技术 identity drift / control claims = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（`EVID-018 = REJECTED`）。**§1 顶级叙事第一处 wedge bullet 即把验证职责彻底拆开为三条独立路径，移除"三者共同承担 / 联合验证 / 联合承担"伞形措辞**。**任何 Owner-Only 动作未授权 → 不进入下一阶段。**
13. **benchmark 不要求真实用户照片授权**（v5 新增 / v6 维持 / v7 维持）：benchmark 入口**不**包含 OD-37（真实用户照片处理），benchmark 仅使用 `legal_sample_manifest` 中的法律非用户样本；`EVID-019 = REJECTED`。
14. **scope-cut 不静默降低 accepted SEO 优先级**（v5 新增 / v6 / v7 维持）：§16.4 范围切除可延后实现 + 维持 phase2 `noindex`；**不**降低 accepted `route-contract.csv` P1 / P2 优先级，**不**重写路由，**不**创建 forbidden 路由；任何调整需新 SEO / IA 修复 + Gate。
15. **BA1 prerequisites 措辞清洁**（v6 新增 / v7 维持）：`owner-decisions-v7.md` §B.11 显式使用 **BA1 prerequisites** 措辞（**不**再使用"入口条件（非入口，仅是 BA1 之前必备）"自相否定括号）；BA1 入口 = 上方 prerequisites 全部齐备。
16. **标准 G2 权威链清洁**（v6 新增 / v7 维持）：`prd-v7.md` §16.1 + `model-benchmark-contract-v6.md` §11 + `owner-decisions-v7.md` §B.11 三处 G2 权威链 = `06 → G2 → 07 → 08`；G2 输入**不含** 07；G2 输出 = 授权创建 07，且**仅在 07 自身被接受后**才执行 08。
17. **cross-Gate 验收权威分离**（v6 新增 / v7 维持）：04A / 04B 各走**独立 Gate**（04A = Pricing Gate，业务验收权威 = 苏策 + orchestrator，**不** = 苏盾；04B = Compliance Gate，业务验收权威 = 苏盾 + orchestrator，**不** = 苏账）；cross-input 允许但无专家是另一位专家 Gate 的业务验收权威。
18. **current-authority reference 清洁**（v7 新增）：`prd-v7.md` / `model-benchmark-contract-v6.md` / `acceptance-matrix-v7.csv` / `traceability-matrix-v7.csv` / `owner-decisions-v7.md` 所有 live / current sections 全部使用 v7 / v6 权威命名（`prd-v7.md` / `model-benchmark-contract-v6.md` / `acceptance-matrix-v7.csv` / `traceability-matrix-v7.csv` / `owner-decisions-v7.md` / `benchmark-test-set-v6.csv` / `benchmark-report-v6.md`）；v5 / v6 / v4 / v3 文件名仅保留在 audit-trail enumeration（§取代关系）+ 修复历史叙事（**v5 修复** / **v6 修复** blockquote + §17 R-PRD-22 / R-PRD-23 + §18 自检历史）；live / current sections 无任何 superseded filename。

---

## 5. 风险与不确定性（已写入 PRD v7 §17）

- 首要产品风险：身份漂移（PRD v7 R-PRD-01），由 `model-benchmark-contract-v6.md` §5.1 / §5.3 + 默认 Faithful 档门槛缓解。
- 首要 SEO 风险：同义 Do 页蚕食（PRD v7 R-PRD-05），由 `route-contract.csv` + `keyword-page-map.csv` + forbidden 规则（语义为 "不创建"） + QA 端到端检查缓解。
- 首要合规风险：隐私 / 训练用途漂移（PRD v7 R-PRD-03 / R-PRD-08），由苏盾 Compliance Gate + `/privacy` 硬规则 + Owner 二次确认闸门缓解。
- 首要商业风险：免费预览成本失控（PRD v7 R-PRD-04），由苏账测算 + rate-limit + 水印缓解。
- 首要许可风险：CodeFormer / GFPGAN / FFHQ 误标 commercial use 或绕过 gating（PRD v7 R-PRD-12 + AC-ND-C3-C4-PAID-AUTH），由 `model-benchmark-contract-v6.md` §2 + §6 + `owner-decisions-v7.md` §B.6 LID-01..06 缓解。
- 流水线顺序错位风险：实际 benchmark 在 04A / 04B 之前执行（PRD v7 R-PRD-13 / R-PRD-16），由 `model-benchmark-contract-v6.md` §11 + `prd-v7.md` §16.1 / §16.2 / §16.3 缓解。
- **验证职责混一风险**（PRD v7 R-PRD-15 / **v6 新增 R-PRD-20 / v7 维持**）：把 "用户付费意愿 / 商业效果" 当作可由 benchmark + Copy Freeze + 合规 共同证明（v6 §1 顶级叙事第一处 wedge bullet 移除伞形措辞）；由 `prd-v7.md` §1 + §4.5 + §3 EVID-018 缓解。
- **benchmark 授权命名误用风险**（PRD v7 R-PRD-17 / EVID-020）：把 benchmark 实际执行授权称为 "G2"，由 `model-benchmark-contract-v6.md` §11 + `owner-decisions-v7.md` §B.11 BA1 独立闸门缓解。
- **benchmark 误要求真实用户照片授权风险**（PRD v7 R-PRD-18 / EVID-019）：由 `model-benchmark-contract-v6.md` §3.1 + §11 缓解。
- **scope-cut 静默降低优先级风险**（PRD v7 R-PRD-19）：由 `prd-v7.md` §16.4 + `owner-decisions-v7.md` §B.10 DD-06 缓解。
- **cross-Gate 验收权威冲突风险**（PRD v7 R-PRD-21 / **v6 新增 / v7 维持**）：04A / 04B 让对方专家成为业务验收权威（v5 §16.1 让 苏盾 联合接受 04A，隐含让 苏账 接受 04B）；由 `prd-v7.md` §16.1 + `owner-decisions-v7.md` §B.2 / §B.3 缓解。
- **标准 G2 权威链颠倒风险**（PRD v7 R-PRD-22 / **v6 新增 / v7 维持**）：G2 输入写成 "06 + 07"，让 07 在解锁它的 Gate 之前发生；由 `prd-v7.md` §16.1 + `model-benchmark-contract-v6.md` §11 + `owner-decisions-v7.md` §B.11 三处对齐缓解。
- **BA1 入口条件自相否定风险**（PRD v7 R-PRD-23 / **v6 新增 / v7 维持**）：写"BA1 入口条件（非入口，仅是 BA1 之前必备）"自相否定括号；由 `owner-decisions-v7.md` §B.11 + `prd-v7.md` §16.1 BA1 prerequisites 措辞缓解。
- **current-authority reference 风险**（PRD v7 **新增 R-PRD-24**）：v6 live / current sections 仍指向 v5-era filenames（`prd-v5.md` / `owner-decisions-v5.md` / `acceptance-matrix-v5.csv` / `benchmark-test-set-v3.csv` / `benchmark-test-set-v4.csv` / `benchmark-report-v4.md` / `model-benchmark-contract-v4.md`）；由 `prd-v7.md` + `model-benchmark-contract-v6.md` + `acceptance-matrix-v7.csv` + `traceability-matrix-v7.csv` + `owner-decisions-v7.md` 所有 live / current sections 改用 v7 / v6 权威命名；v7 探针 #w–#ad 覆盖全部修复；§18 自检 + audit-trail enumeration 维持历史文件名。
- 暂未知（仍标 `UNKNOWN`，不得补造）：Google US Top 10、各查询 Volume/KD/CPC、竞品真实输出质量、竞品 "免登录" 是否能完成高清下载、商业模型 / API 商业可用最终授权。

---

## 6. 与上游 SEO/IA Gate 的一致性（已机器核验，2026-08-16）

| 文件 | 期望 SHA-256 | 实际 SHA-256 | 结果 |
|---|---|---|---|
| `seo-ia-strategy.md` | `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3` | 一致 | 通过 |
| `route-contract.csv` | `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669` | 一致 | 通过 |
| `keyword-page-map.csv` | `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6` | 一致 | 通过 |
| `brand-domain-candidate-ledger.md` | `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6` | 一致 | 通过 |
| `handoff-to-suyy-pm.md` | `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff` | 一致 | 通过 |

> PRD v7 不重写上述任何 SEO/IA 决策；所有 indexable 页面与 forbidden 路由均与 `route-contract.csv` 对齐。

---

## 7. 下游启动摘要

### 7.1 G1 通过后并行启动（仅限两项）

| 阶段 | 角色 | 依赖 | 启动条件 |
|---|---|---|---|
| 04A 定价 | 苏账 / `suyy-qa` | G1 | Owner G1-2 = "是"；**仅此一项**。04A 启动**不要求** OD-11..18 已决定；OD-11..18 是 04A 输出（成本模型 / 单位经济 / 免费-付费边界 / 最坏情况成本护栏 / benchmark 预算-支出边界 / Owner-ready 定价决策）；**04A 通过独立 Pricing Gate（业务验收权威 = 苏策 + orchestrator，不 = 苏盾）** |
| 04B 合规 | 苏盾 / `suyy-devops` | G1 | Owner G1-3 = "是"；**仅此一项**。04B 启动**不要求** OD-06..10 已决定；OD-06..10 是 04B 输出（数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + `legal_sample_manifest`；**04B 不拥有 benchmark 预算所有权**）；**04B 通过独立 Compliance Gate（业务验收权威 = 苏盾 + orchestrator，不 = 苏账）** |

### 7.2 必须等待 04A / 04B 的下游（不在 G1 解锁范围内）

| 阶段 | 角色 | 阻塞 |
|---|---|---|
| BA1 Owner Benchmark Execution Authorization | Owner | 04A + 04B 均 `DONE_ACCEPTED` + `legal_sample_manifest`（04B 输出）+ 预算边界（04A 输出）；**BA1 prerequisites**（v6 移除"入口条件（非入口）"自相否定括号，v7 维持） |
| 03A-real-execution 实际 benchmark | 苏策 / `suyy-pm` | BA1 通过 + 04A + 04B 均 `DONE_ACCEPTED` + `legal_sample_manifest` + 预算边界 + 许可证 gate + paid/API Owner 授权齐备；**实际输出** = `benchmark-test-set-v6.csv`（在 `legal_sample_manifest` 内）+ `benchmark-report-v6.md`（在 `docs/research/` 下，路径由 `model-benchmark-contract-v6.md` §9 冻结） |
| 05 Copy Freeze | 苏笔 / `suyy-ui` | 04A 定价 + 04B 合规 + PRD v7（已交付） |
| 06 Design Source | 苏设计 / `suyy-design` | 05 Copy Freeze + PRD v7 §15 视觉 brief |
| **G2 Owner Design/Implementation Gate（v6 权威链，v7 维持）** | Owner | **G2 输入** = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同（**不含 07**）；**G2 输出** = 授权创建 07 API / Data Contract，且**仅在 07 自身被接受后**才执行 08 |
| 07 API / Data Contract | 后端 / `suyy-back` | G2 通过 + 04A/04B + PRD v7；权威链 `06 → G2 → 07 → 08` |
| 08 前端 / 后端实现 | `suyy-front` + `suyy-back` | G2 通过 + 07 `DONE_ACCEPTED` + 06 `DONE_ACCEPTED`（权威链 `06 → G2 → 07 → 08`） |

### 7.3 任何 Owner 显式布尔未到前禁止的动作（强制清单）

- 域名购买、RDAP、注册商绑定（OD-01 / OD-02 / OD-04）
- DNS 解析、生产部署、Cloudflare Pages / Workers / R2 / D1 / Queues 实际写入（OD-19 + OD-34）
- 真实支付服务启用（OD-15 / OD-35）
- 真实用户照片 / 家族照片处理（OD-39；**不**阻塞红队 benchmark 执行）
- 模型 / API 实际推理调用（OD-24 + LID-04 / LID-05 + AC-ND-C3-C4-PAID-AUTH）
- GSC / Bing Webmaster / Analytics 接入（OD-21 + OD-36）
- 邮件 / 社媒 / 外链 / 投稿等公开发布（OD-37）
- 单价 / LTV / 留存数字出现（DA-01..07）
- 把 CodeFormer / GFPGAN / FFHQ 错误标记为商业可用（LID-01..03）
- 实际 benchmark 在 04A / 04B 之前执行（§11 流水线顺序 + DA-05）
- 把 "用户付费意愿 / 商业效果" 与 "benchmark + Copy Freeze + 合规" 混为一谈（DA-01..07 + `EVID-018` + **v6 §1 移除"三者共同承担 / 联合验证"伞形措辞**，v7 维持）
- 把 benchmark 实际执行授权称为 "G2"（DA-06 + `EVID-020`）
- 把 OD-39（真实用户照片处理）列为 benchmark 入口条件（DA-07 + `EVID-019`）
- **v6 新增 / v7 维持**：把 苏盾 列为 04A Pricing Gate 业务验收权威（"Owner + 苏盾 联合接受"）（R-PRD-21 + DA-08）
- **v6 新增 / v7 维持**：把 苏账 列为 04B Compliance Gate 业务验收权威（"Owner + 苏账 联合接受"）（R-PRD-21 + DA-09）
- **v6 新增 / v7 维持**：把 G2 输入写成 "06 + 07"（违反权威链 `06 → G2 → 07 → 08`）（R-PRD-22 + DA-10）
- **v6 新增 / v7 维持**：使用"BA1 入口条件（非入口，仅是 BA1 之前必备）"自相否定括号（R-PRD-23 + DA-11）
- **v7 新增**：把 v6 live / current sections 改回 v5 / v4 / v3 filenames（`prd-v5.md` / `owner-decisions-v5.md` / `acceptance-matrix-v5.csv` / `benchmark-test-set-v3.csv` / `benchmark-test-set-v4.csv` / `benchmark-report-v4.md` / `model-benchmark-contract-v4.md`）（R-PRD-24 + DA-12）

---

## 8. G1 决策建议最小集合（owner-decisions-v7.md §A）

如果 Owner 想要走 "最小反馈路径"，请仅给出以下 3 个布尔（其余 38+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续 Owner 闸门解，BA1 由后续 Owner 在 04A + 04B accepted 后单独处理）：

```text
G1-1 PRD v7 方向与范围:        [批准 / 拒绝 / 修改（说明）]
G1-2 04A 定价分析授权:           [是 / 否 / 暂缓]
G1-3 04B 合规 / 安全分析授权:    [是 / 否 / 暂缓]
```

未收到 G1 之前，本任务保持 `WAITING_ORCHESTRATOR_PRODUCT_GATE`，不进入 04A / 04B / 任何下游。

---

## 9. 大内总管 / 独立 orchestrator 复核建议

请复核：

1. **结构**：v7 PRD 通过 `validate_prd.py`（exit 0）；显式包含 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` / `NOT-DO`（§14、§21、§22、§23、§5.5）。
2. **语义一致性**：§1 §4.1 叙事层与 §3 EVID-005 / EVID-015 / EVID-018 / EVID-019 / EVID-020 的 `HYPOTHESIS` / `REJECTED` 状态**一致**；身份保真**不再**被描述为 "已经过证据验证"，而作为 "已选产品原则 / wedge"；**§1 顶级叙事显式 split 验证职责**（v6 修复，v7 维持）。
3. **样本量数学**：§3 EVID-014 + `model-benchmark-contract-v6.md` §3.2 明确 "len(unique_image_id) ≥ 23 是独立硬下限；类别下限是策划准则"；**禁止** "max(各类别下限) = 23" 或 "类别求和 = 23" 或 "类别下限之和 = 23" 论断；**类别下限总计行已整行删除**；**`unique_sample_count_min = 23` 已冻结为合同值**。
4. **流水线顺序**：§16.1 / §16.2 / §16.3 + `model-benchmark-contract-v6.md` §11 明确 "Product Gate PASS → G1 (3 项) → 04A (G1-2 = 是) + 04B (G1-3 = 是) 并行 → 04A + 04B accepted → **BA1 Owner Benchmark Execution Authorization**（独立于标准 G2） → `legal_sample_manifest`（04B 输出） + 预算边界（04A 输出） + 许可证 gate + paid/API 授权 → 03A-real-execution → §11 阈值 → claims / 选型"。**不再**出现 "03A 入口 = PRD accepted" 或 "03A 排在 04A / 04B 之前" 的措辞；**benchmark 入口不要求 OD-39（真实用户照片处理）**。
5. **fail-closed gating + 优先级无 must-run**：`model-benchmark-contract-v6.md` §2 候选优先级用 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE`（**无**无条件 `必跑`）；运行资格 gating 列对 CodeFormer / GFPGAN / C3 / C4 / C5 全部 gating；FFHQ 改为 `dataset candidate, UNKNOWN_PER_ASSET`，移除 "公开子集推荐" 表述。
6. **04A / 04B 所有权清晰 + cross-Gate 验收权威分离**：v7 §16.1 / §16.2 / §B.2 / §B.3 显式：04A 输出 = 成本模型 / 单位经济 / 免费-付费边界 / 最坏情况成本护栏 / benchmark 预算-支出边界 / Owner-ready 定价决策；04B 输出 = 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + `legal_sample_manifest`；**04B 不拥有 benchmark 预算所有权**；**04A 通过独立 Pricing Gate（业务验收权威 = 苏策 + orchestrator，不 = 苏盾）**；**04B 通过独立 Compliance Gate（业务验收权威 = 苏盾 + orchestrator，不 = 苏账）**；**无任何 `?` / `TBD` / 虚构 `ODE-*` ID 占位符**。
7. **BA1 独立于标准 G2 + BA1 prerequisites 措辞清洁**：v7 §B.11 引入 `BA1 Owner Benchmark Execution Authorization`，与标准 G2（Owner Design/Implementation Gate）严格区分；**v6 修复 / v7 维持**：BA1 prerequisites 措辞移除"入口条件（非入口，仅是 BA1 之前必备）"自相否定括号；BA1 入口 = 上方 prerequisites 全部齐备；BA1 沉默 = 不执行；BA1 不授权实现 / 部署 / 支付激活 / 公开声明 / 索引 / 真实用户照片处理。
8. **标准 G2 权威链 `06 → G2 → 07 → 08`**：v7 §16.1 + `model-benchmark-contract-v6.md` §11 + `owner-decisions-v7.md` §B.11 三处 G2 权威链 = `06 → G2 → 07 → 08`；G2 输入 = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同（**不含 07**）；G2 输出 = 授权创建 07，且**仅在 07 自身被接受后**才执行 08。
9. **竞品最小竞争表列语义**：§13 每行 "恰有一列被填写（除注释行外）"；"强制登录前必须先看结果" 行仅在 `intentionally-not-match` 列下填写。
10. **页面 / 屏幕 / 状态矩阵**：§14 ST-001..ST-040 不依赖 CSV 即可读；ST-028..ST-033 与 `route-contract.csv` 1:1 对齐（**ST-028 链接 `AC-P1-SCRATCH-CREASE`**（v4 错留在 P2，v5 上移到 P1 与 accepted route-contract `whole-photo scratch/crease/fade/print` 闸门对齐）；**ST-033 链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`**（v5 引入直接 P1 phase-2 index / unique-content 闸门，替换 v4 间接 `AC-P0-CONTRAST-UI`）；forbidden 状态语义 = "不创建"。
11. **验证职责 split（v6 顶级叙事彻底拆开 / v7 维持）**：§1 顶级叙事第一处 wedge bullet 即把验证职责彻底拆开为三条独立路径，**移除"三者共同承担 / 联合验证 / 联合承担"伞形措辞**；§4.5 显式 split：技术 identity drift = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（**不是** benchmark / copy review / 合规可独立证明）；§3 EVID-018 = REJECTED；§17 R-PRD-20 列入风险登记。
12. **视觉风格 brief**：§15 9 节，原则 + 语气 + 层级 + 信任 + Before/After + 移动端 + 错误 / 低置信度 + a11y + 禁止 pattern。
13. **里程碑**：§16 timebox + 入口 / 出口 + 范围切除 + 单一权威顺序（**04A 入口仅 G1-2 = 是；04B 入口仅 G1-3 = 是**；04A / 04B 输出（而非入口）= 04A 全部输出 / 04B 全部输出）；**v6 / v7 维持**：04A / 04B 各走**独立 Gate**（cross-Gate 验收权威分离）；**v6 / v7 维持**：标准 G2 权威链 `06 → G2 → 07 → 08`；**§16.4 scope-cut 显式禁止降低 accepted `route-contract.csv` P1 / P2 优先级、重写路由、创建 forbidden 路由**。
14. **首页路由阻塞**：§2.2 不再写 "无"，列举 9 项前置条件（含 BA1）。
15. **许可证 fail-closed**：§12 CodeFormer = 否；GFPGAN = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`；FFHQ = `dataset candidate, UNKNOWN_PER_ASSET`（**非** "公开子集推荐" / "公开数据集推荐"）。
16. **P0 证据形态**：§5.1 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL / 安全要求行的 `关联 EVID` 列改为 `—`；只有 SEO 行合法引用 EVID-001（仅用于 SERP 锁定 + Do intent）；其他行的 `证据形态` 列明确 `PRODUCT_REQUIREMENT` + 真实源合同（**`source-implementation-brief.md §3.x` 占位已替换为精确 `§3.1`**）。
17. **G1 最小决策集**：`owner-decisions-v7.md` §A 仅 3 项；其余 38+ 项按 `FUTURE_NOT_BLOCKING_G1` 在后续闸门解；**BA1（§B.11）独立于标准 G2**；**v6 / v7 维持**：BA1 prerequisites 措辞清洁（移除"入口条件（非入口）"自相否定括号）。
18. **审计命名诚实性**：v1 / v2 / v3 / v4 / v5 / v6 审计文件**未**被删除 / 重命名；`prd-v7-validation-report.md` §6 列出 md5sum 校验。
19. **授权边界**：§11 / §16.5 / §B.8 / §B.10 / §B.11 全部 Owner 显式布尔；DA-01..DA-12 明确禁止 "沉默 = 默认推进" / 数字出现 / "04A 需 OD-11..18 已决定" 类断言 / "G2 = benchmark 实际执行授权" 类断言 / "OD-39（真实用户照片处理）= benchmark 入口条件" 类断言；**v6 / v7 维持** DA-08..11 禁止"Owner + 苏盾 联合接受 04A" / "Owner + 苏账 联合接受 04B" / "G2 输入 = 06 + 07" / "BA1 入口条件（非入口）"；**v7 新增** DA-12 禁止把 v6 live / current sections 改回 v5 / v4 / v3 filenames。
20. **current-authority reference 清洁（v7 新增）**：`prd-v7.md` / `model-benchmark-contract-v6.md` / `acceptance-matrix-v7.csv` / `traceability-matrix-v7.csv` / `owner-decisions-v7.md` 所有 live / current sections 全部使用 v7 / v6 权威命名（`prd-v7.md` / `model-benchmark-contract-v6.md` / `acceptance-matrix-v7.csv` / `traceability-matrix-v7.csv` / `owner-decisions-v7.md` / `benchmark-test-set-v6.csv` / `benchmark-report-v6.md`）；v5 / v6 / v4 / v3 文件名仅保留在 audit-trail enumeration + 修复历史叙事；live / current sections 无任何 superseded filename；v7 探针 #w–#ad 覆盖全部修复；§17 R-PRD-24 列入风险登记。

[WAITING_ORCHESTRATOR_PRODUCT_GATE]