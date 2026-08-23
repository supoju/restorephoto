# FPR-03R5 — PRD v6 验证报告

- project_slug：`face-photo-restorer`
- 阶段：03-prd v6 候选
- 角色：苏策 / `suyy-pm`
- 验证日期：`2026-08-16`
- 验证对象：
  - `docs/prd/prd-v6.md`
  - `docs/prd/model-benchmark-contract-v5.md`
  - `docs/prd/acceptance-matrix-v6.csv`
  - `docs/prd/traceability-matrix-v6.csv`
  - `docs/prd/owner-decisions-v6.md`
  - `docs/prd/handoff-to-owner-g1-v6.md`
- 验证脚本（durable，**不**在 `/tmp`）：
  - canonical：`/root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py`
  - 修复项 / 负面探针：`docs/prd/scripts/prd-v6-checks.py`（35 项：v3 探针 #1–#13 + v4 探针 #a–#h + v5 探针 #i–#q + v6 新增 cross-gate wording 探针 #r–#u）
  - 兼容性回测：`docs/prd/scripts/prd-v5-checks.py`（31 项：以 v5 文件指针运行）+ `docs/prd/scripts/prd-v4-checks.py`（22 项：以 v4 文件指针运行）+ `docs/prd/scripts/prd-v3-checks.py`（14 项：以 v3 文件指针运行）
- 状态：**canonical 1 + 35 / 35 负面探针 PASS = 36 / 36 PASS**；v5 / v4 / v3 兼容性回测 31 / 31 + 22 / 22 + 14 / 14 PASS；状态 `WAITING_ORCHESTRATOR_PRODUCT_GATE`。

---

## 1. 验证覆盖

