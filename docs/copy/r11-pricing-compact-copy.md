# R11 Pricing Page Compact Copy

## 当前结论
- 状态：`[DONE]`（文案交付；等待主控验收，不代表商业 GO、生产恢复或价格变更）
- 一句话结论：在不改当前价格、credits、plan key、Stripe 映射或保护状态的前提下，把 `/pricing/` 收敛为短 Hero + 一次性/月付分组 + 以照片张数为主视觉 + 每卡 3–4 条短要点 + 真实支持 CTA。
- 当前价格与权益来源：`apps/worker/src/stripe-client.js` 的 `PLAN_CATALOG`、`apps/web/src/lib/pricing-copy.ts`、`docs/pricing/r10-pricing-recommendation.md`。
- 本文件是前端可直接实现的 copy contract；不授权改后端、保护开关、真实付款、真实模型、生产 D1、历史权益或实际价格。

## 交付物 / Deliverables

- `docs/copy/r11-pricing-compact-copy.md`：短 Hero、一次性/月付分组、四张付费卡与免费入口、共享规则、FAQ、响应式首屏合同。
- §6 machine-readable JSON：保留现有 plan key、价格、credits、cadence，并提供照片张数主显示字段、CTA 与禁用表达清单。
- §8 acceptance checklist 与 §9 P0/P1/P2 风险及前端交接；本任务不修改实现、不派下游。

## 1. Hero / 首屏

### Consumer copy

**H1**
> Photo restoration pricing, at a glance

**Subhead**
> Choose a one-time pack for occasional photos, or a monthly plan for an ongoing project.

**Safety note**
> AI may add plausible details that were not in the original. Not for ID, legal, immigration or forensic use.

**Maintenance / availability note**
> Contact support for help with a plan or restoration. The prices and allowances below do not confirm that checkout or restoration is available right now.

**Hero CTA**
> Get help with your plan

Target: `/contact/` while the page is in the current guarded / support state. Do not render a purchase or restoration CTA unless the corresponding server-side state is independently confirmed by the owner-approved implementation.

### Above-the-fold layout contract

- Desktop `1366x768`: H1, one-line subhead, compact safety/status line, group switcher, and at least the primary paid card's price, photo count, and CTA must be visible without a large explanatory paragraph.
- Mobile `390x844`: show the group switcher and the complete first paid card in the default group; the free preview may be a compact entry row.
- Also verify `360px` width; no horizontal overflow.
- Do not place the FAQ, long legal paragraphs, or cost research in the Hero.

## 2. Group switcher

Visible labels:
- `One-time packs`
- `Monthly plans`

The free preview is a compact separate entry above or beside the switcher; it is not a paid credit and is not a monthly plan.

Machine values:
- `one_time`
- `monthly`

Do not use “trial of paid”, “pass”, “annual”, “lifetime”, “unlimited”, “most popular”, or “best value”.

## 3. Compact plan cards

Card order within each group is fixed. Photo counts are the primary quantity; credits are secondary explanatory text.

### 3.1 Free preview entry

**Name**
> Free preview

**Price**
> $0

**Photo count**
> 1 preview

**Audience**
> Try the workflow on one personal photo.

**Short points**
- No sign-up required.
- Separate from paid credits.
- Failed, timed-out, or safety-rejected results do not use the preview.
- Save the result while it remains available.

**CTA**
> Ask about your free preview

**CTA target**: `/contact/` in the current guarded state. A future owner-approved available state may use the existing upload entry only after its eligibility and service state are verified; this document does not authorize that change.

**Compact policy note**
> One free preview under the current trial policy; it does not refresh. Shared networks may share the allowance.

### 3.2 One-time packs group

#### Small Pack

**Price**
> $4.99 one-time

**Photo count**
> Up to 3 Standard restorations

**Audience**
> For a few individual photos.

**Short points**
- 15 credits; 5 credits per successful Standard restoration.
- One payment; no automatic renewal.
- Unused pack credits expire 365 days after they are added.
- Downloading the same available result again uses no extra credits.

