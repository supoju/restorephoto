# FPR 11C-BE3 R2 backend handoff

## 当前结论
- 状态：`STAGE_11C_BE3_R2_READY`
- 已修复 R1 的 P0 崩溃恢复缺口：Stripe webhook 的 `processing` 状态现在持有服务端 300 秒租约和随机 claim token；租约内重复请求返回 retryable 502，过期的遗弃处理可被原子重领，`failed` 可立即重领，`applied` 永久终态。
- 未执行生产部署、远端 D1/Stripe/provider 业务调用、DNS、支付激活、真实用户数据、Git commit/push；Wrangler 仅执行要求内的 local migration 与 deploy dry-run。

## 交付物
- `apps/worker/migrations/0004_stripe_processing_lease.sql`
  - additive 增加 `claim_token`、`claimed_at`、`lease_expires_at`；增加 active-token 唯一索引与 processing-lease 索引。
  - 旧版 populated `processing` 行保持空 token/expiry，仓储将其视为已遗弃并以 CAS 原子重领；没有覆盖或伪造旧状态。
- `apps/worker/src/store/d1.js`
  - `STRIPE_PROCESSING_LEASE_SECONDS = 300` 是唯一服务端常量，不接受客户端输入。
  - 首次 claim、`failed` 即时重领、过期 `processing` 重领均返回新的随机 token；重领通过单条条件 `UPDATE` 协调，attempt count 仅由胜者递增。
  - applied/failed finalization、invoice credits/subscription/payment-link batch、risk freeze/audit batch 均要求 exact `state='processing' AND claim_token=?`。
  - invoice/risk 的每一条有副作用 SQL 都带 claim-token `EXISTS` 守卫，不会出现旧 Worker 先改 credits、最后才发现 finalize CAS 失败的窗口。
- `apps/worker/src/index.js`
  - webhook route 传播 claim token 到 apply/finalize；租约内 contention 返回 502；expired reclaim 可恢复执行；stale claimant 的 finalize/apply false 不会被确认成功。
- `apps/worker/test/be3-r2-stripe-processing-lease.test.js`
  - MemoryStore 可执行覆盖：crash-after-claim、租约内 duplicate、边界时刻 reclaim、attempt renew、stale applied/failed finalize 拒绝、stale invoice mutation 拒绝、active apply exactly once、failed 即时重领、applied terminal、HTTP 502→恢复 200。
- `apps/worker/test/be3-r2-sqlite-probe.py`
  - SQLite/D1-compatible 覆盖：fresh/populated migration、旧 processing reclaim、租约内 duplicate、expired reclaim、两个并发过期 contender 仅一胜、stale applied/failed finalization 拒绝、stale credits mutation 拒绝、active claimant apply once、applied terminal、`PRAGMA foreign_key_check`。
- `apps/worker/package.json`
  - `npm test` 固定串行运行 R1 与 R2 SQLite probes。
- `docs/api/openapi.yaml`
  - webhook machine-readable contract 固定 `x-processing-lease-seconds: 300`，记录租约内 502、过期重领与 applied terminal 语义。

## 关键安全不变量
1. 租约仅影响 `processing` 恢复；`applied` 永不重领，`failed` 不等待租约。
2. 300 秒明显长于当前同步 D1 mutation path，同时远低于 Stripe 实际 webhook retry horizon；调用方无法提供或延长租约。
3. timestamp 只决定何时允许 CAS 重领；claim token 决定谁能 mutation/finalize，因此旧 Worker 即使继续运行也不能覆盖新 claimant。
4. successful/failed finalization 清空 active token/lease；attempt count 保留为审计证据。
5. webhook 仍仅允许 Test Mode 账务语义；默认 `payment_enabled=false`、Stripe live flags=false。

## 实际验证证据
- TDD RED：首个 Node test 因缺失 `STRIPE_PROCESSING_LEASE_SECONDS` 导出失败；stale-finalizer tests 因旧实现返回 `undefined` 失败；HTTP recovery test 在过期后仍返回 502。实现后 focused tests 转 GREEN。
- `cd apps/worker && npm test`：63/63 Node tests PASS；R1 probe PASS；R2 输出 `BE3_R2_SQLITE_PROBES_PASS crash inside_lease expired_reclaim concurrent_one_winner stale_finalize stale_mutation active_applied_once applied_terminal populated_migration foreign_keys`。
- `npm run lint && npm run build`：PASS。
- `npx --no-install wrangler d1 migrations apply fpr_db --local --persist-to /tmp/fpr-be3-r2-d1-t_2225838f`：0001、两个 0002、0003、0004 共 5 个 migration 全部 local PASS；无 `--remote`。
- `npx --no-install wrangler deploy --dry-run --outdir /tmp/fpr-be3-r2-wrangler-t_2225838f`：PASS；103.63 KiB / gzip 24.47 KiB；仅 local placeholder bindings，provider/payment/live flags 全为 false；无 deploy。
- API contract validator：parse/cross-reference/invariants + 5 mutations PASS。
- Production-paid validator：baseline strict chain GREEN，14/14 named mutations flipped RED。
- Compliance：49/49；R9 mutation guard PASS；false-positive guard 3/3 PASS。
- Copy/legal：主 copy validator PASS；copy-freeze 15/15；legal public 58/58 + M1/M2/M3；full-block 4/4 + M4；R3 consistency 0 residual。
- scoped R2 secret/private-path scan：`d1.js`、0004 migration、R2 Node/SQLite tests、OpenAPI 均为 0 matches。
- `git diff --check`：PASS。

## 风险与待复核
- P0：代码候选尚未经过独立 reviewer；按 Kanban protocol 需要 review-required Gate 后才能计入完成。
- P1：真实远端 D1 的 migration/batch/CAS parity 未执行；生产部署仍需 Cloudflare 权限、Owner 明确授权和远端迁移复验。
- P1：没有真实 Stripe retry/termination smoke；本轮仅 deterministic MemoryStore、SQLite 与 local Wrangler 证据。
- P2：300 秒租约基于当前同步 D1 path 的保守上界；未来若 webhook 引入外部网络长任务，必须迁移到异步队列/延长策略并重新冻结 contract，不能接受客户端 lease 参数。

## 下游交接
- 建议交给独立后端/安全 reviewer，重点复核：D1 每条 mutation 的 token guard、expired concurrent CAS、stale claimant 无副作用、0004 populated upgrade，以及 300 秒 server-owned lease contract。
- 不能假设：remote D1 已迁移、Stripe/支付已激活、生产部署已完成、Compliance_GO/Owner release authorization 已授予。

STAGE_11C_BE3_R2_READY
[DONE]
