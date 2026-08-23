# Owner PRD 最终编辑收口（续跑，不扩写）

当前 `docs/prd/prd-owner-review.md` 已接近可用，但上一个二次返修任务因 iteration budget 用尽而 BLOCKED。请只做最终编辑收口，不重建、不扩写、不启动下游。

## 硬目标
- 原地编辑 `docs/prd/prd-owner-review.md`。
- 最终 **≤480 行、≤45,000 bytes**。
- 保留 6 组 Owner 反馈、ICP/JTBD/旅程、P0/P1/P2/NOT-DO、NFR、视觉 brief、风险、里程碑、验收、下游合同。
- 机器资源 `/robots.txt` `/sitemap.xml` `/llms.txt` 只能是 `N/A（非HTML）/ HTTP 200`，绝不能 noindex。
- 正文中禁止出现版本沿革/保留/修改信息。

## 直接删减方案（不要犹豫）
1. §3 证据账本：从约 30 行压成最多 8 行，只保留当前必要事实/假设/未知；删除 GFPGAN/FFHQ 与全部历史错误项，商业许可只保留 fal CodeFormer 当前风险并移到 §10。
2. §14 风险：保持 10–14 项，但每项一行简短表格，不写长段。
3. §16 里程碑：压成一张 8–10 行表；合并说明，不重复 BA1/G2 语义。
4. §17 竞品最小表：压成 6–8 行，仅保留 must-match 3项、outperform 2项、intentionally-not-match 2项。
5. §18 页面矩阵：核心路由压成 10–12 行；把首页块合并为 1 行、上传/审核/推理/对比下载各一行、法律页合并一行、私有页合并一行、三个机器资源合并一行；Phase2 和 forbidden 各一行。
6. §19 删除整个旧附件版本清单及所有“权威…保持不变”文字。交付物只列本 PRD 与验证报告 2 行；下游交接不引用任何 v-number 文件名。
7. §20 自检压成 6–8 个 checkbox。
8. 全文删除旧文件版本号和版本沿革措辞；技术附件在末尾用不带版本号的人类名称表示即可。

## 语义修复
- §10 参数表当前写出了 `faithful ~0.7 / balanced ~0.5 / creative ~0.3`，但下一行又说映射必须 benchmark 冻结，自相矛盾。删除这些假定映射值，改成三档均 `PENDING_BENCHMARK`；只保留 fal API 的官方默认 `fidelity=0.5`。
- `face_upscale` 的 fal API 含义是是否放大人脸，不要写成“是否同时放大背景”。
- OpenAI moderation 命中具体 category/score 不进 Analytics；可进入受限安全审计的最小类目/布尔，注意区分两者。

## 验证与收口
- 更新 `docs/prd/prd-owner-review-validation.md`，记录真实 line/bytes。
- 运行 canonical validate_prd.py。
- 用 Python 检查 line≤480、bytes≤45000、机器资源 noindex冲突=0、`上一版|旧版|取代|保留|修复|曾经|历史版本|审计历史|superseded|权威 v` 命中=0。
- 人工读 §2、§8、§9、§10、§13、结尾。
- 完成后 `[DONE]`；如仍超限，不要 BLOCKED，继续删重复表述直到达标。