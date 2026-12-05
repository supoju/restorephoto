# 独立 Backend Re-QA（冻结候选）

## 当前结论（修复后独立 Re-QA）

**GO：原 P1-01 已在下述冻结修复候选上关闭；允许按既定范围部署 `new_checkout_paused=true` 的版本，不代表开放新收款或提高模型预算。** 本轮仅复核原终态 invariant 与邻接 monotonic invoice race，不扩展全站审计。部署与线上读回仍由 parent 执行，本 subagent 未进行远端操作。

### 修复验证与 mutation evidence

- 修复源：`apps/worker/src/store/d1.js:699-706`（新增事务内 visitors no-op UPDATE fence），位于 bookGuard 后、任何 subscription/period/payment-link mutation 前。确切 subscription 的终态 evidence、相同 invoice、已有 period_end > incoming periodStart，以及其他未退休 owner/customer subscription 任一成立即 changes()=0；原 `ledger.js:93-96` 立即 SQL CHECK assert，使整个 batch rollback。合法接续 period 的 end==incoming start 不被误拒。
- 真实断言已读：`test/subscription-terminal-fence.test.js` 的第一用例保留原 reconciliation-before-invoice-atomic 交错，要求 apply=false、status=canceled/end=4000、period=1、link=0、event=processing、evidence=1、FK 空；第二用例把 newer invoice 真正提交在 older 预读与 atomic 之间，要求 older=false、period_end=10000、period=2、无 in_late、旧 event processing、FK 空。不是覆写状态来模拟通过，真实 atomic/changes()/rollback 不变。
- 独立 focused run：`cd apps/worker && node --test --test-reporter=spec test/subscription-terminal-fence.test.js test/subscription-reconciliation.test.js`；**tests 14 / pass 14 / fail 0 / skipped 0 / cancelled 0 / todo 0，duration_ms 3271.331369，exit 0**。包含原 12 项正负生命周期，证明合法新月订阅、续期与重订阅未被 fence 全禁用。
- 可抛弃 mutation copy：`/root/.hermes/cache/scratch/subscription-terminal-fence-mutant.test.mjs`，只在复制的两个测试的 original atomic 调用前，移除匹配该 visitors fence 的 statement；产品 SQL/source/atomic 完全未改。`node --test --test-reporter=spec /root/.hermes/cache/scratch/subscription-terminal-fence-mutant.test.mjs`：**tests 2 / pass 0 / fail 2，duration_ms 601.909147，exit 1**，两项均 `actual:true expected:false`。这证明两项 durable regressions 能杀死移除 fence 的变异，非仅绿色 mock。没有要求旧 observational race.mjs 的“缺陷存在”断言在修复后仍通过；它与下方原失败输出保留作历史证据。
- 本轮使用 1 个正常 focused run + 1 个 mutation run；未跑全套，parent 的全套另行交付。
- 修复候选起止 HEAD：`d698d64bb6f3a004ebe28170c412f9bc137c232c`；105 个 Worker 文件起止 aggregate SHA256 均 `87fd57dce268e0430f520437ed215692c7fa62e3f4089df32be7c61d115f468a`，`changed []`，staged diff 空。
- 新 `src/store/d1.js` SHA256：`e1d00d1897cb138f150932cdcdb1df327c9ebacc9a3cadfd066cb62e81a858eb`；durable fence test SHA256：`9e30ca5e6438f7182a27ad88576f30fa50fa0d790add53c96621c3e4900ea817`。
- `control/paid-activation-gate.md` 范围已核对：部署改版/目录、保持原消费边界及 checkout paused；无模型预算增加授权。本 GO 不由预算待批而阻断安全部署。真实 Stripe 权限/付款与 remote migration/readback 是残余线上边界，而不是本离线验证宣称完成的内容。
- 本轮仓库仅更新本报告，额外写 scratch SHA map / mutation copy；无产品编辑、配置修改、提交或远端操作。

## 历史首轮结论（已由上方 hash-bound 修复复核取代，保留 RED 证据）

**当时 NO-GO：发现 P1：终态对账与迟到 invoice 存在读写竞态，可复活已确认终止的订阅。** 新 checkout 保持 paused 是已知上线门禁，不是此结论的理由；本报告不因未获模型预算授权而阻断安全部署。该 P1 的影响需由 parent 结合现有订阅/在途 webhook 决定暂停部署还是隔离有风险的付费路径，不能作为付费激活 GO。

- 冻结 HEAD：`d698d64bb6f3a004ebe28170c412f9bc137c232c`。
- 开始 Worker 全文件（排除 node_modules/.wrangler）104 项 SHA map aggregate：`9bcfaeba4cdf08e9c30e05f7fd2fc02a9636dfdf34c37b1cdedc687efe30216a`。
- 起始已有 owner/frontend/backend 未提交修改；审阅以实际工作树而不是 HEAD 为准。

## P1-01：terminal evidence 检查未纳入 invoice 原子写事务

位置：`apps/worker/src/store/d1.js:687-705`，尤其 689-690 的事务外 `retired` 查询与 699 的 `status='active'` UPSERT；对账写终态在 561-567。

