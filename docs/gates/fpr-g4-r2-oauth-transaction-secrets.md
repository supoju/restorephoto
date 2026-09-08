# FPR G4-R2 — OAuth transaction-secret repair gate

状态：**NEEDS_REVIEW；仅本地实现与测试证据，未写入 Cloudflare Secret、未应用远端迁移、未部署。**

## 修复结论
- PKCE verifier 不再直接写入 `oauth_transactions.code_verifier_ciphertext`。
- `GOOGLE_OAUTH_TRANSACTION_SECRET` 是独立 Cloudflare Secret 要求：UTF-8 至少 32 字节；不得复用 `SESSION_SECRET`、`GOOGLE_OAUTH_STATE_SECRET` 或 Google client secret。
- Google OAuth 仍默认关闭，精确 callback/origin/scopes、RS256 JWKS 验证、显式 subject linking/no email auto-merge 和 forward-only migration 计划均保持不变。

## Ciphertext contract
格式为 `v1.<base64url(nonce)>.<base64url(AES-GCM ciphertext+tag)>`。
- nonce：每笔交易随机 12 bytes。
- key：对专用 transaction secret 做 SHA-256 后作为 AES-256-GCM key；secret 本身不持久化。
- AAD：稳定 JSON `{transactionId, provider, visitorId, sessionBinding, expiresAt}`；D1 读取时使用存储行重建，任何跨 visitor/session/transaction/provider/expiry 移植都会认证失败。
- 版本、nonce 长度、密文最小长度、key、AAD、解密错误全部 fail closed。

## Lifecycle
- 保存时仅写 ciphertext；MemoryStore 也只保存 durable ciphertext-shaped record。
- consume 只查询未 consumed 且未过期行，先做原子 consumed CAS，再解密；解密失败返回 null，且不会允许 replay。
- 成功或失败的 token exchange 均在 token transport 返回/抛错后清除内存中的 verifier 引用；access/refresh/ID token 以及 raw OAuth state 不写 audit。
- scheduled Worker 入口在既有照片 retention sweep 外调用 `cleanupOAuthTransactions(now, 100)`，最多删除 100 条已过期或已 consumed 交易；active、未过期且未 consumed 交易不会删除。失败不吞掉下次重试资格。

## 本地证据
- `apps/worker/test/google-oauth.test.js`: ciphertext 不等于已知 plaintext；正确 key/AAD 可解密；tamper、AAD mismatch/cross-visitor、wrong key、malformed version fail closed；MemoryStore ciphertext 与 bounded consumed cleanup。
- `apps/worker/test/retention.test.js`: scheduled entrypoint 与既有 retention failure/retry/no-op/active-state 保护。
- `apps/worker/.dev.vars.example`: 新 secret 仅模板占位，无真实值。

## 未授权事项 / 风险
- 未读取或写入任何 credential；未执行 Google Console/login、Cloudflare secret/variable write、远端迁移或部署。
- SQLite migration lineage 仍按 G4 foundation gate 的 duplicate-prefix 风险处理；本任务未新增或远端应用 migration。
- 必须由独立 reviewer 复核本 gate 后，才能进入 Owner Review；本 gate 不构成生产 OAuth 开通授权。

[NEEDS_REVIEW]