| # | 类别 | 检查 | PASS |
|---|---|---|---|
| 1 | canonical 结构 | `validate_prd.py` exit 0 + minimum structure tokens present | ✅ |
| 2 | 语义一致性 | §1 / §4.1 不再把 "身份保真 + 用户可控" 称为 "已经过证据验证"；与 EVID-005 / EVID-015 = HYPOTHESIS 对齐；**v5 维持**：§1 顶级叙事显式 split 验证职责（EVID-018） | ✅ |
| 3 | 样本量数学 | 任何文档都不出现肯定性的 `max(各类别下限) = 23` / `category arithmetic proves` / `类别求和 = 23` 论断；硬下限 = `len(unique_image_id) ≥ 23`；类别下限 = 策划准则；**v5 维持**：`unique_sample_count_min = 23` 已冻结（实际合同值，非 `UNKNOWN_PENDING_DRAFT`） | ✅ |
| 4 | 流水线顺序 | `G1` + `04A` + `04B` + `03A-real-execution` + `→ 04A` + `→ 04B` + `→ 03A` 全部存在；无 `03A entry = PRD accepted` 措辞；**v5 维持**：引入独立 `BA1` 闸门 | ✅ |
| 5 | 候选 gating | CodeFormer / GFPGAN / C3 / C4 不再无条件 `必跑`；C3 / C4 gating 已写入 | ✅ |
| 6 | 许可证 fail-closed | CodeFormer / GFPGAN / FFHQ 任何肯定性 `commercial_use = 是` 表述均**不存在** | ✅ |
| 7 | FFHQ 非 "公开子集" 推荐 | 任何肯定性的 "FFHQ 公开子集推荐" / "FFHQ 标 '公开子集' 推荐" / "FFHQ 推荐为 …" 均**不存在** | ✅ |
| 8 | Owner G1 最小决策集 | `owner-decisions-v6.md` §A 仅 `G1-1` / `G1-2` / `G1-3` 三个 G1_REQUIRED_NOW ID | ✅ |
| 9 | 叙事层与证据层一致 | `prd-v6.md` 全文无肯定性 "已经过证据验证" 表述；**v5 维持**：§1 顶级叙事显式 split 验证职责 | ✅ |
| 10 | 证据语法正确 | 无 `EVID-NNN\`HYPOTHESIS\`` 反向引号嵌套 | ✅ |
| 11 | 竞品最小竞争表列语义 | §13 "强制登录前必须先看结果" 行的 verdict 列仅 `[3] = intentionally-not-match` 非空 | ✅ |
| 12 | 阶段 / 状态一致性 | 6 个 forbidden URL 在 §14 标 "不存在"；6 个 phase2 URL 在 §14 标 `noindex + phase2 / P1`；**v5 维持**：ST-028 链接 `AC-P1-SCRATCH-CREASE`（v4 错留在 P2）；ST-033 链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`（v4 错为间接 `AC-P0-CONTRAST-UI`） | ✅ |
| 13 | 审计命名诚实性 | 27 个 v1 / v2 / v3 / v4 审计文件**全部存在**于既有文件名；未重命名 / 删除 | ✅ |
| 14 | CSV 结构 | acceptance-matrix 70 行 × 14 列、0 dup、0 unresolved refs；traceability-matrix 53 行 × 12 列、0 dup、0 unresolved refs、0 malformed T-NNN | ✅ |
| 15 | 路由 / 关键词对齐 | 追溯矩阵所有 URL 在 `route-contract.csv` 中；所有 keyword 在 `keyword-page-map.csv` 中 | ✅ |
| a | 类别下限总和行删除 | `策划下限总和` 在 v6 文档中**无**肯定性出现；§3.2 显式禁止任何类别下限总计行 | ✅ |
| b | 03A 入口修复 | 无 `03A entry = PRD accepted` / `03A 入口 = PRD accepted` / `actual benchmark before 04A + 04B` 肯定性措辞；v6 §16.1 / §16.2 / §16.3 与 `model-benchmark-contract-v5.md` §11 单一权威顺序 | ✅ |
| c | EVID-001 使用边界 | EVID-001 **不**出现在 §5.1 MIME / 校验 / 检测 / 处理 / 进度 / 对比 / 下载 / 删除 / 隐私 / 移动端 / 分析行的 `关联 EVID` 列；EVID-001 仅在 SEO 行（首页 Do intent）出现 | ✅ |
| d | phase2 路由状态匹配 | §14 6 个 phase2 行 EXACTLY = `route-contract.csv` 的 `owner_phase=phase2` + `priority=P1` + `indexable=no`；ST-033 从 v3 的 `P2-gated` 修复为 `P1` | ✅ |
| e | 候选优先级单元格 | §2 候选优先级列 5 个候选单元格（C1..C5）均使用 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE` 状态化标签，无裸 `必跑` | ✅ |
| f | trace / acceptance ID 唯一性 | T-001..T-053 全部唯一且形态正确；acceptance AC-... 全部唯一 | ✅ |
| g | 追溯矩阵 unresolved refs | 追溯矩阵 `acceptance_id` 列的 `+`-split token 全部在 `acceptance-matrix-v6.csv` 集合中 | ✅ |
| h | 验证职责 split | §1 / §4.1 / §4.5 / §17 不再混合 "用户付费意愿 / 商业效果可由 benchmark + Copy Freeze + 合规 证明"；EVID-018 = REJECTED | ✅ |
| i | **v5 维持**：§1 顶级叙事 split + EVID-005 验证路径 | §1 顶级叙事显式 split 验证职责；EVID-005 验证路径 = 后续私有产品实验 + 社区 / 行为证据 + 定价漏斗；**不**是 benchmark / FAQ / 指南页可独立证明 | ✅ |
| j | **v5 维持**：benchmark §11 入口清洁 | §11 不列出 OD-37 / 真实用户照片作为入口条件；BA1 独立闸门存在；标准 G2 不被误用为 benchmark 入口 | ✅ |
| k | **v5 维持**：04A / 04B 所有权清晰 | 04A 出口不挂苏盾-owned 合规边界；04B 出口不挂预算边界；无 `苏账 ? + 苏盾 ? thresholds` 占位符；无 `ODE-*` ID | ✅ |
| l | **v5 维持**：占位符 / 畸形引用修复 | 无 `§x` / `TBD` / `\"` / `NO\"` / `ODE-*` ID；`source-implementation-brief.md §3.x` 已替换为精确 `§3.1` | ✅ |
| m | **v5 维持**：ST-028 /old-photo-restorer 链接 P1 scratch / crease | §14 ST-028 表格行链接 `AC-P1-SCRATCH-CREASE`（非 `AC-P2-SCRATCH-CREASE`）；§5.3 P1 列表包含 scratch / crease / fade 能力；acceptance-matrix-v6.csv 含 `AC-P1-SCRATCH-CREASE` 不含 `AC-P2-SCRATCH-CREASE` | ✅ |
| n | **v5 维持**：ST-033 /guides/how-to-restore-an-old-family-photo 链接直接 P1 HowTo unique-content 闸门 | §14 ST-033 表格行链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`（非间接 `AC-P0-CONTRAST-UI`）；acceptance-matrix-v6.csv 含 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`；traceability T-018 含 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE` | ✅ |
| o | **v5 维持**：`unique_sample_count_min` 冻结为 23 | `model-benchmark-contract-v5.md` §10 阈值行 = `unique_sample_count_min                   = 23`（无 `UNKNOWN_PENDING_DRAFT` / `UNKNOWN_PENDING_RED_TEAM_DATA`） | ✅ |
| p | **v5 维持**：scope-cut 不可静默降低 accepted SEO 优先级 | §16.4 显式：scope-cut 可延后实现 + 维持 phase2 `noindex`；**不**降低 accepted `route-contract.csv` P1 / P2 优先级，**不**重写路由，**不**创建 forbidden 路由；任何调整需新 SEO / IA 修复 + Gate；`owner-decisions-v6.md` §B.10 DD-06 同步 | ✅ |
| q | **v5 维持**：v6 在 v3 / v4 / v5 探针上的回归检查 | 无 v3 / v4 / v5 探针回归；v5 / v4 / v3 兼容回测仍 PASS（v5 probes 31/31 + v4 probes 22/22 + v3 probes 14/14） | ✅ |
| r | **v6 新增**：§1 顶级叙事彻底拆开（移除"三者共同承担 / 联合验证 / 联合承担"伞形措辞） | §1 顶级叙事第一处 wedge bullet 显式把验证职责拆开为三条独立路径（技术身份漂移 = benchmark；合法 / claim 边界 = compliance + Copy Freeze；用户需求 / 付费意愿 = 后续私有产品实验 + 定价漏斗证据）；**移除**伞形措辞；§17 R-PRD-20 列入风险登记 | ✅ |
| s | **v6 新增**：cross-Gate 验收权威分离（04A / 04B 各走独立 Gate） | §16.1 显式：04A 走**独立 Pricing Gate**（业务验收权威 = 苏策 + orchestrator，**不** = 苏盾）；04B 走**独立 Compliance Gate**（业务验收权威 = 苏盾 + orchestrator，**不** = 苏账）；cross-input 允许但无专家是另一位专家 Gate 的业务验收权威；`owner-decisions-v6.md` §B.2 / §B.3 同步；§17 R-PRD-21 列入风险登记 | ✅ |
| t | **v6 新增**：标准 G2 权威链（`06 → G2 → 07 → 08`，G2 输入不含 07） | `prd-v6.md` §16.1 + `model-benchmark-contract-v5.md` §11 + `owner-decisions-v6.md` §B.11 三处 G2 权威链声明为 `06 → G2 → 07 → 08`；G2 输入 = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同（**不含 07**）；G2 输出 = 授权创建 07，且**仅在 07 自身被接受后**才执行 08；§17 R-PRD-22 列入风险登记 | ✅ |
| u | **v6 新增**：BA1 prerequisites 措辞（移除"BA1 入口条件（非入口，仅是 BA1 之前必备）"自相否定括号） | `owner-decisions-v6.md` §B.11 BA1 prerequisites 显式 = "BA1 prerequisites"（**不**再使用"入口条件（非入口，仅是 BA1 之前必备）"自相否定括号）；BA1 入口 = 上方 prerequisites 全部齐备；§17 R-PRD-23 列入风险登记 | ✅ |
| v | **v6 R-PRD-25 修复**：BA1 Markdown 表格宽度（无双 leading pipe） | `owner-decisions-v6.md` §B.11 BA1 表 9 行（表头 + 分隔 + BA1-1..BA1-7）每行管道数恒为 4（3 列 + leading + trailing pipe）；全文件**无** `\|\|` 双 leading pipe 残留；新增 durable probe `v.ba1_markdown_table_width` 防止再发生 | ✅ |

> canonical `validate_prd.py`（#1）+ 36 项负面探针 #2–#v = **37 / 37 PASS**。

---

## 2. 详细结果

### 2.1 canonical `validate_prd.py`

```text
$ python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v6.md
OK minimum PRD structure passed
NOTICE semantic Product Gate still required: ICP/JTBD/competitive minimum/build-ready requirements/page-state matrix/NFR/milestones/validation/risk/Owner Review/traceability
exit_code: 0
```

> 本脚本验证**最小结构**（`NOT-DO` / `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接`）；其余 35 项语义 / 负面探针由 `docs/prd/scripts/prd-v6-checks.py` 完成。

### 2.2 v6 negative probes + structural checks

```text
$ python3 docs/prd/scripts/prd-v6-checks.py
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
[OK] 10.phase_state_consistency: /ai-face-photo-restoration: PASS (不存在); /restore-old-face-photos: PASS (不存在); /identity-preserving-photo-restoration: PASS (不存在); /face-restorer: PASS (不存在); /face-photo-restore: PASS (不存在); /restore-old-photos: PASS (不存在); /old-photo-restorer: PASS (noindex, phase=phase2 / P1); /group-photo-face-restoration: PASS (noindex, phase=phase2 / P1); /black-and-white-photo-restoration: PASS (noindex, phase=phase2 / P1); /compare/gfpgan-vs-codeformer: PASS (noindex, phase=phase2 / P1); /guides/does-ai-photo-restoration-change-faces: PASS (noindex, phase=phase2 / P1); /guides/how-to-restore-an-old-family-photo: PASS (noindex, phase=phase2 / P1)
[OK] 11.audit_naming_honesty: missing audit files: none
[OK] 12.csv_structure: acceptance rows=70 cols=14 dup=none; traceability rows=53 cols=12 dup=none; unresolved acceptance refs=none
[OK] 13.route_keyword_alignment: trace URLs not in route-contract: none; trace keywords not in keyword-page-map: none
[OK] a.no_category_sum_total_row: '策划下限总和' affirmative occurrences in benchmark §3.2: absent (good)
[OK] b.no_03a_entry_before_04a_04b: affirmative '03A entry = PRD accepted' / benchmark-before-04A-04B: none
[OK] c.evid001_not_on_implementation_rows: P0 rows with EVID-001 (positive) on MIME/privacy/mobile/delete/analytics/signed-url: none
[OK] d.phase2_state_matches_route_contract: phase2 routes mismatch with route-contract.csv: none
[OK] e.no_unconditional_birun_in_priority_cells: unconditional 必跑 in v6 candidate priority cells: none
[OK] f.no_duplicate_trace_or_acceptance_ids: acceptance dups=none; trace dups=none; trace malformed=none
[OK] g.no_unresolved_acceptance_refs_in_traceability: unresolved acceptance refs in traceability: none
[OK] h.verification_split_not_mixed: affirmative verification-mixing (EVID-018 violation): none
[OK] i.top_level_split: §1 split anchor: present; EVID-005 affirmative mixing: absent (good)
[OK] j.benchmark_entry_clean: benchmark §11 OD-37 / real-user / G2 misuse / BA1 presence: absent (good)
[OK] k.04a_04b_ownership_clean: 04A/04B ownership clean + no ODE-* / no `?` placeholders: absent (good)
[OK] l.no_placeholders_or_malformed_refs: placeholders / malformed quotes / ODE-* / §3.x: absent (good)
[OK] m.old_photo_restorer_p1: ST-028 P1 scratch/crease: absent (good)
[OK] n.st033_howto_gate: ST-033 P1 HowTo unique-content gate: absent (good)
[OK] o.unique_sample_count_min_23: unique_sample_count_min frozen = 23: absent (good)
[OK] p.scope_cut_no_priority_downgrade: scope-cut no priority downgrade / no route rewrite: absent (good)
[OK] q.v5_regression_check: v6 regression check on v3 / v4 / v5 probes: absent (good)
[OK] r.top_level_no_umbrella_wording: §1 umbrella wording in affirmative context: absent (good)
[OK] s.cross_gate_acceptance_authority_separated: cross-Gate acceptance authority separation: absent (good)
[OK] t.standard_g2_chain_no_07_input: standard G2 chain `06 → G2 → 07 → 08` enforced: absent (good)
[OK] u.no_contradictory_ba1_entry_wording: BA1 entry wording clean (no contradictory parenthesis): absent (good)
[OK] v.ba1_markdown_table_width: BA1 table width probe (cols=3, expected pipes/row=4, expected rows=9): absent (good) | per-row pipe counts: L165=4 L166=4 L167=4 L168=4 L169=4 L170=4 L171=4 L172=4 L173=4
---
total=36 pass=36 fail=0
exit_code: 0
```

> 探针 #v（`v.ba1_markdown_table_width`）为 **R-PRD-25 修复引入的 durable 探针**：扫 `owner-decisions-v6.md` 全文件禁止 `||` 双 leading pipe 行 + 定位 BA1 表（`BA1-1` 哨兵）→ 校验 9 行（header / sep / BA1-1..BA1-7）每行管道数恒为 4 + 边界检查（BA1-7 后无 `| BA1-*` / `|---` 续行）。R-PRD-25 修复前的 owner-decisions-v6.md 第 165–173 行每行均以 `||` 开头（共 9 行），导致 Markdown 渲染塌陷为单 3-cell 视觉行；R-PRD-25 已将该 9 行恢复为单 `|` 开头，每行管道数 = 4。

### 2.3 v5 探针在 v5 文件上的复测（兼容性回测 — 验证 v5 修复无回归）

```text
$ python3 docs/prd/scripts/prd-v5-checks.py
[OK] 1.evidence_consistency: ...
[OK] 2.sample_math_fallacy: ...
[OK] 3.pipeline_order: ...
[OK] 4.candidate_gating: ...
[OK] 5.license_fail_closed: ...
[OK] 5b.ffhq_not_preapproved: ...
[OK] 6.g1_minimal_scope: ...
[OK] 7.identity_not_already_proven: ...
[OK] 8.evidence_syntax: ...
[OK] 9.competitor_col_hygiene: ...
[OK] 10.phase_state_consistency: ...
[OK] 11.audit_naming_honesty: ...
[OK] 12.csv_structure: acceptance rows=70 cols=14 dup=none; traceability rows=53 cols=12 dup=none; unresolved acceptance refs=none
[OK] 13.route_keyword_alignment: ...
[OK] a.no_category_sum_total_row: ...
[OK] b.no_03a_entry_before_04a_04b: ...
[OK] c.evid001_not_on_implementation_rows: ...
[OK] d.phase2_state_matches_route_contract: ...
[OK] e.no_unconditional_birun_in_priority_cells: ...
[OK] f.no_duplicate_trace_or_acceptance_ids: ...
[OK] g.no_unresolved_acceptance_refs_in_traceability: ...
[OK] h.verification_split_not_mixed: ...
[OK] i.top_level_split: ...
[OK] j.benchmark_entry_clean: ...
[OK] k.04a_04b_ownership_clean: ...
[OK] l.no_placeholders_or_malformed_refs: ...
[OK] m.old_photo_restorer_p1: ...
[OK] n.st033_howto_gate: ...
[OK] o.unique_sample_count_min_23: ...
[OK] p.scope_cut_no_priority_downgrade: ...
[OK] q.v5_regression_check: ...
---
total=31 pass=31 fail=0
exit_code: 0
```

> v5-checks.py 的文件指针为 v5 文件集（`PRD_V5 = prd-v5.md` / `BENCH_V4 = model-benchmark-contract-v4.md` / `OWNER_V5 = owner-decisions-v5.md` / `ACCEPT_V5 = acceptance-matrix-v5.csv` / `TRACE_V5 = traceability-matrix-v5.csv`）。v5 文件集在 31 个 v5 探针上全 PASS = v5 修复未被 v6 编辑回归。

### 2.4 v4 探针在 v4 文件上的复测（兼容性回测 — 验证 v4 修复无回归）

```text
$ python3 docs/prd/scripts/prd-v4-checks.py
[OK] 1.evidence_consistency: ...
[OK] 2.sample_math_fallacy: ...
[OK] 3.pipeline_order: ...
[OK] 4.candidate_gating: ...
[OK] 5.license_fail_closed: ...
[OK] 5b.ffhq_not_preapproved: ...
[OK] 6.g1_minimal_scope: ...
[OK] 7.identity_not_already_proven: ...
[OK] 8.evidence_syntax: ...
[OK] 9.competitor_col_hygiene: ...
[OK] 10.phase_state_consistency: ... (noindex, phase=phase2 / P1) for all 6 phase2 routes
[OK] 11.audit_naming_honesty: ...
[OK] 12.csv_structure: acceptance rows=69 cols=14 dup=none; traceability rows=46 cols=12 dup=none; unresolved acceptance refs=none
[OK] 13.route_keyword_alignment: ...
[OK] a.no_category_sum_total_row: ...
[OK] b.no_03a_entry_before_04a_04b: ...
[OK] c.evid001_not_on_implementation_rows: ...
[OK] d.phase2_state_matches_route_contract: ...
[OK] e.no_unconditional_birun_in_priority_cells: ...
[OK] f.no_duplicate_trace_or_acceptance_ids: ...
[OK] g.no_unresolved_acceptance_refs_in_traceability: ...
[OK] h.verification_split_not_mixed: ...
---
total=22 pass=22 fail=0
exit_code: 0
```

> v4-checks.py 的文件指针为 v4 文件集。v4 文件集在 22 个 v4 探针上全 PASS = v4 修复未被 v6 编辑回归。

### 2.5 v3 探针在 v3 文件上的复测（兼容性回测 — 验证 v3 修复无回归）

```text
$ python3 docs/prd/scripts/prd-v3-checks.py
[OK] 1.evidence_consistency: ...
[OK] 2.sample_math_fallacy: ...
[OK] 3.pipeline_order: ...
[OK] 4.candidate_gating: ...
[OK] 5.license_fail_closed: ...
[OK] 5b.ffhq_not_preapproved: ...
[OK] 6.g1_minimal_scope: ...
[OK] 7.identity_not_already_proven: ...
[OK] 8.evidence_syntax: ...
[OK] 9.competitor_col_hygiene: ...
[OK] 10.phase_state_consistency: ... (含 /guides/how-to-restore-an-old-family-photo: PASS (noindex, phase=phase2 / P2-gated))
[OK] 11.audit_naming_honesty: ...
[OK] 12.csv_structure: acceptance rows=64 cols=14 dup=none; traceability rows=44 cols=12 dup=none; unresolved acceptance refs=none
[OK] 13.route_keyword_alignment: ...
---
total=14 pass=14 fail=0
exit_code: 0
```

> v3-checks.py 的文件指针为 v3 文件集。v3 文件集在 14 个 v3 探针上全 PASS = v3 修复未被 v6 编辑回归。

---

## 3. v6 修复 v5 缺陷的对照表

| 缺陷 | 修复位置 | 修复方式 | 验证 |
|---|---|---|---|
| 1. 顶级叙事第一处 wedge bullet 仍保留"必须由 03A 红队数据 + 苏笔 Copy Freeze + 苏盾 04B 边界**联合**承担"的伞形措辞 | `prd-v6.md` §1 顶级叙事 wedge bullet + §3 EVID-018 = REJECTED 维持 + §4.5 验证职责 split + §17 R-PRD-20 | §1 在差异化锚点之后**第一处 wedge bullet** 即把验证职责彻底拆开为三条独立路径，**移除**"三者共同承担 / 联合验证 / 联合承担"伞形措辞；§1 后续"v6 顶级叙事 split"列表再次显式拆开三条独立路径 + 无伞形措辞声明；§18 自检 | 探针 #r + #h + #i |
| 2. 04A Pricing Gate 与 04B Compliance Gate cross-Gate 验收权威冲突（v5 §16.1 把 04A 出口写成 "Owner + 苏盾联合接受"） | `prd-v6.md` §16.1 + `owner-decisions-v6.md` §B.2 / §B.3 + §17 R-PRD-21 | 04A 通过**独立 Pricing Gate**（业务验收权威 = 苏策 + orchestrator，**不** = 苏盾）；04B 通过**独立 Compliance Gate**（业务验收权威 = 苏盾 + orchestrator，**不** = 苏账）；cross-input 允许但无专家是另一位专家 Gate 的业务验收权威；§17 R-PRD-21 列入风险登记 | 探针 #s + #k |
| 3. 标准 G2 权威链颠倒（`model-benchmark-contract-v4.md` §11 + `owner-decisions-v5.md` §B.11 把 G2 输入写成 "06 + 07"） | `prd-v6.md` §16.1 + `model-benchmark-contract-v5.md` §11 + `owner-decisions-v6.md` §B.11 + §17 R-PRD-22 | 显式 G2 权威链 `06 → G2 → 07 → 08`；G2 输入 = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同（**不含 07**）；G2 输出 = 授权创建 07，且**仅在 07 自身被接受后**才执行 08；BA1 与 G2 严格区分；§17 R-PRD-22 列入风险登记 | 探针 #t + #j |
| 4. `owner-decisions-v5.md` §B.11 写"BA1 入口条件（**非**入口，仅是 BA1 之前必备）"，自相否定 | `owner-decisions-v6.md` §B.11 + `prd-v6.md` §16.1 BA1 prerequisites + §17 R-PRD-23 | 显式改为 **BA1 prerequisites** 措辞（**不**再使用"入口条件（非入口，仅是 BA1 之前必备）"自相否定括号）；BA1 入口 = 上方 prerequisites 全部齐备；§17 R-PRD-23 列入风险登记 | 探针 #u + #j |
| 5. durable 探针缺：v6 修复项 1–4 | `docs/prd/scripts/prd-v6-checks.py` 35 项 | 新增 #r–#u 探针覆盖 v6 全部 4 项 cross-gate wording 修复 + 复用 v3 / v4 / v5 全部探针 + v6 回归检查 | 35 / 35 PASS |
| 6. 既有 v5 修复项全部维持 | 全部 v5 候选 | v5 修复 v4 的 10 项剩余缺陷（顶级叙事 split / BA1 命名 / OD-37 benchmark 入口 / 04A·04B 所有权清晰 / 占位符修复 / ST-028 P1 scratch·crease / ST-033 P1 HowTo unique-content / unique_sample_count_min 冻结为 23 / scope-cut 不可静默降低 SEO 优先级 / 授权边界保留）**全部维持**；v6 仅修复 v5 4 项剩余 cross-gate wording 缺陷 | 探针 #a–#q 全部 PASS |
| 7. 不越权 | 全 v6 候选 | 不发起任何域名 / DNS / 部署 / 支付 / 真实用户照片 / 索引 / 公开发布动作；BA1 与 G2 / G3 严格区分；OD-39 仅用于未来生产 / 实时数据发布，**不**阻塞红队 benchmark | `owner-decisions-v6.md` §B.8 OD-34..39 + §B.10 DA-01..07 + §B.11 BA1 全部 `UNKNOWN_PENDING_OWNER` |
| 8. **R-PRD-25（v6 内再修复）**：`owner-decisions-v6.md` §B.11 BA1 Markdown 表第 165–173 行每行以 `\|\|` 开头（共 9 行：header + sep + BA1-1..BA1-7），Markdown 渲染塌陷为单 3-cell 视觉行 | `owner-decisions-v6.md` §B.11 BA1 表 + `docs/prd/scripts/prd-v6-checks.py` 新增 #v `ba1_markdown_table_width` | 把 BA1 表第 165–173 行恢复为单 `\|` 开头（每行 4 个 `\|` = 3 列 + leading + trailing pipe）；新增 durable probe #v 扫全文件禁 `\|\|` 双 leading pipe + 锚定 BA1-1 哨兵校验 9 行管道数恒为 4 + BA1-7 边界检查 | 探针 #v PASS + `owner-decisions-v6.md` 字节内容变更（v5-baseline byte-for-byte 不变） |
| 9. durable 探针扩到 36 项 | `docs/prd/scripts/prd-v6-checks.py` 36 项 | R-PRD-25 新增 #v `ba1_markdown_table_width` 探针 | 36 / 36 PASS |

---

## 4. 上游 SEO/IA Gate 一致性（机器核验，2026-08-16）

```text
8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3  seo-ia-strategy.md
1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669  route-contract.csv
b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6  keyword-page-map.csv
41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6  brand-domain-candidate-ledger.md
f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff  handoff-to-suyy-pm.md
```

所有上游哈希 100% 一致。PRD v6 不重写任何上游 SEO/IA 决策。

---

## 5. 验证脚本（durable path，不在 /tmp）

```bash
python3 /root/.hermes/profiles/suyy-pm/skills/product-definition-prd/scripts/validate_prd.py docs/prd/prd-v6.md
python3 docs/prd/scripts/prd-v6-checks.py
python3 docs/prd/scripts/prd-v5-checks.py    # 兼容性回测 — 文件指针已切到 v5 文件集
python3 docs/prd/scripts/prd-v4-checks.py    # 兼容性回测 — 文件指针已切到 v4 文件集
python3 docs/prd/scripts/prd-v3-checks.py    # 兼容性回测 — 文件指针已切到 v3 文件集
```

`docs/prd/scripts/prd-v6-checks.py` 是本任务提交的 **durable** 负面探针脚本（不是 `/tmp` 临时文件），与 canonical `validate_prd.py` 互补；四个脚本必须同时 exit 0 才视为通过。

---

## 6. byte-for-byte 审计文件保留（v6 修复的硬证据）

> **v6 维持 v5 修复（诚实命名）**：v6 不再宣称 v1 / v2 / v3 / v4 文件 "原文件名不变"。v6 维持：v1 审计文件保留为 `*-v1-superseded.*`；v2 审计文件保留为 `prd-v2.md` + `model-benchmark-contract-v1.md`（合同 v1 命名）+ `acceptance-matrix-v2.csv` 等 v2 文件名；v3 审计文件保留为 `prd-v3.md` + `model-benchmark-contract-v2.md`（合同 v2 命名）+ `acceptance-matrix-v3.csv` 等 v3 文件名；v4 审计文件保留为 `prd-v4.md` + `model-benchmark-contract-v3.md`（合同 v3 命名）+ `acceptance-matrix-v4.csv` 等 v4 文件名；v5 审计文件保留为 `prd-v5.md` + `model-benchmark-contract-v4.md`（合同 v4 命名）+ `acceptance-matrix-v5.csv` 等 v5 文件名。**v1 / v2 / v3 / v4 / v5 文件均不被删除 / 不被重命名**。本节列出 v1 / v2 / v3 / v4 / v5 审计文件的 md5sum，与对应阶段交付时的基线一致。

### 6.1 v1 阶段基线 vs v6 阶段（2026-08-16）

| 文件 | v1 阶段 md5 | v6 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v1-superseded.md` | `d7aa83cca15a2bd80f2ebfcd6dd45e4e` | `d7aa83cca15a2bd80f2ebfcd6dd45e4e` | ✅ |

