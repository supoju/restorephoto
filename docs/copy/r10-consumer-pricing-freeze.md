# R10 Consumer Pricing Copy Freeze — review candidate

## 1. 当前结论、输入与交付物 / Deliverables

状态：[NEEDS_REVIEW]；仅文案候选冻结，提交主控 review-required。商业状态仍为 COMPLIANCE_NO_GO_COMMERCIAL，不是 Pricing_GO、QA_GO 或生产交付完成。本任务仅写本文件，不改实现、价格、Stripe、生产保护开关或历史权益，不派下游。

主控已经允许“保护 + 最小修复”，因此定价与合规输入齐全到足以制作保守文案；这不等于上游同意继续销售。交付为字段级英文五卡、共享规则、FAQ、保护态与 API 映射、原五项审计内的定向补丁。公开页面需实现、独立验收后才算产品交付，研究报告或本文件不能代替产品。

依据索引（以下 E 为本文件证据，不复用已被撤销的上游 E11）：

| ID | 已读取来源与定位 | 支撑事实 / 边界 |
|---|---|---|
| E1 | docs/control/r10-owner-product-followup.md §当前任务；docs/control/r10-execution-decision.md §本轮裁决 2–5 | 当前现价、不加量、维护必须真实、续费单独处置；身份支线独立 |
| E2 | docs/pricing/r10-pricing-recommendation.md §3/4/6；apps/web/src/pages/Pricing.tsx CATALOG_TIERS | 四计划现价和 grants，全 SD 为 3/15/12/50；内部 catalog，不证明真实 Price 对象 |
| E3 | docs/qa/r10-commercial-claims-review.md §3/5/6 | 五项 P0、保权、临时保护和恢复条件；审查 NO-GO |
| E4 | 同上 §4；apps/web/src/components/UploadTool.tsx onSubmit、live.view === 'comparison'（读时599–639） | 只提交 file/consent；实际成功页没有个人比较或删除入口；Download HD 误标 |
| E5 | apps/worker/src/index.js POST /uploads、GET /jobs/:id、POST /jobs/:id/download、POST /jobs/:id/retry；审查 §4 | 固定 sd、实际状态与下载路径；客户端轮询耗尽不是服务端失败 |
| E6 | 定价报告 §4 E06/E08/E10/E12；商业审查 §4/5 | pack 365天政策、月度账期、保存从上传起算、退款支持与不可追溯缩权 |
| E7 | docs/qa/r10-product-followup-audit.md F1–F5；Contact.tsx TOPICS/onSubmit；index.js POST /contact | 原五项范围、上传阈值冲突、返回页缺口、联系主题值不匹配 |
| E8 | index.js GET /quota、POST /billing/checkout、/billing/portal、/billing/refund、createCloudflareRuntime | quota缺购买确认语义；checkoutEnabled存在但没有独立新保护公开状态合同；退款202不证明到账 |
| E9 | 定价报告 §5/8；主控裁决第4项；商业审查 §5 | 成本模型是假设；70%不是法定阈值；缺准入/MP边界与实账轴才是当前不增量硬理由 |

源码属于并行共享工作树快照；生产整体版本、保护是否部署、真实付款/模型成功均未由本任务验证。主控提供的 Google 真人登录成功是已知输入，不再次列为首次登录阻塞。

## 2. 显示合同：内容事实与实际开放状态分开

本文件中的 `copy_id`、条件名、API 枚举只用于实施，不可渲染为消费者文本。英文正文仅取下方 blockquote 或表格的 English 栏，不把中文审查说明渲染到页面。

三种显示条件（逻辑别名，**不是声称已有同名API字段**）：

- `U`：保护状态未知/未完成线上核验。保留信息型卡和联系支持 CTA，不调用 checkout / 新恢复；不显示“已暂停”。用 U 文案，不编造状态。
- `M(checkout)` / `M(submit)`：独立新checkout / 新provider-submit保护分别真实生效，服务端直接调用及队列提交边界已验证，前端读到相同版本的只读状态。两个信号分别控制，不能用一个泛化503推断同时暂停。
- `R`：对应保护解除且主控接受独立修复 QA；§9恢复条件全部满足。付费/免费动作才按资格启用。**目前不满足 R**；当前商品数字不变不构成恢复许可。

