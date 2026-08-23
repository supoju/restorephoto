# FPR-03R PRD v2 交付 → Owner G1 交接（WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE）

- project_slug：`face-photo-restorer`
- 阶段：03-prd → G1（v2 候选）
- from：苏策 / `suyy-pm`
- to：hunter / Owner（PRD 确认）
- 状态：`WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE`
- last_updated：2026-08-16
- 取代关系：v1 handoff（`docs/prd/handoff-to-owner-g1-v1-superseded.md`）被 orchestrator 否定；本 v2 修复 v1 候选的 14 项缺陷（详细差异见 `prd-v2-validation-report.md`）。

---

## 1. 状态

| 阶段 | 状态 | 备注 |
|---|---|---|
| 03-prd | `DONE_DRAFT_CANDIDATE` | 已交付七份产物（v2 候选），等待独立 orchestrator 语义 Gate → Owner G1 |
| G1 Owner PRD | `WAITING_DEPENDENCY` | 见 `docs/prd/owner-decisions-v2.md` 共 38 项 OD-* + 6 项 LID-* + 4 项 DA-* + 5 项 DD-* |

---

## 2. 本次交付产物（全部位于 `docs/prd/`）

| 文件 | 角色 | 状态 | 取代 |
|---|---|---|---|
| `prd-v2.md` | 中文自包含可开发 PRD v2 | 候选 v2，等待 G1 | `prd-v1-superseded.md` |
| `model-benchmark-contract-v1.md` | 模型红队 / benchmark 合同 v1 | 合同冻结；阈值待红队数据 | `model-benchmark-contract-v1-superseded.md` |
| `acceptance-matrix-v2.csv` | P0 / P1 / P2 / NOT-DO 验收矩阵 v2 | 56 行；新增许可证状态列 | `acceptance-matrix-v1-superseded.csv` |
| `traceability-matrix-v2.csv` | PRD ↔ benchmark ↔ 路由 ↔ 关键词追溯 v2 | 41 行；新增许可证状态列 | `traceability-matrix-v1-superseded.csv` |
| `owner-decisions-v2.md` | Owner 待决策清单 v2 | 38 + 6 + 4 + 5 项 | `owner-decisions-v1-superseded.md` |
| `handoff-to-owner-g1-v2.md` | 本文件 | 提交 | `handoff-to-owner-g1-v1-superseded.md` |
| `prd-v2-validation-report.md` | v2 验证报告 | 提交 | — |

> v1 审计 artifact 全部保留在 `*-v1-superseded.*` 中，**不被删除**；v2 取代关系显式记录。

---

## 3. 关键判断（基于已接受证据）

