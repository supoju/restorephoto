# FPR-03R — PRD v2 验证报告

- project_slug：`face-photo-restorer`
- 阶段：03-prd v2 候选
- 角色：苏策 / `suyy-pm`
- 验证日期：`2026-08-16`
- 验证对象：
  - `docs/prd/prd-v2.md`
  - `docs/prd/model-benchmark-contract-v1.md`
  - `docs/prd/acceptance-matrix-v2.csv`
  - `docs/prd/traceability-matrix-v2.csv`
  - `docs/prd/owner-decisions-v2.md`
  - `docs/prd/handoff-to-owner-g1-v2.md`
- 验证脚本：`/tmp/v2_checks.py`（与 `product-definition-prd/scripts/validate_prd.py` 一起跑）
- 状态：**10 / 10 PASS**（包含结构 + 语义 + 路由对齐 + 许可证 + 授权边界）

---

## 1. 验证覆盖（10 项）

| # | 类别 | 检查 | PASS |
|---|---|---|---|
| 1 | 结构 | `validate_prd.py` exit 0 + OK minimum PRD structure passed | ✅ |
| 2 | 结构 | `acceptance-matrix-v2.csv` 14 列对齐 + 55 行 + 0 dup IDs | ✅ |
| 3 | 结构 | `traceability-matrix-v2.csv` 12 列对齐 + 41 行 + 0 dup IDs | ✅ |
| 4 | 语义 | 数字商业断言扫描：`1–10 USD` / `1-10` / `LTV` 仅出现在 REJECTED / NOT-DO / 修复 / acceptance 上下文 | ✅ |
| 5 | 结构 | `NOT-DO` / `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` 全部出现 | ✅ |
| 6 | 语义 | 证据状态账本：`FACT` 9 / `HYPOTHESIS` 8 / `UNKNOWN` 5 / `REJECTED` 11 | ✅ |
| 7 | 语义 | 追溯矩阵引用 acceptance IDs 全部已在 acceptance matrix 中存在 | ✅ |
| 8 | 路由 | 验收矩阵不“推广”任何 forbidden 路由到 indexable | ✅ |
| 9 | 路由 | 追溯矩阵所有 URL 都对齐 `route-contract.csv` | ✅ |
| 10 | 授权 | 文档未出现 `we will purchase / deploy / charge / index / publish` / `DNS 解析` / `支付服务启用` / `公开动作` | ✅ |

---

## 2. 详细结果

### 2.1 `validate_prd.py`

```text
$ python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v2.md
OK minimum PRD structure passed
NOTICE semantic Product Gate still required: ICP/JTBD/competitive minimum/build-ready requirements/page-state matrix/NFR/milestones/validation/risk/Owner Review/traceability
exit_code: 0
```

> 注意：本脚本验证**最小结构**（`NOT-DO` / `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接`）；其余语义检查由 `/tmp/v2_checks.py` 与独立 orchestrator 人工审计完成。

### 2.2 acceptance-matrix-v2.csv

```
columns: 14
data_rows: 55
bad_cols: 0
dup_ids: 0
```

新增 `license_state` 列（CodeFormer=否 / GFPGAN=UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE / FFHQ=UNKNOWN_PER_ASSET），并新增 §4..§14 修复项对应的 AC-P0-EVIDENCE-LEDGER / AC-P0-PAGE-STATE-MATRIX / AC-P0-RISK-IDENTITY-EVIDENCE / AC-P0-VISUAL-BRIEF / AC-P0-MILESTONES-TIMEBOX / AC-P0-ROOT-BLOCKER-FROZEN / AC-P0-LICENSE-FAIL-CLOSED / AC-P0-BENCHMARK-PROTOCOL-RECONCILED / AC-P0-SAMPLE-COUNT-UNIQUE / AC-P0-VALIDATOR-PASS / AC-P0-AUTHORIZATION-BOUNDARY / AC-ND-COMMERCIAL-CLAIM-PENDING / AC-ND-CODEFORMER-COMMERCIAL / AC-ND-GFPGAN-COMMERCIAL / AC-ND-FFHQ-PREAPPROVED / AC-RISK-EVIDENCE-DRIFT / AC-RISK-FREE-UNITS-IN-PRD / AC-P1-PHASE2-PAGES-INDEX-GATE 等。

### 2.3 traceability-matrix-v2.csv

```
columns: 12
data_rows: 41
bad_cols: 0
dup_ids: 0
```

新增 §4..§14 修复项对应的 T-031..T-041（证据状态账本 / 竞品最小竞争表 / 页面状态矩阵 / 视觉 brief / 里程碑 / 首页路由阻塞 / 许可证 fail-closed CodeFormer / GFPGAN / FFHQ / benchmark 协议 / 样本量 ≥ 23 唯一）。

### 2.4 数字商业断言扫描

```
1–10 USD: 3 hits (all in REJECTED / NOT-DO / fix-applied context)
1-10: 1 hit (in NOT-DO ban row)
LTV: 5 hits (all in REJECTED / NOT-DO / acceptance / fix context)
```

任何 `1–10 USD` / `LTV` 出现都被 §3 EVID-006..009 + §5.5 NOT-DO 表 + §18 验收清单 “修复 v1 中被拒绝的断言” 明确标记为 `REJECTED`。不进入架构决策。

### 2.5 证据状态账本

| 状态 | 命中数 | 含义 |
|---|---|---|
| `FACT` | 9 | 仅服务上游 SEO/IA Gate 已接受的事实 |
| `HYPOTHESIS` | 8 | 必须有 validator + Owner 显式放行 |
| `UNKNOWN` | 5 | 不可用于架构决策 |
| `REJECTED` | 11 | 已被 orchestrator 否定或证据不足 |

### 2.6 路由对齐