维护事实只在 M 显示；政策说明与目录数字可作为“方案说明”展示，但不能被排版成正在可购。所有暂不可操作主按钮替换为可用的 /contact/ 链接，不仅视觉 disabled。页面状态及限制先于卡片，不折叠藏入FAQ。

### 2.1 Page metadata 与叙事

范围仅现有 /pricing/，保留 canonical https://restorephoto.org/pricing/；不新增路由/SEO计划/robots规则。本页意图为理解 photo restoration pricing、credits、one-time packs 与 monthly plans，不做未核验竞品比较。

- title：`Photo Restoration Pricing and Credits | RestorePhoto`
- meta description：`Review RestorePhoto's free preview, one-time packs and monthly plans. See credit allowances, renewal terms, result downloads and support options.`
- H1：`Photo restoration plans, explained`
- H2顺序：`Plans at a glance` → `How credits work` → `Save your result` → `Pricing questions` → `Get help with your plan`
- H3：五张卡名；FAQ问题。所有 headline ≤10 words。首段定义、人群→真实服务状态→五卡→规则→FAQ→支持；不添加无证据 proof/logo/销量徽章。

copy_id: page.intro [E1/E2/E4]
> RestorePhoto is an AI photo-restoration service for personal and family photos. Review the free preview, one-time packs and monthly plans below. AI may add plausible details that were not in the original. Not for ID, legal, immigration or forensic use.

copy_id: status.unverified [U; E1/E3/E8]
> Contact support for help with purchases or starting a restoration. The plan details below explain prices and allowances; they do not confirm that checkout or restoration is available right now.

copy_id: status.checkout_paused [仅 M(checkout); E1/E3]
> New purchases are temporarily unavailable while we improve credit accounting. Contact support about your plan or an existing purchase.

copy_id: status.restoration_paused [仅 M(submit); E1/E3]
> New restorations are temporarily unavailable while we improve credit accounting. If a restoration is already in progress, check its status before starting again.

copy_id: status.existing_customer [M且保权措施和支持/下载回归通过；E1/E3/E6]
> This maintenance does not change the rights attached to your existing purchase. Save any result that is still available. Contact support if maintenance affects your credits, expiry date or an upcoming renewal. Pausing new purchases does not cancel an existing subscription or stop its automatic renewal.

维护计时补救未获确认前，不承诺“期限已冻结”“已补偿”“退款已自动发出”。上段是保权声明，不替代补救：主控须记录维护开始时间、受影响购买版本范围并明确暂停计时/延长/退款方案及处理入口；不得放任到期吞掉可用权益。未经该处置和下载/支持实测，不显示此扩展保权段，保留简短暂停事实及支持入口。

## 3. Five complete English cards

字段顺序固定：name、priceLabel、audience、creditsLabel、maxRestorationsLabel、cadenceText、validityText、workflowText、outcomeText、saveText、supportText、CTA。card内部使用本节完整句子，不只保留价格/数字。每卡 outcomeText/saveText/supportText 均明确列出，不能仅依赖远处脚注。

### 3.1 free_one_time_trial

copy_id: card.free [E2/E4/E5/E6；不把试用政策说成已验证防滥用上限]
> **Free One-Time Trial**
>
> **$0 — no subscription**
>
> For trying AI restoration on one personal photo.
>
> One free preview, separate from paid credits. No sign-up is required. This is a one-time offer and does not renew. People using the same shared internet connection may share the allowance.
>
> Standard restoration is the current workflow. HD and Premium options are not available.
>
> A confirmed failed, timed-out or safety-rejected restoration does not use your free preview. If the result is still being checked, wait for confirmation before starting again.
>
> Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review the saved result alongside your original before sharing.
>
> Contact support if you need help with your preview. The free preview has no purchase payment to refund.

CTA U/M：`Ask about your free preview` → /contact/。R且 trial.available=true：`Try a free preview` → /#restore-photo（仅定位上传，不自动提交）。R且 trial.available=false：`Review plans for more photos` → /pricing/；不得仍邀请第二次免费。资格查询失败不当成额度耗尽或额外免费，显示 `We could not check your preview allowance. Contact support for help.`

### 3.2 pack_small