1. **单核心工具站**：第一阶段只 `/` 一个 indexable Do 页，承接 `face photo restorer` 主词 + 五个 frozen 二级词；其余 Do 近义词按 `route-contract.csv` forbidden / thin-shell 规则禁止创建独立页（详见 PRD v2 §2.1、`seo-ia-strategy.md` §2.1）。
2. **身份保真是产品原则 + 质量门槛，不在 Copy Freeze 前当成已证明效果**：所有 `identity preserving` / `high fidelity` 类词必须配 “designed to prioritize / AI may add plausible details not in the original” 安全帽（PRD v2 §4.1、§5.5、`handoff-to-suyy-pm.md` §4）。证据状态：`EVID-015` = `HYPOTHESIS`。
3. **首页 `/` 不是无阻塞**：必须满足 8 项前置条件（`prd-v2.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT）才能上线。
4. **P0 失败关门 + KJF 状态机**：免费低分辨率预览 → 高清下载付费；状态机含 9 个状态 + 扣费 / 返还规则形状（具体扣费数字由苏账冻结，PRD v2 §6）。
5. **NOT-DO 明确**：法证级还原、换脸、虚构头像、综合 PS、首期程序化同义 Do 页、未证营销强度用语、未证聚合评分 / 价格 / 评论数、首期强制月订阅（PRD v2 §5.5 + §12 NOT-DO 表）。
6. **Phase-2 页面继续 noindex 直到闸门通过**：6 个页壳全部维持 `no-until-capability-ships` / `no-until-evidence`（PRD v2 §14 ST-028..ST-033 + `route-contract.csv` + `seo-ia-strategy.md` §5.2）。
7. **数字经济（单价 / pack / LTV / 留存）全部 `REJECTED`**：v1 候选中的 `1–10 USD` / `social sharing` / `bulk pack willingness` / `high LTV` 全部删除；任何数字由苏账 04A 测算（`prd-v2.md` §3 EVID-006..009）。
8. **商业许可证 fail-closed**：
   - CodeFormer 商业可用 = **否**（仓库 LICENSE：non-commercial use only）
   - GFPGAN 商业可用 = `UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE`
   - FFHQ = `UNKNOWN_PER_ASSET`（v1 推荐错误，本 v2 明确不推荐作为 “已批准商业样本”）
9. **任何模型 / API 实际调用、所有付费动作、所有真实用户数据、所有公开 / 部署动作都由 Owner 显式布尔放行**（PRD v2 §11、`owner-decisions-v2.md` §G）。

---

## 4. 修复 v1 候选的 14 项缺陷（详细证据见 `prd-v2-validation-report.md`）

| # | 缺陷 | v2 修复位置 |
|---|---|---|
| 1 | 缺失 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` 显式结构 | `prd-v2.md` §14、§21、§22、§23 + `validate_prd.py` PASS |
| 2 | 缺证据状态账本 | `prd-v2.md` §3（17 项 EVID-001..017） |
| 3 | 未证 ICP / 商业假设 | `prd-v2.md` §3 EVID-006..009 全部 `REJECTED`；§11 全部 `UNKNOWN_PENDING_*` |
| 4 | 缺竞品最小竞争表 | `prd-v2.md` §13 |
| 5 | 缺自包含页面 / 屏幕 / 状态矩阵 | `prd-v2.md` §14（ST-001..ST-040） |
| 6 | 缺 `visual_style_brief` | `prd-v2.md` §15 |
| 7 | 缺里程碑 timebox + 范围切除 | `prd-v2.md` §16 |
| 8 | 首页 `/` 阻塞写 “无” | `prd-v2.md` §2.2 PREREQUISITES_BEFORE_RELEASE_OF_ROOT |
| 9 | CodeFormer / GFPGAN / FFHQ 许可证 fail-closed | `prd-v2.md` §12 + `model-benchmark-contract-v1.md` §6 + `owner-decisions-v2.md` §E.1 |
| 10 | benchmark §4 vs §5.8 协议冲突 | `model-benchmark-contract-v1.md` §4.4 QUALITY_RUN + RELIABILITY_RUN 分离 |
| 11 | “≥ 23 张” 类别最小下限 = 23 张的数学证明 | `model-benchmark-contract-v1.md` §3.2 改为 “23 类别下限的最大值 + 唯一图像 ID 集合计” |
| 12 | 缺验证报告 | `prd-v2-validation-report.md` |
| 13 | 授权边界未冻结 | `prd-v2.md` §11 / §16.5 + `owner-decisions-v2.md` §G |
| 14 | 未禁止自动启动定价 / 合规 | `prd-v2.md` §20 不授权范围 + `owner-decisions-v2.md` §G.1 DA-01..04 |

---

## 5. 风险与不确定性（已写入 PRD v2 §17）

- 首要产品风险：身份漂移（PRD v2 R-PRD-01），由 `model-benchmark-contract-v1.md` §5.1 / §5.3 + 默认 Faithful 档门槛缓解。
- 首要 SEO 风险：同义 Do 页蚕食（PRD v2 R-PRD-05），由 `route-contract.csv` + `keyword-page-map.csv` + forbidden 规则 + QA 端到端检查缓解。
- 首要合规风险：隐私 / 训练用途漂移（PRD v2 R-PRD-03 / R-PRD-08），由苏盾 Compliance Gate + `/privacy` 硬规则 + Owner 二次确认闸门缓解。
- 首要商业风险：免费预览成本失控（PRD v2 R-PRD-04），由苏账测算 + rate-limit + 水印缓解。
- 首要许可风险：CodeFormer / GFPGAN / FFHQ 误标 commercial use（PRD v2 R-PRD-12），由 `model-benchmark-contract-v1.md` §6 + `owner-decisions-v2.md` §E.1 LID-01..06 缓解。
- 暂未知（仍标 `UNKNOWN`，不得补造）：Google US Top 10、各查询 Volume/KD/CPC、竞品真实输出质量、竞品“免登录”是否能完成高清下载、商业模型 / API 商业可用最终授权。

---

## 6. 与上游 SEO/IA Gate 的一致性（已机器核验，2026-08-16）

| 文件 | 期望 SHA-256 | 实际 SHA-256 | 结果 |
|---|---|---|---|
| `seo-ia-strategy.md` | `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3` | 一致 | 通过 |
| `route-contract.csv` | `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669` | 一致 | 通过 |
| `keyword-page-map.csv` | `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6` | 一致 | 通过 |
| `brand-domain-candidate-ledger.md` | `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6` | 一致 | 通过 |
| `handoff-to-suyy-pm.md` | `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff` | 一致 | 通过 |

> PRD v2 不重写上述任何 SEO/IA 决策；所有 indexable 页面与 forbidden 路由均与 `route-contract.csv` 对齐。

---

## 7. 下游启动摘要

### 7.1 G1 通过后并行启动

| 阶段 | 角色 | 依赖 | 启动条件 |
|---|---|---|---|
| 04A 定价 | 苏账 / `suyy-qa` | G1 | Owner 在 `owner-decisions-v2.md` §C 给出成本 / 价格输入或放行苏账测算（不接受 PRD 阶段的数字假设） |
| 04B 合规 | 苏盾 / `suyy-devops` | G1 | Owner 在 `owner-decisions-v2.md` §B 给出保留期 / 训练用途 / NSFW 决策 |