**CTA**
> Ask about Small Pack

**CTA target**: `/contact/` while purchase availability is not independently confirmed.

**Secondary note**
> Photo count uses the listed credit balance; it is not an extra allowance. See Terms and Refund for applicable rules.

#### Family Pack

**Price**
> $14.99 one-time

**Photo count**
> Up to 15 Standard restorations

**Audience**
> For a small family-photo collection.

**Short points**
- 75 credits; 5 credits per successful Standard restoration.
- One payment; no automatic renewal.
- Unused pack credits expire 365 days after they are added.
- Downloading the same available result again uses no extra credits.

**CTA**
> Ask about Family Pack

**CTA target**: `/contact/` while purchase availability is not independently confirmed.

**Secondary note**
> Photo count uses the listed credit balance; it is not an extra allowance. “Family” describes the use case, not account sharing or batch processing.

### 3.3 Monthly plans group

#### Starter Monthly

**Price**
> $7.99 per month

**Photo count**
> Up to 12 Standard restorations per paid billing period

**Audience**
> For a small project you return to regularly.

**Short points**
- 60 credits per paid billing period; 5 credits per successful Standard restoration.
- Renews automatically until cancelled.
- Unused subscription credits do not roll over.
- Confirmed cancellation stops future renewals; it does not remove the period already paid for.

**CTA**
> Ask about Starter Monthly

**CTA target**: `/contact/` while purchase availability is not independently confirmed.

**Secondary note**
> Check your billing information for the actual period dates. See Terms and Refund for current-period rules.

#### Standard Monthly

**Price**
> $14.99 per month

**Photo count**
> Up to 50 Standard restorations per paid billing period

**Audience**
> For a larger project you work on regularly.

**Short points**
- 250 credits per paid billing period; 5 credits per successful Standard restoration.
- Renews automatically until cancelled.
- Unused subscription credits do not roll over.
- Confirmed cancellation stops future renewals; it does not remove the period already paid for.

**CTA**
> Ask about Standard Monthly

**CTA target**: `/contact/` while purchase availability is not independently confirmed.

**Secondary note**
> Check your billing information for the actual period dates. See Terms and Refund for current-period rules.

## 4. Shared rules block

Use one compact block after the cards; do not repeat the full text in every card.

**Heading**
> Shared rules

**Copy**
- Photo counts are estimates based on Standard restoration at 5 credits per successful restoration. The listed credits are one shared balance; counts are not additive.
- Confirmed failed, timed-out, or safety-rejected restorations do not use paid credits. An unconfirmed result is not proof of failure; wait for confirmation or contact support before starting again.
- Downloading the same available result again uses no extra credits. A new successful restoration uses credits again, even for the same photo.
- Results are stored temporarily. Save a local copy while the result remains available; credit validity is not a photo-storage deadline.
- Prices are in USD. See checkout and Terms for applicable taxes. Contact support about eligible refund questions; a request is not confirmation that a refund has arrived.

**Shared CTA**
> Get help with your plan

Target: `/contact/`.

## 5. FAQ — single visible/schema source

The implementation should generate visible FAQ and FAQ structured data from the same array. The following concise questions are the required shared-rule set; no second conflicting pricing FAQ may be added.

### Q1. How many photos does each plan cover?
> Small Pack covers up to 3, Family Pack up to 15, Starter Monthly up to 12 per paid billing period, and Standard Monthly up to 50 per paid billing period when credits are used for Standard restoration. These counts use the listed balance and are not extra credits.

### Q2. What is the difference between one-time and monthly plans?
> One-time packs do not renew automatically and their unused credits expire 365 days after they are added. Monthly plans renew automatically until cancelled; unused subscription credits do not roll over into the next paid billing period.

### Q3. Do failed restorations use credits?
> Confirmed failed, timed-out, or safety-rejected restorations do not use credits. If the result is unconfirmed, wait for confirmation or contact support before starting again.