copy_id: card.small [E2/E3/E4/E5/E6]
> **Small Pack**
>
> **$4.99 one-time**
>
> For a few individual photos without a monthly subscription.
>
> 15 credits — up to 3 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.
>
> One payment, with no automatic renewal. Under the current pack policy, unused credits expire 365 days after they are added. If you already purchased a pack, the expiry terms of that purchase still apply; this wording does not shorten them.
>
> Standard restoration is the current workflow. HD and Premium options are not available.
>
> Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.
>
> Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.
>
> Contact support about your balance or eligible unused-credit refunds. See Refund for proportional refunds and your rights.

CTA U/M：`Ask about Small Pack` → /contact/。R：`Continue with Small Pack` →原checkout；紧邻 `One payment. No automatic renewal.`

### 3.3 pack_family

copy_id: card.family [E2/E3/E4/E5/E6]
> **Family Pack**
>
> **$14.99 one-time**
>
> For a small family-photo collection you want to work through at your own pace.
>
> 75 credits — up to 15 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.
>
> One payment, with no automatic renewal. Under the current pack policy, unused credits expire 365 days after they are added. If you already purchased a pack, the expiry terms of that purchase still apply; this wording does not shorten them.
>
> Standard restoration is the current workflow. HD and Premium options are not available.
>
> Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.
>
> Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.
>
> Contact support about your balance or eligible unused-credit refunds. See Refund for proportional refunds and your rights.

CTA U/M：`Ask about Family Pack` → /contact/。R：`Continue with Family Pack` →原checkout；紧邻 `One payment. No automatic renewal.` “family”是适用场景，不表示多人共享账户/批处理。

### 3.4 sub_starter_monthly

copy_id: card.starter [E2/E3/E4/E5/E6]
> **Starter Monthly**
>
> **$7.99 per month**
>
> For a small photo-restoration project you return to regularly.
>
> 60 credits per paid billing period — up to 12 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.
>
> A monthly subscription that renews automatically until cancelled. Unused subscription credits do not roll over into the next billing period. Check your billing information for your actual period dates.
>
> Cancellation stops future renewals once confirmed; it does not remove the rights for a billing period you have already paid for. Subscription credits are for that paid period. Contact support to request cancellation or check its status.
>
> Standard restoration is the current workflow. HD and Premium options are not available.
>
> Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.
>
> Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.
>
> Contact support about your balance or eligible unused-credit refunds. See Terms and Refund for current-period rights and proportional refunds.

CTA U/M：`Ask about Starter Monthly` → /contact/。R：`Continue with Starter Monthly` →原checkout；紧邻 `Renews at $7.99 per month until cancelled. Contact support to request cancellation.` 维护时仍保留续费披露，不暗示停新购就停既有订阅。

### 3.5 sub_standard_monthly

copy_id: card.standard [E2/E3/E4/E5/E6]
> **Standard Monthly**
>
> **$14.99 per month**
>
> For a larger photo-restoration project you work on regularly.
>
> 250 credits per paid billing period — up to 50 Standard (SD) restorations when all credits are used for SD. Each successful SD restoration uses 5 credits.
>
> A monthly subscription that renews automatically until cancelled. Unused subscription credits do not roll over into the next billing period. Check your billing information for your actual period dates.
>
> Cancellation stops future renewals once confirmed; it does not remove the rights for a billing period you have already paid for. Subscription credits are for that paid period. Contact support to request cancellation or check its status.
>
> Standard restoration is the current workflow. HD and Premium options are not available.
>
> Confirmed failed, timed-out or safety-rejected restorations do not use credits. An unconfirmed result is not a confirmed failure. A new restoration that succeeds uses credits again, even for the same photo.
>
> Downloading the same available result again uses no extra credits. Save a copy promptly; this is not long-term photo storage. Review it alongside your original before sharing.
>
> Contact support about your balance or eligible unused-credit refunds. See Terms and Refund for current-period rights and proportional refunds.

CTA U/M：`Ask about Standard Monthly` → /contact/。R：`Continue with Standard Monthly` →原checkout；紧邻 `Renews at $14.99 per month until cancelled. Contact support to request cancellation.` 不加“最畅销”标签或优先处理承诺。

### 3.6 共享规则与精确字段绑定

copy_id: rules.credits [E2/E3/E9]
> The prices and credit allowances shown here have not increased. Each listed photo count uses the same credit balance; it is not an extra allowance on top of your credits. Only Standard restoration is currently offered. HD and Premium counts are not included as additional benefits.

