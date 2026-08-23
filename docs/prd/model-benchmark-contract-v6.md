# Face Photo Restorer — 模型红队 / Benchmark 合同 v6（v7 PRD 配套）

- project_slug：`face-photo-restorer`
- 阶段：03-prd（**不进入实际模型推理**；本文件是合同，不含实测结果）
- 角色：苏策 / `suyy-pm`
- 上游依赖：`docs/seo/seo-ia-strategy.md`、`docs/prd/prd-v7.md`、`docs/research/research-evidence-report.md`
- 状态：**合同冻结 + 阈值待数据**。任何缺乏真实测试数据的阈值都标记 `UNKNOWN_PENDING_RED_TEAM_DATA`，不预先编造。
- 不允许：实际调用第三方付费模型 / API、对真实用户照片推理、对第三方模型生成结果做任何商业宣传。
- 取代关系：
  - v0（`docs/prd/model-benchmark-contract-v1-superseded.md`，即 v0 / v1 审计基线）被 orchestrator 否定。
  - v1（`docs/prd/model-benchmark-contract-v1.md`，合同 v1 命名）已被独立 orchestrator 语义 Gate 否定，审计文件名按既有保留为 `docs/prd/model-benchmark-contract-v1.md`；**不重命名**。
  - v2（`docs/prd/model-benchmark-contract-v2.md`）已被独立 orchestrator 语义 Gate 否定，审计文件名按既有保留为 `docs/prd/model-benchmark-contract-v2.md`；**不重命名**。
  - v3（`docs/prd/model-benchmark-contract-v3.md`）已被独立 orchestrator 语义 Gate 否定，审计文件名按既有保留为 `docs/prd/model-benchmark-contract-v3.md`；**不重命名**。
  - v4（`docs/prd/model-benchmark-contract-v4.md`，即 v5 PRD 候选时配套的合同）已被独立 orchestrator 语义 Gate 否定；审计文件名按既有保留为 `docs/prd/model-benchmark-contract-v4.md`；**不重命名**。
  - v5（`docs/prd/model-benchmark-contract-v5.md`，即 v6 PRD 候选时配套的合同）已被独立 orchestrator 语义 Gate 否定；审计文件名按既有保留为 `docs/prd/model-benchmark-contract-v5.md`；**不重命名**。
  - 本 v6 修复 v5 的 1 项 current-authority reference 缺陷（live / current sections 仍指向 v4-era filenames，例如 §3.2 写 `benchmark-test-set-v4.csv` / §9 写 `benchmark-report-v4.md` / §11 03-prd row 提交 `prd-v5.md` / 03A-real-execution row 输出 `benchmark-report-v4.md`）；v7 探针 `#w / #x / #y` 覆盖；§17 R-PRD-24 列入风险登记。v6 同时维持 v5 的所有语义修复（流水线顺序单一权威 + BA1 独立闸门 + 04A / 04B 所有权清晰 + 标准 G2 权威链 v5 修复 + `unique_sample_count_min` 冻结 + 候选 fail-closed gating 等）。
- 检索日期：`2026-08-16`（用于代码引用 / 文档引用）

> 论文摘要与多产品声明均承认 "身份保真" 是持续挑战（`research-evidence-report.md` §4、arXiv 2505.21905）。因此本合同的输出形式是 "评测方法 + 评分维度 + 失败关门规则 + 通过门槛的填写位置"，而不是 "已经选定的模型与分数"。

> **v4 修复（流水线顺序单一权威）**：v3 在 PRD §16.1 / §16.2 / §16.3 与本文件 §11 之间仍存在先后措辞不一致。v5 PRD §16.1 与本文件 §11 共同给出**单一权威流水线**，见 §11。**不再**出现 "03A 入口 = PRD accepted" 或 "03A 排在 04A / 04B 之前" 的措辞。

> **v4 修复（候选优先级不再含无条件 "必跑"）**：v3 §2 "评测优先级" 列把 GFPGAN / CodeFormer / C3 标为 `必跑`，与运行资格 gating 列自相矛盾。v4 维持 v3 把 "评测优先级" 改为状态化标签：`CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE`；任何标签都包含 `AFTER_GATE`，无条件 must-run 表述已被禁止。

> **v4 修复（FFHQ 表述）**：v3 在 §2.1 / §3.1 / §6 仍称 FFHQ 为 "公开子集" 或 "公开数据集"；v4 维持 `dataset candidate, UNKNOWN_PER_ASSET`，禁止任何 "推荐 / 公开子集" 类措辞。

