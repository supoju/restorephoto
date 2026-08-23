# Face Photo Restorer — 模型红队 / Benchmark 合同 v1

- project_slug：`face-photo-restorer`
- 阶段：03-prd（不进入实际模型推理；本文件是合同，不含实测结果）
- 角色：苏策 / `suyy-pm`
- 上游依赖：`docs/seo/seo-ia-strategy.md`、`docs/prd/prd-v2.md`、`docs/research/research-evidence-report.md`
- 状态：**合同冻结 + 阈值待数据**。任何缺乏真实测试数据的阈值都标记 `UNKNOWN_PENDING_RED_TEAM_DATA`，不预先编造。
- 不允许：实际调用第三方付费模型 / API、对真实用户照片推理、对第三方模型生成结果做任何商业宣传。
- 取代关系：v0（`docs/prd/model-benchmark-contract-v1-superseded.md`）被 orchestrator 否定；本 v1 修复 §4 协议冲突、§3.2 样本量表述、§6 许可证 fail-closed 语义。
- 检索日期：`2026-08-16`（用于代码引用 / 文档引用）

> 论文摘要与多产品声明均承认 “身份保真” 是持续挑战（`research-evidence-report.md` §4、arXiv 2505.21905）。因此本合同的输出形式是 “评测方法 + 评分维度 + 失败关门规则 + 通过门槛的填写位置”，而不是 “已经选定的模型与分数”。

---

## 1. 范围与目标

### 1.1 目标

1. 在 `face photo restorer` 业务场景下，**统一、可复现地**比较候选模型 / API 在：
   - 身份相似度
   - 清晰度提升与 “合理编造” 边界
   - 多人脸一致性与漏检状态
   - 背景破坏程度
   - 推理时延与单位成本
   - 失败率与重试率
2. 用红队数据决定 PRD 中 “Faithful / Balanced / Creative” 三档强度的具体参数与门槛。
3. 用红队数据决定 P1 能力（逐脸选择、黑白保留 vs 着色、B&W 不着色保证）的开关可上线性。
4. 用红队数据决定 `/guides/does-ai-photo-restoration-change-faces` 与 `/compare/gfpgan-vs-codeformer` 两个 Phase-2 页面是否可以进入 index gate。

### 1.2 不在本合同范围

- 商业定价最终数字（属苏账）。
- 隐私 / 合规最终条款（属苏盾）。
- 真实用户 / 家庭照片的任何处理。
- 任何对第三方模型的最终选择公告；选择公告需要 Owner 二次确认。

---

## 2. 候选模型 / API 名单（评测对象，不是已选）

| ID | 候选 | 来源 / 类型 | 用途 | 评测优先级 | 商业许可证 Triage 必填 |
|---|---|---|---|---|---|
| C1 | GFPGAN | 开源参考实现 | Baseline | 必跑 | 是 |
| C2 | CodeFormer | 开源参考实现 | Baseline | 必跑 | 是 |
| C3 | 当前 SOTA 商用 API #1 | 商用云 API | 待 Owner 同意采购后再接入 | 必跑 | 是 |
| C4 | 当前 SOTA 商用 API #2 | 商用云 API | 待 Owner 同意采购后再接入 | 可选 | 是 |
| C5 | 自研 / 微调 | 自托管 | 仅在 C1–C4 不达标时启用 | 可选 | 是 |

> Owner 实际采购任何 C3 / C4 的 API key 之前，必须由 Owner 显式确认；本 PRD 阶段不调用任何付费 API。

---

## 3. 测试集（合法可用，≥ 23 张**唯一**样本）

### 3.1 数据来源与许可

- 仅使用合法可用图像：CC0 / 公开授权 / 自有 / 明确书面授权。
- 禁止使用真实第三方家庭照片、未成年可识别人脸（除明确书面授权）、公开爬取但未授权的人物肖像。
- 优先来源（候选，须 Owner 二次确认）：
  - FFHQ（flickr-Faces-HQ）公开子集：许可与商业用途边界见 §6（**`UNKNOWN_PER_ASSET`，本 v1 不推荐其作为 “已批准商业样本”**）
  - 自采集的开源老照片合集（需逐图查 license）
  - 内部生成或第三方 CC0 旧照片（pixel-shifted / 模糊化样本）
- 每张样本须记录：`source_url`、`license`、`retrieved_at`、`scope_of_use`、`hash_before_processing`。

### 3.2 覆盖矩阵（≥ 23 张**唯一**样本，类别标签可重叠）