copy_id: rules.money [E2/E6]
> Prices are in USD. See checkout and Terms for applicable taxes. Contact support about eligible unused-credit refunds; see Refund. A refund request is not a confirmation that money has reached your payment account. Your existing purchase terms and statutory rights still apply.

copy_id: rules.saving [E4/E5/E6]
> Save the result while it remains available, and review it alongside your original before sharing. Photo storage is temporary and measured from upload, not from completion. Your credit expiry date is not a photo-storage deadline. Downloading the same available result again uses no extra credits.

规则中的“未增加”同时指当前价格和额度未增；不能被理解为最终永不变价。本任务不写精确输出尺寸、水印有无/去除承诺，不把内部2x参数写成实测成品。上游 E11 的内置比较承诺正式撤回，用上段用户自行核对建议替代。

| Existing field / target | Frozen value / binding | Evidence |
|---|---|---|
| CATALOG_TIERS slug/name/priceLabel | 五卡原slug和名称；$0 / $4.99 / $14.99 / $7.99 per month / $14.99 per month | E2 |
| creditsLabel / maxRestorationsLabel | free独立preview；15→3、75→15、60→12、250→50，除数5并向下取整 | E2 |
| cadence | trial / one_time / monthly内部值保留，不渲染内部枚举 | E2 |
| 新增描述字段 | audience/cadenceText/validityText/workflowText/outcomeText/saveText/supportText按完整卡原文拆分，非声称接口已有这些字段 | E2–E6 |
| checkout request | POST /api/billing/checkout JSON仅 {plan: 原slug}；沿用session及Idempotency-Key，金额/Price ID不由文案或浏览器传入 | E8 |
| support link | /contact/；不假设支持query预选已实现；进入后可选Support/Refund | E7 |
| policy links | 每卡Refund→/refund/；Terms→/terms/；页级Privacy→/privacy/ | E6/E7 |

## 4. FAQ — 单一可见文本真源

以下12问用于替换现有Pricing FAQ，不添加第二份矛盾正文。问题=FAQ_PRICING.name，回答=acceptedAnswer.text；如保留FAQPage结构化数据，必须从同一数组生成并与可见文本逐字相同。临时状态依赖页面真实M信号，不注入静态FAQ里的“现在暂停”断言。无FAQ富结果或AI引用保证。

### Q1. Is the free preview a subscription?
> No. It is a one-time free preview with no sign-up and no automatic renewal. It is separate from paid credits. People sharing an internet connection may share the allowance. Contact support if you need help checking eligibility.

### Q2. How many photos do the paid plans cover?
> At 5 credits per successful Standard restoration, Small Pack covers up to 3 photos, Family Pack up to 15, Starter Monthly up to 12 per paid billing period, and Standard Monthly up to 50 per paid billing period. These counts use the listed credit balance; they are not extra credits or additional allowances.

### Q3. Can I choose HD or Premium?
> No. Standard is the current restoration workflow. HD and Premium options are not available. We do not offer them as extra photo allowances with these plans.

### Q4. Which plan suits an occasional photo project?
> A one-time pack avoids monthly renewal: Small Pack is for a few photos, and Family Pack is for a small collection. Monthly plans are for ongoing projects and renew automatically until cancelled. Family Pack and Standard Monthly both cost $14.99, but their credit allowances and renewal terms are different.

### Q5. When do credits expire?
> Under the current pack policy, unused pack credits expire 365 days after they are added. Existing purchases keep their applicable expiry terms; this wording does not shorten them. Subscription credits are for the paid billing period and do not roll over. Contact support about your balance, dates or any effect of maintenance.

### Q6. How do I cancel a monthly plan?
> Contact support to request cancellation and check its confirmation. Monthly subscriptions renew automatically until cancelled. Confirmed cancellation stops future renewals without removing the rights for the period already paid for. Pausing new purchases does not stop an existing subscription's renewal.

### Q7. Do failed restorations use credits?
> Confirmed failed, timed-out or safety-rejected restorations do not use paid credits or the free preview. A new successful restoration uses credits, even for the same photo. A retry that eventually succeeds is not an additional free restoration.

