# PRD 验工微修（Owner 已批准）

只编辑 `docs/prd/prd-owner-review.md` 与同步验证报告，不启动下游。

1. §10.2 `face_upscale` 语义错误。fal 官方 API schema 原文是 `Should faces be upscaled`，因此改为：`是否对检测到的人脸执行额外放大`（默认 true）。移除所有“背景是否一并上采样 / 是否同时放大背景”表述。
2. §18.2 移除正文里的版本化附件文件名 `acceptance-matrix-v7.csv`，改为不带路径的“详细验收矩阵”。全文扫描不得再出现 `*-v数字` 形式的旧附件引用或版本沿革叙述。
3. 同步更新 §20 对 `face_upscale` 的验收描述。
4. 更新 `docs/prd/prd-owner-review-validation.md` 的真实行数/字节数并运行 canonical validator。
5. 最后检索确认：`背景是否|背景.*上采样|acceptance-matrix-v` 命中 0；`face_upscale` 与 fal 官方定义一致。完成后 `[DONE]`。