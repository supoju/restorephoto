# FPR 12B-R1 backend handoff — durable 24-hour photo retention

## 当前结论
- 状态：`STAGE_12B_R1_IMPLEMENTED`
- 每个上传任务在 Worker/D1 持久化 `retention_deadline_at = upload time + 86400s`。
- Cloudflare Scheduled Worker 每 15 分钟扫描到期任务；先幂等删除 input/output R2 对象，再以条件更新写入 `expired` 最小 tombstone。任一步骤失败都不提交 tombstone，下一次 sweep 可重试。
- 用户 `DELETE /api/jobs/:id` 现有即时删除路径保持不变。

## 交付物
- `apps/worker/migrations/0006_photo_retention.sql`
  - 增加 deadline/deleted-at 字段、历史任务 deadline 回填和 due index。
- `apps/worker/src/retention.js`
  - `processRetentionSweep`：R2 deletion-before-D1-tombstone、limit=100、失败保留重试资格。
- `apps/worker/src/store/d1.js`
  - 新任务写 deadline；due query；条件 `markRetentionExpired` 清理原/结果 key、provider request/status，写 `ASSET_EXPIRED` 与 tombstone timestamp。
- `apps/worker/src/index.js`
  - MemoryStore 对等实现；上传 deadline；`scheduled` runtime/default export。
- `apps/worker/wrangler.toml`
  - `*/15 * * * *` scheduled trigger。
- `apps/worker/test/retention.test.js`
  - RED→GREEN 覆盖成功删除、R2 失败 fail-closed、expired 不重处理、runtime scheduled entrypoint。

## 关键不变量
1. R2 删除成功之前不把 D1 任务标记为 expired，避免“数据库说已删但对象仍在”的假阳性。
2. R2 delete 与 D1 条件更新均可重复；expired/deleted 任务不会二次处理。
3. D1 条件包含 deadline，迟到的 sweep 不会提前清理新任务；历史任务按 `created_at + 86400` 回填。
4. 到期 tombstone 不保留原始对象 key：`input_object_key` 改为不可访问的 `deleted/<job_id>`，output/provider 字段清空；用户下载返回 `ASSET_EXPIRED`/not found 语义。
5. 不涉及生产部署、远端迁移、DNS、支付、外部 provider、真实照片或真实用户数据。

## 实际验证证据
- TDD RED：首次 retention test 因 `src/retention.js` 不存在而失败；实现后 focused test 4/4 PASS。
- `cd apps/worker && npm test`：70/70 Node tests PASS；R1/R2 SQLite probes PASS。
- `cd apps/worker && npm run build`：PASS。
- SQL migration fresh replay probe：当前迁移可在内存 SQLite 完整执行，retention columns 可见。
- `cd apps/web && npm run generate:legal-freeze:check`：PASS，未修改公开 legal freeze。
- `git diff --check`：PASS。
- Wrangler dry-run：未执行；`node_modules/.bin/wrangler` 不存在，且本任务禁止网络/外部调用。没有把未执行的 dry-run 写成 PASS。

## 风险与待复核
- P1：Cloudflare remote D1/R2 尚未迁移或部署；上线前必须执行 local migration review、`wrangler deploy --dry-run` 和授权的 staging smoke。
- P1：Worker scheduled trigger 的平台运行证据尚未获取；当前有 deterministic runtime test。
- P2：删除失败时对象可能继续存在直至下一次 15 分钟 sweep；这是 fail-closed retry 行为，不应对外宣称精确到秒。

## 下游交接
- 交给独立后端/安全 reviewer：重点复核 migration upgrade、R2 deletion-before-tombstone、D1 CAS deadline、scheduled trigger 与即时 DELETE 的一致性。
- 交给前端/文案：若公开写 retention，应使用“within 24 hours / sooner on user deletion”，不要写“立即自动删除”或精确分钟承诺。
- 不能假设：remote D1 已迁移、scheduled trigger 已部署、生产 deletion SLA 已观测。

[ DONE_CANDIDATE ]