> **v4 修复（benchmark 入口永不要求真实用户照片授权）**：v3 / v4 §11 把 OD-37 "真实用户照片处理" 列为 03A-real-execution 入口条件。v4 **删除该要求**：benchmark 仅使用已接受的法律非用户样本清单（`legal_sample_manifest`）中的资产，每张样本逐图记录 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`。OD-37 仍属未来生产 / 实时数据发布决策，**不**阻塞红队 benchmark 执行。

> **v4 修复（benchmark 授权闸门命名）**：v3 / v4 §11 用标准 G2 名称（"Owner G2 显式布尔"）表示 benchmark 实际执行授权，让 Owner 误以为标准 G2 = benchmark 入口。v4 §11 引入独立 `BA1 Owner Benchmark Execution Authorization`（Owner Benchmark Authorization #1），与标准 G2（Owner Design/Implementation Gate，在 06 / 07 之后）严格区分。BA1 仅在 04A + 04B 均 `DONE_ACCEPTED` 之后才可能被请求；BA1 **不**授权实现、部署、支付激活、公开声明、索引、真实用户照片处理。沉默 = 不执行。

> **v4 修复（04A / 04B 所有权清晰）**：v3 / v4 §11 把 "预算边界" 同时挂在 04A 出口与 04B 出口。v4 明确：预算 / 支出边界属于 04A 的输出；04B 仅输出 **法律非用户 benchmark 样本清单** + 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界；04B **不**拥有 benchmark 预算所有权。

> **v4 修复（样本硬下限冻结）**：v3 §10 把 `unique_sample_count_min` 标 `UNKNOWN_PENDING_DRAFT (hard floor 23)`，导致下游可能误以为硬下限未定。v4 §10 显式冻结：`unique_sample_count_min = 23`（实际合同值），与 `len(unique_image_id) ≥ 23` 独立硬下限一致。其他性能 / 质量阈值仍标 `UNKNOWN_PENDING_RED_TEAM_DATA`。

---

## 1. 范围与目标

### 1.1 目标

1. 在 `face photo restorer` 业务场景下，**统一、可复现地**比较候选模型 / API 在：
   - 身份相似度
   - 清晰度提升与 "合理编造" 边界
   - 多人脸一致性与漏检状态
   - 背景破坏程度
   - 推理时延与单位成本
   - 失败率与重试率
2. 用红队数据决定 PRD 中 "Faithful / Balanced / Creative" 三档强度的具体参数与门槛。
3. 用红队数据决定 P1 能力（逐脸选择、黑白保留 vs 着色、B&W 不着色保证）的开关可上线性。
4. 用红队数据决定 `/guides/does-ai-photo-restoration-change-faces` 与 `/compare/gfpgan-vs-codeformer` 两个 Phase-2 页面是否可以进入 index gate。

### 1.2 不在本合同范围

- 商业定价最终数字（属苏账）。
- 隐私 / 合规最终条款（属苏盾）。
- 真实用户 / 家庭照片的任何处理。
- 任何对第三方模型的最终选择公告；选择公告需要 Owner 二次确认。

---

## 2. 候选模型 / API 名单（评测对象，不是已选；带运行资格标签）

| ID | 候选 | 来源 / 类型 | 用途 | 评测优先级（v4 维持 v3：无条件 `必跑` 已删除） | 运行资格（v4 维持 v3：与优先级对齐） |
|---|---|---|---|---|---|
| C1 | GFPGAN | 开源参考实现 | Baseline | `CONDITIONAL_BASELINE_AFTER_GATE` | `GATED—component/weight/dependency triage required` |
| C2 | CodeFormer | 开源参考实现 | Baseline | `CONDITIONAL_BASELINE_AFTER_GATE` | `GATED—NO_BY_DEFAULT; written commercial permission required` |
| C3 | 商用 API #1 | 商用云 API | 待 Owner 同意采购后再接入 | `CONDITIONAL_COMPARE_AFTER_GATE` | `GATED—Owner budget + ToS + paid API authorization required` |
| C4 | 商用 API #2 | 商用云 API | 待 Owner 同意采购后再接入 | `OPTIONAL_AFTER_GATE` | `GATED—Owner budget + ToS + paid API authorization required` |
| C5 | 自研 / 微调 | 自托管 | 仅在 C1–C4 不达标时启用 | `OPTIONAL_AFTER_GATE` | `GATED—Owner authorization required` |

> **v4 维持 v3 修复（无条件 must-run 已删除）**：v3 表把 C1 / C2 / C3 标 `必跑`，与运行资格 gating 列自相矛盾 —— gated 候选不可能被无条件 "必跑"。v4 维持状态化标签：`CONDITIONAL_BASELINE_AFTER_GATE` = 基线候选，仅在 gate 满足后跑；`CONDITIONAL_COMPARE_AFTER_GATE` = 仅在 Owner 授权 + paid API gate 通过后跑；`OPTIONAL_AFTER_GATE` = 仅在 Owner 显式放行后跑。**禁止**任何无条件 `必跑` 表述。Owner 实际采购任何 C3 / C4 的 API key 之前，必须由 Owner 显式确认；本 PRD 阶段不调用任何付费 API。

### 2.1 FFHQ 的位置（v4 维持 v3 修复）

- v3 §3.1 / §6 把 FFHQ 称为 "公开子集" / "公开数据集"，并暗示其作为推荐来源；v4 明确：**FFHQ 是 `dataset candidate, UNKNOWN_PER_ASSET`，不**是 "公开子集推荐"。
- 任何 FFHQ 资产仍 `UNKNOWN_PER_ASSET`，按 §6 逐图 triage。
- 优先候选改为：CC0 / 公开授权 / 自有 / 明确书面授权；合成样本（pixel-shifted / 模糊化）必须带 provenance。
- 每张样本须记录：`source_url`、`license`、`retrieved_at`、`scope_of_use`、`hash_before_processing`。

---

## 3. 测试集（合法可用，≥ 23 张**唯一**样本）

### 3.1 数据来源与许可

- 仅使用合法可用图像：CC0 / 公开授权 / 自有 / 明确书面授权。
- **禁止**使用真实第三方家庭照片、未成年可识别人脸（除明确书面授权）、公开爬取但未授权的人物肖像。
- **禁止**使用真实用户 / 家庭照片作为 benchmark 输入（`EVID-019 = REJECTED`；benchmark 仅使用法律非用户样本清单 `legal_sample_manifest`）。
- 优先来源（候选，须 Owner 二次确认）：
  - 自采集的开源老照片合集（需逐图查 license）
  - 内部生成或第三方 CC0 旧照片（pixel-shifted / 模糊化样本，需 provenance）
  - FFHQ：`dataset candidate, UNKNOWN_PER_ASSET`；任何逐图使用前必须完成 §6 的 per-asset 记录
- 每张样本须记录：`source_url`、`license`、`retrieved_at`、`scope_of_use`、`hash_before_processing`。

### 3.2 覆盖矩阵（≥ 23 张**唯一**样本，类别标签可重叠）

> **v4 维持 v3 修复（类别算术彻底删除）**：v3 §3.2 在覆盖矩阵表末尾保留了 `策划下限总和 = 23` 行，并以 "仅供覆盖度参考，非硬下限" 的措辞包装。**v4 删除该行**，不再公布任何类别下限之和。理由：① 类别下限是策划准则，不是数学证明；② 类别标签可重叠，求和与 max 都不等于唯一图像 ID 集合基数；③ 即使加上 "仅供覆盖度参考" 的修饰，下游读者仍可能把这一行当成 "硬下限 = 23 的来源"，与 `len(unique_image_id) >= 23` 的硬下限产生歧义。v4 唯一保留的硬下限是 `len(unique_image_id) >= 23`（**冻结为 `unique_sample_count_min = 23`**）；类别下限仅作为策划准则保留逐行明细，不出现任何总计行。具体规则如下：

> 1. **硬下限（hard floor）**：`len(unique_image_id) >= 23`（**v4 §10 冻结为 `unique_sample_count_min = 23`**）。
> 2. **策划准则（category minima）**：表中每一类的最小数量是 "为覆盖该维度，样本集合中至少应包含该类别标签的图像数"。每类必须独立满足其下限；任何一类未达到下限 = 该候选的覆盖度不足，不得仅用另一类掩盖。
> 3. **类别标签可重叠**：一张图可同时属于多个类别；类别下限**不**求和；类别下限的 max**不**等于 23 也不等于硬下限。
> 4. **最终样本集合的导出形态**：必须导出为 `benchmark-test-set-v6.csv`，列为唯一图像 ID 集合 + 类别标签多列。
>
> **禁止**任何 "max(category minima) = 23" 或 "类别下限之和 = 23" 或 "category arithmetic proves the floor" 类论断。**禁止**在文档中公布任何类别下限总计行。

| 类别 | 最小数量 | 备注 |
|---|---|---|
| 单人正脸 | 3 | 高分辨率、低分辨率各 ≥ 1 |
| 单人侧脸 | 2 | 含 ≥45° 侧脸 |
| 多人合照（3 人及以上） | 3 | 必含 ≥4 人 1 张 |
| 儿童 | 2 | 仅合法授权 |
| 老年人 | 2 | 含皱纹、皮肤纹理 |
| 黑白照片 | 2 | 需评估着色 vs 不着色两个状态 |
| 褪色照片 | 2 | 需评估色偏恢复 |
| 强噪声 | 2 | 高 ISO / 颗粒 |
| 严重模糊（运动 / 失焦） | 2 | 评估 Faithful 是否拒绝 |
| 划痕 / 折痕 / 缺损 | 2 | 与整图修复能力相关（v5 PRD §5.3 已把最小必需 scratch / crease / fade 上移到 P1） |
| 非人脸 / 检测不到人脸 | 1 | 用于评测拒绝行为 |
| 不同肤色 / 眼镜 / 胡须 / 帽子 | 2 | 评估公平性 |

> 数量 23+ 是为了避免单类样本量不足导致红队结论偏差；Owner 可在 G2 后追加样本量。**最终清单必须导出为 `benchmark-test-set-v6.csv`，列为唯一图像 ID 集合（并附类别标签多列）；类别下限之和**不**在 CSV 中作为列出现。**

### 3.3 配套参考

- 对 "单人正脸 / 单人侧脸 / 多人合照" 中每个有授权的主体，尽量收集 **同人高清参考照**（用于身份相似度参考）；若不存在，则该样本仅用于其他维度评分，不参与身份相似度门槛。

---

## 4. 统一设置（可比性，修复 v1 协议冲突）

### 4.1 输入

- 输入分辨率统一到模型推荐上限或 1024×1024（取较大者）；保留原图作为对照。
- 编码格式：JPG q=95 与 PNG（无损）双格式；测试时仅评测一种，固定不变。
- 单张尺寸上限：与生产 PRD P0 一致（待 Owner 确认）。

### 4.2 输出

- 输出分辨率：模型原生输出；若 ≥ 4K 且原图 < 4K，则同时输出 "原图分辨率 + 模型原生分辨率"。
- 文件格式：PNG（无损）用于评分，JPG 用于下载场景。
- 不加水印、不带模型 / 第三方品牌标识。

### 4.3 参数

- 每候选模型使用其官方推荐参数（Faithful 档）；Balanced / Creative 两档在 P1 阶段冻结参数表。

### 4.4 统一评测协议（修复 v1 §4.3 vs §5.8 冲突）

v1 同时声明 "每张照片同一候选模型只跑一次" 与 "每张样本跑 3 次"，二者自相矛盾。v2 维持两个 dials 分离；v3 / v4 继续保留：

```text
QUALITY_RUN      = 每张照片每个候选模型跑 1 次，使用固定 random seed（修复 v1 "随机种子污染" 担忧）
                   → 5.1 身份相似度 / 5.2 清晰度 / 5.3 幻觉 / 5.4 多人脸 / 5.5 背景 / 5.6 时延（best-of-1） / 5.7 成本 / 5.9 公平性