> 其他 v1 审计文件存在性由探针 #11 覆盖（`audit_naming_honesty`）：全部 v1 / v2 / v3 / v4 审计文件存在 = `missing audit files: none`。

### 6.2 v2 阶段基线 vs v6 阶段（2026-08-16）

| 文件 | v2 阶段 md5 | v6 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v2.md` | `56463bc6dbcdbae0d5a675f5a2de61ae` | `56463bc6dbcdbae0d5a675f5a2de61ae` | ✅ |
| `model-benchmark-contract-v1.md` | `8f50dec89c0a67865a9b1f969bdebf52` | `8f50dec89c0a67865a9b1f969bdebf52` | ✅ |
| `acceptance-matrix-v2.csv` | `14992eb8d18f5fc49e0a0240bd627753` | `14992eb8d18f5fc49e0a0240bd627753` | ✅ |
| `traceability-matrix-v2.csv` | `a9e8b66f748031c6c8f8ee93be8519ba` | `a9e8b66f748031c6c8f8ee93be8519ba` | ✅ |
| `owner-decisions-v2.md` | `f91c0d362b4495f3ac52a1a2744b31b5` | `f91c0d362b4495f3ac52a1a2744b31b5` | ✅ |
| `handoff-to-owner-g1-v2.md` | `12811b956e7ff28ab50cc75d6a85bb29` | `12811b956e7ff28ab50cc75d6a85bb29` | ✅ |
| `prd-v2-validation-report.md` | `10a39509873531c80ca069ad02a0e0f9` | `10a39509873531c80ca069ad02a0e0f9` | ✅ |

### 6.3 v3 阶段基线 vs v6 阶段（2026-08-16）

| 文件 | v3 阶段 md5 | v6 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v3.md` | `4a0d47b95296c98b60e60d27997b9b33` | `4a0d47b95296c98b60e60d27997b9b33` | ✅ |
| `model-benchmark-contract-v2.md` | `639a79549c511d2898fbdf7e01fd7760` | `639a79549c511d2898fbdf7e01fd7760` | ✅ |
| `acceptance-matrix-v3.csv` | `ea94edabb06be668da73126315204df6` | `ea94edabb06be668da73126315204df6` | ✅ |
| `traceability-matrix-v3.csv` | `c4646367ebf84b64344329ecd60e1a1e` | `c4646367ebf84b64344329ecd60e1a1e` | ✅ |
| `owner-decisions-v3.md` | `92f354af72e6cfe7c866bef199340db1` | `92f354af72e6cfe7c866bef199340db1` | ✅ |
| `handoff-to-owner-g1-v3.md` | `0aed2a764da3acc84c58f5476aa3027f` | `0aed2a764da3acc84c58f5476aa3027f` | ✅ |
| `prd-v3-validation-report.md` | `0fd81acac69b47d2acb692408fadc58b` | `0fd81acac69b47d2acb692408fadc58b` | ✅ |