### Q8. What if my result is still unconfirmed?
> Wait for confirmation before starting again. A lost connection or a page that stops updating does not prove the restoration failed or that no credits were used. Check the same restoration's status if available, or contact support for help.

### Q9. Does downloading again use credits?
> No. Downloading the same available result again uses no extra credits. Starting another restoration is different: a new successful restoration uses credits again. Save a local copy promptly because results are not stored long term.

### Q10. How long can I keep my result here?
> Storage is temporary, with the retention period measured from upload rather than completion. Save the result while it remains available. Pack validity does not mean your photos are stored for that period. Review your saved result alongside the original before sharing.

### Q11. Can I request a refund?
> Contact support about eligible unused-credit refunds; see Refund for proportional refunds and applicable rights. A submitted request does not mean a refund is approved or has reached your payment account. This process does not remove the rights from your existing purchase or your statutory rights.

### Q12. What should I do after returning from checkout?
> Check for payment and credit confirmation before purchasing again. Returning to this page does not by itself confirm payment or credits. If confirmation is unavailable, contact support. Leaving checkout does not prove that no payment was completed.

FAQ证据：Q1 E2/E5；Q2–Q4 E2/E4；Q5–Q6 E3/E6；Q7–Q9 E3/E5；Q10 E6；Q11 E3/E6/E8；Q12 E7/E8。每问均先直接回答，不灌水凑SEO词数。

## 5. API / CTA / 状态映射（实施合同，不冒充已接好）

不得把 `stateToView` 的视觉名称当收费证据，不把通用 error.envelope.debit_outcome=zero 当全路径账本凭据。保留同job/context但不在公开文案输出原始job状态、内部枚举、原始下载URL。以下状态文本按用途命名，不新造已存在的API。

