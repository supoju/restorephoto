# 发布平台变量上限返修

首次API上传被Cloudflare拒绝，错误10055：新目录使 secrets+text 变量合计68，Free上限64。该失败未切换API生产版本，也没有发布前端。

处理：只删除5个已不被当前Worker源码消费的 `STRIPE_PRICE_RESTORE_*` 历史目录绑定（starter/family/archive/monthly/pro_monthly）。当前catalog仅识别legacy、R12和credits/current新售映射；旧restore_*的expiry helper不依赖这些env。保留对应Stripe Product/Price、registry、全部历史账本和可用套餐绑定，不删除secret，不升级付费Cloudflare套餐。

移除后预期总变量63。重跑保护开关/current catalog聚焦回归并重新提交推送，随后实际上传并按当前version100%读回验证。最终部署结果以production-receipt为准，本记录不冒充上传成功。