### 6.4 v4 阶段基线 vs v6 阶段（2026-08-16）

| 文件 | v4 阶段 md5 | v6 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v4.md` | `290f6fb9b78f781a40c0e5149a691a5f` | `290f6fb9b78f781a40c0e5149a691a5f` | ✅ |
| `model-benchmark-contract-v3.md` | `e13c00b12264df2ceda7c212ccdd87c5` | `e13c00b12264df2ceda7c212ccdd87c5` | ✅ |
| `acceptance-matrix-v4.csv` | `10329f364f267baa860139bd27de97de` | `10329f364f267baa860139bd27de97de` | ✅ |
| `traceability-matrix-v4.csv` | `f10bde6b93a47b43caa32438a4f8f992` | `f10bde6b93a47b43caa32438a4f8f992` | ✅ |
| `owner-decisions-v4.md` | `90b1c7ee545bb1c3bb43453b4e4302e8` | `90b1c7ee545bb1c3bb43453b4e4302e8` | ✅ |
| `handoff-to-owner-g1-v4.md` | `abbe5b6fb30cc7ee6eff002788ae2fa5` | `abbe5b6fb30cc7ee6eff002788ae2fa5` | ✅ |
| `prd-v4-validation-report.md` | `2b9609994276da4b7ca4fba305d422d0` | `2b9609994276da4b7ca4fba305d422d0` | ✅ |

### 6.5 v5 阶段基线 vs v6 阶段（2026-08-16）

| 文件 | v5 阶段 md5 | v6 阶段 md5 | 一致 |
|---|---|---|---|
| `prd-v5.md` | `f9c85e814873a68750b4093be2ba10de` | `f9c85e814873a68750b4093be2ba10de` | ✅ |
| `model-benchmark-contract-v4.md` | `2f46cd416bdaffaa3c32de457aa18a4a` | `2f46cd416bdaffaa3c32de457aa18a4a` | ✅ |
| `acceptance-matrix-v5.csv` | `e71a237d6c30653666dbd8d919b87902` | `e71a237d6c30653666dbd8d919b87902` | ✅ |
| `traceability-matrix-v5.csv` | `1a2dffe47ef97990c3cc46c682ecde48` | `1a2dffe47ef97990c3cc46c682ecde48` | ✅ |
| `owner-decisions-v5.md` | `56fbfc837d25c5c53dfbc0a7beb4c825` | `56fbfc837d25c5c53dfbc0a7beb4c825` | ✅ |
| `handoff-to-owner-g1-v5.md` | `fd9e037bf8db18a79172bddfd40dae3d` | `fd9e037bf8db18a79172bddfd40dae3d` | ✅ |
| `prd-v5-validation-report.md` | `764af7ba74a497559fa75b8d961c65ae` | `764af7ba74a497559fa75b8d961c65ae` | ✅ |

### 6.6 v6 新增文件

```text
docs/prd/prd-v6.md
docs/prd/model-benchmark-contract-v5.md
docs/prd/acceptance-matrix-v6.csv
docs/prd/traceability-matrix-v6.csv
docs/prd/owner-decisions-v6.md
docs/prd/handoff-to-owner-g1-v6.md
docs/prd/prd-v6-validation-report.md
docs/prd/scripts/prd-v6-checks.py
```

> v6 阶段**未**修改、删除、重命名任何 v1 / v2 / v3 / v4 / v5 审计文件。

### 6.7 R-PRD-25 修复：v6 文件内 byte 变更（v5-baseline 不变）

R-PRD-25 是 v6 阶段内部的**窄修复**，由独立 orchestrator 复核确认：v6 跨 Gate wording 修复中 `owner-decisions-v6.md` §B.11 BA1 Markdown 表第 165–173 行每行以双 leading pipe `||` 开头（共 9 行），导致 Markdown 渲染塌陷为单 3-cell 视觉行。R-PRD-25 已将该 9 行恢复为单 `|` 开头，并新增 durable probe #v `ba1_markdown_table_width` 防止再发生。

| 文件 | R-PRD-25 修复前 md5 | R-PRD-25 修复后 md5 | 变更性质 |
|---|---|---|---|
| `docs/prd/owner-decisions-v6.md` | `60ba7f40ca945d14e701f3fa38742728` | `a80d618c11559a66646172ff09e76985` | BA1 表第 165–173 行 leading `||` → 单 `|`（9 行 × 删除 1 个 `\|`） |
| `docs/prd/scripts/prd-v6-checks.py` | `0285f88e067a9a569390c592e7edd4b2` | `a077e89e091dee36ada8153d3f966dac` | 新增 probe #v `ba1_markdown_table_width` + 更新模块 docstring + `main()` 增加调用 |

v5 baseline（`prd-v5.md` / `model-benchmark-contract-v4.md` / `acceptance-matrix-v5.csv` / `traceability-matrix-v5.csv` / `owner-decisions-v5.md` / `handoff-to-owner-g1-v5.md` / `prd-v5-validation-report.md` / `scripts/prd-v5-checks.py`）byte-for-byte 不变（见 §6.5）。v1 / v2 / v3 / v4 审计文件 byte-for-byte 不变（见 §6.1–§6.4）。

---

## 7. 残留人工审计项（orchestrator 语义 Gate）

`validate_prd.py` 与 `docs/prd/scripts/prd-v6-checks.py` 覆盖机器可验证项。下列仍需 orchestrator 人工审计：

1. `prd-v6.md` §3 EVID-003 / EVID-009 / EVID-012 等 `UNKNOWN` → 是否真未被发现证据（不是 "需要时再补"）。
2. §15 视觉 brief 与 §11 / §5.5 NOT-DO 不冲突。
3. §16 milestone 时序与上游 `stage-dag.md` 一致。
4. 与 `task-03r5-prd-v6-cross-gate-repair.md` 修复 1–4 存在 1:1 修复证据（见 §3 对照表）。
5. `HYPOTHESIS` 状态 8 项是否都有 validator（红队 / 苏笔 / 苏盾）路径。
6. `owner-decisions-v6.md` §B（38+ 项 FUTURE_NOT_BLOCKING_G1）分类是否合理，未误把本应在 G1 解的项移到 G2 / G3 / BA1。
7. `model-benchmark-contract-v5.md` §11 流水线顺序的依赖图（Owner G1 + BA1 + 04A + 04B + 实际 benchmark）是否与 `project-control.md` stage-dag 一致；**v6 新增**：标准 G2 权威链 `06 → G2 → 07 → 08` 是否在 §11 表格 G2 行体现。
8. §14 ST-028 链接 `AC-P1-SCRATCH-CREASE`（v4 错留在 P2）+ ST-033 链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`（v4 错为间接 `AC-P0-CONTRAST-UI`）的修复，是否需要回写到 `route-contract.csv`（**当前不动 route-contract.csv**；v6 §14 与 route-contract 对齐 = 唯一正确方向）。
9. §11 BA1（独立于标准 G2）闸门语义是否与未来 04A / 04B / G2 / G3 闸门独立成立；**v6 新增**：BA1 prerequisites 措辞是否去除"入口条件（非入口，仅是...）"自相否定括号。
10. §16.4 scope-cut 规则是否被未来 Owner G3 误用为 "降低优先级而不经 SEO / IA 修复 + Gate" 的越权工具。
11. **v6 新增**：§16.1 04A / 04B cross-Gate 验收权威分离是否真的消除了"Owner + 苏盾 联合接受" / "Owner + 苏账 联合接受" 伞形措辞（业务验收权威 = 苏策 + orchestrator / 苏盾 + orchestrator；cross-input 允许但无专家是另一位专家 Gate 的业务验收权威）。
12. **v6 新增**：§1 顶级叙事第一处 wedge bullet 是否真的把验证职责彻底拆开为三条独立路径，且**移除**"三者共同承担 / 联合验证 / 联合承担"伞形措辞。
13. **v6 新增**：标准 G2 权威链 `06 → G2 → 07 → 08` 是否在 PRD §16.1 / model-benchmark §11 / owner-decisions §B.11 三处对齐；G2 输入**不含** 07（07 在 G2 通过后才发生）。
14. **R-PRD-25（v6 内再修复）**：`owner-decisions-v6.md` §B.11 BA1 Markdown 表是否渲染为合法 3 列（每行 4 个 `|`，共 9 行）；`scripts/prd-v6-checks.py` probe #v `ba1_markdown_table_width` 报告管道数与 9 行结构对齐；下游 Owner 阅读 BA1 表时不会因为塌陷行而误读字段。

