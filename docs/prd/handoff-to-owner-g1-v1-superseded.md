# FPR-03 PRD 交付 → Owner G1 交接（WAITING_OWNER_PRD_CONFIRMATION）

- project_slug：`face-photo-restorer`
- 阶段：03-prd → G1
- from：苏策 / `suyy-pm`
- to：hunter / Owner（PRD 确认）
- 状态：`WAITING_OWNER_PRD_CONFIRMATION`
- last_updated：2026-08-16

---

## 1. 状态

| 阶段 | 状态 | 备注 |
|---|---|---|
| 03-prd | `DONE_DRAFT` | 已交付六份产物，等待 Owner G1 |
| G1 Owner PRD | `WAITING_DEPENDENCY` | 见 `docs/prd/owner-decisions.md` 共 38 项 |

---

## 2. 本次交付产物（全部位于 `docs/prd/`）

| 文件 | 角色 | 状态 |
|---|---|---|
| `prd-v1.md` | 中文自包含可开发 PRD | 冻结 v1，等待 G1 |
| `model-benchmark-contract.md` | 模型红队 / benchmark 合同 | 合同冻结；阈值待红队数据 |
| `acceptance-matrix.csv` | P0 / P1 / P2 / NOT-DO 验收矩阵 | 38 行 |
| `traceability-matrix.csv` | PRD ↔ benchmark ↔ 路由 ↔ 关键词追溯 | 30 行 |
| `owner-decisions.md` | Owner 待决策清单 | 38 项 OD-* |
| `handoff-to-owner-g1.md` | 本文件 | 提交 |

---

## 3. 关键判断（基于已接受证据）

1. **单核心工具站**：第一阶段只 `/` 一个 indexable Do 页，承接 `face photo restorer` 主词 + 五个 frozen 二级词；其余 Do 近义词按 `route-contract.csv` forbidden / thin-shell 规则禁止创建独立页（详见 PRD §2、`seo-ia-strategy.md` §2.1）。
2. **身份保真是产品原则 + 质量门槛，不在 Copy Freeze 前当成已证明效果**：所有 `identity preserving` / `high fidelity` 类词必须配 “designed to prioritize / AI may add plausible details not in the original” 安全帽（PRD §4.1、§5.5、`handoff-to-suyy-pm.md` §4）。
3. **P0 失败关门 + KJF 状态机**：免费低分辨率预览 → 高清下载付费；状态机含 9 个状态 + 扣费 / 返还规则形状（具体扣费数字由苏账冻结，PRD §6）。
4. **NOT-DO 明确**：法证级还原、换脸、虚构头像、综合 PS、首期程序化同义 Do 页、未证营销强度用语、未证聚合评分 / 价格 / 评论数、首期强制月订阅（PRD §5.5）。
5. **Phase-2 页面继续 noindex 直到闸门通过**：`/old-photo-restorer`、`/group-photo-face-restoration`、`/black-and-white-photo-restoration`、`/compare/gfpgan-vs-codeformer`、`/guides/does-ai-photo-restoration-change-faces`、`/guides/how-to-restore-an-old-family-photo` 全部维持 `no-until-capability-ships` / `no-until-evidence`（PRD §14 + `route-contract.csv` + `seo-ia-strategy.md` §5.2）。
6. **任何模型 / API 实际调用、所有付费动作、所有真实用户数据、所有公开 / 部署动作都由 Owner 显式布尔放行**（PRD §11、`owner-decisions.md` §G）。

---

## 4. 风险与不确定性（已写入 PRD §12）

- 首要产品风险：身份漂移（PRD R-PRD-01），由 `model-benchmark-contract.md` §5.1 / §5.3 + 默认 Faithful 档门槛缓解。
- 首要 SEO 风险：同义 Do 页蚕食（PRD R-PRD-05），由 `route-contract.csv` + `keyword-page-map.csv` + forbidden 规则 + QA 端到端检查缓解。
- 首要合规风险：隐私 / 训练用途漂移（PRD R-PRD-03 / R-PRD-08），由苏盾 Compliance Gate + `/privacy` 硬规则 + Owner 二次确认闸门缓解。
- 首要商业风险：免费预览成本失控（PRD R-PRD-04），由苏账测算 + rate-limit + 水印缓解。
- 暂未知（仍标 `UNKNOWN`，不得补造）：Google US Top 10、各查询 Volume/KD/CPC、竞品真实输出质量、竞品“免登录”是否能完成高清下载。

---

## 5. 与上游 SEO/IA Gate 的一致性（已机器核验）