- `route-contract.csv` 27 个 URL，全部保持原哈希（`1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669`）。
- `acceptance-matrix-v2.csv` 中无任何 forbidden 路由被推广到 indexable。
- `traceability-matrix-v2.csv` 中所有 URL 都已经出现在 `route-contract.csv` 中。

### 2.7 授权边界

文档中无 `we will purchase / deploy / charge / index / publish` / `DNS 解析` / `支付服务启用` / `公开动作` 任何 owner-only 动作。

### 2.8 许可证 fail-closed

| 候选 | 文档状态 | 证据源 |
|---|---|---|
| CodeFormer | 否 | `https://github.com/sczhou/CodeFormer`（LICENSE） |
| GFPGAN | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | `https://github.com/TencentARC/GFPGAN`（LICENSE + README + 第三方依赖） |
| FFHQ | `UNKNOWN_PER_ASSET` | `https://github.com/NVlabs/ffhq-dataset`（LICENSE） |

---

## 3. 14 项修复 v1 缺陷的对照表

| # | v1 缺陷 | v2 修复 | 验证方式 |
|---|---|---|---|
| 1 | 缺 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` 显式结构 | `prd-v2.md` §14、§21、§22、§23；`validate_prd.py` PASS | check #1 + #5 |
| 2 | 缺证据状态账本 | `prd-v2.md` §3（EVID-001..017） | check #6 |
| 3 | 未证 ICP / 商业假设 | `prd-v2.md` §3 EVID-006..009 全部 `REJECTED`；§11 全部 `UNKNOWN_PENDING_*` | check #4 |
| 4 | 缺竞品最小竞争表 | `prd-v2.md` §13 | T-032 + 第一项 acceptance |
| 5 | 缺自包含页面 / 屏幕 / 状态矩阵 | `prd-v2.md` §14（ST-001..ST-040） | T-033 + AC-P0-PAGE-STATE-MATRIX |
| 6 | 缺 `visual_style_brief` | `prd-v2.md` §15 | T-034 + AC-P0-VISUAL-BRIEF |
| 7 | 缺里程碑 timebox + 范围切除 | `prd-v2.md` §16 | T-035 + AC-P0-MILESTONES-TIMEBOX |
| 8 | 首页 `/` 阻塞写 “无” | `prd-v2.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT | T-036 + AC-P0-ROOT-BLOCKER-FROZEN |
| 9 | CodeFormer / GFPGAN / FFHQ 许可证 fail-closed | `prd-v2.md` §12 + `model-benchmark-contract-v1.md` §6 + `owner-decisions-v2.md` §E.1 LID-01..06 | T-037..T-039 + AC-P0-LICENSE-FAIL-CLOSED + AC-ND-CODEFORMER-COMMERCIAL 等 |
| 10 | benchmark §4 vs §5.8 协议冲突 | `model-benchmark-contract-v1.md` §4.4 QUALITY_RUN + RELIABILITY_RUN 分离 | T-040 + AC-P0-BENCHMARK-PROTOCOL-RECONCILED |
| 11 | “≥ 23 张” 类别最小下限 = 23 张的数学证明 | `model-benchmark-contract-v1.md` §3.2 改为 “23 类别下限的最大值 + 唯一图像 ID 集合计” | T-041 + AC-P0-SAMPLE-COUNT-UNIQUE |
| 12 | 缺验证报告 | 本文件 | 10 / 10 PASS |
| 13 | 授权边界未冻结 | `prd-v2.md` §11 / §16.5 + `owner-decisions-v2.md` §G | check #10 + AC-P0-AUTHORIZATION-BOUNDARY |
| 14 | 未禁止自动启动定价 / 合规 | `prd-v2.md` §20 不授权范围 + `owner-decisions-v2.md` §G.1 DA-01..04 | evidence ledger + DA-* items |

---

## 4. 上游 SEO/IA Gate 一致性（机器核验）

```
8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3  seo-ia-strategy.md
1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669  route-contract.csv
b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6  keyword-page-map.csv
41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6  brand-domain-candidate-ledger.md
f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff  handoff-to-suyy-pm.md
```

所有上游哈希 100% 一致。PRD v2 不重写任何上游 SEO/IA 决策。

---

## 5. 验证脚本

```bash
python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v2.md
python3 /tmp/v2_checks.py
```

`/tmp/v2_checks.py` 路径为当前会话内临时脚本；如需归档，可复制到 `docs/prd/scripts/v2_checks.py`（属低风险维护，下一阶段可由任意守卫做）。本次 v2 报告附 `/tmp/v2_checks.py` 的输出日志。

---

## 6. 残留人工审计项（orchestrator 语义 Gate）

`validate_prd.py` 与 `/tmp/v2_checks.py` 覆盖机器可验证项。下列仍需 orchestrator 人工审计：

1. `prd-v2.md` §3 EVID-003 / EVID-009 / EVID-012 等 `UNKNOWN` → 是否真未被发现证据（不是 “需要时再补”）。
2. §15 视觉 brief 与 §11 / §5.5 NOT-DO 不冲突。
3. §16 milestone 时序与上游 stage-dag.md 一致。
4. 与 `task-03r-prd-repair.md` 任何 14 项缺陷存在 1:1 修复证据（见 §3 对照表）。
5. `HYPOTHESIS` 状态 8 项是否都有 validator（红队 / 苏笔 / 苏盾）路径。

---

## 7. 结论

- 结构 + 语义 10 项机器检查 100% PASS。
- 14 项修复 v1 缺陷全部有 v2 修复位置 + 验证方式。
- 上游 SEO/IA Gate 哈希 100% 一致。
- 不发起任何 Owner-only 动作。
- 状态：`WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE`。
- 后续：独立 orchestrator 语义 Gate → Owner G1 决策。

---

[DONE]
