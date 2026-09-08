# FPR G3 — Live Stripe runtime preparation

状态：`[NEEDS_REVIEW]`（仅完成代码与本地验证；未激活支付）

## 1. 目的与范围

本 gate 只准备未来受控 Live-mode 配置，不构建 Checkout、不创建或修改 Stripe 对象/Restricted Key、不创建 webhook endpoint、不写入 Cloudflare secret/变量、不部署、不产生真实支付。

唯一业务目录仍是 `docs/pricing/stage-1-pricing-and-entitlement-contract.md` 中的四个 offer：

| plan | Stripe mode | Worker Price env | entitlement |
|---|---|---|---:|
| `pack_small` | `payment` | `STRIPE_PRICE_PACK_SMALL` | 15 credits |
| `pack_family` | `payment` | `STRIPE_PRICE_PACK_FAMILY` | 75 credits |
| `sub_starter_monthly` | `subscription` | `STRIPE_PRICE_SUB_STARTER_MONTHLY` | 60 credits |
| `sub_standard_monthly` | `subscription` | `STRIPE_PRICE_SUB_STANDARD_MONTHLY` | 250 credits |

客户端不能提交 amount、credits、mode 或 Price ID；Worker 仍从该 allowlist 派生请求。

## 2. Runtime safety contract

`createStripeClient` 现在支持两种互斥配置：

- Test：`payment_enabled=true`、`stripe_live_mode=false`、`stripe_webhook_live=false`，并且 key 必须是 `sk_test_...`。
- Live：`payment_enabled=true`、`stripe_live_mode=true`、`stripe_webhook_live=true`，并且 key 必须是未来的 Restricted Key `rk_live_...`。

任一配置开关缺失/不一致、key 与 mode 不匹配、`sk_live_...` 非 Restricted Key、webhook secret/origin/transport 缺失时，client 的 `paymentEnabled` 为 false，Checkout、Portal 和 webhook 均返回 `PAYMENT_DISABLED` 或不进入处理。现有生产 Wrangler 文件中的三个开关仍全部为 `false`，本任务未改动。

事件 mode 在 webhook 验签后、事件 claim 前检查：

- Test client 只接受 `event.livemode === false`。
- Live client 只接受 `event.livemode === true`。
- cross-mode event 在任何 `stripe_events` claim、entitlement、audit 或余额变更前拒绝。

签名时间窗、raw body、lease/claim token、event id 幂等、Session/Subscription metadata、`payment_status=paid`、四个精确 Price ID 与风险事件 owner linkage 保持原有约束。

## 3. Secrets vs non-secrets

### Secrets（只能进入 Worker Secrets，不进入 repo、wrangler vars、浏览器 bundle、日志或报告）

- `STRIPE_SECRET_KEY`：Test 时为 `sk_test_...`；未来 Live 时为最小权限 `rk_live_...`。
- `STRIPE_WEBHOOK_SECRET`：目标 endpoint 的 `whsec_...`。

本仓库没有保存、读取或打印任何真实 secret。`.dev.vars.example` 只包含占位符。

### Non-secret configuration

- `payment_enabled`
- `stripe_live_mode`
- `stripe_webhook_live`
- `PUBLIC_ORIGIN`

这些值仍受显式 release gate 约束，生产文件保持三项支付开关为 `false`。

### Non-secret Price ID mapping

- `STRIPE_PRICE_PACK_SMALL`
- `STRIPE_PRICE_PACK_FAMILY`
- `STRIPE_PRICE_SUB_STARTER_MONTHLY`
- `STRIPE_PRICE_SUB_STANDARD_MONTHLY`

Price ID 本身不是 secret，但必须由 Owner 在正确 Stripe mode 创建/核对后，通过受控 Worker 配置注入；只能映射上述四项，不能引入 annual 或 legacy slug。其金额、币种、billing cadence/mode 和 product relationship 需与冻结目录独立核对。

## 4. Future Restricted Key least privilege

代码路径实际向 Stripe 发出的请求只有：

