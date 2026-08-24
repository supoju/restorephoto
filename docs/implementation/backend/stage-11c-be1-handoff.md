# FPR 11C-BE1 backend handoff

## 结论
- 状态：STAGE_11C_BE1_R3_READY（待独立复核）
- 范围：仅 contract order steps 1–4；未部署、未创建真实资源、未调用 provider/payment/Turnstile 网络服务。
- 依据：`docs/release/production-paid-delta-contract.md` §§2–4、7；`docs/release/production-paid-handoff.md` §2。

## 交付物
- `apps/worker/wrangler.toml`: `workers_dev=false`、无 route/custom domain；声明本地安全 D1/R2/Queue binding，资源 ID/bucket/queue 均为 local-only 占位。
- `apps/worker/migrations/0001_fpr_foundation.sql`: visitors/jobs/credit_transactions/subscriptions/idempotency_keys/audit_events/support_messages/stripe_events，含 FK/CHECK/UNIQUE/PRIMARY KEY 与 24h idempotency index。
- `apps/worker/src/store/d1.js`: D1 binding guard、visitor/job/idempotency/contact/audit 操作、job ownership lookup、`settleGeneration()` exact-once；只有 durable `succeeded` + `generation_succeeded` 路径结算，下载/失败状态不扣费。
- `apps/worker/src/store/r2.js`: 私有 input/output put、owner metadata check、≤900 秒 grant、cascade key deletion；不生成公开 bucket/object URL。
- `apps/worker/src/session.js`: 使用独立 IP_HASH_HMAC_SECRET 派生 visitor、使用 SESSION_SECRET 对含 visitor/expiry 的 payload 做 HMAC constant-time verify，并拒绝过期/异常 TTL。
- `apps/worker/src/turnstile.js`: 注入 transport 的 siteverify；缺 secret/token/失败均 fail-closed；不记录 token。
- `apps/worker/src/index.js`: session-start 分支、D1 visitor ensure、生产 cookie 验证/滑动续期；Cloudflare `[vars]` 的匿名无 Turnstile opt-in 仅接受精确字符串 `"true"`（注入测试也接受字面量 `true`）；`SESSION_SECRET` 或 `IP_HASH_HMAC_SECRET` 任一缺失均稳定返回 `SESSION_UNAVAILABLE`/503，不使用 issuer 兼容默认合并密钥；D1 未接入的 quota 明确返回稳定 503，不回退 MemoryStore。
- `apps/worker/test/be1-foundation.test.js`: foundation 与 R3 默认导出测试，覆盖精确 string true、false-like 值拒绝、缺失 IP hash secret 稳定 503；不记录 secret。

## 验证
- focused/complete worker tests：`cd apps/worker && npm test` → 22/22 passed，包含 D1 guard、R2 ownership/900s grant、HMAC session、Turnstile fail-closed、R3 env/secret fail-closed。
- worker lint/build：`npm run lint && npm run build` passed；Stage 07 `python3 docs/api/scripts/validate_contract.py` → `CONTRACT_VALIDATION_PASS`；production-paid `python3 docs/release/scripts/validate_production_paid_contract.py` → `PRODUCTION_PAID_DELTA_READY`；`git diff --check` passed；secret scan（validator + git grep patterns）未发现真实 secret；无外部网络调用。
- 未执行 deploy；未创建真实 Cloudflare 资源。

## 待下游确认
- D1-backed upload/job adapter 与 queue consumer 属于后续 contract steps 5+；当前 production router 对 deferred Map-only 路由明确返回离线 503，需下一阶段接入完整 repository methods。
- `SESSION_SECRET`/`TURNSTILE_SECRET_KEY` 只允许通过 Worker secrets 注入；当前仓库无真实值。

## 交接
交给苏策QA / 后续后端步骤复核 migration schema、D1 integration fixtures、R2 metadata behavior 和 session route contract。下游不得把 local placeholders 当作已部署资源。

STAGE_11C_BE1_R3_READY
[DONE]
