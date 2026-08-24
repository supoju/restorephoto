# FPR 11C-BE2 R4 backend handoff

## 当前结论
- 状态：`STAGE_11C_BE2_R4_READY`（待独立代码复核，尚未部署）
- R4 在保留 R3 binding-only runtime 的前提下，修复 fal 异步生命周期：首次 submit 后立即条件持久化 request id，已有 request id 的交付只恢复轮询，`IN_QUEUE → IN_PROGRESS → COMPLETED` 可到达 durable success，任何重试都不自动二次提交。
- 未调用真实 fal/OpenAI、未上传真实照片、未创建资源、未部署、未改 DNS/支付/索引/Git。

## 交付物
- `apps/worker/src/runtime-adapters.js`
  - Web Crypto HMAC private grant：构造器强制 secret 至少 32 UTF-8 bytes；mint 前强制 `R2.head(key).customMetadata.owner === owner`，同时覆盖 `provider-input` 与 `browser-output`；token 继续绑定 object key、audience 和 expiry。
  - fal HTTP transport：仅允许 HTTPS `queue.fal.run`，manual redirect，严格 JSON boundary。
  - fal output fetcher：HTTPS、精确 host allowlist、私网/localhost/IP/port/redirect 拒绝、PNG/JPEG/WebP MIME、Content-Length + streaming byte cap。
  - OpenAI moderation transport：`POST /v1/moderations`，`omni-moderation-latest`，官方 image data-URL input shape，严格 status/content-type/results[0].flagged schema；不记录 key/body/image/token。
- `apps/worker/src/index.js`
  - 新增 `createCloudflareRuntime`，默认 fetch/queue 只从 Cloudflare bindings、字符串 vars、secrets 和代码创建 adapters。
  - provider 仅在以下精确条件同时成立时构造：`provider_live === "true"`、`real_api_spend === "true"`、`licensed_hosted_boundary_accepted === "true"`、`moderation_live === "true"`、HTTPS `PUBLIC_ORIGIN`、fal/OpenAI secrets、至少 32 UTF-8 bytes 的 grant secret、D1/R2/Queue/fetch readiness。
  - Queue runtime 传入可配置 `PROVIDER_POLL_INTERVAL_MS` / `PROVIDER_POLL_DEADLINE_MS`；测试可注入 fake clock/sleep，生产默认 1000ms / 15000ms，不 busy-wait。
  - durable upload 的 moderation rejection/unavailable、R2→D1 save failure、enqueue failure与内存 response/cache state 已 fail-closed；pending duplicate 返回稳定 409 `IDEMPOTENCY_CONFLICT`。
  - contact pending contention 不再继续创建；finalize failure 释放 reservation；replay 保留原 body/status。
  - manual retry 使用原子 claim；enqueue failure 持久化 `failed`/`QUEUE_UNAVAILABLE`/zero debit。
- `apps/worker/src/store/d1.js`：新增 `persistProviderRequest` 与 `updateProviderStatus` 条件写；submission claim 继续使用 `queued → processing` 原子 transition。复用现有 `provider_request_id` / `provider_status_raw`，无需新增 migration。
- `apps/worker/src/store/r2.js`：新增 exact-key cleanup，避免 D1 save 失败后残留输入对象。
- `apps/worker/src/queue/consumer.js`：queued/processing 为非终态并按 deadline sleep/poll；成功 submit 后先持久化 request id，再允许 status/result；status/result 暂态错误最多自动重试一次且复用 request id；submit transport 歧义或 request-id 持久化失败均 terminal fail-closed/zero-debit；processing 且无 request id 的重复交付为不扰动 active claim 的 no-op；durable success 重投为 no-op。
- `apps/worker/test/be2-r4-async-state.test.js`：11 项 R4 专项测试，覆盖 queued→processing→completed、existing request resume、status/result attempt-2 reuse、timeout fake sleep/clock、ambiguous submit、request persistence rejection、processing/no-id duplicate、D1 conditional writes、cross-owner grant、弱密钥矩阵、仅 durable success debit。
- `docs/api/openapi.yaml`：uploads/contact 增补 409 idempotency contention response；`Idempotency-Key` 是否必填保持冻结合同的 `required: false`，未擅自收紧。
- `apps/worker/wrangler.toml`：新增 local-safe、默认关闭的 runtime vars；无 secret 值。

## Cloudflare bindings / vars / secrets
### Bindings
- D1：`fpr_db`
- private R2：`fpr_input`、`fpr_output`
- Queue producer/consumer：`fpr_jobs`

