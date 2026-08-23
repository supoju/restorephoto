# FPR-03R2 — PRD v3 验证报告

- project_slug：`face-photo-restorer`
- 阶段：03-prd v3 候选
- 角色：苏策 / `suyy-pm`
- 验证日期：`2026-08-16`
- 验证对象：
  - `docs/prd/prd-v3.md`
  - `docs/prd/model-benchmark-contract-v2.md`
  - `docs/prd/acceptance-matrix-v3.csv`
  - `docs/prd/traceability-matrix-v3.csv`
  - `docs/prd/owner-decisions-v3.md`
  - `docs/prd/handoff-to-owner-g1-v3.md`
- 验证脚本（durable，**不**在 `/tmp`）：
  - canonical：`/root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py`
  - 修复项 / 负面探针：`docs/prd/scripts/prd-v3-checks.py`
- 状态：**15 / 15 PASS**（canonical 1 + 负面探针 14）；状态 `WAITING_ORCHESTRATOR_PRODUCT_GATE`。

---

## 1. 验证覆盖

| # | 类别 | 检查 | PASS |
|---|---|---|---|
| 1 | canonical 结构 | `validate_prd.py` exit 0 + minimum structure tokens present | ✅ |
| 2 | 语义一致性 | §1 / §4.1 不再把 “身份保真 + 用户可控” 称为 “已经过证据验证”；与 EVID-005 / EVID-015 = HYPOTHESIS 对齐 | ✅ |
| 3 | 样本量数学 | 任何文档都不出现肯定性的 `max(各类别下限) = 23` / `category arithmetic proves` / `类别求和 = 23` 论断；硬下限 = `len(unique_image_id) ≥ 23`；类别下限 = 策划准则 | ✅ |
| 4 | 流水线顺序 | `G1` + `04A` + `04B` + `03A-real-execution` + `→ 04A` + `→ 04B` + `→ 03A` 全部存在 | ✅ |
| 5 | 候选 gating | CodeFormer / GFPGAN / C3 / C4 不再无条件 `必跑`；C3 / C4 gating 已写入 | ✅ |
| 6 | 许可证 fail-closed | CodeFormer / GFPGAN / FFHQ 任何肯定性 `commercial_use = 是` 表述均**不存在**（否定语境被允许且被探针识别） | ✅ |
| 7 | FFHQ 非 “公开子集” 推荐 | 任何肯定性的 “FFHQ 公开子集推荐” / “FFHQ 标 ‘公开子集’ 推荐” / “FFHQ 推荐为 …” 均**不存在** | ✅ |
| 8 | Owner G1 最小决策集 | `owner-decisions-v3.md` §A 仅 `G1-1` / `G1-2` / `G1-3` 三个 G1_REQUIRED_NOW ID | ✅ |
| 9 | 叙事层与证据层一致 | `prd-v3.md` 全文无肯定性 “已经过证据验证” 表述 | ✅ |
| 10 | 证据语法正确 | 无 `EVID-NNN\`HYPOTHESIS\`` 反向引号嵌套 | ✅ |
| 11 | 竞品最小竞争表列语义 | §13 “强制登录前必须先看结果” 行的 verdict 列仅 `[3] = intentionally-not-match` 非空 | ✅ |
| 12 | 阶段 / 状态一致性 | 6 个 forbidden URL 在 §14 标 “不存在”；6 个 phase2 URL 在 §14 标 “noindex + phase2 / P1-gated / P2-gated” | ✅ |
| 13 | 审计命名诚实性 | 13 个 v1 / v2 审计文件**全部存在**于既有文件名；未重命名 / 删除 | ✅ |
| 14 | CSV 结构 | acceptance-matrix 64 行 × 14 列、0 dup、0 unresolved refs；traceability-matrix 44 行 × 12 列、0 dup、0 unresolved refs | ✅ |
| 15 | 路由 / 关键词对齐 | 追溯矩阵所有 URL 在 `route-contract.csv` 中；所有 keyword 在 `keyword-page-map.csv` 中 | ✅ |