确定性顺序：A 的真实 `applyR12StripeInvoice` 完成 retired/existing/other 预读 → 在 A 调用真实 atomic 前，B 使用真实 `reconcileSubscriptionCheckout`、真实 Stripe client 的离线 GET transport 确认已 canceled/ended_at 并原子持久化 evidence/status=canceled → A 执行其未改动的原 atomic SQL。

复现：`node /root/.hermes/cache/scratch/home-refresh-race.mjs`。临时内存 SQLite、真实 migrations/repository/atomic；只在 atomic 调用入口注入一次交错，不改 CAS/SQL/事务；不是多进程并发，不是完整签名 HTTP webhook 复现。

实际输出（exit 0 为成功复现缺陷，并非产品 PASS）：

```json
{"applied":true,"state":{"status":"active","current_period_end":7000},"periods":2,"terminalEvidence":1,"fk":[],"integrity":"ok"}
```

影响：不可逆 terminal evidence 已存在但订阅又变 active，新增 period 并将 webhook 标记 applied，违反 handoff“迟到 invoice 不能复活”保证；可使终止订阅恢复权益，并与重订阅 admission 竞争。无需网络错误或 FK 损坏。checkout paused 并不会关闭既有 webhook，但新 checkout paused 可减少对账入口暴露；不能把 paused 当作该 invariant 的修复。

最小修复：在同一 `atomic` batch 中、订阅 UPSERT 之前增加 `NOT EXISTS terminal_evidence` 条件 mutation（由 changes()=1 assert 保证），或在 UPSERT 的 INSERT SELECT 及冲突更新两分支都加入精确 owner/subscription 终态否定条件。并把必要的 other/monotonic 条件置于事务内，避免只补预读。增加真实 SQLite 的上述两种顺序回归，要求 A false/rollback、status canceled、period/payment-link/event-success 均不变；另保留合法新订阅和续期成功。

## 已完成执行

唯一 focused suite：`cd apps/worker && node --test --test-reporter=spec test/subscription-reconciliation.test.js`

```
tests 12; pass 12; fail 0; cancelled 0; skipped 0; todo 0
duration_ms 2373.888845; exit 0
```

已读真实 assertions：该 suite 包含真实内存 SQLite migration、guard CAS 失败全事务回滚与默认 `createCloudflareRuntime` 的 authenticated checkout + 签名 webhook；非仅 SQL 字符串/mock changes()。HTTP transport 是 synthetic，不能证明生产 restricted-key 权限。现有“simultaneous”是同连接 Promise 交错，不是多连接。未包含终态写入与 invoice 预读的交错，故上述 P1 在 12/12 green 下仍存在。

首次临时探针构建因 read_file 返回的 synthetic key 被脱敏成 `***` 导致 SyntaxError（exit 1）；只修正 scratch 内 synthetic key 后成功执行。无产品源修改。

## 第二项离线探针：共享免费额度及 populated upgrade

命令：`node /root/.hermes/cache/scratch/home-refresh-migration-shared.mjs`；exit 0。

```
PASS shared Google free hold and rolling cooldown across tools: face first
PASS shared Google free hold and rolling cooldown across tools: old_photo first
PASS shared-free forward migration preserves populated old-photo jobs, ledgers and rollback atomically
probe2: 3 cases PASS; 0013/14/15 populated preservation + sequence=10001 + shared free lifecycle
```

这是从现有测试提取的证据副本，明确不是重新发明的独立实现；加强了 audit AUTOINCREMENT 高水位到 10001，并在 populated 0013 后依次应用 0014/15 再对比原表全部行。真实 repository 消费 quote、scheduler 失败释放/成功结算、跨工具共享 hold、30 天滚动冷却、重复结算不延后、错过周期不累积、balance=0/no allocations 均实际执行。0013 注入中断后 rollback/schema 完全相等；所有所比旧表行不变、FK 空、integrity ok。原 funded old-photo quote/job/ledger 保留 restoration_type。Focused suite 的独立 0015 populated fixture 则额外涵盖旧 subscription/period/payment links/guard 的真实行和中断回滚。0014 仅新建 owner-PK guard 表，无旧表重写。此探针不是 Wrangler/D1 生产迁移执行证明。

## 静态复核与覆盖边界