> 修订 v0 错误：v0 把类别最小下限的求和当成 “数学证明 23 张”。本 v1 改为 **最终样本集合按 [唯一图像 ID] 计**，类别最小下限是策划准则，不是数学证明。最小集合 = 各类别下限的最大值（max），且最终清单必须以 [唯一图像 ID] 集合计。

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
| 划痕 / 折痕 / 缺损 | 2 | 与整图修复能力相关 |
| 非人脸 / 检测不到人脸 | 1 | 用于评测拒绝行为 |
| 不同肤色 / 眼镜 / 胡须 / 帽子 | 2 | 评估公平性 |
| **最小集合 (max of category minima)** | **23** | 实际建议 25，最终按 [唯一图像 ID] 集合计 |

> 数量 23+ 是为了避免单类样本量不足导致红队结论偏差；Owner 可在 G2 后追加样本量。**最终清单必须导出为 `benchmark-test-set-v1.csv`，列为唯一图像 ID 集合。**

### 3.3 配套参考

- 对 “单人正脸 / 单人侧脸 / 多人合照” 中每个有授权的主体，尽量收集 **同人高清参考照**（用于身份相似度参考）；若不存在，则该样本仅用于其他维度评分，不参与身份相似度门槛。

---

## 4. 统一设置（可比性，修复 v0 协议冲突）

### 4.1 输入

- 输入分辨率统一到模型推荐上限或 1024×1024（取较大者）；保留原图作为对照。
- 编码格式：JPG q=95 与 PNG（无损）双格式；测试时仅评测一种，固定不变。
- 单张尺寸上限：与生产 PRD P0 一致（待 Owner 确认）。

### 4.2 输出

- 输出分辨率：模型原生输出；若 ≥ 4K 且原图 < 4K，则同时输出 “原图分辨率 + 模型原生分辨率”。
- 文件格式：PNG（无损）用于评分，JPG 用于下载场景。
- 不加水印、不带模型 / 第三方品牌标识。

### 4.3 参数

- 每候选模型使用其官方推荐参数（Faithful 档）；Balanced / Creative 两档在 P1 阶段冻结参数表。

### 4.4 统一评测协议（修复 v0 §4.3 vs §5.8 冲突）

v0 同时声明 “每张照片同一候选模型只跑一次” 与 “每张样本跑 3 次”，二者自相矛盾。v1 改为 **两个 dials 分离**：

```text
QUALITY_RUN      = 每张照片每个候选模型跑 1 次，使用固定 random seed（修复 v0 “随机种子污染” 担忧）
                   → 5.1 身份相似度 / 5.2 清晰度 / 5.3 幻觉 / 5.4 多人脸 / 5.5 背景 / 5.6 时延（best-of-1） / 5.7 成本 / 5.9 公平性

RELIABILITY_RUN  = 每张照片每个候选模型跑 3 次，使用不同 / 不固定 seed（每次重新初始化推理设置）
                   → 5.6 时延（P50 / P95） / 5.8 失败与重试 (transient / permanent)
                   → 5.1 / 5.2 / 5.3 / 5.4 / 5.5 报告 (median, IQR, max-min) 仅作为摘要，不替代 QUALITY_RUN 作为主比较
```

- QUALITY_RUN 是 **主比较**：决定 §8 通过门槛。
- RELIABILITY_RUN 是 **稳定性 / 失败率** 摘要：用于 §5.8 / §5.6 P95。
- 任何后续对外报告必须明确指标取自哪一组；不允许把两组数字混着报。

---

## 5. 评分维度与口径

每个评分维度都给出 **计算方法、采样规则、记录字段、初步建议门槛**。所有初步门槛标 `UNKNOWN_PENDING_RED_TEAM_DATA` —— 真正的数字必须由实测分布冻结。

### 5.1 身份相似度（Identity Similarity）

- 方法：使用现有人脸识别模型提取 embedding，计算修复前 / 修复后与同人高清参考的余弦相似度。
- 字段：`cosine_before`、`cosine_after`、`delta_cosine`、`reference_present (bool)`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 建议门槛：`UNKNOWN_PENDING_RED_TEAM_DATA`；但 **默认方向**：Faithful 档 Δ 不显著恶化；Balanced / Creative 档可允许 Δ 小幅下降但必须 ≥ Identity floor。

### 5.2 清晰度提升（Sharpness / Perceptual Quality）

- 方法：MUSIQ / MANIQA / NIQE 等无参考质量指标 + LPIPS（修复前 vs 修复后）。
- 字段：`niqe_before/after`、`lpips_original_to_result`、`musiq_score`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 建议门槛：`UNKNOWN_PENDING_RED_TEAM_DATA`。