1. `POST /v1/checkout/sessions`（创建 server-side Checkout Session，四个 allowlisted Price ID）。
2. `POST /v1/billing_portal/sessions`（为已持久化 customer ID 创建 Portal Session）。

因此未来 `rk_live_...` 应仅授予 Stripe Restricted Key UI 中与以下资源对应的必要写权限：

- Checkout Sessions：Write（创建 Checkout Session）。
- Billing Portal Sessions：Write（创建 Portal Session）。

Worker 不调用 Stripe GET、Customer、Price、Product、Subscription、Invoice、PaymentIntent、Charge、Refund 或 Dispute API；不要授予这些资源的读写权限。Webhook 接收依赖 endpoint signing secret，不要求把 Stripe API 读权限授予 key。若 Stripe 后台将 Portal Session 权限归入 Customer/Billing Portal 的复合权限，Owner 只能开启创建 Portal Session 所需的最小项，并保存权限截图/导出供复核；不得因方便开启全账户读写。

## 5. Owner-only external steps still remaining

以下动作不可由本实现 gate 自动完成，必须由 Owner/苏策明确授权，并由合规与 QA 复核：

1. 在 Stripe Dashboard Live mode 独立核对/创建四个冻结 Product/Price，并保存 Price ID、币种、金额、cadence/mode 证据；不创建 annual/legacy offer。
2. 创建并核对最小权限 `rk_live_...` Restricted Key；通过 Cloudflare Worker Secret 管道写入 `STRIPE_SECRET_KEY`，不在聊天中传输值。
3. 在 Stripe Live mode 创建 webhook endpoint 指向 `/api/billing/webhook`，仅订阅当前支持的事件；将 signing secret 写入 `STRIPE_WEBHOOK_SECRET`。
4. 在明确 release window 将生产 `payment_enabled`、`stripe_live_mode`、`stripe_webhook_live` 三项同时置为 `true`；任何单项或错配都必须保持 fail-closed。
5. 由 Owner 执行一人、一次、可退款的真实支付 smoke（若获批准），验证 checkout、webhook entitlement、replay safety、refund/revoke policy、审计和回滚；这不是本任务授权的动作。
6. 在 smoke 前完成 04B pack expiry/refund/dispute/cancellation 合规冻结、前端四 offer 对齐、生产部署审批和 Owner Review。

## 6. Exact release gate

本实现不等于支付授权。只有在以下条件全部有可审计证据时，才可进入独立 G3 Live Payment Release Gate：

`Owner dated signoff + Compliance freeze/approval + exact four-offer Price mapping + least-privilege Restricted Key + webhook endpoint/signing-secret verification + production Worker version/deploy approval + QA one-person smoke and rollback plan + all three runtime switches intentionally true`

在该 gate 通过前，生产三开关必须保持 `false`；不得把本文件、测试通过或非 secret Price ID 视为激活授权。

## 7. Local implementation evidence

Focused G3 tests are in `apps/worker/test/be3-g3-live-runtime.test.js` and cover Test/Live positive paths, Restricted-vs-unrestricted key handling, each missing live switch, key/mode mismatch, and cross-mode rejection before claim/mutation.

Verified locally with no external Stripe/Cloudflare call:

- Worker full suite: `86/86` Node tests passed.
- SQLite probes: `BE3_R1_SQLITE_PROBES_PASS`, `BE3_R2_SQLITE_PROBES_PASS`, `BE3_R3_SQLITE_PROBES_PASS`.
- Focused payment/G3 suite: `26/26` tests passed (included in the full-suite count).
- Worker lint and build: passed.
- `npx wrangler deploy --dry-run`: passed; dry-run only, production bindings remained payment switches `"false"`.
- API contract validator: `CONTRACT_VALIDATION_PASS`.
- Production/paid contract validator: `PRODUCTION_PAID_DELTA_READY`.
- Legal public-freeze validator: `61 checks pass, 0 fail`.
- Secret scan: no real secret-like values under `apps/`, `docs/`, or `control/`; only documented synthetic/placeholder fixtures matched.
- `git diff --check`: passed.

No deployment, Stripe API/Dashboard request, secret readout/change, webhook creation, Checkout session, flag change, payment, or public release was performed.