### Plain vars（生产值仍需 Owner/上线任务确认）
- `provider_live="false"`
- `real_api_spend="false"`
- `licensed_hosted_boundary_accepted="false"`
- `moderation_live="false"`
- `PUBLIC_ORIGIN`：生产必须是 Worker 的 HTTPS origin
- `FAL_RESULT_HOSTS="fal.media"`：逗号分隔、精确 host allowlist；不得填通配符或私网地址

### Secrets（仅用 `wrangler secret put`/平台 secret，禁止提交）
- `FAL_KEY`
- `OPENAI_MODERATION_KEY`
- `PRIVATE_GRANT_HMAC_SECRET`（独立于 session/IP hash secrets）
- `PRIVATE_GRANT_HMAC_SECRET` 必须至少 32 UTF-8 bytes；31-byte 及以下 runtime readiness 必须关闭 provider。
- 既有：`SESSION_SECRET`、`IP_HASH_HMAC_SECRET`、按配置需要的 `TURNSTILE_SECRET_KEY`

## 官方 API 合同依据
- OpenAI Moderations API（text/image moderation、moderation result schema）：https://platform.openai.com/docs/api-reference/moderations
- fal asynchronous queue API（`queue.fal.run` submit、`request_id`、IN_QUEUE/IN_PROGRESS/COMPLETED、result retrieval）：https://docs.fal.ai/model-endpoints/queue
- frozen `FalCodeFormerAdapter` 未修改；HEAD/working SHA-256 均为 `856c3b04364901af1537d7670ed5251a5909512ac42999fda4ab8433b2bf109b`。

## 验证证据
- `node --test test/be2-r4-async-state.test.js`：11/11 passed。
- `npm test`：47/47 passed。
- `npm run lint`：passed（覆盖 index/runtime-adapters/moderation/queue/D1/R2/frozen fal）。
- `npm run build`：passed。
- `python3 docs/api/scripts/validate_contract.py`：`CONTRACT_VALIDATION_PASS`。
- `python3 docs/release/scripts/validate_production_paid_contract.py`：`PRODUCTION_PAID_DELTA_READY`。
- `python3 scripts/04b_r3_negative_tests.py`：49/49 passed。
- `python3 scripts/05_copy_validator.py`：passed（含 mutation）。
- `python3 docs/copy/scripts/copy_freeze_scan.py`：15/15 passed。
- `python3 docs/copy/scripts/validate_legal_public_freeze.py --quiet`：58/58 + M1/M2/M3 passed。
- `python3 docs/copy/scripts/validate_legal_full_block.py`：4/4 + M4 passed。
- `python3 docs/copy/scripts/scan_r3_consistency.py`：0 residual instructions。
- `git diff --check -- apps/worker docs/api/openapi.yaml docs/implementation/backend/stage-11c-be2-handoff.md`：passed。
- production validator secret scan：`no real secret-like values under apps/, docs/, control/`。
- frozen `apps/worker/src/fal-codeformer.js` SHA-256：`856c3b04364901af1537d7670ed5251a5909512ac42999fda4ab8433b2bf109b`（PASS，未修改）。

## 事实、假设与待验证
- 事实：默认 gates 仍全部关闭；本轮无真实网络/API spend/deploy。
- 事实：生产 runtime 不读取 `FAL_TRANSPORT`、`MODERATION_TRANSPORT`、`INPUT_SIGNER`、`OUTPUT_FETCHER`、`DOWNLOAD_SIGNER` env function。
- 假设/待验证：CodeFormer 生产 result URL 使用 `fal.media`。首次 sandbox/pre-production smoke 若观察到不同官方 hostname，必须由独立复核后以精确 allowlist 增补，不能放宽成任意 HTTPS。
- 待验证：真实 Cloudflare D1/R2/Queue integration、OpenAI/fal sandbox response 和 Worker grant 的 provider可达性；这些需要上线硬闸门另行授权。
- 风险 P0：当前无已知未关闭 P0；R3 的异步状态误终结与重复提交风险已有 R4 专项回归测试。
- 风险 P1：默认导出和 adapters 已由 fake bindings/fake fetch 验证，但尚无真实 Cloudflare deployment evidence。
- 风险 P1：D1/R2/Queue 与真实 fal async status/result 仍仅有离线 fake evidence，必须由独立 reviewer 检查 claim/persist 顺序、Cloudflare Queue wall-time 与 provider request 恢复语义。
- 风险 P2：15 秒默认 polling deadline 是保守离线配置，真实 queue latency 分布尚待获授权的 sandbox/pre-production evidence 校准。

## 下游交接
- 建议交给：独立后端/安全 reviewer；通过后再由苏策 QA、苏盾 Compliance_GO 复核，生产动作必须等待大内总管/Owner 明确确认。
- 不得假设：测试通过不等于生产 provider、moderation、资源或付费已启用。

STAGE_11C_BE2_R4_READY
[DONE]