| Trigger / source | copy_id / English | CTA / implementation | Evidence / gate |
|---|---|---|---|
| M(checkout)确认 | status.checkout_paused，见§2 | Ask about your plan → /contact/；禁止缓存checkout URL绕过 | E1/E3/E8；保护真实生效 |
| M(submit)确认 | status.restoration_paused，见§2 | Get help with your restoration → /contact/；不得reset发新任务 | E1/E3；队列边界保护已核验 |
| 仅 PAYMENT_DISABLED / PROVIDER_UNAVAILABLE / PROVIDER_DISABLED_LICENSE_GATE，无明确维护证据 | service.unavailable: `This service is unavailable right now. Contact support for help.` | Contact support → /contact/ | E5/E8；不自动加维护原因或“未扣款” |
| 上传 POST网络错误、202缺job_id、poll网络错误或POLL_MAX耗尽 | result.unknown: `We could not confirm the restoration's status. Please do not start it again yet. Contact support for help.` | 已知job：Check restoration status，GET同job，仅在实现接通后显示；否则仅Contact support | E4/E5；不映射到已确认 timed_out，不canRetry/reset |
| GET /api/jobs/:id state=queued或其他非终态 | result.pending: `Your restoration is still in progress. Wait for confirmation before starting again.` | 自动/显式同job只读查询；无新submit | E5 |
| 服务端确认 failed / timed_out / moderation_rejected / blocked_at_output，且排除外部未知结果 | result.failed: `This restoration did not complete. Confirmed failed or safety-rejected restorations do not use credits. Contact support if your balance looks wrong.` | Contact support；重试仅R + 服务端retryable + 同job POST /retry，不reset伪重试 | E3/E5；不承诺当前pack账本全路径已经正确 |
| 同job重试动作获准 | result.retry: `Retry this restoration. Credits are used if it succeeds.` | Retry this restoration；禁未知结果自动重投 | E3/E5；R |
| GET同job state=succeeded | result.ready: `Your photo is ready. Save the result while it remains available, and review it alongside your original before sharing.` | Download result → POST /api/jobs/:id/download；取得url后Open result；无HD/比较slider承诺 | E4/E5；下载仍需可用对象 |
| POST /download成功且返回有效url | result.download: `Download your result. Downloading the same available result again uses no extra credits.` | Open result →返回url，标签不是原始url；到期时间只代表下载链接，不代表存储延期 | E5/E6 |
| ASSET_EXPIRED / job已expired | result.expired: `This result is no longer available for download. Contact support if you need help.` | Contact support；不承诺一定能重签恢复 | E5；对象到期与链接到期不可混淆 |
| 仅下载网络/签名失败，未确认对象过期 | result.download_unknown: `We could not open the download. Try requesting it again, or contact support.` | Request download again →仅同job /download | E5；不新生成，不说资产一定仍在 |
| checkout.phase=submitting | checkout.starting: `Starting checkout…` | busy且禁止重复点击；沿用原幂等机制 | E8；仅R可触发 |
| checkout网络错误/PAYMENT_PROVIDER_ERROR/未知错误 | checkout.unknown: `We could not confirm checkout status. Contact support before trying another purchase.` | Contact support；不说No payment was completed | E8；外部结果可能未知 |
| checkout AUTH_REQUIRED | checkout.auth: `Sign in to continue with your plan.` | 使用既有登录流并保留返回页，不新造auth URL | E8；只在R提示继续购买 |
| URL checkout=success | checkout.return: `You have returned from checkout. This page cannot yet confirm your payment or credits. Contact support before purchasing again.` | Contact support；不得用URL或quota.credits增长确认该笔购买 | E7/E8；当前没有已核验购买状态GET接口 |
| URL checkout=cancel | checkout.left: `You left checkout. If you are unsure whether a payment completed, contact support before trying again.` | Contact support；不承诺未收费/已退款 | E7 |
| 将来权威购买状态pending/paid/failed | 仅R后且后端冻结查询合同方可接：pending=`Payment confirmation is still pending. Please do not purchase again yet.`；paid且权益到账=`Your payment and credits are confirmed.`；确证失败=`This payment did not complete. Contact support if you need help.` | paid后 Restore a photo 还须新生成R；本轮没有这样的接口，不得虚接 /quota | E3/E7/E8；缺后端状态合同是显式待接项，不阻塞保守返回文案 |
| refund POST返回202/status=pending或未知、网络失败 | refund.pending: `Your refund is not yet confirmed. Contact support to check its status before sending another request.` | Contact support；维持退款预留与幂等由后端负责 | E3/E8；202不是退款完成 |
| 可信外部退款确认 + 本地核销完成（非当前API自行写succeeded） | refund.confirmed: `Your refund has been confirmed. The time it appears in your payment account depends on your payment provider.` | Contact support；仅修复后核对同笔退款显示 | E3；不得给未验证到账时效 |
| refund确证failed | refund.failed: `The refund could not be completed. Contact support for help.` | 不自动重复退款、不把未决改失败 | E3 |
| quota读取失败/保护期间余额含义未修复 | account.balance_unknown: `We cannot confirm your available credits right now. Contact support for help with your balance.` | Contact support；不显示0、不把not_activated渲染为未付款 | E3/E8 |
| 身份入口匿名/已验证有display_name/缺name但有email/都缺 | Sign in / 转义后真实display_name / 转义后email / Your account | 沿用身份支线已冻结字段与隐私限制；不从本文件另造账户结构 | E1；不重写账户功能 |

维护只读状态接线缺口：本次读取的 createCloudflareRuntime 有 checkoutEnabled 与 provider 可用性耦合；GET /quota 返回trial.available、credits和固定payment_status，不是保护状态接口。主控新保护卡须提供最终端点/字段、版本/缓存规则与独立证据，再绑定本文件M条件。任何候选字段变更只由后端合同确认，不从本文件猜造endpoint；此前一律U。无法确认状态时，文案仍可以安全实施，但不得称已恢复或已暂停。

## 6. 原五项审计的定向文案补丁（最多五项）

以下不扩功能范围、不要求新HD平台或营销改版。产品层修复不由文案替代。