### 5.3 合理编造 / 幻觉（Hallucination）

- 方法：人评 + 面部细节异常检测（左右眼、左右眉、左右瞳孔对称性；毛孔 / 虹膜纹理是否 “突然清晰”）。
- 字段：`symmetry_score`、`detail_jump_score`、`human_review_label (none / mild / severe)`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：Faithful 档 `human_review_label == severe` 占比 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → Faithful 档不通过。
- 营销 / 文案影响：Faithful 档必须通过此项；Balanced / Creative 档若不通过，UI 必须显示 “AI may add plausible details not in the original” 提示。

### 5.4 多人脸一致性（Multi-face Consistency）

- 方法：每张人脸单独跑 5.1 + 5.2；记录是否漏检（`faces_detected_before vs after`）。
- 字段：每脸的 `cosine_after`、`hallucination_label`、`missing_face_flag`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：≥ 1 个 `missing_face_flag == true` 且 `total_faces_after < total_faces_before` → 该样本失败；多人合照失败率 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → 模型不通过。

### 5.5 背景破坏（Background Preservation）

- 方法：人脸 mask 之外区域的 SSIM / LPIPS；定性人评（发丝边缘、衣物纹理、纸张噪点是否被错误 “修复”）。
- 字段：`background_ssim`、`background_lpips`、`human_review_label`。
- 采样：取 QUALITY_RUN 的 1 次运行。
- 触发条件：Faithful 档 `human_review_label == severe` 占比 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → Faithful 档不通过。

### 5.6 时延（Latency）

- 字段：`p50_seconds`、`p95_seconds`、`timeout_seconds`。
- 采样：取 **RELIABILITY_RUN** 的 3 次重复（决定 P50 / P95）。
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
- 触发条件：任一分组 Δ 与总体均值差距 ≥ `UNKNOWN_PENDING_RED_TEAM_DATA` → 必须在 `/about` 或 `llms.txt` 标注限制并避免做 “always works on all faces” 类宣传。

---

## 6. 商业许可证 Triage（License Triage Matrix，修复 v0 错误）

> 检索日期：`2026-08-16`。引用 URL 仅为参考，最终核实由 Owner + 苏盾在 G1 / G2 之间完成。本节文字不是法律意见。

| 候选 | License | 商业用途 | 训练 / 微调 | 备注 |
|---|---|---|---|---|
| GFPGAN | 仓库 LICENSE：Apache-2.0（旧版本）；见 `https://github.com/TencentARC/GFPGAN` (LICENSE + README + 依赖) | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | 限制 | 官方 README 提示代码使用 InsightFace / facexlib 等第三方依赖；权重许可证与训练数据许可证需另做 component-level triage。**禁止**在 PRD / IA 阶段就将 GFPGAN 标注为 `commercial_use = 是` |
| CodeFormer | 见 `https://github.com/sczhou/CodeFormer`（LICENSE） | **否**（官方 LICENSE 明示 “non-commercial use only; commercial use requires contacting contributors”） | 限制 | **禁止**把 CodeFormer 标记为 `commercial_use = 是`，除非 Owner 拿到 sczhou 显式书面授权并归档 |
| FFHQ | `https://github.com/NVlabs/ffhq-dataset`（LICENSE） | `UNKNOWN_PER_ASSET` | 限制 | 逐图记录 `source_url` / `license` / `scope_of_use` / `retrieved_at` / `hash_before_processing`；本 v1 不推荐其作为 “已批准商业样本” |
| C3 商用 API #1 | 服务条款 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | 否 | 仅在 Owner 确认后接入 |
| C4 商用 API #2 | 服务条款 | `UNKNOWN_PENDING_OWNER_TOS_REVIEW` | 否 | 仅在 Owner 确认后接入 |
| C5 自研 / 微调 | 自托管 | `UNKNOWN_PENDING_OWNER` | 限制 | 仅在 C1–C4 不达标时启用 |

任何 “no commercial use” 或禁止再分发的模型 / API 不得进入生产；任何边界情形须 Owner 在 G2 显式确认。

---

## 7. 失败关门（Fail-Closed）规则