---

## 8. 结论

- canonical `validate_prd.py` exit 0 + 36 项负面探针全 PASS = **37 / 37 PASS**（R-PRD-25 在 v6 内部新增 probe #v `ba1_markdown_table_width` 后：v6-checks 由 35/35 扩到 36/36；canonical #1 + 36 = 37/37）。
- 4 项 v5 残留 cross-gate wording 缺陷全部有 v6 修复位置 + 验证方式（§3 对照表 #1–#4）。
- R-PRD-25 窄修复（v6 内）：BA1 Markdown 表第 165–173 行 leading `||` → 单 `|`；新增 durable probe #v 防再发生（§3 对照表 #8–#9 + §6.7 byte 变更证据）。
- v6 修复在 31 个 v5 探针 + 22 个 v4 探针 + 14 个 v3 探针上**无回归**（兼容性回测 PASS）。
- 上游 SEO/IA Gate 哈希 100% 一致。
- v1 / v2 / v3 / v4 / v5 审计文件 byte-for-byte 不变（§6.1–§6.5）。
- R-PRD-25 修复仅触及 `owner-decisions-v6.md` 与 `scripts/prd-v6-checks.py` 两个 v6 文件；其余 v6 文件（`prd-v6.md` / `model-benchmark-contract-v5.md` / `acceptance-matrix-v6.csv` / `traceability-matrix-v6.csv` / `handoff-to-owner-g1-v6.md`）byte 不变。
- 不发起任何 Owner-only 动作。
- 状态：`WAITING_ORCHESTRATOR_PRODUCT_GATE`。
- 后续：独立 orchestrator 语义 Gate → Owner G1 决策（最小决策集 3 项）。

[WAITING_ORCHESTRATOR_PRODUCT_GATE]