> canonical `validate_prd.py`（#1）+ 负面探针 #2–#15 = 14 项 = 15 / 15 PASS。

---

## 2. 详细结果

### 2.1 canonical `validate_prd.py`

```text
$ python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v3.md
OK minimum PRD structure passed
NOTICE semantic Product Gate still required: ICP/JTBD/competitive minimum/build-ready requirements/page-state matrix/NFR/milestones/validation/risk/Owner Review/traceability
exit_code: 0
```

> 注意：本脚本验证**最小结构**（`NOT-DO` / `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接`）；其余 14 项语义 / 负面探针由 `docs/prd/scripts/prd-v3-checks.py` 完成。

### 2.2 v3 negative probes + structural checks

```text
$ python3 docs/prd/scripts/prd-v3-checks.py
[OK] 1.evidence_consistency: affirmative '已经过证据验证' positions: absent (good)
[OK] 2.sample_math_fallacy: affirmative forbidden math phrases: none
[OK] 3.pipeline_order: G1=True, 04A=True, 04B=True, actual=True, order_arrow=True
[OK] 4.candidate_gating: unconditional 必跑: none; C3-gating=True, C4-gating=True
[OK] 5.license_fail_closed: affirmative commercial=yes: none
[OK] 5b.ffhq_not_preapproved: affirmative FFHQ-as-recommendation: none
[OK] 6.g1_minimal_scope: G1_REQUIRED_NOW IDs in §A: ['G1-1', 'G1-2', 'G1-3']
[OK] 7.identity_not_already_proven: affirmative '已经过证据验证': absent (good)
[OK] 8.evidence_syntax: malformed backtick-nested EVID entries: none
[OK] 9.competitor_col_hygiene: non-empty verdict columns: [3] (want exactly [3] = intentionally-not-match)
[OK] 10.phase_state_consistency: /ai-face-photo-restoration: PASS (不存在); /restore-old-face-photos: PASS (不存在); /identity-preserving-photo-restoration: PASS (不存在); /face-restorer: PASS (不存在); /face-photo-restore: PASS (不存在); /restore-old-photos: PASS (不存在); /old-photo-restorer: PASS (noindex, phase=phase2 / P1-gated); /group-photo-face-restoration: PASS (noindex, phase=phase2 / P1-gated); /black-and-white-photo-restoration: PASS (noindex, phase=phase2 / P1-gated); /compare/gfpgan-vs-codeformer: PASS (noindex, phase=phase2 / P1-gated); /guides/does-ai-photo-restoration-change-faces: PASS (noindex, phase=phase2 / P1-gated); /guides/how-to-restore-an-old-family-photo: PASS (noindex, phase=phase2 / P2-gated)
[OK] 11.audit_naming_honesty: missing audit files: none
[OK] 12.csv_structure: acceptance rows=64 cols=14 dup=none; traceability rows=44 cols=12 dup=none; unresolved acceptance refs=none
[OK] 13.route_keyword_alignment: trace URLs not in route-contract: none; trace keywords not in keyword-page-map: none
---
total=14 pass=14 fail=0
exit_code: 0
```

### 2.3 CSV 结构

```text
acceptance-matrix-v3.csv: data_rows=64 cols=14 unique_widths={14} bad=0
traceability-matrix-v3.csv: data_rows=44 cols=12 unique_widths={12} bad=0
```

新增 v3 修复项对应的 acceptance 行：