RELIABILITY_RUN  = 每张照片每个候选模型跑 3 次，使用不同 / 不固定 seed（每次重新初始化推理设置）
                   → 5.6 时延（P50 / P95） / 5.8 失败与重试 (transient / permanent)
                   → 5.1 / 5.2 / 5.3 / 5.4 / 5.5 报告 (median, IQR, max-min) 仅作为摘要，不替代 QUALITY_RUN 作为主比较
```

- QUALITY_RUN 是 **主比较**：决定 §8 通过门槛。
- RELIABILITY_RUN 是 **稳定性 / 失败率** 摘要：用于 §5.8 / §5.6 P95。
- 任何后续对外报告必须明确指标取自哪一组；不允许把两组数字混着报。

### 4.5 Seed 可控性（v2 新增；v3 / v4 保留）

| `seed_control` 状态 | 含义 | 适用 |
|---|---|---|
| `FIXED` | 推理允许且接受一个固定 seed | 自托管开源模型 |
| `RANDOM_PER_CALL` | 推理每次使用未指定 / 不可观察的 seed | 部分闭源 API |
| `UNAVAILABLE` | API 完全不暴露 seed 概念，且不允许传 seed | 大多数商用闭源 API |

- `seed_control=UNAVAILABLE` 的候选，QUALITY_RUN 改为 "**单次确定性最优（best-of-1 deterministic）**"：在相同输入 + 相同推理服务版本下，跑 1 次并冻结**全部可控请求参数**（如 temperature=0、确定性解码参数、若有 region / model version / build hash 等也冻结）。
- `seed_control=RANDOM_PER_CALL` 的候选，QUALITY_RUN 仍是单次（best-of-1），但在结果记录中**显式标注 seed 不可观察**，并在 RELIABILITY_RUN 三次重复中用 max-min 描述结果波动；不得把波动当作 "随机种子污染" 计入。
- `seed_control=FIXED` 的候选：维持 v1 协议。

### 4.6 原始请求 / 响应哈希（v2 新增；v3 / v4 保留）

- 对每次推理调用，**记录原始请求 payload + 原始响应 payload 的 SHA-256**（仅 hash，不记录图片内容 / 用户标识）。
- 任何 "结论数字" 都必须可回溯到一组 raw request/response hash，确保：同一 hash 重跑应得到同一指标（在容忍 ± 服务端非确定性范围内）。
- 记录字段：`raw_request_sha256`、`raw_response_sha256`、`inference_service_version`、`inference_call_timestamp_utc`。

---

## 5. 评分维度与口径

每个评分维度都给出 **计算方法、采样规则、记录字段、初步建议门槛**。所有初步门槛标 `UNKNOWN_PENDING_RED_TEAM_DATA` —— 真正的数字必须由实测分布冻结。

### 5.1 身份相似度（Identity Similarity）

- 方法：使用现有人脸识别模型提取 embedding，计算修复前 / 修复后与同人高清参考的余弦相似度。
- 字段：`cosine_before`、`cosine_after`、`delta_cosine`、`reference_present (bool)`、`seed_control`。
- 采样：取 QUALITY_RUN 的 1 次运行（按 §4.5 的 `seed_control` 状态）。
- 建议门槛：`UNKNOWN_PENDING_RED_TEAM_DATA`；但 **默认方向**：Faithful 档 Δ 不显著恶化；Balanced / Creative 档可允许 Δ 小幅下降但必须 ≥ Identity floor。

### 5.2 清晰度提升（Sharpness / Perceptual Quality）

- 方法：MUSIQ / MANIQA / NIQE 等无参考质量指标 + LPIPS（修复前 vs 修复后）。
- 字段：`niqe_before/after`、`lpips_original_to_result`、`musiq_score`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 建议门槛：`UNKNOWN_PENDING_RED_TEAM_DATA`。

### 5.3 合理编造 / 幻觉（Hallucination）

- 方法：人评 + 面部细节异常检测（左右眼、左右眉、左右瞳孔对称性；毛孔 / 虹膜纹理是否 "突然清晰"）。
- 字段：`symmetry_score`、`detail_jump_score`、`human_review_label (none / mild / severe)`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：Faithful 档 `human_review_label == severe` 占比 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → Faithful 档不通过。
- 营销 / 文案影响：Faithful 档必须通过此项；Balanced / Creative 档若不通过，UI 必须显示 "AI may add plausible details not in the original" 提示。

### 5.4 多人脸一致性（Multi-face Consistency）

- 方法：每张人脸单独跑 5.1 + 5.2；记录是否漏检（`faces_detected_before vs after`）。
- 字段：每脸的 `cosine_after`、`hallucination_label`、`missing_face_flag`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：≥ 1 个 `missing_face_flag == true` 且 `total_faces_after < total_faces_before` → 该样本失败；多人合照失败率 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → 模型不通过。

### 5.5 背景破坏（Background Preservation）

- 方法：人脸 mask 之外区域的 SSIM / LPIPS；定性人评（发丝边缘、衣物纹理、纸张噪点是否被错误 "修复"）。
- 字段：`background_ssim`、`background_lpips`、`human_review_label`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：Faithful 档 `human_review_label == severe` 占比 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → Faithful 档不通过。

### 5.6 时延（Latency）

- 字段：`p50_seconds`、`p95_seconds`、`timeout_seconds`。
- 采样：取 **RELIABILITY_RUN** 的 3 次重复（决定 P50 / P95）。
- v4 维持 v3 口径：
  - P50 / P95 在 **RELIABILITY_RUN 的所有 N × 3 次观察之上**计算（至少 23 张唯一图 × 3 次重复 = 至少 69 次观察），不是 "三点的 P50 / P95"。
  - 任一观察超时（`timeout_seconds` 内未返回）→ 计入 5.8 permanent failure 类别，不进入 P50 / P95 分子分母（除非显式标注）。
- 建议阈值（待定）：P95 ≤ `UNKNOWN_PENDING_RED_TEAM_DATA`（秒）；超时不返回伪成功。

### 5.7 单张推理成本（Unit Cost）

- 字段：`usd_per_image_at_p50`、`usd_per_image_at_p95`（含重试）。
- 采样：取 RELIABILITY_RUN 的 3 次重复。
- 仅在 Owner 同意采购 API 后填入真实值；未采购前不编造。

### 5.8 失败与重试（Failure & Retry）

- 方法：每张样本在 RELIABILITY_RUN 中跑 3 次（不同 worker / 不同时间段）；记录 transient / permanent 失败比。
- 字段：`failure_rate_transient`、`failure_rate_permanent`、`retry_after_seconds`。
- 触发条件：permanent failure ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → 模型不通过 MVP 闸门。

### 5.9 公平性（Fairness）

- 方法：按肤色 / 年龄 / 性别 / 配件（眼镜 / 帽子 / 胡须）分组查看 5.1 / 5.2 / 5.3 分布。
- 触发条件：任一分组 Δ 与总体均值差距 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → 必须在 `/about` 或 `llms.txt` 标注限制并避免做 "always works on all faces" 类宣传。

---

## 6. 商业许可证 Triage（License Triage Matrix，修复 v1 / v2 错误）

> 检索日期：`2026-08-16`。引用 URL 仅为参考，最终核实由 Owner + 苏盾在 G1 / G2 之间完成。本节文字不是法律意见。

| 候选 | License | 商业用途 | 训练 / 微调 | 备注 |
|---|---|---|---|---|
| GFPGAN | 仓库 LICENSE：Apache-2.0（旧版本）；见 `https://github.com/TencentARC/GFPGAN`（LICENSE + README + 依赖） | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | 限制 | 官方 README 提示代码使用 InsightFace / facexlib 等第三方依赖；权重许可证与训练数据许可证需另做 component-level triage。**禁止**在 PRD / IA 阶段就将 GFPGAN 标注为 `commercial_use = 是` |
| CodeFormer | 见 `https://github.com/sczhou/CodeFormer`（LICENSE） | **否**（官方 LICENSE 明示 "non-commercial use only; commercial use requires contacting contributors"） | 限制 | **禁止**把 CodeFormer 标记为 `commercial_use = 是`，除非 Owner 拿到 sczhou 显式书面授权并归档 |
| FFHQ | `https://github.com/NVlabs/ffhq-dataset`（LICENSE） | `UNKNOWN_PER_ASSET` | 限制 | 逐图记录 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`；FFHQ 是 `dataset candidate, UNKNOWN_PER_ASSET`，**不**推荐其作为 "已批准商业样本"；**不**称其为 "公开子集" |
| C3 商用 API #1 | 服务条款 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | 否 | 仅在 Owner 确认后接入；v4 维持 "Owner 预算 + ToS + 付费 API 授权" gating |
| C4 商用 API #2 | 服务条款 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | 否 | 仅在 Owner 确认后接入；同上 gating |
| C5 自研 / 微调 | 自托管 | `UNKNOWN_PENDING_OWNER` | 限制 | 仅在 C1–C4 不达标时启用 |

任何 "no commercial use" 或禁止再分发的模型 / API 不得进入生产；任何边界情形须 Owner 在 G2 显式确认。

---

## 7. 失败关门（Fail-Closed）规则

| 触发 | UI 行为 | 后端行为 | 文案 |
|---|---|---|---|
| `no_face_detected` | 友好提示，引导换图 | 不入队；`rejected` 状态 | "We couldn't find a clear face in this photo. Try a closer crop." |
| `multi_face_partial`（检测到但漏检其中之一） | 提示用户标记预期人数 | 不强制返回；如返回必须标记 `missing_face_warning: true` | "We detected N faces but M may be unclear." |
| 严重模糊 / 严重缺损 | 提示尝试更强模型或人工修复 | `rejected` 或在结果图打 `low_confidence` 角标 | "This photo may be too damaged for AI restoration." |
| 模型推理失败 / 超时 | 进入重试队列；最多 1 次；最终失败显式状态 | 不扣费（按 §6.2 状态机） | "Restoration didn't complete. No charge applied." |
| 同人高清参考缺失 | 不参与身份相似度门槛 | 评分仍记录，但不得用于 Faithful 默认 | UI 不暗示 "identity preserved" |

---

## 8. 通过门槛（Pass / Fail Gate）

| 维度 | Faithful 档必须 | Balanced 档必须 | Creative 档必须 |
|---|---|---|---|
| Identity Similarity | 5.1 通过 | 通过 | 可降级但 ≥ floor |
| Hallucination | 5.3 严重占比 < 阈值 | 5.3 显著优于 Baseline | 允许 mild |
| Multi-face Consistency | 5.4 失败率 < 阈值 | 同上 | 同上 |
| Background | 5.5 严重占比 < 阈值 | 同上 | 可放宽 |
| Latency | 5.6 P95 < 阈值 | 同上 | 同上 |
| Failure | 5.8 permanent < 阈值 | 同上 | 同上 |
| Fairness | 5.9 不显著漂移 | 同上 | 同上 |
| License | 6 商业可用 | 同上 | 同上 |

> 任何一行 `通过 = 否`，该模型不能作为默认档；可以在 `/compare/gfpgan-vs-codeformer` 与 `/guides/does-ai-photo-restoration-change-faces` 中以 "可选项 + 标注限制" 出现，但不得隐藏限制。

---

## 9. 报告与证据（不进入 SEO 索引）

红队报告输出到 `docs/research/benchmark-report-v6.md`，结构：

```text
1. 测试集清单与许可来源（按 [唯一图像 ID] 集合）
2. 候选模型版本 / commit / API 文档链接 / 抓取日期
3. 统一设置与脚本哈希
4. QUALITY_RUN 与 RELIABILITY_RUN 的实测分布（箱线图 / 直方图 + 原图 / 结果图）
5. 通过 / 不通过结论（Faithful / Balanced / Creative）
6. 失败关门用例截图与日志
7. 公平性子组分析
8. 营销强度建议（哪些话术仍不能上线）
9. 推荐默认档 + 推荐参数（参数表 + 改动日志）
```

> 红队报告不进入 SEO 索引；不写 `100% accurate` / `perfect` / `always works`；不编造评测人数与评分。

---

## 10. 阈值填写位置（占位）+ `unique_sample_count_min` 已冻结

下列阈值将在红队实测后由苏策在 `docs/prd/model-benchmark-contract-v6.md`（本文）追加 "§11 Threshold Freeze" 节并提交 Owner 二次确认。本合同不预先填值。

```text
[Threshold table — to be frozen after red-team data]
- identity_similarity_faithful_floor        = UNKNOWN_PENDING_RED_TEAM_DATA
- hallucination_severe_rate_faithful_max    = UNKNOWN_PENDING_RED_TEAM_DATA
- multi_face_failure_rate_faithful_max      = UNKNOWN_PENDING_RED_TEAM_DATA
- background_severe_rate_faithful_max       = UNKNOWN_PENDING_RED_TEAM_DATA
- p95_latency_seconds_max                   = UNKNOWN_PENDING_RED_TEAM_DATA
- permanent_failure_rate_max                = UNKNOWN_PENDING_RED_TEAM_DATA
- fairness_subgroup_delta_max               = UNKNOWN_PENDING_RED_TEAM_DATA
- unique_sample_count_min                   = 23   # FROZEN (v4 §10): hard floor = len(unique_image_id) >= 23
```

> **v4 修复（`unique_sample_count_min` 冻结为合同值）**：v3 §10 标 `unique_sample_count_min = UNKNOWN_PENDING_DRAFT (hard floor: len(unique_image_id) >= 23)`，下游可能误以为硬下限未定。v4 §10 显式冻结：`unique_sample_count_min = 23`（实际合同值），与 `len(unique_image_id) >= 23` 独立硬下限一致。其他性能 / 质量阈值仍标 `UNKNOWN_PENDING_RED_TEAM_DATA`。

---

## 11. 与流水线顺序的追溯（v2 新增；v5 单一权威顺序 + BA1 引入 + G2 权威链 v5 修复）

> **v5 修复（G2 权威链输入/输出）**：v4 §11 把标准 G2 输入写成 "06 + 07"（会让 07 在解锁它的 Gate 之前发生）。v5 §11 修正：
> - **G2 输入** = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同；**G2 输入不含 07**（07 必须在 G2 通过后才发生）。
> - **G2 输出** = 授权创建 07 API / Data Contract，且**仅在 07 自身被接受后**才执行 08。
> - **权威链**：`06 → G2 → 07 → 08`；**BA1 独立于 G2**，benchmark 实际执行授权仍由 BA1 独立闸门处理。
> 详见 `prd-v7.md` §16.1 / §16.2 与 `owner-decisions-v7.md` §B.11。

> **v4 修复（流水线顺序单一权威 + BA1 引入 + 04A / 04B 所有权清晰）**：v3 / v4 §11 仍使用 "Owner G2 显式布尔（OD-23 模型采购 / LID-* 许可证授权 / OD-06..07 保留期 / OD-37 真实用户照片处理）" 表示 benchmark 实际执行授权，并让 04B 拥有 "预算边界"。v4 §11 全部重写：
>
> ```text
> Product Gate PASS
>   → Owner G1 (3 项: G1-1 PRD 方向 / G1-2 04A 授权 / G1-3 04B 授权)
>   → 04A 苏账 定价合同 启动 (入口仅要求 G1-2 = 是)
>   → 04B 苏盾 合规合同 启动 (入口仅要求 G1-3 = 是)
>   → 04A accepted + 04B accepted
>   → BA1 Owner Benchmark Execution Authorization (独立于标准 G2 的最小范围 benchmark 授权闸门)
>   → 法律样本清单 (legal_sample_manifest, 由 04B 输出) + 许可证 gate + 预算边界 (由 04A 输出) + 任何 paid/API Owner 授权
>   → 03A-real-execution 实际 benchmark (model-benchmark-contract-v6.md §3 + §4)
>   → 阈值冻结 (model-benchmark-contract-v6.md §10 / §11)
>   → 断言 / 模型选型
> ```
>
> **04A 入口仅要求 `G1-2 = 是`**；不要求定价细节已决定，因为定价细节是 04A 的**输出**而非**入口**。04A 的全部输出 = 成本模型 / 单位经济 / 免费-付费边界提案 / 最坏情况成本护栏 / benchmark 预算-支出边界 / Owner-ready 定价决策（**预算 / 支出边界属于 04A，不属于 04B**）。
>
> **04B 入口仅要求 `G1-3 = 是`**；不要求隐私 / 保留期 / 训练用途已决定，因为这些边界是 04B 的**输出**而非**入口**。04B 的全部输出 = 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + **法律非用户 benchmark 样本清单**（`legal_sample_manifest`）。04B **不**拥有 benchmark 预算 / 支出所有权。
>
> **BA1 Owner Benchmark Execution Authorization**（独立于标准 G2 的最小范围 benchmark 授权闸门）：
> - 仅在 04A + 04B 均 `DONE_ACCEPTED` 之后才可能被请求；
> - 记录内容：批准候选 IDs；批准 `legal_sample_manifest` hash；paid API allowed true/false 与支出上限 / 时间窗（若 true）；批准 runtime / data 边界。
> - **沉默 = 不执行**。
> - **不**授权实现 / 部署 / 支付激活 / 公开声明 / 索引 / 真实用户照片处理（`EVID-019 = REJECTED`，benchmark 仅使用 `legal_sample_manifest` 中的法律非用户样本）。
>
> **03A-real-execution 入口同时要求**：BA1 通过 + 04A accepted + 04B accepted + `legal_sample_manifest`（由 04B 输出）+ 预算边界（由 04A 输出）+ 许可证 gate + 任何 paid/API Owner 授权齐备。**不**要求 OD-37（真实用户照片处理）已决定；benchmark 仅使用法律非用户样本。

| 节点 | 角色 | 入口条件 | 出口 |
|---|---|---|---|
| 03-prd（合同冻结） | 苏策 | SEO/IA Gate `DONE_ACCEPTED` | 本文件 + `prd-v7.md` 提交语义 Gate |
| G1 Owner PRD 确认 | Owner | 03-prd `DONE_ACCEPTED` | 解锁 04A + 04B 并行；**不**直接解锁 BA1 或 03A-real-execution |
| 04A 定价合同 | 苏账 | G1-2 = 是 | 04A 全部输出：成本模型 / 单位经济 / 免费-付费边界提案 / 最坏情况成本护栏 / benchmark 预算-支出边界 / Owner-ready 定价决策 |
| 04B 合规合同 | 苏盾 | G1-3 = 是 | 04B 全部输出：数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + **法律非用户 benchmark 样本清单**（`legal_sample_manifest`）；**04B 不拥有 benchmark 预算所有权** |
| BA1 Owner Benchmark Execution Authorization | Owner | 04A `DONE_ACCEPTED` + 04B `DONE_ACCEPTED` | 记录：批准候选 IDs / `legal_sample_manifest` hash / paid API allowed + 支出上限-时间窗（若 true）/ runtime-data 边界。沉默 = 不执行；不授权实现 / 部署 / 支付激活 / 公开声明 / 索引 / 真实用户照片处理 |
| 03A-real-execution（实际跑） | 苏策 | BA1 通过 + 04A + 04B 均 `DONE_ACCEPTED` + `legal_sample_manifest`（由 04B 输出）+ 预算边界（由 04A 输出）+ 许可证 gate + 任何 paid/API Owner 授权齐备 | benchmark-report-v6.md + §11 Threshold Freeze |
| G2 Owner Design/Implementation Gate | Owner | **G2 输入（v5 权威链）** = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同；**G2 输入不含 07**（07 必须在 G2 通过后才发生） | **G2 输出（v5 权威链）** = 授权创建 07 API / Data Contract，且**仅在 07 自身被接受后**才执行 08；BA1 与 G2 严格区分（BA1 = benchmark 实际执行授权；G2 = Owner Design / Implementation Gate） |
| 04-Claims / 04-Model 选型 | 苏策 + Owner | §11 阈值填写 | 默认档决议 + UI 开关上线决策 |

任何关于 "默认档可用"、"文案可上线"、"P1 能力可上线" 的论证，必须在 `model-benchmark-contract-v6.md` §11 阈值填写之后；阈值未冻结即下结论 = 越权。

---

## 12. 与 PRD v7 的追溯

| PRD 条款 | 本合同条款 | 说明 |
|---|---|---|
| §1 身份保真原则 | §5.1、§5.3、§8 | 默认档 Faithful 必须通过身份相似度与幻觉门槛 |
| §5.1 P0 处理默认 Faithful | §8 | 通过后允许上线 |
| §5.3 P1 三档强度 | §2、§5、§8 | 红队数据冻结三档 |
| §5.3 多人脸逐脸选择 | §5.4 | 红队数据支持后才允许 UI 暴露 |
| §5.3 黑白保留 / 着色开关 | §3.2、§5 | 由黑白样本驱动 |
| §5.3 P1 整图 scratch / crease / fade | §3.2、§5.5 | v5 PRD §5.3 把最小必需 scratch / crease / fade 上移到 P1（`AC-P1-SCRATCH-CREASE`） |
| §6.2 失败状态机 | §7 | 与状态机一致 |
| §11 模型最终决策 | §10 / §11 | 阈值冻结后才决定 |
| §12 许可证 fail-closed | §6 + §2 运行资格 | CodeFormer = 否 + gating；GFPGAN = UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE + gating；FFHQ = UNKNOWN_PER_ASSET + 不再 "公开子集推荐" |
| §16.3 强制流水线顺序（单一权威） | §11 | 03-prd 合同冻结 → G1 → 04A + 04B → BA1 → 03A-real-execution → 阈值冻结 → 断言 / 选型（**唯一**顺序，BA1 与标准 G2 严格区分） |
| **§16.1 / §B.11 G2 权威链（v5 修复）** | **§11 表格 G2 行** | **G2 输入（v5）= accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同；G2 输入不含 07**；**G2 输出（v5）= 授权创建 07，且仅在 07 自身被接受后才执行 08**；权威链 `06 → G2 → 07 → 08`；BA1 与 G2 严格区分（BA1 = benchmark 实际执行授权；G2 = Owner Design / Implementation Gate） |
| §17 R-PRD-15（验证职责 split） | §11 + §5.1 / §5.3 / §8 | benchmark 仅承担技术 identity drift / control claims；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据（**不是** benchmark） |
| **§17 R-PRD-20（v6 顶级叙事彻底拆开 — 移除"三者共同承担"伞形措辞）** | §11 | §1 wedge 第一处 bullet 必须把验证职责彻底拆开为三条独立路径；**不**使用任何"三者共同承担 / 联合验证"伞形措辞 |
| **§17 R-PRD-21（v6 cross-Gate 验收权威分离 — 04A / 04B 各走独立 Gate）** | §11 | 04A 走独立 Pricing Gate（业务验收权威 = 苏策 + orchestrator，**不** = 苏盾）；04B 走独立 Compliance Gate（业务验收权威 = 苏盾 + orchestrator，**不** = 苏账）；cross-input 允许但无专家是另一位专家 Gate 的业务验收权威 |
| **§17 R-PRD-22（v6 G2 权威链 — `06 → G2 → 07 → 08`，G2 输入不含 07）** | §11 表格 G2 行 | G2 输入 = accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同；G2 输出 = 授权创建 07，且仅在 07 自身被接受后才执行 08 |
| **§17 R-PRD-23（v6 BA1 prerequisites 措辞）** | §11 + `owner-decisions-v6.md` §B.11 | 移除"BA1 入口条件（非入口，仅是 BA1 之前必备）"自相否定括号；改为纯 `BA1 prerequisites` 措辞 |
| §17 R-PRD-17 / EVID-020（BA1 命名） | §11 | benchmark 实际执行授权 = BA1（独立于标准 G2） |
| §17 R-PRD-18 / EVID-019（无真实用户照片） | §3.1 + §11 | benchmark 入口**不**要求 OD-37；仅使用 `legal_sample_manifest` 中的法律非用户样本 |

---

## 13. 修复 v3 缺陷的对照表（v4 新增）

| # | v3 缺陷 | v4 修复位置 |
|---|---|---|
| 1 | 类别下限总和行（`策划下限总和 = 23`）暗示类别算术 | §3.2 整行删除；§2.1 文档化 "不公布任何类别下限总计行" |
| 2 | DAG / timebox 自我矛盾：§16.1 / §16.2 写 "03A 入口 = PRD accepted" 与 §16.3 "03A 在 04A / 04B 之后" 共存 | §11 单一权威流水线；本表明确 "04A 入口仅 G1-2=yes；04B 入口仅 G1-3=yes；04A / 04B 输出（而非入口）= 定价细节 / 隐私-保留期-训练用途 / `legal_sample_manifest` / 预算边界" |
| 3 | EVID-001 被绑定到 MIME / 隐私 / 移动端 / 删除 / 分析 / 签名 URL 实现 / 安全要求行 | 由 `prd-v5.md` §5.1 把这些行的 `关联 EVID` 列改为 `PRODUCT_REQUIREMENT` + 真实源合同（无 EVID-001）；v5 §5.1 把 `source-implementation-brief.md §3.x` 占位引用改为精确的 `§3.1` |
| 4 | phase2 路由在 `prd-v3.md` §14 ST-033 把 `/guides/how-to-restore-an-old-family-photo` 标为 `phase2 / P2-gated`，但 `route-contract.csv` 为 `phase2 / P1 / noindex` | `prd-v5.md` §14 ST-033 改为 `phase2 / P1 / noindex`；引入直接 P1 phase-2 index / unique-content 闸门 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE` |
| 5 | 候选优先级 `必跑`（无条件 must-run）与运行资格 gating 列自相矛盾 | §2 把 "评测优先级" 改为 `CONDITIONAL_BASELINE_AFTER_GATE` / `CONDITIONAL_COMPARE_AFTER_GATE` / `OPTIONAL_AFTER_GATE` |
| 6 | FFHQ 仍称 "公开子集" / "公开数据集" 推荐 | §2.1 + §3.1 + §6 全部改为 `dataset candidate, UNKNOWN_PER_ASSET`；不再 "公开子集推荐" |
| 7 | 验证方法语义不清：把 "产品 wedge / 商业效果" 与 "benchmark + Copy Freeze + 合规" 混为一谈 | `prd-v5.md` §1 顶级叙事 split + §4 / §5.5 / §17 显式 split：技术 identity drift / control claims = benchmark；lawful / claim boundary = compliance + Copy Freeze；user demand / willingness-to-pay = 后续私有产品实验 + 定价漏斗证据，**不是** benchmark / copy review / 合规可独立证明 |
| 8 | 探针缺：① 类别总和行；② `03A entry = PRD accepted` 措辞；③ EVID-001 错位；④ phase2 路由状态偏差；⑤ `必跑` 在 v4 候选优先级单元格 | `prd-v4-checks.py` 新增 §a–§g 探针覆盖以上全部，并复用 v3 的 §1–§13 探针 |