| 文件 | 期望 SHA-256 | 实际 SHA-256 | 结果 |
|---|---|---|---|
| `seo-ia-strategy.md` | `8c0eb08f2746bbb5b90e316742005125dbd2515bcd8aa165230e0b557fa73fb3` | 一致 | 通过 |
| `route-contract.csv` | `1fe936ae99ce60a5274781d1b423f0143116ce9f6da4e66b8e6b5ef20bdd0669` | 一致 | 通过 |
| `keyword-page-map.csv` | `b2587b39213c8b70089dfac9c82731b838be2290ea65e2b44c31ff5b6cf529a6` | 一致 | 通过 |
| `brand-domain-candidate-ledger.md` | `41ad6b5642676a1c03da00a03914878218b391f80d974c1896926efdb8da18b6` | 一致 | 通过 |
| `handoff-to-suyy-pm.md` | `f151ca004abc504d82cb916261619ebaeeed9beb7cc340a012ab62659f4917ff` | 一致 | 通过 |

> PRD 不重写上述任何 SEO/IA 决策；所有 indexable 页面与 forbidden 路由均与 `route-contract.csv` 对齐。

---

## 6. 下游启动摘要

### 6.1 G1 通过后并行启动

| 阶段 | 角色 | 依赖 | 启动条件 |
|---|---|---|---|
| 04A 定价 | 苏账 / `suyy-qa` | G1 | Owner 在 `owner-decisions.md` §C 给出成本 / 价格输入或放行苏账测算 |
| 04B 合规 | 苏盾 / `suyy-devops` | G1 | Owner 在 `owner-decisions.md` §B 给出保留期 / 训练用途 / NSFW 决策 |

### 6.2 必须等待 04A / 04B 的下游

| 阶段 | 角色 | 阻塞 |
|---|---|---|
| 05 Copy Freeze | 苏笔 / `suyy-ui` | 04A 定价 + 04B 合规 + PRD v1（已交付） |
| 06 Design Source | 苏设计 / `suyy-design` | 05 Copy Freeze |
| 07 API / Data Contract | 后端 / `suyy-back` | G2 Owner 实现授权 + 04A/04B + PRD v1 |
| 08 前端 / 后端实现 | `suyy-front` + `suyy-back` | G2 + 05 + 06 + 07 |

### 6.3 任何 Owner 显式布尔未到前禁止的动作（强制清单）

- 域名购买、RDAP、注册商绑定（OD-01 / OD-02 / OD-04）
- DNS 解析、生产部署、Cloudflare Pages / Workers / R2 / D1 / Queues 实际写入（OD-18 + OD-33）
- 真实支付服务启用（OD-15 / OD-34）
- 真实用户照片 / 家族照片处理（OD-37）
- 模型 / API 实际推理调用（OD-23）
- GSC / Bing Webmaster / Analytics 接入（OD-20 + OD-35）
- 邮件 / 社媒 / 外链 / 投稿等公开发布（OD-36）

---

## 7. G1 决策建议最小集合

如果 Owner 想要走“最小反馈路径”，请至少给出以下布尔（其余 `owner-decisions.md` 项可后补）：

```text
OD-01 品牌 / OD-02 主域名：           [确认 / 暂缓 / 拒绝]
OD-06 上传图片保留期：                 [24h / 48h / 72h / 暂缓]
OD-07 生成图片保留期：                 [下载后 24h / 7d / 暂缓]
OD-08 训练用途：                       [不训练 / 暂缓]
OD-12 预览分辨率：                     [1024px / 1280px / 暂缓]
OD-13 预览次数 / 时段：                [1/24h / 3/24h / 暂缓]
OD-25 Faithful 安全帽文案：             [同意 / 修改 / 暂缓]
OD-33 G3 之后部署：                    [不授权 / 仅 staging / 暂缓]
OD-34 真实支付：                       [不授权 / 暂缓]
```

未收到 G1 之前，本任务保持 `WAITING_OWNER_PRD_CONFIRMATION`，不进入 04A / 04B。

---

## 8. 大内总管复核建议

请复核：

1. `prd-v1.md` 是否真的可开发（不是关键词说明）。
2. `model-benchmark-contract.md` 是否冻结了评测方法 + 评分维度 + 阈值填写位置，没有编造分数。
3. `acceptance-matrix.csv` 是否覆盖 P0 / P1 / P2 / NOT-DO + 风险。
4. `traceability-matrix.csv` 是否与 `route-contract.csv` + `keyword-page-map.csv` 完全一致。
5. `owner-decisions.md` 是否所有 Owner-only 动作都明确为 `[待确认]`。

如通过，进入 G1；如有 P0 返修，按 `acceptance-matrix.csv` 中 `pending-*` 状态行处理。

---

[WAITING_OWNER_PRD_CONFIRMATION]