- AC-P0-EVIDENCE-LEDGER（v3 修订：行内同时引用 §1 §4.1 叙事层一致性）
- AC-P0-PAGE-STATE-MATRIX（v3 修订：phase2 行必须与 `route-contract.csv` 1:1 对齐）
- AC-P0-PHASE-STATE-CONSISTENCY（v3 新增：forbidden 语义 = 不存在）
- AC-P0-VISUAL-BRIEF / AC-P0-MILESTONES-TIMEBOX（v3 修订：§16.3 流水线顺序 = 合同冻结 → G1 → 04A + 04B → 03A-real-execution → §11 thresholds）
- AC-P0-ROOT-BLOCKER-FROZEN / AC-P0-VALIDATOR-PASS
- AC-P0-LICENSE-FAIL-CLOSED / AC-ND-CODEFORMER-COMMERCIAL / AC-ND-GFPGAN-COMMERCIAL / AC-ND-FFHQ-PREAPPROVED / AC-ND-C3-C4-PAID-AUTH（v3 新增：把付费 API gating 显式列为 P0 NOT-DO）
- AC-P0-BENCHMARK-PROTOCOL-RECONCILED / AC-RISK-SEED-CONTROL-MISSING（v3 新增：seed_control + raw hash 显式要求）
- AC-P0-SAMPLE-COUNT-UNIQUE / AC-RISK-SAMPLE-MATH-FALLACY（v3 新增：硬下限 = 唯一图像 ID 集合 ≥ 23，禁止 max / sum = 23）
- AC-P0-BENCHMARK-PIPELINE-ORDER（v3 新增：03A 实际执行必须在 04A + 04B + Owner 授权后）
- AC-P0-EVIDENCE-TRACEABILITY-HYGIENE（v3 新增：每 P0 行需明确 `PRODUCT_REQUIREMENT` + 源合同）
- AC-P0-COMPETITOR-MIN-TABLE-COL-HYGIENE（v3 新增：§13 verdict 列卫生）
- AC-P0-AUDIT-NAMING-HONESTY（v3 新增：v1/v2 审计文件名原样保留）
- AC-P0-G1-MINIMAL-SCOPE（v3 新增：Owner G1 仅 3 项）
- AC-RISK-IDENTITY-CLAIM（v3 修订：§1 §4.1 叙事与 EVID-015 = HYPOTHESIS 对齐）

---

## 3. 修复 v2 缺陷的对照表（与 `task-03r2-prd-v3-repair.md` 修复 1–12 一一对应）

| # | v2 缺陷 | v3 修复位置 | 验证方式 |
|---|---|---|---|
| 1 | 证据状态内部矛盾（§1 “已经过证据验证” vs EVID-005 / EVID-015 = HYPOTHESIS） | `prd-v3.md` §1 顶部 v3 修复段 + §4.1 安全帽 + §3 EVID-005 / EVID-015 | 探针 #1 / #7 |
| 2 | 23 张样本数学证明错误 | `prd-v3.md` §3 EVID-014 + `model-benchmark-contract-v2.md` §3.2 + §10 阈值占位 | 探针 #2 + AC-RISK-SAMPLE-MATH-FALLACY |
| 3 | benchmark 实际执行排在 04A / 04B 之前 | `prd-v3.md` §16.3 + `model-benchmark-contract-v2.md` §11 流水线顺序 | 探针 #3 + AC-P0-BENCHMARK-PIPELINE-ORDER |
| 4 | CodeFormer / GFPGAN / C3 / C4 无条件 `必跑` | `model-benchmark-contract-v2.md` §2 新增运行资格列；C3 / C4 gating | 探针 #4 + AC-ND-C3-C4-PAID-AUTH |
| 5 | FFHQ “公开子集” 推荐 | `model-benchmark-contract-v2.md` §2.1 删除 “公开子集推荐”；§6 维持 per-asset gating | 探针 #5b + AC-ND-FFHQ-PREAPPROVED |
| 6 | benchmark 协议：seed_control 缺失 + raw hash 缺失 + P50 / P95 口径模糊 | `model-benchmark-contract-v2.md` §4.5 seed_control 三态 + §4.6 raw hash + §5.6 明确 ≥ 23 × 3 = 69 次观察 | AC-RISK-SEED-CONTROL-MISSING + AC-P0-BENCHMARK-PROTOCOL-RECONCILED |
| 7 | EVID-001 误用作几乎所有 P0 项的证据 | `prd-v3.md` §5.1 区分 `PRODUCT_REQUIREMENT` + 实际源合同 / 竞品契约 / 上游 SEO 决策 | AC-P0-EVIDENCE-TRACEABILITY-HYGIENE |
| 8 | Owner G1 必须解决 38 项决策 | `owner-decisions-v3.md` §A 收窄到 3 项（G1-1 / G1-2 / G1-3）；其余 35+ 项降级为 `FUTURE_NOT_BLOCKING_G1` §B | 探针 #6 + AC-P0-G1-MINIMAL-SCOPE |
| 9 | §13 “强制登录前必须先看结果” 列语义颠倒 | `prd-v3.md` §13 该行 `intentionally-not-match (pre-result mandatory login wall)`；每行 verdict 列卫生 | 探针 #9 + AC-P0-COMPETITOR-MIN-TABLE-COL-HYGIENE |
| 10 | `EVID-\`HYPOTHESIS\`` 反向引号语法错误 | `prd-v3.md` §3 全部改为纯文本状态 | 探针 #8 |
| 11 | 阶段 2 / forbidden 路由被重命名风险 | `prd-v3.md` §9.1 + §14 显式声明 ST-028..ST-040 与 `route-contract.csv` 1:1 对齐；forbidden 语义 = 不存在 | 探针 #10 + AC-P0-PHASE-STATE-CONSISTENCY |
| 12 | 审计命名诚实性 | `prd-v3.md` 取代关系段 + 本报告 §6 byte-for-byte 校验 | 探针 #11 + AC-P0-AUDIT-NAMING-HONESTY |