### 7.2 必须等待 04A / 04B 的下游

| 阶段 | 角色 | 阻塞 |
|---|---|---|
| 05 Copy Freeze | 苏笔 / `suyy-ui` | 04A 定价 + 04B 合规 + PRD v2（已交付） |
| 06 Design Source | 苏设计 / `suyy-design` | 05 Copy Freeze + PRD v2 §15 视觉 brief |
| 07 API / Data Contract | 后端 / `suyy-back` | G2 Owner 实现授权 + 04A/04B + PRD v2 |
| 08 前端 / 后端实现 | `suyy-front` + `suyy-back` | G2 + 05 + 06 + 07 |

### 7.3 任何 Owner 显式布尔未到前禁止的动作（强制清单）

- 域名购买、RDAP、注册商绑定（OD-01 / OD-02 / OD-04）
- DNS 解析、生产部署、Cloudflare Pages / Workers / R2 / D1 / Queues 实际写入（OD-18 + OD-33）
- 真实支付服务启用（OD-15 / OD-34）
- 真实用户照片 / 家族照片处理（OD-37）
- 模型 / API 实际推理调用（OD-23）
- GSC / Bing Webmaster / Analytics 接入（OD-20 + OD-35）
- 邮件 / 社媒 / 外链 / 投稿等公开发布（OD-36）
- 单价 / LTV / 留存数字出现（DA-01..04）
- 把 CodeFormer / GFPGAN / FFHQ 错误标记为商业可用（LID-01..03）

---

## 8. G1 决策建议最小集合

如果 Owner 想要走 “最小反馈路径”，请至少给出以下布尔（其余 `owner-decisions-v2.md` 项可后补）：

```text
OD-01 品牌 / OD-02 主域名:           [确认 / 暂缓 / 拒绝]
OD-06 上传图片保留期:                 [24h / 48h / 72h / 暂缓]
OD-07 生成图片保留期:                 [下载后 24h / 7d / 暂缓]
OD-08 训练用途:                       [不训练 / 暂缓]
OD-12 预览分辨率:                     [1024px / 1280px / 暂缓]
OD-13 预览次数 / 时段:                [1/24h / 3/24h / 暂缓]
OD-25 Faithful 安全帽文案:             [同意 / 修改 / 暂缓]
OD-33 G3 之后部署:                    [不授权 / 仅 staging / 暂缓]
OD-34 真实支付:                       [不授权 / 暂缓]
LID-01 CodeFormer 商业许可:            [接受 否 / 拿到 sczhou 授权]
LID-02 GFPGAN 商业许可:               [接受 UNKNOWN_PENDING_TRIAGE / 完成后归档]
LID-03 FFHQ 商业用途:                 [接受 UNKNOWN_PER_ASSET / 逐图归档]
```

未收到 G1 之前，本任务保持 `WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE`，不进入 04A / 04B。

---

## 9. 大内总管 / 独立 orchestrator 复核建议

请复核：

1. **结构**：v2 PRD 通过 `validate_prd.py`（exit 0）；显式包含 `首页 IA` / `SEO 页面矩阵` / `交付物` / `验收清单` / `下游交接` / `NOT-DO`（§21、§22、§23、§5.5）。
2. **语义**：证据状态账本 §3 严格区分 `FACT` / `HYPOTHESIS` / `UNKNOWN` / `REJECTED`；任何单价 / LTV 数字均 `REJECTED`。
3. **竞品最小竞争表**：§13 13 行覆盖 must-match / outperform / intentionally-not-match；任一行可直接对应到 `acceptance-matrix-v2.csv`。
4. **页面 / 屏幕 / 状态矩阵**：§14 ST-001..ST-040 不依赖 CSV 即可读。
5. **视觉风格 brief**：§15 9 节，原则 + 语气 + 层级 + 信任 + Before/After + 移动端 + 错误 / 低置信度 + a11y + 禁止 pattern。
6. **里程碑**：§16 timebox + 入口 / 出口 + 范围切除 + 强制顺序（benchmark 阈值 → 断言 → 模型选型）。
7. **首页路由阻塞**：§2.2 不再写 “无”，列举 8 项前置条件。
8. **许可证 fail-closed**：§12 CodeFormer = 否；GFPGAN = UNKNOWN_PENDING_FULL_DEPENDENCY_AND_WEIGHT_TRIAGE；FFHQ = UNKNOWN_PER_ASSET。
9. **benchmark 协议**：§4.4 QUALITY_RUN + RELIABILITY_RUN 分离；§3.2 类别最小下限 = 23，**不**作为 23 张数学证明。
10. **授权边界**：§11 / §16.5 / §G.1 全部 Owner 显式布尔；DA-01 / DA-03 明确禁止 “沉默 = 默认推进” / 数字出现。

---

[WAITING_OWNER_PRD_CONFIRMATION_CANDIDATE]