| Audit | English / 操作 | 何时可落地 / 何时不能承诺 |
|---|---|---|
| F1 上传限制 | 临时 `Choose a JPG, PNG or WebP image. If this file is too large, choose a smaller copy.`；空文件 `This file is empty. Choose another image.`；CTA `Choose another image` | E7。当前8MiB前端/20MiB后端冲突，暂不写“20 MB可接受”；阈值合同统一后才显示动态准确字节上限与输入像素限制，并测试阈值±1。输入像素不代表输出规格；不能靠删数字关闭F1 |
| F2 档位和下载标签 | 采用五卡Standard-only与 `Download result` | E4/E7。删除5/10/20三档在售选择表，保留内部原扣减比例，不售HD/P数量；不显示水印或成品尺寸承诺 |
| F3 个人结果/删除/未知状态 | 成功用 result.ready；删除兜底 `For help removing an uploaded photo, contact support.`；不渲染Compare before/after或Drag the handle | E4/E7。当前真实成功页无比较或Delete；模拟分支/主页示例不算证据。支持仅请求，非声称已删除。若主控本轮接实际Delete，只有对象删除/反馈验证后可用 `Your photo has been deleted from active storage.`；不把请求202单独当物理删除证明。轮询未知沿用§5 |
| F4 购买返回与续费预期 | checkout.return/left与五卡续费披露 | E7/E8。保守提示可先接，confirmed需要权威状态及权益确认；不把URL当凭据，不承诺取消已生效 |
| F5 支持主题 | Support→Support；Refund→Refund；Deletion request→Deletion；Abuse report→Abuse；Copyright / privacy complaint→Copyright_Privacy（左显示、右API） | E7。修复label/value映射后POST /api/contact。失败保留文本；`We could not confirm your request. Keep your message and contact support@restorephoto.org for help.`；有request_id的202只显示 `Your request has been received. Keep the reference for follow-up.`，不承诺邮箱送达/响应时间 |

公共支持CTA：`Get help with your plan` → /contact/；`Read refund terms` → /refund/；`Ask about a refund` → /contact/，进入选择Refund。不添加未经实现的主题query参数；邮箱只是已公开联系地址，未在本任务验证收件，不标已送达。

## 7. 禁止/谨慎表达清单与成本结论

P0禁止：声称账本已修复、商业GO、已停止所有扣款/自动续费、维护已补偿、自动/即时退款到账；未核实支付结果就“No payment was completed”；前端轮询结束就“You were not charged”；未知结果诱导重新生成；改文案撤销已售规格/期限/退款权。

P1禁止：将理论HD/P张数加入卡片总数；声称可选HD/P或更好付费模型；Download HD；1024/2048/4096或2x作为已证实输出规格；watermark-free或付款去水印；当前内置个人比较/Delete；每30天等于月账期、12个月等于365天；到期提醒已发送；永久照片保存、成功后保证完整24小时；IP/lifetime/原始内部枚举出现在消费者卡或账户提示；best seller/most popular/优先队列/批量处理等无证据卖点。

谨慎：failed only指服务端确认终态且不是外部结果unknown；free是一次preview政策，非成本硬上限；“取消”是请求/确认/停止未来续费三个不同阶段；pack与subscription隔离是待修产品合同，不写成现已验证能力；卡片“权益”是保留购买权利，不代表余额缓存准确。

当前不加量为事实：保留15/75/60/250 grants与5/10/20内部比例，当前全SD 3/15/12/50。未采纳的SD=3候选及旧高额度不是当前产品。未来重新讨论需原子准入、有效MP边界、分源正确账本、供应商实际计费轴/取整/失败重试账单、支付费率与税、免费转化/滥用及总预算证据。70%是研究贡献率目标，不是“不亏”的定义或法定阈值；压力假设负贡献不等于实际已亏。此段仅内部，不用经济研究细节劝消费者购买。[E1/E3/E9]

## 8. Acceptance / 验收清单

- 文案层：五卡完整、现价和全SD数一致；12 FAQ同一真源；普通消费者用语；M/U/R区别明确；撤回上游E11；原五项定向补丁无扩项。
- 禁词语义复核：本文件中的危险短语仅列于禁止项/现有缺陷引用；消费者blockquote未承诺真实输出像素/水印/内置比较、未伪称退款或支付成功。用户自行并排核对不等于内置比较。
- 页面词数：无上游硬词数要求，不为全站SEO增加段落。本页完整信息较多，实际公开词数应按 intro + 当下唯一状态 + 五卡 + 共享规则 + 12 FAQ + 可见CTA计数，排除其他状态候选/证据/内部字段。冻结的是内容和状态条件，最终DOM词数需实现时测量，不用Markdown全文件词数冒充页面实际可见词数。
- 实施验收仍待做：360/390和桌面真实渲染，价格、周期、不可购状态不能隐藏；CTA≥44px、不溢出；FAQ可见/schema逐字相同；旧Title/Meta/FAQ及成功分支危险残留扫描；匿名/实名数据不得进SSR公共缓存、日志或归因。
- API fixture仍待做：M(checkout)与M(submit)分别成立/未知/解除；直连绕过、缓存checkout、队列新submit、已有unknown对账；late success不显示失败免费；下载到期和链接错误区分；pending/paid/failed/checkout cancel；五主题映射及输入保留。
- 本次不运行真实购买/模型/退款/联系表单，不读取真实用户，不做浏览器产品完成证明；结构脚本通过也不代表这些验收已完成。