---

## 4. 上游 SEO/IA Gate 一致性（机器核验，2026-08-16）

```text
8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3  seo-ia-strategy.md
1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669  route-contract.csv
b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6  keyword-page-map.csv
41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6  brand-domain-candidate-ledger.md
f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff  handoff-to-suyy-pm.md
```

所有上游哈希 100% 一致。PRD v3 不重写任何上游 SEO/IA 决策。

---

## 5. 验证脚本（durable path，不在 /tmp）

```bash
python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v3.md
python3 docs/prd/scripts/prd-v3-checks.py
```

`docs/prd/scripts/prd-v3-checks.py` 是本任务提交的 **durable** 负面探针脚本（不是 `/tmp` 临时文件），与 canonical `validate_prd.py` 互补；两个脚本必须同时 exit 0 才视为通过。

---

## 6. byte-for-byte 审计文件保留（v3 修复 12 的硬证据）

> **v3 修复（诚实命名）**：v3 不再宣称 v1 / v2 文件 “原文件名不变”（容易让人误解为 v1 / v2 文件本身未被改名）。v3 改为：v1 审计文件保留为 `*-v1-superseded.*`（v0 / v1 审计基线）；v2 审计文件保留为 `prd-v2.md` + `model-benchmark-contract-v1.md`（合同 v1 命名）+ `acceptance-matrix-v2.csv` 等 v2 文件名；**v1 / v2 文件均不被删除 / 不被重命名**。本节列出 v1 / v2 审计文件的 md5sum，与 v2 阶段交付时的基线一致。

### 6.1 v2 阶段基线 vs v3 阶段（2026-08-16）