---

## 14. Owner 二次确认项（在 BA1 之前仍需 Owner 明确）

| 项 | 当前 | Owner 必须确认后才能推进 |
|---|---|---|
| 是否允许采购 C3 / C4 商用 API key 做对比 | 否 | 是（具体金额 + 时间窗） |
| 是否允许使用 FFHQ 数据集（仅 per-asset triage 后） | `UNKNOWN_PER_ASSET`（逐图 triage） | 是（Owner 复核每张来源 license） |
| 是否同意红队报告对外披露版本号与脚本哈希 | 仅内部 | 否（默认仅内部） |
| 是否接受 "身份保真" 作为可上线文案方向 | 是，但需 §8 门槛通过 | 是 |
| 是否同意模型选型需冻结阈值后再次 Owner 确认 | 是 | 是 |
| CodeFormer 商业许可 | `否`（需 sczhou 显式授权） | 是（否则选型必须排除 CodeFormer） |
| GFPGAN 商业许可 | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | 是（必须 component-level triage 后归档） |
| BA1（benchmark 实际执行授权） | `UNKNOWN_PENDING_OWNER`（仅在 04A + 04B 均 `DONE_ACCEPTED` 后可被请求） | 是（沉默 = 不执行；不授权实现 / 部署 / 支付 / 索引 / 真实用户照片） |
| OD-37（真实用户照片处理） | `否`（未来生产 / 实时数据发布决策，**不**阻塞红队 benchmark 执行） | 是（用于未来生产 / 实时数据发布，与 benchmark 入口无关） |