## 9. 恢复条件、风险与 Downstream Handoff

| Gate | 必需证据与决定 | 恢复的文案 / 动作 |
|---|---|---|
| G0 保护事实 | 新checkout、新provider-submit独立开关在真实版本生效；队列边界阻断、已有外部request对账不重投；公开只读状态合同；portal/refund/支持/既有下载回归 | U→各自M；不凭本文件或通用错误显示维护 |
| G1 保权补救 | 主控确定维护起点和暂停计时/延期/退款方案，保护历史规格、期限及购买版本；脱敏汇总即可，本任务不查生产D1；既有续费安排单独决策 | status.existing_customer；不能说续费已停止或补偿已到 |
| G2 账本/准入修复 | 商业审查7+4反例转正确断言；并发最后额度/免费slot、重放幂等、0-row整笔回滚、pack主交易、分源余额、到期/reserve、invoice重复乱序、退款pending/failed/unknown；新库及历史合成升级库通过 | 可以申请商业恢复，不自动R；需candidate hash与独立QA |
| G3 当前商品恢复 | 主控验收G2及真实服务保护/配置归属、月度Price金额/周期/税确认、停机权益处置；前端五卡/状态/FAQ一致，正式版本只读回验 | R条件满足后恢复原四计划checkout与合格preview；数字不变；不宣称真实付款/模型已测试 |
| G4 额外能力或未来增量 | 实际输出/计费/成本证据及Owner判断，兼容历史权益 | 本轮不解锁HD/P、水印/尺寸卖点或加量；另派核算，不由本文件授权 |
| G5 五项定向修复 | F1实际阈值、F3个人图/删除（若选择实现）、F4权威购买状态、F5真实API fixture与移动截图 | 仅对对应已验证功能替换保守文案；无证据继续用兜底 |

P0：商业NO-GO与既有用户维护补救/续费处置未关闭；不能只换CTA放行服务。P1：公开状态接线、像素/水印/个人比较/支付确认未验证；政策文案不得被当作自动执行证明。P2：成本模型目标和使用情景非实账；SEO词数与视觉需实现时测量。

交付文件：docs/copy/r10-consumer-pricing-freeze.md（唯一写入）。建议主控验收字段/证据/G0–G3后，按既有卡的文件所有权安排实施与独立复核；本任务不主动派工、不点名启动下游。必须读取本文件§2–6及商业审查§3/5/6。不能假设文档写完即开关生效、旧权益已补救或服务已恢复。

### 本次实际校验记录

- `audit_copy_quality.py docs/copy/r10-consumer-pricing-freeze.md`：exit 0；headline/CTA/FAQ与Deliverables/Acceptance/Handoff全部PASS。首轮扫描发现2处保证类、1处永久类词；加入此记录后复跑为4处/2处，新增命中来自本句及校验说明。人工回读均为内部禁止/不承诺或扫描记录语境，不是消费者利益承诺。
- `validate_handoff.py docs/copy/r10-consumer-pricing-freeze.md`：exit 0；has_status/has_risk/has_next全部PASS。
- Python只读检查：5卡、12问；15/75/60/250逐项整除5得到3/15/12/50；消费者blockquote中IP/lifetime、内部结果枚举、Download HD、水印/尺寸和虚假销量词命中0。12个FAQ问题均≤10词。全部blockquote合计1641个空白分词，包含互斥状态候选，**不是最终页面可见词数**；不得把这个合计充作DOM测量。
- 这些工具只验证本文结构/约束；未运行产品build/真实状态测试，未将上游诊断反例exit 0改称修复通过。公开可兑现性仍按上述G0–G5分别验收。

文案候选已形成；正式状态为 review-required，等待主控接受或给出定向修订。

[NEEDS_REVIEW]