| 触发 | UI 行为 | 后端行为 | 文案 |
|---|---|---|---|
| `no_face_detected` | 友好提示，引导换图 | 不入队；`rejected` 状态 | “We couldn't find a clear face in this photo. Try a closer crop.” |
| `multi_face_partial`（检测到但漏检其中之一） | 提示用户标记预期人数 | 不强制返回；如返回必须标记 `missing_face_warning: true` | “We detected N faces but M may be unclear.” |
| 严重模糊 / 严重缺损 | 提示尝试更强模型或人工修复 | `rejected` 或在结果图打 `low_confidence` 角标 | “This photo may be too damaged for AI restoration.” |
| 模型推理失败 / 超时 | 进入重试队列；最多 1 次；最终失败显式状态 | 不扣费（按 §6.2 状态机） | “Restoration didn't complete. No charge applied.” |
| 同人高清参考缺失 | 不参与身份相似度门槛 | 评分仍记录，但不得用于 Faithful 默认 | UI 不暗示 “identity preserved” |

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

> 任何一行 `通过 = 否`，该模型不能作为默认档；可以在 `/compare/gfpgan-vs-codeformer` 与 `/guides/does-ai-photo-restoration-change-faces` 中以 “可选项 + 标注限制” 出现，但不得隐藏限制。

---

## 9. 报告与证据（不进入 SEO 索引）

红队报告输出到 `docs/research/benchmark-report-v1.md`，结构：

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

## 10. 阈值填写位置（占位）

下列阈值将在红队实测后由苏策在 `docs/prd/model-benchmark-contract-v1.md`（本文）追加 “§11 Threshold Freeze” 节并提交 Owner 二次确认。本合同不预先填值。

```text
[Threshold table — to be frozen after red-team data]
|- identity_similarity_faithful_floor        = UNKNOWN_PENDING_RED_TEAM_DATA
|- hallucination_severe_rate_faithful_max    = UNKNOWN_PENDING_RED_TEAM_DATA
|- multi_face_failure_rate_faithful_max      = UNKNOWN_PENDING_RED_TEAM_DATA
|- background_severe_rate_faithful_max       = UNKNOWN_PENDING_RED_TEAM_DATA
|- p95_latency_seconds_max                   = UNKNOWN_PENDING_RED_TEAM_DATA
|- permanent_failure_rate_max                = UNKNOWN_PENDING_RED_TEAM_DATA
|- fairness_subgroup_delta_max               = UNKNOWN_PENDING_RED_TEAM_DATA
|- unique_sample_count                       = UNKNOWN_PENDING_DRAFT (must be ≥ 23)
```

---

## 11. 与 PRD v2 的追溯

| PRD 条款 | 本合同条款 | 说明 |
|---|---|---|
| §1 身份保真原则 | §5.1、§5.3、§8 | 默认档 Faithful 必须通过身份相似度与幻觉门槛 |
| §5.1 P0 处理默认 Faithful | §8 | 通过后允许上线 |
| §5.3 P1 三档强度 | §2、§5、§8 | 红队数据冻结三档 |
| §5.3 多人脸逐脸选择 | §5.4 | 红队数据支持后才允许 UI 暴露 |
| §5.3 黑白保留 / 着色开关 | §3.2、§5 | 由黑白样本驱动 |
| §6.2 失败状态机 | §7 | 与状态机一致 |
| §11 模型最终决策 | §10 | 阈值冻结后才决定 |
| §12 许可证 fail-closed | §6 | CodeFormer = 否，GFPGAN = UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE，FFHQ = UNKNOWN_PER_ASSET |
| §16.3 强制顺序 | §10 | 阈值冻结 → 断言 → 模型选型 |

---

## 12. Owner 二次确认项（在 G2 之前仍需 Owner 明确）

| 项 | 当前 | Owner 必须确认后才能推进 |
|---|---|---|
| 是否允许采购 C3 / C4 商用 API key 做对比 | 否 | 是（具体金额 + 时间窗） |
| 是否允许使用 FFHQ 公开子集 | `UNKNOWN_PER_ASSET`（逐图 triage） | 是（Owner 复核每张来源 license） |
| 是否同意红队报告对外披露版本号与脚本哈希 | 仅内部 | 否（默认仅内部） |
| 是否接受 “身份保真” 作为可上线文案方向 | 是，但需 §8 门槛通过 | 是 |
| 是否同意模型选型需冻结阈值后再次 Owner 确认 | 是 | 是 |
| CodeFormer 商业许可 | `否`（需 sczhou 显式授权） | 是（否则选型必须排除 CodeFormer） |
| GFPGAN 商业许可 | `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE` | 是（必须 component-level triage 后归档） |

---

[CONTRACT_FROZEN_THRESHOLDS_PENDING_RED_TEAM_DATA]