---

## 15. v4 修复 v3 + v5 修复 v4 缺陷的对照表（v4 / v5 新增；与 §13 区分：本表是 v4 / v5 修复历史的元说明）

> §13 是 "v3 修复 v2 缺陷" 的对照表；§15 包含 v4 修复 v3 的缺陷表 + v5 修复 v4 的缺陷行。

|| # | v3 / v4 残留缺陷 | v4 / v5 修复位置 |
||---|---|---|
|| v4-1 | §1 / §11 / §16 把 benchmark 实际执行授权误称为 "G2" | §11 引入独立 `BA1 Owner Benchmark Execution Authorization`；与标准 G2（Owner Design/Implementation Gate）严格区分；`EVID-020 = REJECTED` |
|| v4-2 | §11 把 OD-37 "真实用户照片处理" 列入 03A-real-execution 入口条件 | §3.1 + §11 删除该要求；benchmark 仅使用 `legal_sample_manifest` 中的法律非用户样本；`EVID-019 = REJECTED` |
|| v4-3 | §11 把 "预算边界" 同时挂在 04A 出口与 04B 出口 | §11 明确：预算 / 支出边界属于 04A 输出；04B 仅输出 `legal_sample_manifest` + 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 |
|| v4-4 | §10 写 `unique_sample_count_min = UNKNOWN_PENDING_DRAFT (hard floor 23)` | §10 显式冻结 `unique_sample_count_min = 23`（实际合同值） |
|| v4-5 | PRD v3 候选矩阵 ST-028 链接 `AC-P2-SCRATCH-CREASE` 与 accepted `route-contract.csv` phase2 / P1（`whole-photo scratch/crease/fade/print`）不一致 | v5 PRD §5.3 / §14 ST-028 把最小必需整图 scratch / crease / fade 上移到 P1（`AC-P1-SCRATCH-CREASE`）；批量 / 高分辨率扩展仍 P2；本 §3.2 + §12 同步 |
|| v4-6 | PRD v3 候选矩阵 ST-033 `/guides/how-to-restore-an-old-family-photo` 链接间接 `AC-P0-CONTRAST-UI` | v5 PRD §14 ST-033 链接 `AC-P1-HOWTO-UNIQUE-CONTENT-GATE`（直接 P1 phase-2 index / unique-content 闸门）；本 §13 同步 |
|| v4-7 | §11 04B 出口写 "资产 / 许可证 / 隐私 / 训练用途边界 + **法律样本清单** + 预算边界"（混淆 04B 与 04A 所有权） | §11 改为：04B 出口 = 数据流 / 隐私 / 安全 / 声明 / 资产 / 许可证 边界 + **`legal_sample_manifest`**；**04B 不拥有 benchmark 预算所有权** |
|| v4-8 | 探针缺：BA1 命名（误用 G2）；OD-37 benchmark 入口；预算所有权归 04B；`unique_sample_count_min` 未冻结；ST-028 / ST-033 链接不一致 | `prd-v5-checks.py` 新增探针覆盖全部，并复用 v4 / v3 探针 |
|| **v5-1** | **§11 把标准 G2 输入写成 "06 + 07"，让 07 在解锁它的 Gate 之前发生** | **§11 表格 G2 行修正：G2 输入（v5）= accepted 06 Design Source / Handoff + frozen upstream PRD / Copy / Pricing / Compliance 合同；G2 输入不含 07；G2 输出（v5）= 授权创建 07，且仅在 07 自身被接受后才执行 08；权威链 `06 → G2 → 07 → 08`；BA1 与 G2 严格区分。详见 `prd-v6.md` §16.1 / §16.2 与 `owner-decisions-v6.md` §B.11；§15 R-PRD-22** |

---

[CONTRACT_FROZEN_THRESHOLDS_PENDING_RED_TEAM_DATA_AND_PIPELINE_ORDER]
