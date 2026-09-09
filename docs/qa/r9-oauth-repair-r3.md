# R9 OAuth R3：认证返回目标别名修复候选

任务：t_fb753e52。状态：DONE_CANDIDATE，待总控安排独立 Re-QA；不是生产 GO。

## 输入与范围

已读取 docs/control/owner-product-reset-2026-09-09.md、docs/qa/r9-final-independent-qa.md 和任务最新评论。最终 QA 已结束并释放候选，本轮仅处理 P1-R9-01；P1-R9-02 Cookies 与 SEO 由并行前端处理，本轮不改 apps/web，也不重复 R2 开发。

基线为 main 上的未提交共享工作区，不是纯 HEAD。既有 checkoutEnabled 与 R1/R2 OAuth 改动保留。未读取凭据文件、未操作真实用户数据、未进行网络 OAuth/真人登录、未 commit/push/deploy。

## 根因与复现

旧 safeReturnTarget 只拒绝 /auth/complete 和 /api/auth/ 前缀，但实际 Worker 去掉 /api 后同时接受 /auth/google/begin 与 /api/auth/google/begin。校验的路径范围小于可执行认证路由范围。

本轮先独立运行未改动的症状用例：21 项中 20 PASS / 1 FAIL。失败明确为已认证后回到 /auth/google/begin，跟随目标再次到 Google（authenticated=true, reentered_google=true）。这支持特定返回目标的 P1 登录循环，不证明所有生产登录故障同因，也不是授权绕过证据。

随后扩展同一症状测试文件，先运行 RED：56 项中 35 PASS / 21 FAIL；失败来自返回目标仍被保留，并非测试导入或网络问题。保留原 alias 断言，不把允许重入改成成功。

## 实现

本轮业务改动仅 apps/worker/src/index.js:237–252 的 safeReturnTarget：

- 同时拒绝 /auth、/auth/*、/api/auth、/api/auth/*，覆盖完成页及 begin/callback/account/logout/bootstrap-config。
- 验证路径时最多执行四轮百分号解码，再由 URL 处理点段、反斜杠、协议相对路径；越界来源、畸形或超过上限仍含百分号的路径回退首页。
- 检查只用于判断，不把解码后的路径作为跳转输出。正常路径的原有 pathname/search/hash 保留；查询里包含认证路径不误判为路由。
- 发起和 callback 原有调用都使用这一判断。state、PKCE、nonce、签名、事务消费/重放、session 与 www cookie 实现未修改。
- 保守边界：含字面百分号或过深嵌套编码的 pathname 可能回退首页；当前产品页面无需此形式。不是承诺任意编码路径均能恢复。普通 UTF-8 编码路径已有保留用例。

未改变路由是否接受 trailing slash 或编码路径：对这些变体的拒绝属于防御性返回目标策略，不宣称它们在当前生产路由一定可执行。

## 本轮实际测试

所有日志位于 docs/qa/，以下结果来自本次真实命令，而非沿用 R2 或 QA 摘要。

| 命令 | 结果 | 日志 |
|---|---|---|
| node --test apps/worker/test/oauth-r9-symptoms.test.js（原始用例） | exit 1；20/21 | r9-r3-baseline-red.log |
| 同命令（扩展矩阵、修复前） | exit 1；35/56 | r9-r3-matrix-red.log |
| 同命令（修复后） | exit 0；56/56 | r9-r3-matrix-green.log |
| npm test --prefix apps/worker | exit 0；189/189，随后三组 SQLite 全通过 | r9-r3-worker.log |
| npm run build --prefix apps/worker | exit 0；项目定义为各 Worker 模块 node --check | r9-r3-build.log |
| git diff --check | exit 0 | 本轮 terminal 输出 |

56 项是 189 项的子集，不重复相加。SQLite 实际通过 BE3_R1_SQLITE_PROBES_PASS、BE3_R2_SQLITE_PROBES_PASS、BE3_R3_SQLITE_PROBES_PASS；主测试成功后 && 链确实执行了它们。

新增覆盖：双 namespace、根路径、尾斜杠、query/hash、begin/callback/logout/account/bootstrap/complete；编码字母、编码斜杠/反斜杠、二层编码、点段、编码点段、潜在跨源和畸形编码；正常 pricing/about/首页、author/api-authors 边界和 UTF-8 编码路径。旧安全负向、并发、续期、取消恢复、TTL 等仍在全套执行。

OAuth 用例使用 MemoryStore、合成身份和受控 Google token/JWKS transport，运行真实 RS256 验证与 PKCE 请求构造。既不访问真人 Google，也不冒充远端 D1/浏览器端到端证据。本轮未重跑 Web UI/浏览器；R2 的独立 QA 结论可作历史输入，但不是本轮新测。

## 改动保护与可复核文件

- apps/worker/src/index.js：仅新增 safeReturnTarget 校验块。
- apps/worker/test/oauth-r9-symptoms.test.js：新增返回目标矩阵，原症状断言保留。
- 本报告及 r9-r3-* 日志、差异和 hash 文件。

开始与结束的完整 index.js Git 差异：r9-r3-worker-before.diff、r9-r3-worker-after.diff。已通过 read_file 逐项回读：新增差异仅 safeReturnTarget hunk，其余既有 checkoutEnabled 与 OAuth hunks 内容相同，后续行号随新增代码移动。没有将整份相对 HEAD 的 diff 冒称本轮新增改动。

候选 hash：r9-r3-source-sha256.txt。index.js SHA256 为 236e71b933fbba28facc980c946cbef979caa73eab252fa63ecf06a047f0e05a；测试文件为 b1db6547b9d42917e902510d1b4a0cd2938f87c9f9d0bec155548488bd9db527。

可选的 execute_code 自动重构基线/字节比较调用被工具要求单次审批，未运行且未产生 r9-r3-only.diff；没有绕过或把它报告为 PASS。上述测试、构建、hash、Git diff 与人工工具回读已实际完成，不受该可选检查结论替代。

## 交接

默认建议：保留候选，由总控在前后端整合后派独立 Re-QA，重跑 Worker 189 项及 SQLite、症状 56 项，以及独立认证浏览器断言；不要直接将本地绿灯当生产上线通过。Cookies/SEO 属并行任务，不由本报告关闭。真人 Google 密码/OTP/CAPTCHA/账号确认仍由 hunter 操作。

无新增依赖、迁移或环境变量；不改变支付规则，不新增公开动作。测试支持本地 alias P1 的候选修复，生产生效仍需独立复验、实际部署及线上验收。

[DONE]