| 要求 | 复核结果 |
|---|---|
| 默认 Worker wiring | `index.js:1018-1031,1071+` 从实际 env 值构造 Stripe client/registry/fetch；不是 function-valued env hook。Focused HTTP lifecycle 实际经该 factory。 |
| 严格只读 provider 证据 | `stripe-client.js:158-164,220-249` 使用固定 `https://api.stripe.com` 的 GET + Bearer，检查返回 ID/livemode/owner/plan/Price；subscription 还绑定 customer、单 item/quantity/price、terminal status/ended_at。expired Checkout 需显式 subscription=null；open/active/past_due/cancel-at-period-end 不解锁。测试对 GET method 有断言，对 Authorization 精确值仅源码复核、未独立捕获。 |
| owner/CAS 与部分事务 | `d1.js:516-567` owner 唯一 INSERT、guard key+plan+session CAS；`ledger.js:93-96` 对每条 mutation 立即插入 changes()=1 CHECK 断言，是真实事务内 SQL 错误 rollback。Focused stale/replaced guard case 还断言 evidence=0。不是“batch 后抛错等于 rollback”的假证明。 |
| same-key 与 unknown | 成功 receipt HTTP 重放经 lifecycle 验证；无 session 的 unknown 在极远未来也未 provider read/解锁。guard 永不以 TTL 刷新/删除作为可再提交证据。旧 expired idempotency 行本身可能继续 fail-closed，这不等于自动重试授权。 |
| invoice-only/renew/cancel/current period | checkout completed 仅 ack、零 grant；invoice paid grant 一次、invoice replay 零增量、续期不 rollover、portal 当前客户经 focused HTTP lifecycle 验证。`ledger.js:128-135` 只暴露 current period，允许 canceled 的已付当前周期至 period_end。offers test 中取消保留/精确期末失效 assertions 已读，但未另跑该 suite；不能把该用例直接 UPDATE canceled 当成真实取消 API 测试。迟到终态竞态仍是上述 P1。 |
| 新月包与历史 catalog | 新 slugs/Price env 四个独立，599/120、999/240 monthly；299/24、699/64 payment。旧 credit 和 R12 catalog 保留、cohort 去重、registry mode/recurring/amount/credits 校验；无旧 Price fallback。未验证真实 Price/registry 远端一致性。 |
| shared free old-photo512 | prepare 只允许 free512/paid1024，repository 保留 type/cost，consumer 允许 0 或4且 free 输入长边不超512；额度 principal 不含工具维度。第二探针实际覆盖跨工具额度生命周期。像素几何/完整输出 decode/真实模型质量本轮仅源码/既有 assertions 审阅，未重新执行。 |

Mutation 覆盖核查：现有负例覆盖 owner/id/livemode/mode、active/past_due/missing/网络异常、CAS 失配回滚、late local TTL 不解锁。不是全量 mutation testing；没有改产品或运行源码变异。独立探针采用入口交错 fault injection 并保留原 SQL/atomic，证实终态检查缺乏事务内 fence；12/12 不能杀死这类竞态缺陷。未证明 file-backed 多连接/进程重启或真实网络时序。

## 残余上线边界

- 已确认 `wrangler.production.toml` 为 `new_checkout_paused = "true"`，按 Owner 已知 gate 接受。不将预算待授权本身列为 P0/P1；没有任何远端调用、凭证访问、部署或配置修改。
- Parent 负责 remote migration 原子应用/读回、restricted key 对 Checkout Sessions 与 Subscriptions GET 权限、真实 livemode/Price registry 校验、线上 paused fail-closed 与 portal/webhook 边界；这些是待验证权限/线上付款边界，而非宣称功能不可能运行。
- 原作者 439 tests + 三项 Python SQLite PASS 是 handoff 声明，本轮未重跑，不能改写为本人的独立执行结果。
- P1 修复前不能签无条件 backend/paid activation GO；如果 parent 选择暂停新付款的安全部署，必须同时认领该终态竞态及现存 webhook 风险，不能因为 checkout paused 自动标记此项关闭。

## Ending freeze / 变更清单

- Ending HEAD：`d698d64bb6f3a004ebe28170c412f9bc137c232c`，与开始一致。
- Ending Worker 文件数 104，aggregate SHA256：`9bcfaeba4cdf08e9c30e05f7fd2fc02a9636dfdf34c37b1cdedc687efe30216a`，与开始完全一致，`changed []`。
- `git diff --cached --stat` 空；Worker diff stat 仍 16 tracked files，315 insertions / 46 deletions；新 migrations/test/handoff 仍是原先 untracked。
- 核心 source SHA256：
  - `src/store/d1.js`: `e2aa079422551a46315550927213c2dfc752c23779861176255b063d50b31679`
  - `src/store/ledger.js`: `13aa917d175cb4da69e02b0320d2b0d8703ff5f4b6b0f970ad065a72a0d1851b`
  - `src/stripe-client.js`: `97c4af45ba6ec01c463e2909587777333158fce7f1ebed701fec411c051b95b8`
  - `src/index.js`: `7b14a41b762be613b769659d6537488f2cc5d732c56440cdc2b76b3bb3efdee9`
  - `0013`: `4ee9716355f0cddb4abc767df57847333ee6feea708cdb67b47c5717bced8ce4`
  - `0014`: `833dbd3c9cfb5bec998850d26c17d620e4f652d3789921617ce5d0da69a06cdb`
  - `0015`: `97b79e8422fc010346fe2dc8218f45271b75a698d91160dca3bb4deba684b6c7`
- 仓库唯一写入：本报告 `docs/qa/home-refresh/independent-backend.md`。额外仅 scratch manifest 和两项探针 `.mjs`；未提交、未动产品源码/配置、未读取其他 profile。
