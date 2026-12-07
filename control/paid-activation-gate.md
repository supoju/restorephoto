# 新付费激活门禁

**最新授权：Owner已取消本地每日$5及累计$30金额限制，要求免费用户放慢、付费用户不变。** 保持收款开启；按 `accounting-only-free-throttle-contract.md` 部署 `RESTORE_BUDGET_LIMITS_ENABLED="false"`，保留成本记账/历史占额、免费额度与防滥用，不再以本地金额上限或配套累计试运行次数阻断正常处理与新购买。免费新任务至少排队120秒、全站免费启动间隔180秒；付费任务不增加最低等待，不改积分、价格、4K、模型或续费语义。fal.ai余额与扣费仍由其平台管理。Owner已反馈一次真实收费正常，后台有付款完成处理及150credits发放记录；此事实不扩大为新版本所有端到端路径已验收。当前发布证据见 `docs/release/accounting-only-free-throttle/`。

## 历史：4K发布后收款开启授权

以下旧金额限额已由最新授权撤销。月度续费与供应商余额仍应正常运营管理。

## 以下保留首次发布时的历史记录

正式改版部署已获Owner授权。发现生产仍为早期验证预算：RESTORE_MAX_RESERVED_USD_MICROS_TOTAL=1000000，且有限的全局 normalization/generation attempts。这一总预算不足以支持常规订阅履约。

已通过本线程 clarify 请求Owner选择正式运营预算；10分钟内未收到选择，不能视为允许提高API消费。故本轮先部署已验收改版与新目录，保留既有模型消费边界，new_checkout_paused=true，不新收款。免费任务仍受既有准入与预算保护。Stripe四个新目录对象已创建并逐项GET核对，portal允许账期结束取消；它们不等于付款验收或付费已开通。

后续Owner明确预算后：校准全站累计/每日预算和有关attempt上限，不清零既有消费；核实耗尽时新结账也fail-closed；运行预算负向测试、独立复核，再设new_checkout_paused=false并部署回读。真实刷卡由Owner亲自操作。