### Q4. Does downloading the same result again use credits?
> No. Downloading the same available result again uses no extra credits. Starting another restoration is different: a new successful restoration uses credits again.

### Q5. Can I cancel a monthly plan?
> Contact support to request cancellation and check its confirmation. Confirmed cancellation stops future renewals without removing rights for the period already paid for.

### Q6. Can I request a refund?
> Contact support about eligible refunds and see Refund for the applicable rules. Submitting a request does not mean it has been approved or has reached your payment account.

### Q7. Is this suitable for legal or forensic use?
> No. AI may add plausible details that were not in the original. This service is not for ID, legal, immigration, or forensic use.

## 6. Machine-readable implementation fields

These fields are a copy-level contract for frontend rendering. Existing `slug`, price, credits, cadence, and CTA routing remain authoritative; do not pass amount or Price ID from the browser. `photoCountLabel` is display copy, not a new entitlement field.

```json
{
  "page": {
    "route": "/pricing/",
    "h1": "Photo restoration pricing, at a glance",
    "subhead": "Choose a one-time pack for occasional photos, or a monthly plan for an ongoing project.",
    "heroCta": {"label": "Get help with your plan", "href": "/contact/"},
    "groups": ["one_time", "monthly"]
  },
  "freePreview": {
    "slug": "free_one_time_trial",
    "name": "Free preview",
    "priceLabel": "$0",
    "photoCountLabel": "1 preview",
    "cadence": "trial",
    "cta": "Ask about your free preview",
    "ctaHref": "/contact/"
  },
  "plans": [
    {
      "slug": "pack_small",
      "group": "one_time",
      "name": "Small Pack",
      "priceLabel": "$4.99 one-time",
      "creditsLabel": "15 credits",
      "photoCountLabel": "Up to 3 Standard restorations",
      "audience": "For a few individual photos.",
      "cadence": "one_time",
      "expiryLabel": "Unused credits expire 365 days after they are added.",
      "renewalLabel": "No automatic renewal.",
      "cta": "Ask about Small Pack",
      "ctaHref": "/contact/"
    },
    {
      "slug": "pack_family",
      "group": "one_time",
      "name": "Family Pack",
      "priceLabel": "$14.99 one-time",
      "creditsLabel": "75 credits",
      "photoCountLabel": "Up to 15 Standard restorations",
      "audience": "For a small family-photo collection.",
      "cadence": "one_time",
      "expiryLabel": "Unused credits expire 365 days after they are added.",
      "renewalLabel": "No automatic renewal.",
      "cta": "Ask about Family Pack",
      "ctaHref": "/contact/"
    },
    {
      "slug": "sub_starter_monthly",
      "group": "monthly",
      "name": "Starter Monthly",
      "priceLabel": "$7.99 per month",
      "creditsLabel": "60 credits per paid billing period",
      "photoCountLabel": "Up to 12 Standard restorations per paid billing period",
      "audience": "For a small project you return to regularly.",
      "cadence": "monthly",
      "expiryLabel": "Unused subscription credits do not roll over.",
      "renewalLabel": "Renews automatically until cancelled.",
      "cta": "Ask about Starter Monthly",
      "ctaHref": "/contact/"
    },
    {
      "slug": "sub_standard_monthly",
      "group": "monthly",
      "name": "Standard Monthly",
      "priceLabel": "$14.99 per month",
      "creditsLabel": "250 credits per paid billing period",
      "photoCountLabel": "Up to 50 Standard restorations per paid billing period",
      "audience": "For a larger project you work on regularly.",
      "cadence": "monthly",
      "expiryLabel": "Unused subscription credits do not roll over.",
      "renewalLabel": "Renews automatically until cancelled.",
      "cta": "Ask about Standard Monthly",
      "ctaHref": "/contact/"
    }
  ],
  "safeHat": "AI may add plausible details that were not in the original. Not for ID, legal, immigration or forensic use.",
  "forbiddenClaims": [
    "HD",
    "Premium",
    "watermark-free",
    "most popular",
    "best value",
    "guaranteed results",
    "perfect restoration",
    "unlimited",
    "lifetime",
    "30-day pass",
    "annual",
    "instant refund",
    "automatic refund"
  ]
}
```

