# PRD 微修验工返修（Owner 已批准同一范围）

上一个微修任务的正文主参数已经正确，但自检行和验证报告仍自我命中禁词，且验证报告加入了不必要的修改过程说明。只做以下收尾，不启动下游：

1. `docs/prd/prd-owner-review.md` §20 的 `face_upscale` 自检行改成简洁的：`face_upscale 与 fal 官方定义一致：是否对检测到的人脸执行额外放大。` 不再提背景。
2. `docs/prd/prd-owner-review-validation.md` 删除所有 microfix/修改过程/旧附件名称叙述，只保留当前稿验证事实；不得写改了什么、从多少变到多少。
3. 验证报告中 `face_upscale` 只写当前正确语义，不提背景；行数/字节写当前值。
4. 实际运行检查并确保 `背景是否|背景.*上采样|acceptance-matrix-v|microfix|旧附件` 在 PRD 与验证报告中合计命中 0；canonical validator exit 0。
5. 完成后 `[DONE]`。