| 文件 | v2 阶段 md5 | v3 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v1-superseded.md` | `d7aa83cca15a2bd80f2ebfcd6dd45e4e` | `d7aa83cca15a2bd80f2ebfcd6dd45e4e` | ✅ |
| `model-benchmark-contract-v1-superseded.md` | `a544fa522a208aa070fbabdf8872e17b` | `a544fa522a208aa070fbabdf8872e17b` | ✅ |
| `acceptance-matrix-v1-superseded.csv` | `7b019e3f153f7ce1c6e3e788c6ab24ca` | `7b019e3f153f7ce1c6e3e788c6ab24ca` | ✅ |
| `traceability-matrix-v1-superseded.csv` | `8113f42f0de5c7df3c1ad391d86139cb` | `8113f42f0de5c7df3c1ad391d86139cb` | ✅ |
| `owner-decisions-v1-superseded.md` | `75b244c242c16f96e5142d2fa535609b` | `75b244c242c16f96e5142d2fa535609b` | ✅ |
| `handoff-to-owner-g1-v1-superseded.md` | `d7e8b36b8f98ee8827b240463e46b621` | `d7e8b36b8f98ee8827b240463e46b621` | ✅ |
| `prd-v2.md` | `56463bc6dbcdbae0d5a675f5a2de61ae` | `56463bc6dbcdbae0d5a675f5a2de61ae` | ✅ |
| `model-benchmark-contract-v1.md` | `8f50dec89c0a67865a9b1f969bdebf52` | `8f50dec89c0a67865a9b1f969bdebf52` | ✅ |
| `acceptance-matrix-v2.csv` | `14992eb8d18f5fc49e0a0240bd627753` | `14992eb8d18f5fc49e0a0240bd627753` | ✅ |
| `traceability-matrix-v2.csv` | `a9e8b66f748031c6c8f8ee93be8519ba` | `a9e8b66f748031c6c8f8ee93be8519ba` | ✅ |
| `owner-decisions-v2.md` | `f91c0d362b4495f3ac52a1a2744b31b5` | `f91c0d362b4495f3ac52a1a2744b31b5` | ✅ |
| `handoff-to-owner-g1-v2.md` | `12811b956e7ff28ab50cc75d6a85bb29` | `12811b956e7ff28ab50cc75d6a85bb29` | ✅ |
| `prd-v2-validation-report.md` | `10a39509873531c80ca069ad02a0e0f9` | `10a39509873531c80ca069ad02a0e0f9` | ✅ |

> v3 阶段**未**修改、删除、重命名任何上述文件。

### 6.2 v3 新增文件

```text
docs/prd/prd-v3.md
docs/prd/model-benchmark-contract-v2.md
docs/prd/acceptance-matrix-v3.csv
docs/prd/traceability-matrix-v3.csv
docs/prd/owner-decisions-v3.md
docs/prd/handoff-to-owner-g1-v3.md
docs/prd/prd-v3-validation-report.md
docs/prd/scripts/prd-v3-checks.py
```

---

## 7. 残留人工审计项（orchestrator 语义 Gate）

`validate_prd.py` 与 `docs/prd/scripts/prd-v3-checks.py` 覆盖机器可验证项。下列仍需 orchestrator 人工审计：

1. `prd-v3.md` §3 EVID-003 / EVID-009 / EVID-012 等 `UNKNOWN` → 是否真未被发现证据（不是 “需要时再补”）。
2. §15 视觉 brief 与 §11 / §5.5 NOT-DO 不冲突。
3. §16 milestone 时序与上游 stage-dag.md 一致。
4. 与 `task-03r2-prd-v3-repair.md` 修复 1–12 存在 1:1 修复证据（见 §3 对照表）。
5. `HYPOTHESIS` 状态 8 项是否都有 validator（红队 / 苏笔 / 苏盾）路径。
6. `owner-decisions-v3.md` §B（35+ 项 FUTURE_NOT_BLOCKING_G1）分类是否合理，未误把本应在 G1 解的项移到 G2 / G3。
7. `model-benchmark-contract-v2.md` §11 流水线顺序的依赖图（Owner G1 + G2 + 04A + 04B + 实际 benchmark）是否与 `project-control.md` stage-dag 一致。

---

## 8. 结论

- canonical `validate_prd.py` exit 0 + 14 项负面探针全 PASS = **15 / 15 PASS**。
- 12 项 v2 缺陷全部有 v3 修复位置 + 验证方式。
- 上游 SEO/IA Gate 哈希 100% 一致。
- v1 / v2 审计文件 byte-for-byte 不变（§6）。
- 不发起任何 Owner-only 动作。
- 状态：`WAITING_ORCHESTRATOR_PRODUCT_GATE`。
- 后续：独立 orchestrator 语义 Gate → Owner G1 决策。

---

[WAITING_ORCHESTRATOR_PRODUCT_GATE]