## 7. Do not change / do not infer

- Do not change `$4.99`, `$14.99`, `$7.99`, `$14.99`, `15/75/60/250` credits, or the four existing plan keys.
- Do not advertise HD, Premium, output dimensions, watermark removal, priority, batch processing, account sharing, or a “most popular” plan.
- Do not describe monthly billing as exactly 30 days; use “per paid billing period” and actual billing information.
- Do not claim checkout, payment, refund, cancellation, quota, or restoration availability from a URL parameter, generic error, or static copy.
- Do not claim that a refund was approved or received, that an unknown job failed, or that a result is stored for the credit-validity period.
- Existing purchases retain their applicable terms; this compact copy must not shorten historical rights.

## 8. Acceptance

- [ ] Hero headline is 10 words or fewer and contains no unsupported result claim.
- [ ] Desktop and mobile layout contract is explicit: price, photo count, and CTA are above the fold; mobile shows the first paid card in full.
- [ ] One-time and monthly plans are visibly grouped; free preview remains separate.
- [ ] Every card has exactly 3–4 short points plus an honest CTA.
- [ ] Current prices, plan keys, credits, and photo counts match the implementation contract.
- [ ] Renewal, expiry, failed-result, unknown-result, re-download, storage, refund, and AI limitation semantics remain visible in compact form or the shared FAQ.
- [ ] Visible FAQ and schema use one source array.
- [ ] No unsupported HD/Premium, watermark, quality, popularity, unlimited, lifetime, or refund claims.
- [ ] Frontend changes remain limited to pricing copy/layout after main-control acceptance; no automatic downstream dispatch from this task.

## 9. Risks and downstream handoff

| Priority | Risk | Required handling |
|---|---|---|
| P0 | Commercial/maintenance guard may still prohibit checkout or restoration. | Keep support CTAs and the unverified status until the corresponding owner-approved server state is independently verified. This copy does not reopen sales. |
| P1 | Existing implementation is verbose and currently renders five cards in one grid. | Frontend should implement grouping/toggle and compact fields without changing plan keys, amounts, credits, or protection behavior. |
| P1 | Pack expiry, subscription/pack isolation, refund, and cancellation semantics have implementation follow-up. | Preserve qualified wording; do not convert policy into “automatic” or “confirmed” behavior without backend evidence. |
| P2 | Photo counts are derived from the current Standard credit ratio. | Keep “up to” and “when credits are used for Standard restoration”; do not add counts for unavailable HD/Premium modes. |

### Downstream handoff

- 下一阶段：主控验收后派前端；随后独立移动/桌面 QA、SEO 与合规复核。
- 必须读取：本文件 §§1–3、§5–9；`apps/worker/src/stripe-client.js` `PLAN_CATALOG`；`apps/web/src/lib/pricing-copy.ts`；`docs/pricing/r10-pricing-recommendation.md` §3–§7。
- 不能假设：文案完成即商业 GO；support CTA 不是购买成功；价格/credits 文案不是新的后端 entitlement；FAQ 不是退款、付款或状态证明。
- 建议实现：从机器字段生成卡片、共享规则和 FAQ/schema；保留现有 `/contact/` fallback；先做 360/390/1366 截图和无溢出测试，再进行主控验收。

## 10. Verification notes

- 事实核对：`PLAN_CATALOG` 当前为 Small `$4.99/15`、Family `$14.99/75`、Starter `$7.99/60`、Standard `$14.99/250`；当前 UI 同步这些数值。
- 约束核对：没有添加价格研究、竞品结论、成本保证、HD/Premium、水印、质量保证或“最受欢迎”标签。
- 本任务只新增文案交付文件；未修改产品实现、Stripe、价格、保护开关、生产数据或历史证据。

[DONE]
